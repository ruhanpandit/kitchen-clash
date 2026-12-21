// Game loop, menus and startup. Loads last.
'use strict';

let acc = 0,
  netAcc = 0,
  lastT = performance.now(),
  sentS = '',
  sinceSend = 0;
const eventsFor = (list, id) => list.filter((e) => !e.to || e.to === id);
function tick(now) {
  let dt = Math.min((now - lastT) / 1000, 0.3);
  lastT = now;
  acc += dt;
  readInput();
  while (acc >= DT) {
    acc -= DT;
    if (G.mode === 'client') {
      if (!G.b || !G.view) continue;
      const over = G.view.ph === 'over';
      if (!over) {
        stepBody(G.b, inp.x, inp.z);
        for (const p of G.view.pl)
          if (p.id !== G.my) {
            const dx = G.b.x - p.x,
              dz = G.b.z - p.z,
              d = Math.hypot(dx, dz);
            if (d < R * 2 && d > 0.01) {
              const o = (R * 2 - d) * 0.5;
              G.b.x += (dx / d) * o;
              G.b.z += (dz / d) * o;
              collide(G.b);
            }
          }
      }
      const q = ++G.seq;
      G.hist[q % 256] = { q, x: G.b.x, z: G.b.z };
      const s = inp.x + ',' + inp.z;
      if (s !== sentS || ++sinceSend >= 3) {
        sentS = s;
        sinceSend = 0;
        send({ t: 'i', q, x: inp.x, z: inp.z });
      }
    } else {
      const p = G.my && G.sim.pl.get(G.my);
      if (p) {
        p.inp.x = inp.x;
        p.inp.z = inp.z;
      }
      if (G.sim.ph !== 'over') G.sim.step();
    }
  }
  if (G.mode !== 'client') {
    const ev = G.sim.ev.splice(0);
    const base = G.sim.snap();
    G.view = G.sim.snapFor(G.my, base);
    if (ev.length) {
      if (G.mode === 'host') events(eventsFor(ev, G.my));
      if (Net.conns.size) Net.q.push(...ev);
    }
    netAcc += dt;
    if (Net.conns.size && netAcc >= 0.045) {
      netAcc = 0;
      const e = Net.q;
      Net.q = [];
      for (const [id, c] of [...Net.conns]) {
        if (now - c.seen > 12000) {
          c.drop();
          continue;
        }
        if (c.open) c.send({ t: 's', v: G.sim.snapFor(id, base), e: eventsFor(e, id) });
      }
    }
  } else {
    const gap = now - Net.last,
      n = $('net');
    n.classList.toggle('hide', gap < 2500);
    if (gap >= 2500) setText(n, 'Connection is struggling...');
    if (gap > 15000) leave('Lost connection to the host.');
  }
}
let slow = 0,
  fr = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - (frame.l || now)) / 1000, 0.1);
  frame.l = now;
  tick(performance.now());
  if (!G.view) return;
  render(G.view, dt);
  screens(G.view);
  if (dt > 0 && ++fr > 120) {
    slow = slow * 0.97 + dt * 0.03;
    if (slow > 0.028 && pixR > 1) {
      pixR = 1;
      fr = 0;
      slow = 0;
      resize();
    } else if (slow > 0.036 && sun.shadow.mapSize.x > 1024) {
      sun.shadow.mapSize.set(1024, 1024);
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
      fr = 0;
      slow = 0;
    }
  }
}
/* Browsers pause animation frames in hidden tabs, so a worker keeps the host's kitchen running. */
try {
  const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'])));
  w.onmessage = () => {
    if (document.hidden) tick(performance.now());
  };
} catch (e) {
  setInterval(() => {
    if (document.hidden) tick(performance.now());
  }, 100);
}
let ui = '';
function screens(v) {
  const on = G.mode !== 'demo',
    s = G.mode + v.ph + v.pl.map((p) => p.id + p.name + p.color).join() + G.code;
  if (s === ui) return;
  ui = s;
  $('lobby').classList.toggle('hide', !on || v.ph !== 'lobby');
  $('over').classList.toggle('hide', !on || v.ph !== 'over');
  const h = G.mode === 'host';
  if (on && v.ph === 'lobby') {
    $('lcode').textContent = G.code || '----';
    $('lsub').textContent = 'Friends open this same page and enter the code';
    const r = $('roster');
    r.textContent = '';
    for (let i = 0; i < 4; i++) {
      const p = v.pl[i],
        li = document.createElement('li'),
        d = document.createElement('i');
      if (p) {
        d.style.background = p.color;
        li.append(d, p.name);
      } else {
        li.className = 'e';
        d.style.background = '#ccc';
        li.append(d, 'Open spot');
      }
      r.append(li);
    }
    $('bStart').disabled = !h;
    $('bStart').textContent = h ? 'Start Shift' : 'Waiting for host';
  }
  if (on && v.ph === 'over' && v.res) {
    const q = v.res,
      b = $('over').querySelector('.big3');
    b.textContent = '';
    for (const [n, t] of [
      [q.round, 'Round Reached'],
      ['$' + q.money, 'Team Money'],
      [q.served, 'Customers Served'],
      [q.best, 'Best Combo'],
    ]) {
      const d = document.createElement('div'),
        e = document.createElement('b');
      e.textContent = n;
      d.append(e, t);
      b.append(d);
    }
    const r = $('res');
    r.textContent = '';
    for (const p of q.list) {
      const d = document.createElement('div');
      d.style.borderColor = p.color;
      const a = document.createElement('b'),
        t = document.createElement('em'),
        c = document.createElement('strong');
      c.textContent = '$' + p.st.money + (q.money ? ` (${Math.round((p.st.money / q.money) * 100)}%)` : '');
      a.textContent = p.name;
      t.textContent = p.title;
      d.append(
        a,
        c,
        t,
        `${p.st.serve} served \u00B7 ${p.st.cook} grilled \u00B7 ${p.st.fry} fried \u00B7 ${p.st.burn} burned`,
      );
      r.append(d);
    }
    $('bAgain').classList.toggle('hide', !h);
    $('oWait').classList.toggle('hide', h);
  }
}
function help(on) {
  G.help = on;
  $('help').classList.toggle('hide', !on);
  clr();
}
function save() {
  try {
    localStorage.bd = JSON.stringify({ n: $('nick').value, c: G.color });
  } catch (e) {}
}
(function () {
  let s = {};
  try {
    s = JSON.parse(localStorage.bd || '{}');
  } catch (e) {}
  G.color = COLORS.includes(s.c) ? s.c : COLORS[(Math.random() * COLORS.length) | 0];
  $('nick').value = cleanName(s.n || 'Chef ' + ((10 + Math.random() * 89) | 0));
  COLORS.forEach((c, i) => {
    const b = document.createElement('button');
    b.style.background = c;
    b.setAttribute('aria-label', 'Hat color ' + (i + 1));
    b.classList.toggle('on', c === G.color);
    b.onclick = () => {
      G.color = c;
      [...$('cols').children].forEach((q) => q.classList.toggle('on', q === b));
    };
    $('cols').append(b);
  });
})();
/* Sound panel. The game keeps running while it is open. */
function soundPanel(on) {
  $('sound').classList.toggle('hide', !on);
  $('bSnd').setAttribute('aria-expanded', on);
  if (!on && $('sound').contains(document.activeElement)) document.activeElement.blur();
}
(function () {
  let s = {};
  try {
    s = JSON.parse(localStorage.bdSound || '{}') || {};
  } catch (e) {}
  for (const r of $('sound').querySelectorAll('input')) {
    const k = r.dataset.vol,
      show = () => {
        r.style.setProperty('--v', r.value + '%');
        r.nextElementSibling.textContent = r.value;
      };
    if (Number.isFinite(s[k])) Snd.vol[k] = clamp(s[k], 0, 100);
    r.value = Snd.vol[k];
    show();
    r.oninput = () => {
      Snd.vol[k] = +r.value;
      if (k === 'master') Snd.mute = false;
      Snd.applyVolume();
      show();
    };
    // let go: remember it and play a sample
    r.onchange = () => {
      try {
        localStorage.bdSound = JSON.stringify(Snd.vol);
      } catch (e) {}
      if (k === 'fx' || k === 'master') Snd.play(['cooked']);
      if (k === 'cook') Snd.play(['sear']);
    };
    // give the keyboard back to the game after a drag
    r.onpointerup = r.onpointercancel = () => r.blur();
  }
  Snd.applyVolume();
  $('sound').onkeydown = (e) => {
    if (e.key === 'Escape') soundPanel(false);
  };
  addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#sound, #bSnd')) soundPanel(false);
  });
})();
$('bHost').onclick = () => hostGame(false);
$('bSolo').onclick = () => hostGame(true);
$('bJoin').onclick = joinGame;
$('code').onkeydown = (e) => {
  if (e.key === 'Enter') joinGame();
};
$('bStart').onclick = $('bAgain').onclick = () => {
  if (G.mode === 'host') G.sim.start();
};
$('bHelp').onclick = () => help(!G.help);
$('bHelpX').onclick = () => help(false);
$('bSnd').onclick = () => soundPanel($('sound').classList.contains('hide'));
$('bMute').onclick = () => Snd.toggle();
$('bCam').onclick = turn;
$('quit').onclick = () => {
  for (const c of Net.conns.values()) if (c.open) c.send({ t: 'bye' });
  send({ t: 'bye' });
  setTimeout(() => leave(''), 120);
};
addEventListener('pagehide', () => {
  for (const c of Net.conns.values()) if (c.open) c.send({ t: 'bye' });
  send({ t: 'bye' });
});
window.BD = { G, Net, Sim, TILES, RECIPES, findTarget };
requestAnimationFrame(frame);
