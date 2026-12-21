// Kitchen map, recipes, movement and collision. Used by both host and friends.
'use strict';

const MAP = [
  '#ccccVVVDccc#',
  'L...........F',
  'B...........F',
  'G...ccccc...c',
  'G...bcccb...K',
  'G...........P',
  'M...........c',
  '#cTtohcpccEc#',
];
const W = 13,
  H = 8,
  OX = 6,
  OZ = 3.5;
const CRATE = { L: 'lettuce', B: 'bun', M: 'patty', t: 'tomato', o: 'onion', h: 'cheese', p: 'potato' };
const CHOP = { lettuce: 1, tomato: 1, onion: 1, potato: 1 };
const LIMIT = { bun: 1, patty_c: 2, cheese: 2, lettuce_c: 1, tomato_c: 1, onion_c: 1, fries: 1 };
const COLORS = ['#ff4d5e', '#ff9a2e', '#ffd43b', '#3ecf6b', '#28c3d4', '#4a7dff', '#a45cff', '#ff6fb7'];
const RECIPES = [
  // name, contents, first day, price, weight
  ['Hamburger', ['bun', 'patty_c'], 1, 5, 3],
  ['Cheeseburger', ['bun', 'patty_c', 'cheese'], 1, 7, 4],
  ['Lettuce Burger', ['bun', 'patty_c', 'lettuce_c'], 1, 7, 3],
  ['Golden Fries', ['fries'], 2, 5, 2],
  ['Classic', ['bun', 'patty_c', 'cheese', 'lettuce_c', 'tomato_c'], 3, 12, 4],
  ['Cheeseburger + Fries', ['bun', 'patty_c', 'cheese', 'fries'], 3, 13, 3],
  ['Onion Smash', ['bun', 'patty_c', 'onion_c', 'cheese'], 4, 10, 3],
  ['Double Cheese', ['bun', 'patty_c', 'cheese', 'patty_c', 'cheese'], 4, 14, 4],
  ['Double + Fries', ['bun', 'patty_c', 'cheese', 'patty_c', 'cheese', 'fries'], 5, 19, 4],
  ['Deluxe', ['bun', 'patty_c', 'cheese', 'lettuce_c', 'tomato_c', 'onion_c'], 5, 16, 4],
  ['Deluxe + Fries', ['bun', 'patty_c', 'cheese', 'lettuce_c', 'tomato_c', 'onion_c', 'fries'], 6, 22, 4],
  [
    'The Skyscraper',
    ['bun', 'patty_c', 'cheese', 'patty_c', 'cheese', 'lettuce_c', 'tomato_c', 'onion_c', 'fries'],
    8,
    30,
    3,
  ],
];
const key = (c) => c.slice().sort().join();
const TILES = [],
  GRID = [];
MAP.forEach((r, z) =>
  [...r].forEach((k, x) => {
    if (k !== '.') {
      const T = { i: TILES.length, k, x: x - OX, z: z - OZ };
      GRID[z * W + x] = T;
      TILES.push(T);
    }
  }),
);
const isl = (T) => Math.abs(T.x) <= 2 && (T.z === -0.5 || T.z === 0.5);
const R = 0.33,
  SPEED = 4.7,
  DT = 1 / 60,
  clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const canAdd = (c, k) => LIMIT[k] && c.filter((q) => q === k).length < LIMIT[k];
function boxDist(T, x, z) {
  return Math.hypot(Math.max(Math.abs(x - T.x) - 0.5, 0), Math.max(Math.abs(z - T.z) - 0.5, 0));
}
function findTarget(b) {
  const px = b.x + Math.sin(b.f) * 0.65,
    pz = b.z + Math.cos(b.f) * 0.65;
  let best = -1,
    bd = 0.95;
  for (const T of TILES) {
    if (T.k === '#' || boxDist(T, b.x, b.z) > 0.68) continue;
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
  b.x = clamp(b.x, -5.5 + R, 5.5 - R);
  b.z = clamp(b.z, -3 + R, 3 - R);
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
