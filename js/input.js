// Keyboard and touch controls.
'use strict';

const keys = {},
  inp = { x: 0, z: 0, e: 0 },
  joy = { x: 0, z: 0, e: 0 };
const typing = () => /INPUT/.test((document.activeElement || {}).tagName || '');
function readInput() {
  let x = 0,
    z = 0;
  if (!G.help) {
    if (keys.KeyW || keys.ArrowUp) z--;
    if (keys.KeyS || keys.ArrowDown) z++;
    if (keys.KeyA || keys.ArrowLeft) x--;
    if (keys.KeyD || keys.ArrowRight) x++;
  }
  x += joy.x;
  z += joy.z;
  const l = Math.hypot(x, z);
  if (l > 1) {
    x /= l;
    z /= l;
  }
  const c = Math.cos(G.yawT),
    s = Math.sin(G.yawT);
  inp.x = Math.round((x * c + z * s) * 100) / 100;
  inp.z = Math.round((z * c - x * s) * 100) / 100;
  inp.e = !G.help && (keys.KeyE || keys.Space || joy.e) ? 1 : 0;
}
function doUse(space) {
  if (!G.b || !G.view || G.view.ph === 'over') return;
  const t = findTarget(G.b);
  const mp = G.view.pl.find((p) => p.id === G.my);
  if (space && t < 0 && !(mp && mp.h && mp.h.k === 'ext')) return doDash();
  readInput();
  if (G.mode === 'client') send({ t: 'a', i: t, x: inp.x, z: inp.z, f: Math.round(G.b.f * 1000) / 1000 });
  else {
    const p = G.sim.pl.get(G.my);
    if (p) G.sim.press(p, t);
  }
}
function doDash() {
  if (!G.b || !G.view || G.view.ph === 'over') return;
  readInput();
  if (G.mode === 'client') {
    if (dash(G.b, inp.x, inp.z)) {
      Snd.play(['dash']);
      send({ t: 'd', x: inp.x, z: inp.z });
    }
  } else {
    const p = G.sim.pl.get(G.my);
    if (p && dash(p, inp.x, inp.z)) {
      Snd.play(['dash']);
      G.sim.ev.push(['dash', p.id]);
    }
  }
}
addEventListener('keydown', (e) => {
  if (typing()) return;
  Snd.init();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^(Space|Arrow)/.test(e.code) && G.mode !== 'demo') e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Escape') help(false);
  if (e.code === 'KeyM') return Snd.toggle();
  if (e.code === 'KeyC') return turn();
  if (G.mode === 'demo' || G.help) return;
  keys[e.code] = 1;
  if (e.code === 'KeyE') doUse();
  else if (e.code === 'Space') doUse(1);
  else if (/^Shift/.test(e.code)) doDash();
});
addEventListener('keyup', (e) => {
  keys[e.code] = 0;
});
const clr = () => {
  for (const k in keys) keys[k] = 0;
  joy.x = joy.z = joy.e = 0;
};
addEventListener('blur', clr);
document.addEventListener('visibilitychange', clr);
addEventListener('pointerdown', () => Snd.init());
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('button');
  if (b) b.blur();
});
function turn() {
  G.yawT = G.yawT ? 0 : Math.PI / 5;
}
if (matchMedia('(pointer:coarse)').matches) {
  G.touch = 1;
  const s = $('stick'),
    n = s.firstChild,
    mv = (e) => {
      const r = s.getBoundingClientRect();
      let x = ((e.clientX - r.left) / r.width) * 2 - 1,
        y = ((e.clientY - r.top) / r.height) * 2 - 1;
      const l = Math.hypot(x, y);
      if (l > 1) {
        x /= l;
        y /= l;
      }
      joy.x = l < 0.2 ? 0 : x;
      joy.z = l < 0.2 ? 0 : y;
      n.style.transform = `translate(${x * 40}px,${y * 40}px)`;
    },
    up = () => {
      joy.x = joy.z = 0;
      n.style.transform = '';
    };
  s.onpointerdown = (e) => {
    s.setPointerCapture(e.pointerId);
    mv(e);
  };
  s.onpointermove = (e) => {
    if (s.hasPointerCapture(e.pointerId)) mv(e);
  };
  s.onpointerup = s.onpointercancel = up;
  $('tA').onpointerdown = (e) => {
    e.preventDefault();
    $('tA').setPointerCapture(e.pointerId);
    joy.e = 1;
    doUse();
  };
  $('tA').onpointerup = $('tA').onpointercancel = () => (joy.e = 0);
  $('tD').onpointerdown = (e) => {
    e.preventDefault();
    doDash();
  };
}
