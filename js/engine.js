// Three.js setup and helpers for building 3D shapes.
'use strict';

const renderer = new THREE.WebGLRenderer({
  canvas: $('c'),
  antialias: true,
  powerPreference: 'high-performance',
});
let pixR = Math.min(devicePixelRatio || 1, 2);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#3a2a66');
const cam = new THREE.PerspectiveCamera(32, 1, 1, 90);
const gc = {},
  mc = {};
const geo = (k, f) => gc[k] || (gc[k] = f());
const mat = (c, o = {}) => {
  const k = c + JSON.stringify(o);
  return mc[k] || (mc[k] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, ...o }));
};
const steel = { metalness: 0.35, roughness: 0.35 };
function add(p, g, m, x = 0, y = 0, z = 0, s) {
  const e = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m);
  e.position.set(x, y, z);
  if (s) Array.isArray(s) ? e.scale.set(...s) : e.scale.setScalar(s);
  e.castShadow = e.receiveShadow = true;
  p.add(e);
  return e;
}
const cyl = (a, b, h, n = 24) => geo('c' + [a, b, h, n], () => new THREE.CylinderGeometry(a, b, h, n));
const sph = (r) => geo('s' + r, () => new THREE.SphereGeometry(r, 20, 14));
const tor = (r, t, a = 6.2832) => geo('t' + [r, t, a], () => new THREE.TorusGeometry(r, t, 8, 26, a));
const rbox = (w, h, d, r = 0.06, b = 0.03) =>
  geo('b' + [w, h, d, r, b], () => {
    b = Math.min(b, h / 2 - 0.001);
    r = Math.max(0.001, Math.min(r, w / 2 - b, d / 2 - b));
    const x = w / 2 - b,
      y = d / 2 - b,
      s = new THREE.Shape();
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y);
    s.quadraticCurveTo(x, -y, x, -y + r);
    s.lineTo(x, y - r);
    s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y);
    s.quadraticCurveTo(-x, y, -x, y - r);
    s.lineTo(-x, -y + r);
    s.quadraticCurveTo(-x, -y, -x + r, -y);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: h - 2 * b,
      bevelEnabled: true,
      bevelSize: b,
      bevelThickness: b,
      bevelSegments: 2,
      curveSegments: 4,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, b, 0);
    return g;
  });
function tex(w, h, f) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/* Merge a static group into one mesh per material so the diner costs few draw calls. */
function bake(gr) {
  gr.updateMatrixWorld(true);
  const by = new Map();
  gr.traverse((o) => {
    if (o.isMesh) {
      const k = o.material.uuid;
      (by.get(k) || by.set(k, []).get(k)).push(o);
    }
  });
  const out = new THREE.Group();
  for (const L of by.values()) {
    const gs = L.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      return g;
    });
    const n = gs.reduce((a, g) => a + g.attributes.position.count, 0),
      B = new THREE.BufferGeometry();
    for (const [k, s] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
    ]) {
      const a = new Float32Array(n * s);
      let i = 0;
      for (const g of gs) {
        a.set(g.attributes[k].array, i);
        i += g.attributes[k].count * s;
      }
      B.setAttribute(k, new THREE.BufferAttribute(a, s));
    }
    const m = new THREE.Mesh(B, L[0].material);
    m.castShadow = L.some((o) => o.castShadow);
    m.receiveShadow = true;
    out.add(m);
  }
  return out;
}
function lights(s, sh) {
  s.add(new THREE.HemisphereLight('#fff6ea', '#b9a6d8', 1.75));
  const d = new THREE.DirectionalLight('#ffe9c8', 2.3);
  d.position.set(-6, 14, 7);
  if (sh) {
    d.castShadow = true;
    d.shadow.mapSize.set(2048, 2048);
    Object.assign(d.shadow.camera, { left: -12, right: 12, top: 11, bottom: -11, near: 1, far: 40 });
    d.shadow.bias = -0.0006;
    d.shadow.normalBias = 0.03;
    d.shadow.radius = 5;
  }
  s.add(d);
  s.add(d.target);
  return d;
}
