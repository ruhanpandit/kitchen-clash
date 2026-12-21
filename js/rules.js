// Kitchen map, recipes, difficulty, movement and collision. Used by both host and friends.
'use strict';

/* A salad  B buns  M raw patties  G grill  F fryer  S soda  E extinguisher (decoration)
   T trash  V serving belt  s private storage  c plain counter  # corner  . floor */
const MAP = ['#AVVVc#', 'B.....F', 'G.....F', 'G.....S', 'M.....E', '#ccssT#'];
const W = MAP[0].length,
  H = MAP.length,
  OX = (W - 1) / 2,
  OZ = (H - 1) / 2;
const BINS = { A: 'salad', B: 'bun', M: 'patty' }; // endless supplies
const COLORS = ['#ff4d5e', '#ff9a2e', '#ffd43b', '#3ecf6b', '#28c3d4', '#4a7dff', '#a45cff', '#ff6fb7'];
const RECIPES = [
  // name, items, first round, weight
  ['Burger', ['burger'], 1, 4],
  ['Salad', ['salad'], 1, 1],
  ['Soda', ['soda'], 1, 1],
  ['Fries', ['fries'], 2, 2],
  ['Burger + Soda', ['burger', 'soda'], 3, 3],
  ['Salad + Soda', ['salad', 'soda'], 4, 2],
  ['Burger + Fries', ['burger', 'fries'], 5, 4],
  ['Burger + Salad', ['burger', 'salad'], 6, 3],
  ['Burger Combo', ['burger', 'fries', 'soda'], 8, 4],
  ['Double Order', ['burger', 'burger'], 10, 3],
  ['Date Night', ['burger', 'burger', 'fries'], 13, 3],
  ['Big Combo', ['burger', 'fries', 'salad', 'soda'], 16, 3],
  ['Family Feast', ['burger', 'burger', 'fries', 'fries', 'soda'], 24, 1.5],
  ['Party Platter', ['burger', 'burger', 'burger', 'fries', 'fries', 'salad'], 34, 1],
];
const PRICE = { burger: 6, fries: 4, salad: 3, soda: 3 };

/* ---- Difficulty. Everything that makes a round harder is here. ---- */
const LAST_ROUND = 50; // its waves never stop, so nobody gets past it
const BREATHER = 8; // quiet seconds between waves, and between rounds
const MAX_LOST = 3; // lost customers before the game ends
const TEAM = {
  // by number of players: how big waves are, and how much longer customers wait
  1: { size: 0.58, wait: 1.25 },
  2: { size: 0.8, wait: 1.1 },
  3: { size: 1.25, wait: 1 },
  4: { size: 1.5, wait: 1 },
};
function roundPlan(round, players, wave = 0) {
  const team = TEAM[clamp(players, 1, 4)];
  const final = round >= LAST_ROUND;
  let wait = 21 + 39 * Math.exp(-(round - 1) / 15); // seconds of patience, before extra per item
  let perItem = 5 + 5 * Math.exp(-(round - 1) / 20);
  if (round > 34) {
    // from here on, even great teams start to crack; 45+ is meant to finish them off
    const squeeze =
      Math.pow(0.895, round - 34) *
      Math.pow(0.88, Math.max(0, round - 44)) *
      (final ? Math.pow(0.9, wave) : 1);
    wait *= squeeze;
    perItem *= squeeze;
  }
  return {
    waves: final ? Infinity : Math.min(2 + Math.floor(round / 6), 6),
    size: Math.max(
      1,
      Math.round((1 + Math.min(round, 20) * 0.15 + Math.max(0, round - 20) * 0.025) * team.size),
    ), // customers per wave
    patience: (items) => (wait + perItem * items) * team.wait,
    burn: Math.max(6, 12 - round * 0.15), // seconds before finished food catches fire
  };
}
const TILES = [];
MAP.forEach((r, z) =>
  [...r].forEach((k, x) => {
    if (k !== '.') {
      const T = { i: TILES.length, k, x: x - OX, z: z - OZ };
      if (k === 's') T.slot = TILES.filter((q) => q.k === 's').length;
      TILES.push(T);
    }
  }),
);
const R = 0.33,
  SPEED = 4.7,
  DT = 1 / 60,
  clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function boxDist(T, x, z) {
  return Math.hypot(Math.max(Math.abs(x - T.x) - 0.5, 0), Math.max(Math.abs(z - T.z) - 0.5, 0));
}
function findTarget(b) {
  const px = b.x + Math.sin(b.f) * 0.65,
    pz = b.z + Math.cos(b.f) * 0.65;
  let best = -1,
    bd = 0.95;
  for (const T of TILES) {
    if ('#cE'.includes(T.k) || boxDist(T, b.x, b.z) > 0.68) continue;
    const d = Math.hypot(px - T.x, pz - T.z);
    if (d < bd) {
      bd = d;
      best = T.i;
    }
  }
  return best;
}
/* One 60 Hz movement step. Host and client prediction run exactly this. */
function stepBody(b, ix, iz) {
  const l = Math.hypot(ix, iz);
  if (l > 1) {
    ix /= l;
    iz /= l;
  }
  const a = 1 - Math.exp(-(l > 0.05 ? 16 : 20) * DT);
  b.vx += (ix * SPEED - b.vx) * a;
  b.vz += (iz * SPEED - b.vz) * a;
  const kd = Math.exp(-6.5 * DT);
  b.kx *= kd;
  b.kz *= kd;
  if (b.cd > 0) b.cd -= DT;
  if (l > 0.05) {
    const t = Math.atan2(ix, iz);
    let d = t - b.f;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    b.f += d * (1 - Math.exp(-20 * DT));
  }
  b.x += (b.vx + b.kx) * DT;
  b.z += (b.vz + b.kz) * DT;
  collide(b);
}
function collide(b) {
  for (let n = 0; n < 2; n++)
    for (const T of TILES) {
      const dx = b.x - T.x,
        dz = b.z - T.z;
      if (Math.abs(dx) > 0.5 + R || Math.abs(dz) > 0.5 + R) continue;
      const cx = clamp(dx, -0.5, 0.5),
        cz = clamp(dz, -0.5, 0.5),
        ex = dx - cx,
        ez = dz - cz,
        d = Math.hypot(ex, ez);
      if (d >= R) continue;
      if (d > 1e-5) {
        b.x += (ex / d) * (R - d);
        b.z += (ez / d) * (R - d);
      } else if (Math.abs(dx) > Math.abs(dz)) b.x = T.x + Math.sign(dx) * (0.5 + R);
      else b.z = T.z + Math.sign(dz || 1) * (0.5 + R);
    }
  b.x = clamp(b.x, 1 - W / 2 + R, W / 2 - 1 - R);
  b.z = clamp(b.z, 1 - H / 2 + R, H / 2 - 1 - R);
}
function dash(b, x, z) {
  if (b.cd > 0) return false;
  const l = Math.hypot(x, z);
  if (l < 0.05) {
    x = Math.sin(b.f);
    z = Math.cos(b.f);
  } else {
    x /= l;
    z /= l;
  }
  b.kx = x * 11;
  b.kz = z * 11;
  b.cd = 0.65;
  return true;
}
