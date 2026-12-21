// 3D models for food, plates and pans, plus the ticket icons made from them.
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
  tomato_c: [
    0.045,
    (g, y) => {
      for (const [x, z] of [
        [-0.1, -0.07],
        [0.11, -0.05],
        [0, 0.12],
      ]) {
        add(g, cyl(0.125, 0.125, 0.035), '#e6352b', x, y + 0.02, z);
        add(g, cyl(0.085, 0.085, 0.038), '#ff7a5c', x, y + 0.02, z);
      }
    },
  ],
  onion_c: [
    0.04,
    (g, y) => {
      for (const [x, z, r] of [
        [-0.09, -0.06, 0.12],
        [0.1, -0.04, 0.11],
        [0, 0.1, 0.13],
      ]) {
        for (const q of [1, 0.6]) {
          const m = add(
            g,
            tor(0.12, 0.018),
            q === 1 ? '#b65bc0' : '#f6e4f8',
            x,
            y + 0.022,
            z,
            (r / 0.12) * q,
          );
          m.rotation.x = 1.5708;
        }
      }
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
  const g = new THREE.Group(),
    f = c.includes('fries'),
    b = new THREE.Group(),
    rest = c.filter((k) => k !== 'bun' && k !== 'fries'),
    bun = c.includes('bun');
  g.add(b);
  if (f && (rest.length || bun)) {
    b.position.set(-0.1, 0, 0.03);
    b.scale.setScalar(0.92);
  }
  let y = 0;
  if (bun) {
    bunBot(b, 0);
    y = 0.09;
  }
  for (const k of rest) {
    if (k === 'cheese') y += 0.004;
    LAY[k][1](b, y);
    y += LAY[k][0];
  }
  if (bun) bunTop(b, y + 0.012);
  if (f) rest.length || bun ? friesM(g, 0.24, 0, -0.1, 0.85) : friesM(g, 0, 0, 0, 1.15);
  return g;
}
const FOOD = {
  bun: (g) => {
    bunBot(g, 0);
    bunTop(g, 0.1);
  },
  patty: (g) => LAY.patty[1](g, 0),
  patty_c: (g) => LAY.patty_c[1](g, 0),
  patty_b: (g) => LAY.patty_b[1](g, 0),
  cheese: (g) => {
    for (let i = 0; i < 3; i++)
      add(g, rbox(0.4, 0.035, 0.4, 0.03, 0.012), i % 2 ? '#ffb300' : '#ffc72e', 0, i * 0.037).rotation.y =
        i * 0.16;
  },
  lettuce: (g) => {
    add(g, sph(0.21), '#7ed348', 0, 0.2);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9,
        m = add(
          g,
          leafG(),
          i % 2 ? '#5cbf35' : '#8bdc55',
          Math.cos(a) * 0.1,
          0.18 + ((i * 3) % 4) * 0.035,
          Math.sin(a) * 0.1,
          0.72,
        );
      m.rotation.set(Math.sin(a) * 1.05, a, -Math.cos(a) * 1.05);
    }
  },
  lettuce_c: (g) => {
    LAY.lettuce_c[1](g, 0.0);
    LAY.lettuce_c[1](g, 0.05);
  },
  tomato: (g) => {
    add(g, sph(0.21), mat('#ea3429', { roughness: 0.3 }), 0, 0.19, 0, [1, 0.88, 1]);
    for (let i = 0; i < 5; i++) {
      const m = add(
        g,
        rbox(0.045, 0.014, 0.13, 0.015, 0.004),
        '#3d9b35',
        Math.sin(i * 1.257) * 0.06,
        0.367,
        Math.cos(i * 1.257) * 0.06,
      );
      m.rotation.y = i * 1.257;
    }
  },
  tomato_c: (g) => {
    LAY.tomato_c[1](g, 0);
    LAY.tomato_c[1](g, 0.04);
  },
  onion: (g) => {
    add(g, sph(0.2), mat('#b04fb8', { roughness: 0.35 }), 0, 0.18, 0, [1, 0.92, 1]);
    add(g, cyl(0.012, 0.075, 0.14, 10), '#d7a0d6', 0, 0.41);
  },
  onion_c: (g) => {
    LAY.onion_c[1](g, 0);
    LAY.onion_c[1](g, 0.035);
  },
  potato: (g) => {
    add(g, sph(0.2), mat('#b98247', { roughness: 0.9 }), 0, 0.16, 0, [1.25, 0.82, 0.92]);
    for (const [x, z] of [
      [0.1, 0.1],
      [-0.12, 0.06],
      [0.02, -0.08],
    ])
      add(g, sph(0.018), '#805528', x, 0.305 - Math.abs(x) * 0.12, z);
  },
  potato_c: (g) => {
    for (let i = 0; i < 12; i++) {
      const m = add(
        g,
        rbox(0.045, 0.045, 0.34, 0.008, 0.008),
        i % 2 ? '#fbe9ab' : '#f4dc8e',
        -0.13 + (i % 5) * 0.065,
        ((i / 5) | 0) * 0.045,
        ((i * 3) % 4) * 0.02 - 0.03,
      );
      m.rotation.y = (((i * 5) % 7) - 3) * 0.1;
    }
  },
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
function plateM(d) {
  const g = new THREE.Group();
  add(g, cyl(0.33, 0.22, 0.045, 32), mat(d ? '#cbb893' : '#ffffff', { roughness: 0.3 }), 0, 0.022);
  const r = add(g, tor(0.315, 0.018), d ? '#a58d5e' : '#e84a45', 0, 0.046);
  r.rotation.x = 1.5708;
  if (d)
    for (const [x, z, s] of [
      [0.08, 0.05, 0.09],
      [-0.1, -0.04, 0.07],
      [0.02, -0.13, 0.05],
    ])
      add(g, cyl(1, 1, 0.01, 14), '#7d4a22', x, 0.05, z, [s, 1, s]);
  return g;
}
function itemM(it) {
  const g = new THREE.Group();
  if (it.k === 'plate') {
    g.add(plateM());
    const b = burger(it.c);
    b.position.y = 0.05;
    g.add(b);
  } else if (it.k === 'dirty')
    for (let i = 0; i < Math.min(it.n, 6); i++) {
      const p = plateM(1);
      p.position.set((i % 2) * 0.03, i * 0.05, 0);
      p.rotation.y = i;
      g.add(p);
    }
  else if (it.k === 'pan') {
    const m = mat('#2d2f36', { metalness: 0.3, roughness: 0.45 });
    add(g, cyl(0.33, 0.28, 0.07, 30), m, 0, 0.035);
    add(g, cyl(0.29, 0.29, 0.012, 30), '#4a4d57', 0, 0.071);
    const r = add(g, tor(0.32, 0.022), m, 0, 0.075);
    r.rotation.x = 1.57;
    add(g, rbox(0.075, 0.045, 0.4, 0.03, 0.015), '#8b2a22', 0, 0.045, 0.5);
    if (it.c) {
      const f = new THREE.Group();
      f.position.y = 0.078;
      FOOD[it.c](f);
      g.add(f);
    }
  } else FOOD[it.k](g);
  return g;
}
const sig = (it) => (it ? it.k + (it.n || '') + (Array.isArray(it.c) ? it.c.join() : it.c || '') : '');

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
  for (const k in LIMIT) shot(k, itemM({ k }), 0.74);
  RECIPES.forEach((q, i) => shot('r' + i, burger(q[1]), 0.76));
  const L = burger(['bun', 'patty_c', 'cheese', 'lettuce_c']);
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
