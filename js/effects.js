// Particles (smoke, fire, cash) and the end-of-shift podium.
'use strict';

const pTex = tex(64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  r.addColorStop(0, '#fff');
  r.addColorStop(0.45, 'rgba(255,255,255,.75)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
});
const bTex = tex(64, 36, (g) => {
  g.fillStyle = '#2fae5e';
  g.fillRect(0, 0, 64, 36);
  g.strokeStyle = '#d9ffe2';
  g.lineWidth = 3;
  g.strokeRect(4, 4, 56, 28);
  g.fillStyle = '#d9ffe2';
  g.font = 'bold 24px sans-serif';
  g.textAlign = 'center';
  g.fillText('$', 32, 27);
});
const parts = [],
  MAXP = 230;
function part(x, y, z, o) {
  let p = parts.find((p) => p.t <= 0);
  if (!p) {
    if (parts.length >= MAXP) return;
    p = {
      s: new THREE.Sprite(new THREE.SpriteMaterial({ map: pTex, transparent: true, depthWrite: false })),
    };
    parts.push(p);
    scene.add(p.s);
  }
  const r = (a) => (Math.random() - 0.5) * a;
  Object.assign(
    p,
    {
      vx: r(1),
      vy: 1,
      vz: r(1),
      g: 0,
      l: 0.7,
      a: 0.7,
      s0: 0.15,
      s1: 0.3,
      rot: 0,
      c: '#fff',
      bill: 0,
      add: 0,
    },
    o,
  );
  p.t = p.l;
  p.s.position.set(x, y, z);
  const m = p.s.material;
  m.map = p.bill ? bTex : pTex;
  m.color.set(p.c);
  m.blending = p.add ? THREE.AdditiveBlending : THREE.NormalBlending;
  m.needsUpdate = true;
  p.s.visible = true;
}
function partsStep(dt) {
  for (const p of parts) {
    if (p.t <= 0) continue;
    p.t -= dt;
    if (p.t <= 0) {
      p.s.visible = false;
      continue;
    }
    p.vy -= p.g * dt;
    const q = p.s.position;
    q.x += p.vx * dt;
    q.y += p.vy * dt;
    q.z += p.vz * dt;
    const k = 1 - p.t / p.l,
      s = p.s0 + (p.s1 - p.s0) * k;
    p.s.scale.set(s, p.bill ? s * 0.56 : s, 1);
    p.s.material.opacity = p.a * (1 - k * k);
    p.s.material.rotation += p.rot * dt;
  }
}
const J = (a) => (Math.random() - 0.5) * a;
const fxFire = (x, y, z) => {
  part(x + J(0.5), y, z + J(0.5), {
    c: Math.random() < 0.5 ? '#ff7a1a' : '#ffc52e',
    add: 1,
    vx: J(0.3),
    vz: J(0.3),
    vy: 1.4 + Math.random(),
    s0: 0.5,
    s1: 0.08,
    l: 0.55,
    a: 0.95,
  });
  if (Math.random() < 0.3) part(x, y + 0.6, z, { c: '#3b3540', vy: 1.5, s0: 0.25, s1: 0.9, l: 1.1, a: 0.5 });
};
const burst = (x, y, z, c, n = 10, sp = 3) => {
  for (let i = 0; i < n; i++)
    part(x, y, z, {
      c: Array.isArray(c) ? c[i % c.length] : c,
      vx: J(sp),
      vz: J(sp),
      vy: 1 + Math.random() * sp * 0.7,
      g: 7,
      s0: 0.14,
      s1: 0.05,
      l: 0.6,
      a: 1,
    });
};

/* ---- podium ---- */
const POD = new THREE.Group();
POD.position.set(70, 0, 0);
scene.add(POD);
const podC = new THREE.Group();
POD.add(podC);
{
  add(POD, cyl(9, 9, 0.1, 48), '#4b3580', 0, -0.05);
  const a = new THREE.Mesh(new THREE.CircleGeometry(4.4, 48), mat('#ee1d6b'));
  a.rotation.x = -1.5708;
  a.position.y = 0.02;
  a.receiveShadow = true;
  POD.add(a);
  [
    [0, 1.5],
    [-1.75, 1],
    [1.75, 0.7],
    [3.4, 0.35],
  ].forEach(([x, h], i) => {
    add(POD, rbox(1.6, h, 1.5, 0.08, 0.04), ['#ffc72e', '#dfe5ee', '#e29a5a', '#8fc4de'][i], x, 0, 0);
    const t = tex(128, 128, (g) => {
      g.font = '900 96px "Arial Rounded MT Bold",sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#fff';
      g.fillText(i + 1, 64, 68);
    });
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.6, 0.6),
      new THREE.MeshBasicMaterial({ map: t, transparent: true }),
    );
    m.position.set(x, h / 2, 0.77);
    m.scale.setScalar(Math.min(1, h * 1.4));
    POD.add(m);
  });
}
let podV = [];
