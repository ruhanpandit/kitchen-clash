// Draws each frame: camera, chefs, customers, order tickets, banners.
'use strict';

const G = {
  mode: 'demo',
  sim: new Sim(),
  view: null,
  my: null,
  b: null,
  seq: 0,
  hist: [],
  yaw: 0,
  yawT: 0,
  shake: 0,
};
const chefs = new Map(),
  custs = new Map(),
  tix = new Map(),
  rings = new Map(),
  world = $('world');
const el = (c, p = world) => {
  const e = document.createElement('div');
  e.className = c;
  p.appendChild(e);
  return e;
};
const V3 = new THREE.Vector3();
let VW = 1,
  VH = 1;
function pin(e, x, y, z, ay = 0.5) {
  V3.set(x, y, z).project(cam);
  e.style.transform = `translate(${(((V3.x + 1) / 2) * VW).toFixed(1)}px,${(((1 - V3.y) / 2) * VH).toFixed(1)}px) translate(-50%,${-ay * 100}%)`;
}
function resize() {
  VW = innerWidth;
  VH = innerHeight;
  renderer.setPixelRatio(pixR);
  renderer.setSize(VW, VH, false);
  cam.aspect = VW / VH;
  cam.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
function camera(dt, over) {
  G.yaw += (G.yawT - G.yaw) * (1 - Math.exp(-6 * dt));
  const t2 = Math.tan((cam.fov * Math.PI) / 360),
    d = Math.max(8.1 / (t2 * cam.aspect) + 2.5, (7.0 / t2) * 0.86 + 1);
  if (over) {
    const dd = Math.max(15, 6 / (t2 * cam.aspect));
    cam.position.set(70 + Math.sin(T0 * 0.25) * 1.5, 4.3, dd);
    cam.lookAt(70.4, -0.55, 0);
    sun.position.set(65, 14, 9);
    sun.target.position.set(70, 0, 0);
    return;
  }
  sun.position.set(-6, 14, 7);
  sun.target.position.set(0, 0, 0);
  const y = G.yaw + (G.mode === 'demo' ? Math.sin(T0 * 0.2) * 0.12 : 0),
    el = 0.92,
    s = G.shake;
  G.shake *= Math.exp(-7 * dt);
  cam.position.set(
    Math.sin(y) * Math.cos(el) * d + J(s),
    Math.sin(el) * d + J(s),
    Math.cos(y) * Math.cos(el) * d - 1.75,
  );
  cam.lookAt(0, 0, -1.75);
}
let T0 = 0;
function setItem(v, g, it) {
  const s = sig(it);
  if (v.s !== s) {
    v.s = s;
    g.clear();
    if (it) g.add(itemM(it));
    v.pop = 1;
  }
}
function ring(id, x, y, z, frac, col, icon, warn) {
  let r = rings.get(id);
  if (!r) {
    r = el('ring');
    r.i = r.appendChild(document.createElement('span'));
    rings.set(id, r);
  }
  r.on = 1;
  r.style.background = `conic-gradient(${col} ${frac * 360}deg,#4b4660 0)`;
  if (r.i.textContent !== icon) r.i.textContent = icon;
  r.classList.toggle('warn', !!warn);
  pin(r, x, y, z, 1);
}
const E0 = [0, null, 0, 0, 0];
function render(v, dt) {
  T0 += dt;
  const over = v.ph === 'over' && G.mode !== 'demo';
  camera(dt, over);
  cam.updateMatrixWorld();
  world.style.visibility = over ? 'hidden' : '';
  const so = { cook: 0, fry: 0, wash: 0, spray: 0, fire: 0, play: v.ph === 'play' };
  const tv = [];
  for (const t of v.tl) tv[t[0]] = t;
  beltT.offset.x = (-T0 * 0.7) % 1;
  for (const r of rings.values()) r.on = 0;
  const busy = {}; // boards in use by a chopping chef
  for (const p of v.pl) {
    if (p.w === 1 || p.w === 2) {
      const b = p.id === G.my && G.b ? G.b : p,
        i = findTarget(b);
      if (i >= 0) busy[i] = p.w;
    }
    if (p.w === 2) so.wash = 1;
    if (p.w === 3) so.spray = 1;
  }
  for (const q of views) {
    const T = q.T,
      [, it, n, p, fire] = tv[T.i] || E0;
    setItem(q, q.g, it);
    if (q.pop) {
      q.pop = Math.max(0, q.pop - dt * 5);
      const s = (T.k === 'F' ? 0.85 : 1) * (1 + Math.sin(q.pop * Math.PI) * 0.22);
      q.g.scale.set(s, s, s);
    }
    if (q.st && q.n !== n) {
      q.n = n;
      q.st.clear();
      for (let i = 0; i < Math.min(n, 7); i++) {
        const m = plateM(T.k !== 'P');
        m.position.set((i % 2) * 0.02, i * 0.05, 0);
        q.st.add(m);
      }
    }
    if (q.kn) {
      const c = busy[T.i] === 1;
      if (c) {
        const a = T0 * 17;
        q.kn.position.set(T.x + Math.sin(T0 * 3) * 0.13, 1.0 + Math.abs(Math.sin(a / 2)) * 0.32, T.z + 0.03);
        q.kn.rotation.set(0, 0, 0);
        if (Math.floor(a / 6.283) !== q.k) {
          q.k = Math.floor(a / 6.283);
          Snd.chop();
          const cc =
            { lettuce: '#7ed348', tomato: '#ea3429', onion: '#d79ce0', potato: '#f4dc8e' }[it && it.k] ||
            '#fff';
          burst(T.x, 1.05, T.z, cc, 4, 2);
        }
        q.g.scale.y = 1 - 0.12 * Math.abs(Math.cos(a / 2));
      } else {
        q.kn.position.set(T.x + 0.33, 0.94, T.z + 0.05);
        q.kn.rotation.set(0, 0.1, 1.5);
      }
    }
    if (T.k === 'G') {
      const on = it && it.c && !fire;
      q.fl.material.opacity = on ? 0.7 + Math.sin(T0 * 30) * 0.2 : 0;
      if (on) {
        so.cook++;
        if (Math.random() < dt * 14)
          part(T.x + J(0.3), 1.1, T.z + J(0.3), {
            c: '#fff3da',
            vy: 0.9,
            s0: 0.1,
            s1: 0.34,
            l: 0.8,
            a: 0.55,
          });
        if (Math.random() < dt * 10)
          part(T.x + J(0.3), 1.08, T.z + J(0.3), {
            c: '#ffd86b',
            vx: J(1.6),
            vz: J(1.6),
            vy: 1.6,
            g: 7,
            s0: 0.05,
            s1: 0.03,
            l: 0.35,
            a: 1,
          });
        heat(T, it.p);
      }
    }
    if (T.k === 'F' && it && !fire) {
      so.fry++;
      if (Math.random() < dt * 16)
        part(T.x + J(0.5), 1.24, T.z + J(0.45), {
          c: '#ffe08a',
          vx: 0,
          vz: 0,
          vy: 0.35,
          s0: 0.05,
          s1: 0.12,
          l: 0.35,
          a: 0.9,
        });
      heat(T, p);
    }
    if (T.k === 'b' && p > 0) ring(T.i, T.x, 1.65, T.z, p, '#ffb01f', '\u{1F52A}');
    if (T.k === 'K') {
      if (p > 0 || (n && busy[T.i])) ring(T.i, T.x, 1.75, T.z, p, '#35b8ff', '\u{1F4A7}');
      if (busy[T.i] && Math.random() < dt * 22)
        part(T.x + J(0.4), 1, T.z + J(0.4), {
          c: Math.random() < 0.5 ? '#bdeaff' : '#ffffff',
          vx: J(1.4),
          vz: J(1.4),
          vy: 1.5,
          g: 6,
          s0: 0.1,
          s1: 0.07,
          l: 0.5,
          a: 0.9,
        });
    }
    if (fire) {
      so.fire++;
      for (let i = 0; i < 2; i++) if (Math.random() < dt * 26) fxFire(T.x, 1.05, T.z);
      if (fire < 0.97) ring('f' + T.i, T.x, 2, T.z, fire, '#ff5a1f', '\u{1F525}');
    }
  }
  function heat(T, p) {
    if (p < 1) ring(T.i, T.x, 1.85, T.z, p, '#2fc25b', '');
    else if (p < 1.4) ring(T.i, T.x, 1.85, T.z, 1, '#2fc25b', '\u2714');
    else if (p < 2) {
      ring(T.i, T.x, 1.85, T.z, (p - 1.4) / 0.6, '#ef2e2e', '\u2757', 1);
      if (Math.random() < dt * 20 * (p - 1))
        part(T.x + J(0.2), 1.2, T.z + J(0.2), { c: '#5a5360', vy: 1.2, s0: 0.2, s1: 0.7, l: 1.1, a: 0.55 });
    }
  }
  for (const [k, r] of rings)
    if (!r.on) {
      r.remove();
      rings.delete(k);
    }
  // chefs
  const seen = new Set();
  for (const p of v.pl) {
    seen.add(p.id);
    let c = chefs.get(p.id);
    if (c && c.col !== p.color) {
      scene.remove(c.g);
      c.np.remove();
      c = null;
    }
    if (!c) {
      c = chefM(p.color);
      c.col = p.color;
      c.x = p.x;
      c.z = p.z;
      c.f = p.f;
      c.np = el('np');
      c.np.textContent = p.name;
      c.sq = 0;
      scene.add(c.g);
      chefs.set(p.id, c);
    }
    const mine = p.id === G.my,
      s = mine && G.b ? G.b : p;
    if (mine || Math.hypot(s.x - c.x, s.z - c.z) > 2) {
      const k = 1 - Math.exp(-45 * dt);
      if (Math.hypot(s.x - c.x, s.z - c.z) > 2) {
        c.x = s.x;
        c.z = s.z;
      }
      c.x += (s.x - c.x) * k;
      c.z += (s.z - c.z) * k;
    } else {
      const k = 1 - Math.exp(-(G.mode === 'client' ? 14 : 40) * dt),
        ex = G.mode === 'client' ? 0.05 : 0;
      c.x += (p.x + p.vx * ex - c.x) * k;
      c.z += (p.z + p.vz * ex - c.z) * k;
    }
    let df = s.f - c.f;
    df = Math.atan2(Math.sin(df), Math.cos(df));
    c.f += df * (1 - Math.exp(-22 * dt));
    const vx = mine && G.b ? G.b.vx + G.b.kx : p.vx,
      vz = mine && G.b ? G.b.vz + G.b.kz : p.vz,
      sp = Math.hypot(vx, vz);
    c.ph += dt * Math.min(sp, 7) * 3.4;
    const w = Math.min(sp / 4, 1),
      S = Math.sin(c.ph);
    c.g.position.set(c.x, 0, c.z);
    c.g.scale.setScalar(1.16);
    c.g.rotation.y = c.f;
    c.b.position.y = Math.abs(S) * 0.09 * w + Math.sin(T0 * 3 + c.x) * 0.008;
    c.b.rotation.z = S * 0.09 * w;
    c.b.rotation.x = 0.05 * w + (sp > 7 ? 0.28 : 0);
    c.feet[0].position.set(-0.14, 0.06 + Math.max(0, S) * 0.12 * w, 0.02 + Math.cos(c.ph) * 0.17 * w);
    c.feet[1].position.set(0.14, 0.06 + Math.max(0, -S) * 0.12 * w, 0.02 - Math.cos(c.ph) * 0.17 * w);
    if (p.h && p.h.k !== c.hk) {
      c.sq = 1;
    }
    c.hk = p.h && p.h.k;
    c.sq = Math.max(0, c.sq - dt * 5);
    const q = Math.sin(c.sq * Math.PI) * 0.13;
    c.b.scale.set(1 + q * 0.6, 1 - q, 1 + q * 0.6);
    setItem(c, c.h, p.h);
    const hold = !!p.h;
    c.hands.forEach((m, i) => {
      const s = i ? 1 : -1;
      if (hold) m.position.set(s * 0.27, 0.57, 0.42);
      else if (p.w === 1) m.position.set(s * 0.2, 0.58 + (i ? Math.abs(Math.sin(T0 * 8.5)) * 0.22 : 0), 0.42);
      else if (p.w === 2) m.position.set(s * 0.14 + Math.sin(T0 * 14) * 0.07, 0.56, 0.44);
      else m.position.set(s * 0.37, 0.5 + S * s * 0.04 * w, 0.06 - S * s * 0.2 * w);
    });
    if (p.h && p.h.k === 'pan') c.h.rotation.y = Math.PI;
    else c.h.rotation.y = 0;
    if (p.h && p.h.fire) {
      so.fire++;
      if (Math.random() < dt * 30) fxFire(c.x + Math.sin(c.f) * 0.55, 0.75, c.z + Math.cos(c.f) * 0.55);
    }
    if (p.w === 3)
      for (let i = 0; i < 2; i++) {
        const a = c.f + J(0.35);
        part(c.x + Math.sin(c.f) * 0.75, 1, c.z + Math.cos(c.f) * 0.75, {
          c: '#f2fbff',
          vx: Math.sin(a) * 5,
          vz: Math.cos(a) * 5,
          vy: 0.3 + J(0.8),
          s0: 0.16,
          s1: 0.75,
          l: 0.45,
          a: 0.6,
        });
      }
    if (sp > 6.5 && Math.random() < 0.5)
      part(c.x, 0.1, c.z, {
        c: '#ffffff',
        vx: J(0.6),
        vz: J(0.6),
        vy: 0.4,
        s0: 0.2,
        s1: 0.4,
        l: 0.4,
        a: 0.6,
      });
    pin(c.np, c.x, 2.02, c.z, 0.5);
    if (mine) {
      me0.position.set(c.x, 0.03, c.z);
      me0.scale.setScalar(1 + Math.sin(T0 * 5) * 0.04);
    }
  }
  for (const [i, c] of chefs)
    if (!seen.has(i)) {
      scene.remove(c.g);
      c.np.remove();
      chefs.delete(i);
    }
  // local target + hint
  const mp = v.pl.find((p) => p.id === G.my);
  me0.visible = !!mp;
  hl.visible = false;
  let ht = '';
  if (mp && G.b && !over) {
    const i = findTarget(G.b);
    if (i >= 0) {
      const T = TILES[i];
      ht = hint(T, tv[i] || E0, mp.h);
      hl.visible = true;
      hl.position.x = T.x;
      hl.position.z = T.z;
      hl.m.color.set(ht ? '#fff27a' : '#ffffff');
      hl.m.opacity = ht ? 0.75 + Math.sin(T0 * 8) * 0.25 : 0.35;
      if (ht) pin(hintE, T.x, 0.95, T.z + 0.75, 0);
    }
  }
  hintE.style.display = ht ? '' : 'none';
  if (ht && hintE.t !== ht) {
    hintE.t = ht;
    hintE.lastChild.textContent = ht;
  }
  customers(v, dt);
  hud(v);
  podium(v, over, dt);
  if (views.bell.p > 0) {
    views.bell.p -= dt * 2.5;
    views.bell.rotation.z = Math.sin(T0 * 50) * 0.2 * Math.max(0, views.bell.p);
  }
  partsStep(dt);
  Snd.update(so);
  renderer.render(scene, cam);
}
const hintE = el('hint');
{
  const b = document.createElement('b');
  b.textContent = 'E';
  hintE.append(b, document.createTextNode(''));
}
const NM = {
  bun: 'bun',
  patty: 'raw patty',
  patty_c: 'patty',
  patty_b: 'burnt patty',
  cheese: 'cheese',
  lettuce: 'lettuce',
  tomato: 'tomato',
  onion: 'onion',
  potato: 'potato',
  lettuce_c: 'chopped lettuce',
  tomato_c: 'sliced tomato',
  onion_c: 'sliced onion',
  potato_c: 'cut potato',
  fries: 'fries',
  fries_b: 'burnt fries',
  plate: 'plate',
  pan: 'pan',
  ext: 'extinguisher',
  dirty: 'dirty plates',
};
function hint(T, [, it, n, p, fire], h) {
  const k = T.k,
    c = CRATE[k];
  if (fire)
    return h && h.k === 'ext' ? 'Hold to spray' : it && it.k === 'pan' && !h ? 'Grab burning pan' : '';
  if (h && h.k === 'ext') return (k === 'c' || k === 'E') && !it ? 'Put down' : '';
  if (c)
    return !h
      ? 'Take ' + NM[c]
      : h.k === 'plate' && canAdd(h.c, c)
        ? 'Add ' + NM[c]
        : h.k === 'pan' && !h.c && c === 'patty'
          ? 'Add patty'
          : h.k === c
            ? 'Put back'
            : '';
  const mv = (pl, s) => (s.k === 'pan' ? s.c === 'patty_c' && canAdd(pl.c, s.c) : canAdd(pl.c, s.k));
  switch (k) {
    case 'T':
      return h && (h.k === 'plate' ? h.c.length : h.k === 'pan' ? h.c || h.fire : h.k !== 'dirty')
        ? 'Throw away'
        : '';
    case 'D':
      return n && (!h || h.k === 'dirty') ? 'Take dirty plates' : '';
    case 'K':
      return h && h.k === 'dirty' ? 'Drop in sink' : !h && n ? 'Hold to wash' : '';
    case 'P':
      return !h && n
        ? 'Take plate'
        : h && h.k === 'plate' && !h.c.length
          ? 'Put back'
          : h && n && canAdd([], h.k)
            ? 'Plate it'
            : '';
    case 'V':
      return h && h.k === 'plate' && h.c.length ? 'Serve!' : '';
    case 'G':
      return !it
        ? h && h.k === 'pan'
          ? 'Put pan down'
          : ''
        : !h
          ? it.c
            ? 'Pick up pan'
            : ''
          : h.k === 'patty' && !it.c
            ? 'Cook patty'
            : h.k === 'plate' && mv(h, it)
              ? 'Plate patty'
              : '';
    case 'F':
      return !it
        ? h && h.k === 'potato_c'
          ? 'Fry'
          : ''
        : it.k === 'potato_c'
          ? ''
          : !h
            ? 'Take ' + NM[it.k]
            : h.k === 'plate' && mv(h, it)
              ? 'Plate fries'
              : '';
    case 'b':
      return !it
        ? h && (CHOP[h.k] || (/_c$/.test(h.k) && h.k !== 'patty_c'))
          ? 'Put on board'
          : ''
        : CHOP[it.k]
          ? h
            ? ''
            : 'Hold to chop'
          : !h
            ? 'Take ' + NM[it.k]
            : h.k === 'plate' && mv(h, it)
              ? 'Add ' + NM[it.k]
              : '';
    default:
      return !it
        ? h
          ? 'Put down'
          : ''
        : !h
          ? 'Take ' + NM[it.k]
          : (it.k === 'plate' && mv(it, h)) || (h.k === 'plate' && mv(h, it))
            ? 'Add to plate'
            : it.k === 'pan' && !it.c && h.k === 'patty'
              ? 'Put in pan'
              : '';
  }
}
function customers(v, dt) {
  const L = v.od,
    ids = new Set(L.map((o) => o[0]));
  L.forEach((o, i) => {
    let c = custs.get(o[0]);
    if (!c) {
      c = chefM(
        ['#ffd9b3', '#c98f5f', '#8a5a3a', '#f3c39b', '#b7e08c', '#e6a6d8'][(o[0] * 7) % 6],
        ((o[0] * 3) % 11) + 1,
      );
      c.g.position.set(o[0] % 2 ? -9 : 9, 0, -5.1);
      c.e = el('mood');
      c.m = document.createTextNode('');
      c.d = document.createElement('small');
      c.e.append(c.m, c.d);
      scene.add(c.g);
      custs.set(o[0], c);
    }
    c.tx = (i - (L.length - 1) / 2) * Math.min(1.5, 8 / L.length);
    c.tz = -4.65;
    const f = o[2] / o[3],
      m = f > 0.55 ? '\u{1F60A}' : f > 0.25 ? '\u{1F610}' : '\u{1F621}';
    if (c.m.data !== m) c.m.data = m;
    c.d.textContent = '$' + RECIPES[o[1]][3];
    c.f = f;
  });
  for (const [i, c] of custs) {
    const g = c.g.position;
    if (!ids.has(i)) {
      if (!c.out) {
        c.out = 1;
        c.t = 0;
        c.m.data = c.good ? '\u{1F60D}' : '\u{1F624}';
        c.d.textContent = '';
      }
      c.t += dt;
      if (c.t > 0.7) {
        c.tx = g.x < 0 ? -11 : 11;
        c.tz = -5.6;
      }
      if (Math.abs(g.x) > 10.4 || c.t > 8) {
        scene.remove(c.g);
        c.e.remove();
        custs.delete(i);
        continue;
      }
    }
    const dx = c.tx - g.x,
      dz = c.tz - g.z,
      d = Math.hypot(dx, dz),
      mv = Math.min(d, 3.4 * dt);
    if (d > 0.02) {
      g.x += (dx / d) * mv;
      g.z += (dz / d) * mv;
    }
    const w = d > 0.08;
    c.ph += dt * 13 * (w ? 1 : 0);
    const tf = w ? Math.atan2(dx, dz) : 0;
    c.g.rotation.y +=
      Math.atan2(Math.sin(tf - c.g.rotation.y), Math.cos(tf - c.g.rotation.y)) * (1 - Math.exp(-10 * dt));
    c.b.position.y = w
      ? Math.abs(Math.sin(c.ph)) * 0.1
      : c.good && c.out
        ? Math.abs(Math.sin(T0 * 12)) * 0.3
        : 0;
    c.b.rotation.z = !c.out && c.f < 0.25 ? Math.sin(T0 * 30) * 0.05 : w ? Math.sin(c.ph) * 0.08 : 0;
    pin(c.e, g.x, 1.45, g.z, 1);
  }
}
let hs = '';
function setText(e, t) {
  if (e.textContent !== t) e.textContent = t;
}
function hud(v) {
  $('hud').classList.toggle('hide', G.mode === 'demo' || v.ph === 'lobby' || v.ph === 'over');
  setText($('money'), '$' + v.m);
  setText($('dayl'), 'DAY ' + v.day + (v.ph === 'play' ? ' \u00B7 ' + (v.left + v.od.length) + ' left' : ''));
  setText($('combo'), v.cb > 1 ? v.cb + ' COMBO  x' + v.mu : '');
  [...$('hearts').children].forEach((h, i) => {
    const on = i < 3 - v.s;
    if (h.classList.contains('on') !== on) {
      h.classList.toggle('on', on);
      h.classList.add('pop');
      setTimeout(() => h.classList.remove('pop'), 650);
    }
  });
  const ids = new Set();
  for (const [id, r, t, T] of v.od) {
    ids.add(id);
    let k = tix.get(id);
    if (!k) {
      k = el('tk', $('tix'));
      const q = RECIPES[r];
      const n = el('nm', k);
      n.textContent = q[0];
      const m = new Image();
      m.className = 'main';
      m.src = ICON['r' + r];
      k.append(m);
      const b = el('bar', k);
      k.b = b.appendChild(document.createElement('b'));
      const ic = el('ic', k);
      for (const c of q[1]) {
        const m = new Image();
        m.src = ICON[c];
        m.alt = NM[c];
        ic.append(m);
      }
      tix.set(id, k);
    }
    const f = t / T;
    k.b.style.width = (f * 100).toFixed(1) + '%';
    k.classList.toggle('mid', f <= 0.55 && f > 0.25);
    k.classList.toggle('low', f <= 0.25);
  }
  for (const [id, k] of tix)
    if (!ids.has(id)) {
      tix.delete(id);
      k.style.animation = 'none';
      void k.offsetWidth;
      k.classList.add(k.good ? 'ok' : 'bad');
      setTimeout(() => k.remove(), 320);
    }
}
function podium(v, over, dt) {
  if (!over) {
    if (podV.length) {
      podC.clear();
      podV = [];
    }
    return;
  }
  if (!podV.length && v.res)
    v.res.list.slice(0, 4).forEach((p, i) => {
      const c = chefM(p.color);
      c.g.position.set([0, -1.75, 1.75, 3.4][i], [1.5, 1, 0.7, 0.35][i], 0);
      podC.add(c.g);
      podV.push(c);
    });
  podV.forEach((c, i) => {
    c.b.position.y = Math.abs(Math.sin(T0 * (5 - i * 0.6) + i)) * (0.3 - i * 0.06);
    c.hands.forEach((h, k) =>
      h.position.set((k ? 1 : -1) * 0.4, i < 2 ? 0.95 + Math.sin(T0 * 9 + k) * 0.08 : 0.5, 0.1),
    );
    c.b.rotation.z = Math.sin(T0 * 4 + i) * 0.08;
  });
  if (Math.random() < dt * 22)
    part(70 + J(10), 6, J(4), {
      c: COLORS[(Math.random() * 8) | 0],
      vx: J(1),
      vz: J(1),
      vy: -1,
      g: 0.7,
      s0: 0.2,
      s1: 0.16,
      l: 3,
      a: 1,
    });
}
function banner(a, b) {
  const e = $('ban');
  e.querySelector('.a').textContent = a;
  e.querySelector('.b').textContent = b;
  e.classList.remove('hide', 'go');
  void e.offsetWidth;
  e.classList.add('go');
}
$('ban').addEventListener('animationend', () => $('ban').classList.add('hide'));
function rib(t, bad) {
  const r = el('rib' + (bad ? ' bad' : ''), $('ribs')),
    m = new Image();
  m.src = ICON.logo;
  r.append(m);
  const d = document.createElement('div');
  d.textContent = t;
  r.append(d);
  r.onanimationend = () => r.remove();
}
function cash(x, z, t, col) {
  const e = el('');
  const c = el('cash', e);
  c.textContent = t;
  if (col) c.style.color = col;
  pin(e, x, 1.6, z);
  setTimeout(() => e.remove(), 1500);
}
function events(L) {
  for (const e of L) {
    if (e[0] === 'deny' && e[1] !== G.my) continue;
    if (e[0] === 'dash' && e[1] === G.my) continue;
    Snd.play(e);
    const x = e[1],
      z = e[2];
    switch (e[0]) {
      case 'serve': {
        views.bell.p = 1;
        const c = custs.get(e[4]),
          k = tix.get(e[4]);
        if (c) c.good = 1;
        if (k) k.good = 1;
        for (let i = 0; i < 14; i++)
          part(x, 1.2, z, {
            bill: 1,
            vx: J(4.5),
            vz: J(3),
            vy: 2.5 + Math.random() * 2.5,
            g: 6,
            s0: 0.42,
            s1: 0.36,
            l: 1.1,
            a: 1,
            rot: J(12),
          });
        burst(x, 1.2, z, ['#ffe14d', '#fff', '#ff6fb7'], 12, 4);
        if (e[3]) {
          cash(x, z, '+$' + e[3]);
          rib(e[6] > 1 ? 'ORDER COMPLETE! x' + e[6] : 'ORDER COMPLETE!');
        }
        break;
      }
      case 'wrong':
        rib('NO TICKET FOR THAT!', 1);
        break;
      case 'expire':
        rib('ORDER MISSED!', 1);
        G.shake = 0.25;
        break;
      case 'burn':
        G.shake = 0.18;
        burst(x, 1.2, z, ['#ff7a1a', '#ffc52e', '#333'], 16, 4);
        break;
      case 'hazard':
        rib('GREASE FIRE!', 1);
        break;
      case 'spread':
        rib('FIRE IS SPREADING!', 1);
        break;
      case 'bump':
        burst(x, 0.8, z, ['#fff', '#ffe14d'], 8, 3.5);
        break;
      case 'splash':
      case 'washed':
        burst(x, 1, z, ['#8fdcff', '#fff'], 12, 3);
        break;
      case 'done':
        burst(x, 1.1, z, '#ffe14d', 8, 3);
        break;
      case 'cooked':
        burst(x, 1.2, z, '#8dff9c', 8, 2.5);
        break;
      case 'out':
        burst(x, 1.2, z, '#e8f6ff', 12, 3);
        break;
      case 'trash':
        burst(x, 1.1, z, '#8a7f74', 6, 2);
        break;
      case 'day':
        banner('GET READY', 'DAY ' + e[1]);
        break;
      case 'clear':
        banner('DAY ' + e[1] + ' DONE!', 'BONUS +$' + e[2]);
        break;
    }
  }
}
