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
  pad(0, -1.75, 6, 1.1);
  pad(0, 2.1, 7.4, 1.3);
  pad(-10, -2.5, 3.2, 4);
  pad(10, 1.5, 3.4, 5);
  // counters
  for (const T of TILES) {
    const i = isl(T),
      x = T.x,
      z = T.z;
    if (i) {
      add(st, rbox(1, 0.72, 1, 0.01, 0.01), '#c98a4e', x, 0, z);
      add(st, rbox(1.0, 0.12, 1.0, 0.01, 0.02), '#eab676', x, 0.72, z);
    } else {
      add(st, rbox(1, 0.74, 1, 0.01, 0.01), WHT, x, 0, z);
      add(st, rbox(1, 0.12, 1, 0.01, 0.02), RED, x, 0.74, z);
    }
  }
  // cream inner lip and chrome kick strips
  const lip = (x, z, w, d) => {
    add(st, rbox(w, 0.1, d, 0.04, 0.03), '#ffe9e4', x, 0.785, z);
    add(st, rbox(w, 0.05, d * 0.8, 0.01, 0.01), mat('#c9d4dc', steel), x, 0.3, z);
  };
  lip(0, -2.96, 11.1, 0.14);
  lip(0, 2.96, 11.1, 0.14);
  lip(-5.46, 0, 0.14, 6);
  lip(5.46, 0, 0.14, 6);
  for (const s of [-1, 1]) {
    const m = add(st, rbox(5.02, 0.045, 0.06, 0.02, 0.02), '#b87539', 0, 0.75, s * 1.01);
    m.castShadow = false;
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
    if (CRATE[k]) {
      tray(T);
      const c = CRATE[k];
      if (c === 'patty')
        loose(T, c, [
          [-0.15, 0, -0.1],
          [0.15, 0, 0.1],
          [-0.02, 0.085, 0.02],
        ]);
      else if (c === 'cheese')
        loose(T, c, [
          [0, 0, 0, 1.25],
          [0.03, 0.13, 0.02, 1.15, 0.4],
        ]);
      else if (c === 'bun')
        loose(T, c, [
          [-0.18, 0, -0.17, 0.82],
          [0.18, 0, -0.15, 0.82],
          [0, 0, 0.18, 0.82],
        ]);
      else
        loose(T, c, [
          [-0.18, 0, -0.16, 0.82],
          [0.18, 0, -0.14, 0.82, 1],
          [-0.02, 0, 0.17, 0.82, 2],
          [0, 0.21, 0.0, 0.72, 3],
        ]);
    }
    if (k === 'G') {
      add(st, rbox(0.96, 0.1, 0.96, 0.05, 0.03), mat('#aab4bf', steel), x, Y, z);
      add(st, cyl(0.36, 0.36, 0.03), mat('#26282e', steel), x, Y + 0.1, z);
      for (const a of [0, 1.57]) {
        add(st, rbox(0.7, 0.04, 0.045, 0.01, 0.01), '#1d1e22', x, Y + 0.1, z).rotation.y = a;
      }
      add(st, cyl(0.05, 0.05, 0.05, 12), RED, x + 0.44, Y + 0.02, z).rotation.z = 1.57;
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
    if (k === 'b') {
      add(st, rbox(0.8, 0.06, 0.66, 0.08, 0.02), '#fbe3b4', x, Y - 0.01, z);
      add(st, rbox(0.8, 0.012, 0.1, 0.03, 0.004), '#d89a55', x, Y + 0.045, z - 0.26);
    }
    if (k === 'K') {
      add(st, rbox(0.98, 0.05, 0.96, 0.08, 0.02), mat('#c9d4dc', steel), x, Y, z);
      add(st, rbox(0.74, 0.02, 0.7, 0.1, 0.006), mat('#58b9e8', { roughness: 0.12 }), x - 0.06, Y + 0.045, z);
      add(st, cyl(0.035, 0.035, 0.42, 12), mat('#dfe7ec', steel), x + 0.38, Y + 0.24, z);
      const f = add(st, tor(0.13, 0.033, 3.14), mat('#dfe7ec', steel), x + 0.25, Y + 0.44, z);
      for (const [a, b, s] of [
        [-0.2, 0.2, 0.08],
        [-0.1, 0.26, 0.06],
        [0.08, -0.22, 0.075],
        [-0.24, -0.2, 0.06],
        [0.14, 0.22, 0.05],
      ])
        add(st, sph(0.1), '#ffffff', x + a, Y + 0.06, z + b, s * 10);
    }
    if (k === 'P') {
      add(st, rbox(0.86, 0.06, 0.86, 0.06, 0.02), mat('#c9d4dc', steel), x, Y, z);
      for (const s of [-1, 1])
        add(st, rbox(0.05, 0.3, 0.7, 0.02, 0.015), mat('#9fb0bd', steel), x + s * 0.39, Y, z);
    }
    if (k === 'D') {
      add(st, rbox(0.84, 0.07, 0.84, 0.1, 0.02), '#8d96a3', x, Y, z);
      add(st, rbox(0.74, 0.02, 0.74, 0.08, 0.005), '#646d7a', x, Y + 0.062, z);
    }
    if (k === 'T') {
      add(st, rbox(0.86, 0.2, 0.86, 0.1, 0.03), '#1f7a5c', x, Y, z);
      add(st, rbox(0.66, 0.02, 0.6, 0.07, 0.005), '#0c2f26', x, Y + 0.195, z);
      add(st, rbox(0.86, 0.5, 0.08, 0.05, 0.02), '#1f8a63', x, 0.36, z + 0.5);
    }
    if (k === 'E') {
      add(st, cyl(0.24, 0.27, 0.05), '#ffd02e', x, Y + 0.02, z);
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
  beltT.repeat.set(3, 1);
  const bl = new THREE.Mesh(
    new THREE.PlaneGeometry(2.96, 0.74),
    new THREE.MeshStandardMaterial({
      map: beltT,
      emissive: '#ffffff',
      emissiveMap: beltT,
      emissiveIntensity: 0.35,
      roughness: 0.6,
    }),
  );
  bl.rotation.x = -Math.PI / 2;
  bl.position.set(0, Y + 0.075, -3.5);
  bl.receiveShadow = true;
  scene.add(bl);
  add(st, rbox(3, 0.07, 0.94, 0.08, 0.02), mat('#c9d4dc', steel), 0, Y, -3.5);
  for (const s of [-1, 1]) {
    add(st, cyl(0.06, 0.06, 2.5), mat('#dfe7ec', steel), s * 1.62, 2.05, -3.86);
    const m = add(st, sph(0.09), '#ffc21f', s * 1.62, 3.32, -3.86);
    const sh = add(st, cyl(0.05, 0.16, 0.15), RED, s * 0.9, 3.0, -3.86);
  }
  add(st, rbox(3.5, 0.1, 0.12, 0.03, 0.02), RED, 0, 3.14, -3.86);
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
  bell.position.set(-2, Y, -3.2);
  scene.add(bell);
  views.bell = bell;
  // booths, tables, stools
  const cond = (x, y, z) => {
    for (const [c, d] of [
      ['#d8262c', -0.1],
      ['#ffc21f', 0.1],
    ]) {
      add(st, cyl(0.06, 0.07, 0.2, 12), c, x + d, y + 0.1, z);
      add(st, cyl(0.012, 0.05, 0.09, 10), c, x + d, y + 0.245, z);
    }
  };
  const table = (x, z, w = 1.5, d = 1.2, food) => {
    add(st, rbox(w, 0.09, d, 0.12, 0.03), RED, x, 0.86, z);
    add(st, rbox(w + 0.05, 0.04, d + 0.05, 0.12, 0.015), mat('#dfe7ec', steel), x, 0.84, z);
    add(st, cyl(0.07, 0.07, 0.84, 12), mat('#c9d4dc', steel), x, 0.42, z);
    add(st, cyl(0.34, 0.38, 0.05), mat('#c9d4dc', steel), x, 0.03, z);
    cond(x + w * 0.28, 0.95, z - d * 0.22);
    if (food) {
      const b = burger(['bun', 'patty_c', 'cheese', 'lettuce_c']);
      const p = plateM();
      p.position.set(x - 0.2, 0.95, z + 0.1);
      b.position.set(x - 0.2, 1, z + 0.1);
      st.add(p, b);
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
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    st.add(g);
  };
  const stool = (x, z) => {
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
  // soda machine and cups sit on the dead right-hand corners
  const so = new THREE.Group();
  add(so, rbox(0.74, 0.78, 0.62, 0.06, 0.04), RED);
  add(so, rbox(0.76, 0.16, 0.64, 0.06, 0.03), WHT, 0, 0.7);
  add(so, rbox(0.6, 0.4, 0.05, 0.03, 0.01), '#3a3f4a', 0, 0.2, 0.3);
  so.position.set(6, Y, 3.5);
  so.rotation.y = -0.5;
  st.add(so);
  for (const [x, z] of [
    [-6, 3.35],
    [-6, -3.4],
    [6, -3.45],
  ]) {
    add(st, cyl(0.13, 0.1, 0.3, 16), '#ffffff', x, Y + 0.15, z);
    add(st, cyl(0.131, 0.117, 0.1, 16), RED, x, Y + 0.16, z);
    add(st, cyl(0.14, 0.14, 0.03, 16), '#ffffff', x, Y + 0.31, z);
    add(st, cyl(0.014, 0.014, 0.2, 8), RED, x + 0.03, Y + 0.4, z);
  }
  scene.add(bake(st));
  const sg = tex(1024, 200, (g, w, h) => {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 128px "Arial Rounded MT Bold","Trebuchet MS",sans-serif';
    g.shadowColor = '#ff2d7a';
    g.shadowBlur = 34;
    g.strokeStyle = '#ff4d92';
    g.lineWidth = 12;
    g.strokeText('BURGER DINER', w / 2, h / 2);
    g.shadowBlur = 0;
    g.fillStyle = '#fff3c9';
    g.fillText('BURGER DINER', w / 2, h / 2);
  });
  const s = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 1.25),
    new THREE.MeshBasicMaterial({ map: sg, transparent: true }),
  );
  s.position.set(0, 0.46, 4.03);
  s.scale.setScalar(0.62);
  scene.add(s);
  // dynamic slots
  const kg = () => {
    const g = new THREE.Group();
    add(g, rbox(0.03, 0.17, 0.44, 0.01, 0.006), mat('#e4ecf1', steel), 0, 0, -0.05);
    add(g, rbox(0.05, 0.075, 0.22, 0.02, 0.015), '#26282e', 0, 0.1, 0.27);
    return g;
  };
  for (const T of TILES) {
    const v = { T, g: new THREE.Group(), s: '', n: -1 };
    v.g.position.set(T.x, Y + ({ G: 0.12, F: 0.4, b: 0.055, V: 0.08, E: 0.05 }[T.k] || 0), T.z);
    scene.add(v.g);
    if (T.k === 'F' || T.k === 'G') v.g.scale.setScalar(T.k === 'F' ? 0.85 : 1);
    if (T.k === 'G') v.g.rotation.y = 1.3;
    if (T.k === 'P' || T.k === 'D' || T.k === 'K') {
      v.st = new THREE.Group();
      v.st.position.set(T.x - (T.k === 'K' ? 0.06 : 0), Y + (T.k === 'K' ? 0.05 : 0.07), T.z);
      scene.add(v.st);
    }
    if (T.k === 'b') {
      v.kn = kg();
      scene.add(v.kn);
    }
    if (T.k === 'G') {
      v.fl = new THREE.Mesh(
        tor(0.24, 0.035),
        new THREE.MeshBasicMaterial({ color: '#5aa8ff', transparent: true, opacity: 0 }),
      );
      v.fl.rotation.x = 1.57;
      v.fl.position.set(T.x, Y + 0.13, T.z);
      scene.add(v.fl);
    }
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
