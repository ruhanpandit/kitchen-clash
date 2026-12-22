// Chef and customer models.
'use strict';

function chefM(color, cust) {
  const g = new THREE.Group(),
    b = new THREE.Group();
  g.add(b);
  const skin = cust ? color : '#ffd9b3',
    coat = cust ? ['#ff8a80', '#80c8ff', '#ffd36b', '#a6e08a', '#d5a5ff'][cust % 5] : '#ffffff';
  add(
    b,
    geo('body', () => new THREE.CapsuleGeometry(0.31, 0.42, 8, 22)),
    coat,
    0,
    0.6,
  );
  add(
    b,
    geo('head', () => {
      const s = new THREE.SphereGeometry(0.325, 24, 14, 0, 6.2832, 0, 1.72);
      return s;
    }),
    skin,
    0,
    0.81,
  );
  for (const s of [-1, 1]) {
    add(b, sph(0.045), '#1d1420', s * 0.115, 0.87, 0.297, [0.9, 1.35, 0.5]);
    add(b, sph(0.014), '#ffffff', s * 0.115 + 0.014, 0.895, 0.322);
    add(b, sph(0.04), '#ff9d8a', s * 0.2, 0.785, 0.245, [1, 0.7, 0.4]).castShadow = false;
  }
  const sm = add(b, tor(0.05, 0.011, 3.14), '#1d1420', 0, 0.8, 0.315);
  sm.rotation.z = 3.14;
  if (!cust) {
    const n = add(b, tor(0.3, 0.05), color, 0, 0.7);
    n.rotation.x = 1.57;
    const kn = add(b, sph(0.07), color, 0, 0.67, 0.33);
    for (const y of [0.45, 0.56]) for (const s of [-1, 1]) add(b, sph(0.022), '#2a2233', s * 0.075, y, 0.3);
    add(
      b,
      geo('apr', () => new THREE.CylinderGeometry(0.335, 0.33, 0.27, 22, 1, true, -1.1, 2.2)),
      mat('#2b2735', { side: 2 }),
      0,
      0.35,
    );
    add(b, cyl(0.265, 0.255, 0.17), color, 0, 1.15);
    add(b, sph(0.21), color, 0, 1.31, 0, [1.05, 0.78, 1.05]);
    for (let i = 0; i < 5; i++)
      add(b, sph(0.15), color, Math.cos(i * 1.257) * 0.185, 1.3, Math.sin(i * 1.257) * 0.185);
    add(b, cyl(0.272, 0.272, 0.05), '#ffffff', 0, 1.09);
  } else if (cust % 3 === 0) {
    add(
      b,
      geo('hr', () => new THREE.SphereGeometry(0.34, 18, 10, 0, 6.3, 0, 1.2)),
      ['#5b3420', '#222', '#c9622a'][cust % 3],
      0,
      0.86,
      -0.03,
    );
  } else if (cust % 3 === 1) {
    add(b, cyl(0.3, 0.32, 0.14), '#2e5fd0', 0, 1.09);
    add(b, rbox(0.36, 0.03, 0.24, 0.1, 0.01), '#2e5fd0', 0, 1.03, 0.32);
  }
  const hands = [-1, 1].map((s) => add(b, sph(0.085), skin, s * 0.36, 0.52, 0.08)),
    feet = [-1, 1].map((s) => add(g, sph(0.12), '#2b2735', s * 0.14, 0.06, 0.02, [1, 0.62, 1.35]));
  const h = new THREE.Group();
  b.add(h);
  h.position.set(0, 0.56, 0.56);
  return { g, b, h, hands, feet, s: '', ph: 0 };
}
/* The Big Boss: a customer in a dark suit, red tie and sunglasses. */
function bossM() {
  const c = chefM('#f3c39b', 2),
    b = c.b;
  b.children[0].material = mat('#23262f'); // suit
  add(b, sph(0.2), '#ffffff', 0, 0.6, 0.15, [0.62, 0.9, 0.95]); // shirt
  add(b, rbox(0.07, 0.24, 0.03, 0.02, 0.01), '#d3212f', 0, 0.4, 0.33); // tie
  add(b, sph(0.04), '#d3212f', 0, 0.655, 0.32);
  for (const s of [-1, 1]) {
    const lapel = add(b, rbox(0.1, 0.27, 0.03, 0.02, 0.01), '#343947', s * 0.125, 0.4, 0.292);
    lapel.rotation.set(0, s * 0.42, s * 0.3);
    add(b, rbox(0.17, 0.1, 0.04, 0.03, 0.015), '#101116', s * 0.105, 0.83, 0.31).rotation.y = s * 0.2;
  }
  add(b, rbox(0.08, 0.025, 0.03, 0.01, 0.01), '#101116', 0, 0.885, 0.335);
  add(
    b,
    geo('bosshair', () => new THREE.SphereGeometry(0.34, 18, 10, 0, 6.3, 0, 1.05)),
    '#2a1d18',
    0,
    0.86,
    -0.035,
  );
  c.big = 1.6;
  c.g.scale.set(1.8, c.big, 1.75);
  return c;
}
