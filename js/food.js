// 3D models for food, plus the ticket icons made from them.
'use strict';

const leafG = () =>
  geo('leaf', () => {
    const g = new THREE.CylinderGeometry(0.285, 0.27, 0.03, 40, 3);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        r = Math.hypot(x, z);
      if (r > 0.1) {
        const a = Math.atan2(z, x);
        p.setY(i, p.getY(i) + Math.sin(a * 9) * 0.03);
        const k = 1 + Math.sin(a * 13) * 0.06;
        p.setX(i, x * k);
        p.setZ(i, z * k);
      }
    }
    g.computeVertexNormals();
    return g;
  });
const LAY = {
  // stacked layers: height and builder
  patty: [0.085, (g, y) => add(g, rbox(0.47, 0.085, 0.47, 0.2, 0.03), '#e8788a', 0, y)],
  patty_c: [
    0.085,
    (g, y) => {
      add(g, rbox(0.48, 0.085, 0.48, 0.2, 0.035), mat('#7b3f1d', { roughness: 0.8 }), 0, y);
      for (const x of [-0.12, 0, 0.12]) add(g, rbox(0.03, 0.012, 0.36, 0.01, 0.005), '#4a2410', x, y + 0.08);
    },
  ],
  patty_b: [
    0.08,
    (g, y) => add(g, rbox(0.45, 0.08, 0.45, 0.2, 0.03), mat('#1c1817', { roughness: 1 }), 0, y),
  ],
  cheese: [
    0.028,
    (g, y) => {
      const m = add(g, rbox(0.44, 0.028, 0.44, 0.03, 0.01), '#ffc21f', 0, y);
      m.rotation.y = 0.78;
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708,
          t = add(
            g,
            rbox(0.12, 0.1, 0.025, 0.02, 0.008),
            '#ffc21f',
            Math.sin(a) * 0.262,
            y - 0.075,
            Math.cos(a) * 0.262,
          );
        t.rotation.y = a;
      }
    },
  ],
  lettuce_c: [
    0.045,
    (g, y) => {
      add(g, leafG(), '#6fcf3a', 0, y + 0.03);
      const b = add(g, leafG(), '#4fb02c', 0, y + 0.012);
      b.rotation.y = 0.5;
    },
  ],
};
function bunTop(g, y) {
  add(
    g,
    geo('bt', () => {
      const s = new THREE.SphereGeometry(0.265, 26, 12, 0, 6.2832, 0, 1.5708);
      s.scale(1, 0.78, 1);
      return s;
    }),
    '#eda33f',
    0,
    y,
  );
  add(g, cyl(0.265, 0.25, 0.025), '#f7cf86', 0, y);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      r = 0.045 + i * 0.0135,
      s = add(
        g,
        geo('se', () => {
          const q = new THREE.SphereGeometry(0.016, 6, 5);
          q.scale(1, 0.6, 1.6);
          return q;
        }),
        '#fff1c9',
        Math.cos(a) * r,
        y + 0.207 * Math.sqrt(1 - (r / 0.265) ** 2) + 0.004,
        Math.sin(a) * r,
      );
    s.rotation.y = a;
    s.castShadow = false;
  }
}
function bunBot(g, y) {
  add(
    g,
    geo('bb', () => new THREE.CylinderGeometry(0.262, 0.225, 0.085, 26)),
    '#e79a38',
    0,
    y + 0.043,
  );
  add(g, cyl(0.255, 0.255, 0.01), '#fbdc9c', 0, y + 0.088);
}
function friesM(g, x, y, z, s = 1, burnt) {
  const f = new THREE.Group();
  f.position.set(x, y, z);
  f.scale.setScalar(s);
  g.add(f);
  const b = add(
    f,
    geo('fbx', () => {
      const q = new THREE.CylinderGeometry(0.19, 0.13, 0.24, 4);
      q.rotateY(0.785);
      q.scale(1, 1, 0.6);
      return q;
    }),
    '#e2202e',
    0,
    0.12,
  );
  add(f, rbox(0.1, 0.1, 0.012, 0.03, 0.004), '#ffd02e', 0, 0.08, 0.103).rotation.x = 0.12;
  for (let i = 0; i < 15; i++) {
    const m = add(
      f,
      rbox(0.032, 0.24, 0.032, 0.005, 0.005),
      burnt ? '#201a16' : i % 3 ? '#ffcf3f' : '#f6b52a',
      -0.13 + (i % 6) * 0.052,
      0.13 + ((i * 7) % 5) * 0.018,
      -0.05 + ((i / 6) | 0) * 0.045,
    );
    m.rotation.z = (((i * 5) % 7) - 3) * -0.05;
    m.rotation.x = (((i * 3) % 5) - 2) * 0.05;
  }
}
function burger(c) {
  const g = new THREE.Group();
  bunBot(g, 0);
  let y = 0.09;
  for (const k of c) {
    LAY[k][1](g, y);
    y += LAY[k][0];
  }
  bunTop(g, y + 0.012);
  return g;
}
function sodaM(g) {
  add(g, cyl(0.15, 0.11, 0.36, 20), '#ffffff', 0, 0.18);
  add(g, cyl(0.146, 0.125, 0.16, 20), '#e3242b', 0, 0.19).scale.set(1.03, 1, 1.03);
  add(g, cyl(0.165, 0.165, 0.035, 20), '#ffffff', 0, 0.37);
  add(g, cyl(0.016, 0.016, 0.24, 8), '#e3242b', 0.03, 0.48).rotation.z = -0.15;
}
function saladM(g) {
  add(g, cyl(0.3, 0.17, 0.17, 28), mat('#ffffff', { roughness: 0.3 }), 0, 0.085);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      q = 0.05 + (i % 3) * 0.055,
      m = add(
        g,
        leafG(),
        ['#6fcf3a', '#4fb02c', '#8bdc55'][i % 3],
        Math.cos(a) * q,
        0.19 + (i % 4) * 0.02,
        Math.sin(a) * q,
        0.62,
      );
    m.rotation.set(Math.sin(a) * 0.55, a, -Math.cos(a) * 0.55);
  }
  for (const [x, z] of [
    [0.12, 0.09],
    [-0.13, 0.05],
    [0.02, -0.12],
  ])
    add(g, sph(0.062), mat('#ea3429', { roughness: 0.3 }), x, 0.285, z);
}
const FOOD = {
  bun: (g) => {
    bunBot(g, 0);
    bunTop(g, 0.1);
  },
  patty: (g) => LAY.patty[1](g, 0),
  patty_c: (g) => LAY.patty_c[1](g, 0),
  patty_b: (g) => LAY.patty_b[1](g, 0),
  burger: (g) => g.add(burger(['patty_c'])),
  salad: saladM,
  soda: sodaM,
  fries: (g) => friesM(g, 0, 0, 0, 1.15),
  fries_b: (g) => friesM(g, 0, 0, 0, 1.15, 1),
  ext: (g) => {
    add(g, cyl(0.13, 0.13, 0.4), mat('#e3242b', { roughness: 0.3 }), 0, 0.2);
    add(g, sph(0.13), mat('#e3242b', { roughness: 0.3 }), 0, 0.4);
    add(g, cyl(0.04, 0.05, 0.1), mat('#333333', steel), 0, 0.55);
    add(g, rbox(0.07, 0.035, 0.24, 0.02, 0.01), '#222222', 0, 0.59, 0.05);
    add(g, cyl(0.131, 0.131, 0.1), '#fff4dd', 0, 0.22);
    const h = add(g, tor(0.12, 0.02, 2.6), '#222222', 0.0, 0.47, 0.14);
    h.rotation.y = 1.57;
  },
};
function itemM(it) {
  const g = new THREE.Group();
  if (FOOD[it.k]) FOOD[it.k](g); // 'frying' has no model until it is done
  return g;
}
const sig = (it) => (it ? it.k : '');

/* ---- icons rendered from the real models ---- */
const ICON = {};
(function () {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(192, 192);
  const s = new THREE.Scene();
  lights(s);
  const c = new THREE.PerspectiveCamera(22, 1, 0.1, 20);
  const shot = (k, g, pad = 1.08) => {
    const h = new THREE.Group();
    h.add(g);
    s.add(h);
    h.rotation.y = 0.35;
    h.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(h),
      ct = b.getCenter(new THREE.Vector3()),
      sz = (b.getSize(new THREE.Vector3()).length() / 2) * pad;
    c.position.set(ct.x, ct.y + sz * 2.1, ct.z + sz * 4.4);
    c.lookAt(ct);
    r.render(s, c);
    ICON[k] = r.domElement.toDataURL();
    s.remove(h);
  };
  for (const k of ['burger', 'fries', 'salad', 'soda']) shot(k, itemM({ k }), 0.74);
  const L = burger(['patty_c', 'cheese', 'lettuce_c']);
  for (const x of [-0.07, 0.07]) add(L, sph(0.02), '#3a1a10', x, 0.34, 0.225);
  const sm = add(L, tor(0.035, 0.009, 3.14), '#3a1a10', 0, 0.318, 0.243);
  sm.rotation.z = 3.14;
  for (const x of [-0.12, 0.12]) add(L, sph(0.022), '#ff8a7a', x, 0.318, 0.205);
  L.rotation.y = -0.35;
  shot('logo', L, 0.74);
  r.dispose();
  r.forceContextLoss();
})();
document.querySelector('#logo img').src = ICON.logo;
$('ban').querySelector('img').src = ICON.logo;
