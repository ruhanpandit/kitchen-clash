// The restaurant itself: counters, stations, booths, jukebox.
'use strict';

const sun = lights(scene, true);
const RED = '#e9463f',
  WHT = '#fff4ea',
  BLU = '#2f7fc4';
let beltT;
const views = [];
(function () {
  const st = new THREE.Group();
  const chk = tex(256, 256, (g, w) => {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        g.fillStyle = (x + y) % 2 ? '#86bfe0' : '#e9f4ff';
        g.fillRect((x * w) / 4, (y * w) / 4, w / 4, w / 4);
      }
  });
  chk.wrapS = chk.wrapT = THREE.RepeatWrapping;
  chk.repeat.set(20, 14);
  const fl = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 28),
    new THREE.MeshStandardMaterial({ map: chk, roughness: 0.45 }),
  );
  fl.rotation.x = -Math.PI / 2;
  fl.receiveShadow = true;
  scene.add(fl);
  const pad = (x, z, w, d, c = '#8fc4de') => {
    const m = add(st, rbox(w, 0.02, d, 0.02, 0.005), c, x, 0, z);
    m.castShadow = false;
    return m;
  };
  pad(0, 0, 2.8, 1.9);
  pad(-7.1, -2.5, 3.2, 4);
  pad(7.1, 1.5, 3.4, 5);
  // counters
  for (const { x, z } of TILES) {
    add(st, rbox(1, 0.74, 1, 0.01, 0.01), WHT, x, 0, z);
    add(st, rbox(1, 0.12, 1, 0.01, 0.02), RED, x, 0.74, z);
  }
  // cream inner lip and chrome kick strips
  const lip = (x, z, w, d) => {
    add(st, rbox(w, 0.1, d, 0.04, 0.03), '#ffe9e4', x, 0.785, z);
    add(st, rbox(w, 0.05, d * 0.8, 0.01, 0.01), mat('#c9d4dc', steel), x, 0.3, z);
  };
  const IX = W / 2 - 1,
    IZ = H / 2 - 1; // half size of the floor inside the counters
  for (const s of [-1, 1]) {
    lip(0, s * (IZ - 0.04), IX * 2 + 0.1, 0.14);
    lip(s * (IX - 0.04), 0, 0.14, IZ * 2);
  }
  const Y = 0.86,
    tray = (T, c = '#2f78b8') => {
      add(st, rbox(0.84, 0.06, 0.84, 0.12, 0.025), c, T.x, Y, T.z);
      add(st, rbox(0.72, 0.02, 0.72, 0.1, 0.008), '#57a3dc', T.x, Y + 0.052, T.z);
    };
  const loose = (T, k, L) => {
    for (const [x, y, z, s = 1, r = 0] of L) {
      const g = new THREE.Group();
      FOOD[k](g);
      g.position.set(T.x + x, Y + 0.07 + y, T.z + z);
      g.scale.setScalar(s);
      g.rotation.y = r;
      st.add(g);
    }
  };
  for (const T of TILES) {
    const { x, z, k } = T;
    if (BINS[k]) {
      tray(T);
      if (k === 'M')
        loose(T, 'patty', [
          [-0.15, 0, -0.1],
          [0.15, 0, 0.1],
          [-0.02, 0.085, 0.02],
        ]);
      if (k === 'B')
        loose(T, 'bun', [
          [-0.18, 0, -0.17, 0.82],
          [0.18, 0, -0.15, 0.82],
          [0, 0, 0.18, 0.82],
        ]);
      if (k === 'A') loose(T, 'salad', [[0, 0, 0, 1.2]]);
    }
    if (k === 'G') {
      add(st, rbox(0.98, 0.09, 0.94, 0.06, 0.03), '#2b2e36', x, Y, z);
      const glow = mat('#c8501c', { emissive: '#ff5a1a', emissiveIntensity: 0.55 });
      add(st, rbox(0.8, 0.012, 0.76, 0.04, 0.004), glow, x, Y + 0.083, z);
      for (let i = -3; i < 4; i++)
        add(st, rbox(0.045, 0.035, 0.78, 0.01, 0.01), '#17181c', x + i * 0.115, Y + 0.08, z);
    }
    if (k === 'S') {
      add(st, rbox(0.94, 0.04, 0.8, 0.06, 0.015), '#3a3f4a', x, Y, z);
      add(st, rbox(0.44, 0.92, 0.74, 0.06, 0.04), RED, x + 0.24, Y, z);
      add(st, rbox(0.72, 0.24, 0.78, 0.08, 0.04), RED, x + 0.1, Y + 0.72, z);
      add(st, rbox(0.74, 0.1, 0.8, 0.08, 0.03), WHT, x + 0.1, Y + 0.93, z);
      add(st, rbox(0.03, 0.42, 0.5, 0.01, 0.01), '#ffe9e4', x + 0.015, Y + 0.22, z);
      add(st, cyl(0.035, 0.03, 0.12, 12), mat('#dfe7ec', steel), x - 0.18, Y + 0.68, z);
    }
    if (k === 's') {
      add(st, rbox(0.86, 0.06, 0.8, 0.12, 0.025), '#f5c84b', x, Y, z);
      add(st, rbox(0.74, 0.025, 0.68, 0.1, 0.01), '#fffdf4', x, Y + 0.05, z);
    }
    if (k === 'F') {
      add(st, rbox(0.92, 0.34, 0.86, 0.08, 0.03), BLU, x, Y, z);
      add(st, rbox(0.8, 0.03, 0.74, 0.05, 0.01), mat('#c9d4dc', steel), x, Y + 0.325, z);
      const o = add(
        st,
        rbox(0.68, 0.02, 0.6, 0.04, 0.005),
        mat('#d8911c', { roughness: 0.15 }),
        x,
        Y + 0.345,
        z,
      );
      o.castShadow = false;
      for (const s of [-1, 1]) {
        add(st, rbox(0.66, 0.13, 0.025, 0.01, 0.005), mat('#8f99a3', steel), x, Y + 0.36, z + s * 0.27);
        add(st, rbox(0.025, 0.13, 0.56, 0.01, 0.005), mat('#8f99a3', steel), x + s * 0.32, Y + 0.36, z);
      }
      add(st, rbox(0.42, 0.05, 0.07, 0.03, 0.015), '#22252b', x - 0.5, Y + 0.45, z);
    }
    if (k === 'T') {
      add(st, rbox(0.86, 0.2, 0.86, 0.1, 0.03), '#1f7a5c', x, Y, z);
      add(st, rbox(0.66, 0.02, 0.6, 0.07, 0.005), '#0c2f26', x, Y + 0.195, z);
      add(st, rbox(0.86, 0.5, 0.08, 0.05, 0.02), '#1f8a63', x, 0.36, z + 0.5);
    }
    if (k === 'E') {
      add(st, cyl(0.24, 0.27, 0.05), '#ffd02e', x, Y + 0.02, z);
      const e = new THREE.Group();
      FOOD.ext(e);
      e.position.set(x, Y + 0.05, z);
      st.add(e);
    }
  }
  // recycle badge on the bin front
  const rec = tex(128, 128, (g) => {
    g.font = '100px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    g.fillText('\u267B\uFE0E', 64, 70);
  });
  {
    const T = TILES.find((t) => t.k === 'T'),
      m = new THREE.Mesh(
        new THREE.PlaneGeometry(0.4, 0.4),
        new THREE.MeshBasicMaterial({ map: rec, transparent: true }),
      );
    m.position.set(T.x, 0.64, T.z + 0.548);
    scene.add(m);
  }
  // serving belt + pass-through frame
  const BELT = TILES.filter((T) => T.k === 'V').reduce((a, T, i, all) => a + T.x / all.length, 0);
  beltT = tex(128, 64, (g, w, h) => {
    g.fillStyle = '#3b3f4b';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd84d';
    for (const x of [12, 76]) {
      g.beginPath();
      g.moveTo(x, 10);
      g.lineTo(x + 22, 32);
      g.lineTo(x, 54);
      g.lineTo(x + 14, 54);
      g.lineTo(x + 36, 32);
      g.lineTo(x + 14, 10);
      g.fill();
    }
  });
  beltT.wrapS = THREE.RepeatWrapping;
  beltT.repeat.set(2, 1);
  const bl = new THREE.Mesh(
    new THREE.PlaneGeometry(1.96, 0.74),
    new THREE.MeshStandardMaterial({
      map: beltT,
      emissive: '#ffffff',
      emissiveMap: beltT,
      emissiveIntensity: 0.35,
      roughness: 0.6,
    }),
  );
  bl.rotation.x = -Math.PI / 2;
  bl.position.set(BELT, Y + 0.075, -OZ);
  bl.receiveShadow = true;
  scene.add(bl);
  add(st, rbox(2, 0.07, 0.94, 0.08, 0.02), mat('#c9d4dc', steel), BELT, Y, -OZ);
  for (const s of [-1, 1]) {
    add(st, cyl(0.06, 0.06, 2.5), mat('#dfe7ec', steel), BELT + s * 1.12, 2.05, -OZ - 0.36);
    const m = add(st, sph(0.09), '#ffc21f', BELT + s * 1.12, 3.32, -OZ - 0.36);
    const sh = add(st, cyl(0.05, 0.16, 0.15), RED, BELT + s * 0.55, 3.0, -OZ - 0.36);
  }
  add(st, rbox(2.5, 0.1, 0.12, 0.03, 0.02), RED, BELT, 3.14, -OZ - 0.36);
  const bell = new THREE.Group();
  add(bell, cyl(0.13, 0.14, 0.03), '#3a2a20', 0, 0.015);
  add(
    bell,
    geo('bell', () => new THREE.SphereGeometry(0.12, 18, 10, 0, 6.3, 0, 1.571)),
    mat('#ffcf3a', { metalness: 0.4, roughness: 0.25 }),
    0,
    0.03,
  );
  add(bell, cyl(0.02, 0.02, 0.06), '#ffffff', 0, 0.17);
  bell.position.set(2, Y, 0.3 - OZ);
  scene.add(bell);
  views.bell = bell;
  // booths, tables, stools
  const near = (x) => x - Math.sign(x) * 2.8; // pull the furniture in around the smaller kitchen
  const cond = (x, y, z) => {
    for (const [c, d] of [
      ['#d8262c', -0.1],
      ['#ffc21f', 0.1],
    ]) {
      add(st, cyl(0.06, 0.07, 0.2, 12), c, x + d, y + 0.1, z);
      add(st, cyl(0.012, 0.05, 0.09, 10), c, x + d, y + 0.245, z);
    }
  };
  const table = (x0, z, w = 1.5, d = 1.2, food) => {
    const x = near(x0);
    add(st, rbox(w, 0.09, d, 0.12, 0.03), RED, x, 0.86, z);
    add(st, rbox(w + 0.05, 0.04, d + 0.05, 0.12, 0.015), mat('#dfe7ec', steel), x, 0.84, z);
    add(st, cyl(0.07, 0.07, 0.84, 12), mat('#c9d4dc', steel), x, 0.42, z);
    add(st, cyl(0.34, 0.38, 0.05), mat('#c9d4dc', steel), x, 0.03, z);
    cond(x + w * 0.28, 0.95, z - d * 0.22);
    if (food) {
      const b = burger(['patty_c', 'cheese', 'lettuce_c']);
      add(st, cyl(0.33, 0.22, 0.045, 32), '#ffffff', x - 0.2, 0.975, z + 0.1);
      b.position.set(x - 0.2, 1, z + 0.1);
      st.add(b);
    } else
      for (const s of [-1, 1]) {
        const m = add(st, rbox(0.42, 0.012, 0.3, 0.02, 0.004), '#ffffff', x - 0.2, 0.95, z + s * 0.27);
        m.rotation.y = s * 0.1;
      }
  };
  const bench = (x, z, rot, w = 1.5) => {
    const g = new THREE.Group();
    add(g, rbox(w, 0.42, 0.62, 0.08, 0.03), WHT, 0, 0, 0);
    add(g, rbox(w, 0.17, 0.66, 0.1, 0.05), RED, 0, 0.42, 0);
    add(g, rbox(w, 1.02, 0.2, 0.08, 0.05), RED, 0, 0.42, -0.36);
    for (const s of [-1, 0, 1])
      add(g, rbox(w * 0.27, 0.72, 0.07, 0.08, 0.03), s ? RED : WHT, s * w * 0.31, 0.6, -0.24);
    g.position.set(near(x), 0, z);
    g.rotation.y = rot;
    st.add(g);
  };
  const stool = (x0, z) => {
    const x = near(x0);
    add(st, cyl(0.3, 0.3, 0.13), RED, x, 0.68, z);
    const r = add(st, tor(0.295, 0.025), mat('#dfe7ec', steel), x, 0.63, z);
    r.rotation.x = 1.57;
    add(st, cyl(0.05, 0.05, 0.62, 12), mat('#e6b8d2', steel), x, 0.32, z);
    add(st, cyl(0.22, 0.26, 0.04), mat('#c9d4dc', steel), x, 0.02, z);
  };
  table(-8.8, 0.6, 1.4, 1.5, 1);
  bench(-8.8, -0.95, 0);
  bench(-8.8, 2.2, Math.PI);
  table(-8.2, -6.1, 1.5, 2.4);
  table(6.3, -7.3, 1.7, 1.3);
  bench(6.3, -8.7, 0, 1.7);
  bench(6.3, -5.9, Math.PI, 1.7);
  table(9.3, -4.4, 1.7, 1.4, 1);
  bench(9.3, -5.95, 0, 1.7);
  bench(9.3, -2.75, Math.PI, 1.7);
  table(10.6, 4.2, 1.5, 1.4);
  bench(10.6, 2.7, 0);
  bench(10.6, 5.8, Math.PI);
  table(-10.4, 5.4, 1.5, 1.3);
  bench(-10.4, 3.9, 0);
  for (const z of [-7, -6, -5]) stool(-6.8, z);
  for (const z of [-1.4, -0.2, 1]) stool(7.7, z);
  stool(-11, -3);
  stool(-11, -1.8);
  // back wall, blue posts, counter, shake machine, jukebox
  add(st, rbox(30, 5, 0.3, 0.02, 0.02), '#6fb4dd', 0, 0, -10.6);
  add(st, rbox(30, 0.5, 0.36, 0.02, 0.02), RED, 0, 1.4, -10.6);
  add(st, rbox(30, 0.12, 0.4, 0.02, 0.02), WHT, 0, 1.95, -10.6);
  for (const x of [-5.6, 5]) add(st, rbox(0.26, 5, 0.26, 0.03, 0.02), '#22509a', x, 0, -9.2);
  add(st, rbox(2.6, 3.1, 0.1, 0.05, 0.02), WHT, 0, 0, -10.4); // front door
  for (const s of [-1, 1])
    add(
      st,
      rbox(1.12, 2.8, 0.12, 0.04, 0.02),
      mat('#bfe9ff', { emissive: '#7fc9ff', emissiveIntensity: 0.4 }),
      s * 0.6,
      0.1,
      -10.38,
    );
  for (const x of [-9, 9.5]) {
    add(st, rbox(4, 2, 0.1, 0.05, 0.02), WHT, x, 2.4, -10.42);
    add(
      st,
      rbox(3.7, 1.7, 0.12, 0.03, 0.02),
      mat('#bfe9ff', { emissive: '#7fc9ff', emissiveIntensity: 0.4 }),
      x,
      2.55,
      -10.4,
    );
  }
  const jb = new THREE.Group(),
    TE = '#2fb6ab';
  add(jb, rbox(1.5, 1.55, 0.8, 0.1, 0.05), TE);
  const ar = add(jb, cyl(0.75, 0.75, 0.8, 32), TE, 0, 1.52);
  ar.rotation.x = 1.57;
  const a2 = add(
    jb,
    tor(0.62, 0.075, 3.1416),
    mat('#ff6a4d', { emissive: '#ff4a2a', emissiveIntensity: 0.9 }),
    0,
    1.52,
    0.42,
  );
  const a3 = add(
    jb,
    tor(0.47, 0.06, 3.1416),
    mat('#ffd84d', { emissive: '#ffb300', emissiveIntensity: 0.9 }),
    0,
    1.52,
    0.42,
  );
  add(
    jb,
    rbox(0.9, 0.5, 0.06, 0.05, 0.02),
    mat('#fff2c4', { emissive: '#ffdf8a', emissiveIntensity: 0.7 }),
    0,
    1.02,
    0.4,
  );
  add(jb, rbox(0.9, 0.62, 0.06, 0.05, 0.02), RED, 0, 0.26, 0.4);
  for (const s of [-1, 1])
    add(
      jb,
      rbox(0.13, 1.4, 0.1, 0.04, 0.03),
      mat('#ff6a4d', { emissive: '#ff4a2a', emissiveIntensity: 0.8 }),
      s * 0.62,
      0.1,
      0.4,
    );
  for (let i = -2; i < 3; i++) add(jb, rbox(0.05, 0.56, 0.03, 0.01, 0.01), '#ffd84d', i * 0.17, 0.29, 0.45);
  jb.position.set(2.7, 0, -7.9);
  jb.scale.setScalar(1.25);
  st.add(jb);
  const sm = new THREE.Group();
  add(sm, rbox(0.9, 1, 0.8, 0.08, 0.04), RED);
  add(sm, rbox(0.7, 0.7, 0.6, 0.08, 0.04), WHT, 0, 1);
  add(sm, cyl(0.32, 0.26, 0.75), mat('#f6c4dc', { roughness: 0.2 }), 0, 2.05);
  add(sm, cyl(0.34, 0.34, 0.08), RED, 0, 2.46);
  sm.position.set(-2.7, 0, -8.3);
  st.add(sm);
  scene.add(bake(st));
  const sg = tex(1024, 200, (g, w, h) => {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 112px "Arial Rounded MT Bold","Trebuchet MS",sans-serif';
    g.shadowColor = '#ff2d7a';
    g.shadowBlur = 34;
    g.strokeStyle = '#ff4d92';
    g.lineWidth = 12;
    g.strokeText('KITCHEN CLASH', w / 2, h / 2);
    g.shadowBlur = 0;
    g.fillStyle = '#fff3c9';
    g.fillText('KITCHEN CLASH', w / 2, h / 2);
  });
  const s = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 1.25),
    new THREE.MeshBasicMaterial({ map: sg, transparent: true }),
  );
  s.position.set(-1.15, 0.46, OZ + 0.53);
  s.scale.setScalar(0.43);
  scene.add(s);
  // dynamic slots
  for (const T of TILES) {
    const v = { T, g: new THREE.Group(), s: '' };
    v.g.position.set(
      T.x - (T.k === 'S' ? 0.18 : 0),
      Y + ({ G: 0.12, F: 0.4, E: 0.05, S: 0.05, s: 0.08 }[T.k] || 0),
      T.z,
    );
    v.size = { F: 0.85, s: 1.15 }[T.k] || 1;
    v.g.scale.setScalar(v.size);
    scene.add(v.g);
    views[T.i] = v;
  }
})();
/* target highlight */
const hl = new THREE.Group();
{
  const m = new THREE.MeshBasicMaterial({ color: '#fff27a', transparent: true, opacity: 0.95 });
  for (const [x, z, w, d] of [
    [0, -0.48, 1, 0.06],
    [0, 0.48, 1, 0.06],
    [-0.48, 0, 0.06, 1],
    [0.48, 0, 0.06, 1],
  ]) {
    const q = new THREE.Mesh(rbox(w, 0.03, d, 0.02, 0.01), m);
    q.position.set(x, 0, z);
    hl.add(q);
  }
  hl.position.y = 0.87;
  hl.visible = false;
  scene.add(hl);
  hl.m = m;
}
const me0 = new THREE.Mesh(
  new THREE.RingGeometry(0.36, 0.5, 36),
  new THREE.MeshBasicMaterial({ color: '#2fe23c', transparent: true, opacity: 0.95 }),
);
me0.rotation.x = -Math.PI / 2;
me0.visible = false;
scene.add(me0);
