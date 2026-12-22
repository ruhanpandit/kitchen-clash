// Kitchen map, recipes, difficulty, movement and collision. Used by both host and friends.
'use strict';

/* A salad  B buns  M raw patties  G grill  F fryer  S soda  E extinguisher (decoration)
   T trash  V serving counter  s private storage  c plain counter  # corner  . floor */
const MAP = ['#cAVVc#', 'B.....F', 'G.....F', 'G.....c', 'M.....S', '#cssTcE'];
const W = MAP[0].length,
  H = MAP.length,
  OX = (W - 1) / 2,
  OZ = (H - 1) / 2;
const BINS = { A: 'salad', B: 'bun', M: 'patty' }; // endless supplies
const COLORS = [
  '#ff4d5e',
  '#ff9a2e',
  '#ffd43b',
  '#3ecf6b',
  '#28c3d4',
  '#4a7dff',
  '#a45cff',
  '#ff6fb7',
  '#2b2b33',
];
const RECIPES = [
  // name, items, first round, weight
  ['Burger', ['burger'], 1, 3],
  ['Fries', ['fries'], 1, 4],
  ['Salad', ['salad'], 1, 1],
  ['Soda', ['soda'], 1, 1],
  ['Burger + Fries', ['burger', 'fries'], 3, 6],
  ['Fries + Soda', ['fries', 'soda'], 3, 3],
  ['Burger + Soda', ['burger', 'soda'], 4, 2],
  ['Salad + Fries', ['salad', 'fries'], 5, 2],
  ['Burger + Salad', ['burger', 'salad'], 6, 1.5],
  ['Burger Combo', ['burger', 'fries', 'soda'], 6, 5],
  ['Double Fries', ['fries', 'fries'], 7, 3],
  ['Double Order', ['burger', 'burger'], 9, 1.5],
  ['Date Night', ['burger', 'burger', 'fries', 'fries'], 12, 3],
  ['Big Combo', ['burger', 'fries', 'salad', 'soda'], 13, 3],
  ['Family Feast', ['burger', 'burger', 'fries', 'fries', 'soda'], 18, 1.5],
  ['Party Platter', ['burger', 'burger', 'fries', 'fries', 'fries', 'salad'], 25, 1],
  ['The Big Boss', ['burger', 'burger', 'burger', 'fries', 'fries', 'fries'], 1, 0], // weight 0: never picked at random
];
const BOSS = RECIPES.length - 1;
const PRICE = { burger: 6, fries: 4, salad: 3, soda: 3 };

/* ---- Difficulty. Everything that makes a round harder is here. ---- */
const LAST_ROUND = 50; // its waves never stop, so nobody gets past it
const BREATHER = 8; // quiet seconds between rounds
const MAX_LOST = 3; // lost customers before the game ends
const TIME_BACK = 0.15; // share of a customer's patience returned for each item, except the last
const BOSS_FIRST = 4; // the Big Boss first shows up in this round or the next one
const BOSS_EVERY = [3, 5]; // then once every 3 to 5 rounds
const BOSS_WAIT = 1.3; // he is a little more patient, since the order is huge
const TEAM = {
  // by number of players: how big waves are, and how much longer customers wait
  1: { size: 0.58, wait: 1.25 },
  2: { size: 0.8, wait: 1 },
  3: { size: 1.25, wait: 0.88 },
  4: { size: 1.5, wait: 0.84 },
};
/* Climbs quickly, levels off toward PLATEAU_END, then every round gets drastically harder. */
const PLATEAU_END = 45;
function roundPlan(round, players, wave = 0) {
  const team = TEAM[clamp(players, 1, 4)];
  const final = round >= LAST_ROUND;
  const ramp = 1 - Math.exp(-(round - 1) / 11); // 0 in round 1, about 0.8 by round 20, 0.98 by round 45
  const over = Math.max(0, round - PLATEAU_END) + (final ? wave * 0.5 : 0);
  const squeeze = Math.pow(0.78, over);
  const wait = (60 - 44 * ramp) * squeeze; // seconds of patience, before extra per item
  const perItem = (10 - 6 * ramp) * squeeze;
  return {
    waves: final ? Infinity : Math.min(2 + Math.floor(round / 5), 6),
    size: Math.max(1, Math.round((1 + 3.4 * ramp + over * 0.4) * team.size)), // customers per wave
    // bigger orders start with less time, because serving each part gives some back
    patience: (items) => ((wait + perItem * items) * team.wait) / (1 + TIME_BACK * (items - 1)),
    burn: 12 - 6 * ramp, // seconds before finished food catches fire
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
  if (l > 0.05) {
    const t = Math.atan2(ix, iz);
    let d = t - b.f;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    b.f += d * (1 - Math.exp(-20 * DT));
  }
  b.x += b.vx * DT;
  b.z += b.vz * DT;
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
