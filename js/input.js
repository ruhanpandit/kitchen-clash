// Keyboard, mouse and touch controls.
'use strict';

const keys = {},
  inp = { x: 0, z: 0 };
let goal = null; // where the last tap sends you: { x, z, i }, i is a station or -1
const typing = () => /INPUT/.test((document.activeElement || {}).tagName || '');
const held = (action) => BINDS[action].some((code) => code && keys[code]);
function readInput() {
  let x = 0,
    z = 0;
  if (!G.help) {
    if (held('up')) z--;
    if (held('down')) z++;
    if (held('left')) x--;
    if (held('right')) x++;
  }
  const l = Math.hypot(x, z);
  if (l > 1) {
    x /= l;
    z /= l;
  }
  const c = Math.cos(G.yawT),
    s = Math.sin(G.yawT);
  inp.x = Math.round((x * c + z * s) * 100) / 100;
  inp.z = Math.round((z * c - x * s) * 100) / 100;
  if (l)
    goal = null; // the keyboard takes over
  else if (goal && G.b) {
    // slow down over the last steps so you stop on the spot
    const dx = goal.x - G.b.x,
      dz = goal.z - G.b.z,
      k = 1 / Math.max(Math.hypot(dx, dz), 0.4);
    inp.x = Math.round(dx * k * 100) / 100;
    inp.z = Math.round(dz * k * 100) / 100;
  }
}
function doUse() {
  if (!G.b || !G.view || G.view.ph === 'over') return;
  readInput();
  use(findTarget(G.b));
}
function use(t) {
  if (G.mode === 'client') send({ t: 'a', i: t, x: inp.x, z: inp.z, f: Math.round(G.b.f * 1000) / 1000 });
  else {
    const p = G.sim.pl.get(G.my);
    if (p) G.sim.press(p, t);
  }
}
addEventListener('keydown', (e) => {
  if (typing()) return;
  Snd.init();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const action = actionOf(e.code);
  if ((action || /^(Space|Arrow)/.test(e.code)) && G.mode !== 'demo') e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Escape') {
    help(false);
    settingsPanel(false);
  }
  if (action === 'mute') return Snd.toggle();
  if (action === 'camera') return turn();
  if (G.mode === 'demo' || G.help) return;
  keys[e.code] = 1;
  if (action === 'use') doUse();
});
addEventListener('keyup', (e) => {
  keys[e.code] = 0;
});
const clr = () => {
  for (const k in keys) keys[k] = 0;
  goal = null;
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

/* ---- tap or click to walk, and to use stations ---- */
const TALL = { S: 1.9, F: 1.4, E: 1.5, B: 1.25, A: 1.25 }; // how high each station can be tapped, others 0.95
/* What is under a point on the screen: a station, a spot on the floor, or null outside the kitchen. */
function pick(sx, sy) {
  const o = cam.position,
    d = new THREE.Vector3((sx / VW) * 2 - 1, 1 - (sy / VH) * 2, 0.5).unproject(cam).sub(o);
  const ex = W / 2 - 1 - R,
    ez = H / 2 - 1 - R; // how far a chef can stand from the middle
  // follow the line of sight down until it meets a counter or the floor
  for (let y = 1.9; y > -0.01; y -= 0.05) {
    const k = (y - o.y) / d.y,
      x = o.x + d.x * k,
      z = o.z + d.z * k;
    const T = TILES.find((q) => Math.abs(x - q.x) <= 0.5 && Math.abs(z - q.z) <= 0.5);
    if (T && y <= (TALL[T.k] || 0.95))
      return { x: clamp(T.x, -ex, ex), z: clamp(T.z, -ez, ez), i: '#cE'.includes(T.k) ? -1 : T.i };
    if (y < 0.05 && Math.abs(x) < W / 2 && Math.abs(z) < H / 2)
      return { x: clamp(x, -ex, ex), z: clamp(z, -ez, ez), i: -1 };
  }
  return null;
}
$('c').addEventListener('pointerdown', (e) => {
  if (e.button || G.mode === 'demo' || G.help || settingsOpen() || !G.b || !G.view || G.view.ph === 'over')
    return;
  goal = pick(e.clientX, e.clientY) || goal;
});
/* Runs every tick: use the tapped station once it is in reach, or stop at the tapped spot. */
function walkToTap() {
  if (!goal || !G.b) return;
  if (G.mode === 'demo' || !G.view || G.view.ph === 'over') return void (goal = null);
  const { x, z, i } = goal,
    T = TILES[i];
  if (T && boxDist(T, G.b.x, G.b.z) <= 0.5) {
    goal = null;
    G.b.f = Math.atan2(T.x - G.b.x, T.z - G.b.z);
    readInput();
    use(i);
  } else if (!T && Math.hypot(x - G.b.x, z - G.b.z) < 0.05) goal = null;
}
const touchMode = (on) => document.body.classList.toggle('touch', on);
touchMode(matchMedia('(pointer:coarse)').matches);
addEventListener('pointerdown', (e) => touchMode(e.pointerType === 'touch'));
