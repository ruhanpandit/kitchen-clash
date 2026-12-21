// PeerJS rooms: creating, joining, syncing. Add a TURN relay here.
'use strict';

/* STUN lets most home networks connect directly. If a friend is on a strict network (school, office,
   some mobile carriers), add a TURN relay from any provider here, in every player's copy, for example:
   {urls:'turn:your.server:443?transport=tcp',username:'...',credential:'...'} */
const TURN = [];
const RTC = {
  config: {
    iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, ...TURN],
  },
  debug: 1,
};
const CODE_LENGTH = 6; // also the maxlength of #code in index.html
const PRE = 'kitchenclash-v1-',
  Net = { peer: null, conns: new Map(), host: null, q: [], last: 0 };
const msg = (t, ok) => {
  $('msg').textContent = t || '';
  $('msg').style.color = ok ? '#12565c' : '';
};
const cleanName = (s) =>
  String(s || '')
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, '')
    .trim()
    .slice(0, 14) || 'Chef';
const cleanCol = (c) => (COLORS.includes(c) ? c : COLORS[0]);
const num = (v, m = 1) => {
  v = +v;
  return Number.isFinite(v) ? clamp(v, -m, m) : 0;
};
function send(m) {
  if (Net.host && Net.host.open) Net.host.send(m);
}
function newCode() {
  const r = crypto.getRandomValues(new Uint32Array(CODE_LENGTH));
  return Array.from(r, (n) => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[n % 24]).join('');
}
function enter(mode) {
  G.mode = mode;
  $('menu').classList.add('hide');
  $('quit').classList.remove('hide');
  if (G.touch) $('touch').classList.remove('hide');
  msg('');
  clr();
}
function leave(t) {
  const p = Net.peer;
  Net.peer = null;
  Net.host = null;
  Net.conns.clear();
  Net.q = [];
  clearTimeout(Net.to);
  if (p)
    try {
      p.destroy();
    } catch (e) {}
  G.mode = 'demo';
  G.sim = new Sim();
  G.my = null;
  G.b = null;
  G.code = null;
  ui = '';
  $('menu').classList.remove('hide');
  for (const i of ['quit', 'lobby', 'over', 'touch', 'net']) $(i).classList.add('hide');
  $('bHost').disabled = $('bJoin').disabled = false;
  msg(t);
}
function hostGame(solo) {
  Snd.init();
  save();
  G.sim = new Sim();
  G.my = 'host';
  G.b = G.sim.add('host', cleanName($('nick').value), G.color);
  G.sim.ev = [];
  if (solo) {
    enter('host');
    G.code = null;
    G.sim.start();
    return;
  }
  if (!window.Peer) return msg('The multiplayer library did not load. Check your internet, or play Solo.');
  $('bHost').disabled = true;
  msg('Opening the kitchen...', 1);
  openRoom(0);
}
function openRoom(n) {
  const code = newCode(),
    peer = (Net.peer = new Peer(PRE + code, RTC));
  clearTimeout(Net.to);
  Net.to = setTimeout(() => {
    if (G.mode !== 'host') leave('The matchmaking server did not answer. Try again in a moment.');
  }, 15000);
  peer.on('open', () => {
    if (Net.peer !== peer) return;
    clearTimeout(Net.to);
    if (G.mode !== 'host') {
      G.code = code;
      enter('host');
    }
  });
  peer.on('connection', (c) => {
    if (Net.peer === peer) onConn(c);
  });
  peer.on('disconnected', () => {
    if (Net.peer === peer && !peer.destroyed)
      setTimeout(() => {
        if (Net.peer === peer && peer.disconnected && !peer.destroyed) peer.reconnect();
      }, 2000);
  });
  peer.on('error', (e) => {
    if (Net.peer !== peer) return;
    if (e.type === 'unavailable-id' && G.mode !== 'host' && n < 5) {
      peer.destroy();
      openRoom(n + 1);
    } else if (G.mode !== 'host')
      leave('Could not open a kitchen (' + e.type + '). Try again, or play Solo.');
  });
}
function onConn(c) {
  let id = null;
  const drop = () => {
    if (id && Net.conns.get(id) === c) {
      Net.conns.delete(id);
      G.sim.remove(id);
    }
  };
  c.drop = () => {
    drop();
    try {
      c.close();
    } catch (e) {}
  };
  c.seen = performance.now();
  c.on('data', (m) => {
    if (!m || typeof m !== 'object') return;
    c.seen = performance.now();
    if (m.t === 'hi' && !id) {
      if (G.sim.pl.size >= 4) {
        c.send({ t: 'full' });
        setTimeout(() => c.close(), 600);
        return;
      }
      id = c.peer;
      let nm = cleanName(m.name);
      Net.conns.set(id, c);
      G.sim.add(id, nm, cleanCol(m.color));
      c.send({ t: 'wel', id, code: G.code });
      return;
    }
    const p = id && G.sim.pl.get(id);
    if (!p) return;
    if (m.t === 'i') {
      p.inp.x = num(m.x);
      p.inp.z = num(m.z);
      p.ack = num(m.q, 1e12);
    } else if (m.t === 'a') {
      p.f = num(m.f, 1e4);
      if (G.sim.ph !== 'over')
        G.sim.press(p, Number.isInteger(m.i) && m.i >= 0 && m.i < TILES.length ? m.i : -1);
    } else if (m.t === 'd') {
      if (p.cd < 0.12) p.cd = 0;
      if (dash(p, num(m.x), num(m.z))) G.sim.ev.push(['dash', id]);
    } else if (m.t === 'bye') c.drop();
  });
  c.on('close', drop);
  c.on('error', drop);
}
function joinGame() {
  Snd.init();
  save();
  const code = $('code')
    .value.toUpperCase()
    .replace(/[^A-Z]/g, '');
  if (code.length !== CODE_LENGTH) return msg('Enter the 6-letter kitchen code.');
  if (!window.Peer) return msg('The multiplayer library did not load. Check your internet and reload.');
  $('bJoin').disabled = true;
  msg('Knocking on the kitchen door...', 1);
  const peer = (Net.peer = new Peer(RTC));
  clearTimeout(Net.to);
  Net.to = setTimeout(() => {
    if (G.mode !== 'client')
      leave(
        'Could not reach that kitchen. One network may be blocking direct connections. Try again, or let a different friend host.',
      );
  }, 20000);
  peer.on('open', () => {
    if (Net.peer !== peer) return;
    const c = (Net.host = peer.connect(PRE + code, { reliable: true, serialization: 'json' }));
    c.on('open', () => c.send({ t: 'hi', name: cleanName($('nick').value), color: G.color }));
    c.on('data', (m) => {
      if (Net.peer !== peer || !m) return;
      Net.last = performance.now();
      if (m.t === 'wel') {
        clearTimeout(Net.to);
        G.my = m.id;
        G.code = m.code;
        G.b = null;
        G.hist = [];
        G.view = null;
        enter('client');
      } else if (m.t === 'full') leave('That kitchen already has 4 chefs.');
      else if (m.t === 'bye') leave('The host closed the kitchen.');
      else if (m.t === 's' && G.mode === 'client') onSnap(m);
    });
    c.on('close', () => {
      if (Net.peer === peer) leave('Lost connection to the host.');
    });
  });
  peer.on('error', (e) => {
    if (Net.peer !== peer) return;
    if (e.type === 'peer-unavailable') leave('No kitchen found with code ' + code + '.');
    else if (G.mode !== 'client') leave('Connection problem (' + e.type + '). Try again.');
  });
}
function onSnap(m) {
  G.view = m.v;
  const p = m.v.pl.find((q) => q.id === G.my);
  if (p) {
    if (!G.b) {
      G.b = { x: p.x, z: p.z, f: p.f, vx: 0, vz: 0, kx: 0, kz: 0, cd: 0 };
    } else {
      const h = G.hist[p.ack % 256];
      let dx, dz;
      if (h && h.q === p.ack) {
        dx = p.x - h.x;
        dz = p.z - h.z;
      } else {
        dx = p.x - G.b.x;
        dz = p.z - G.b.z;
      }
      const d = Math.hypot(dx, dz);
      if (d > 1.6) {
        G.b.x = p.x;
        G.b.z = p.z;
        G.b.kx = p.kx;
        G.b.kz = p.kz;
        G.hist = [];
      } else if (d > 0.015) {
        const k = d > 0.5 ? 0.5 : 0.22;
        dx *= k;
        dz *= k;
        G.b.x += dx;
        G.b.z += dz;
        collide(G.b);
        for (const q of G.hist)
          if (q) {
            q.x += dx;
            q.z += dz;
          }
      }
    }
  }
  if (m.e.length) events(m.e);
}
