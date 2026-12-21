// The host's authoritative game: cooking, orders, storage, fire, rounds, scoring.
'use strict';

const COOK_TIME = { G: 7, F: 6 }; // seconds on the grill / in the fryer
const SODA_COOLDOWN = 10; // seconds between sodas
const STORAGE_SLOTS = 2; // private spaces per player
const FOOD_READY = ['burger', 'fries', 'salad', 'soda'];
/* A bun and a cooked patty make a burger, whichever one you picked up first. */
const makesBurger = (a, b) => (a === 'bun' && b === 'patty_c') || (a === 'patty_c' && b === 'bun');

class Sim {
  constructor() {
    this.pl = new Map();
    this.ph = 'lobby';
    this.ev = [];
    this.reset();
  }
  reset() {
    this.od = [];
    this.oid = 1;
    this.money = 0;
    this.strikes = 0;
    this.round = 1;
    this.wave = 0;
    this.queue = 0; // customers of this wave still walking in
    this.gone = []; // players who left, so their earnings still count
    this.served = 0;
    this.combo = 0;
    this.best = 0;
    this.tm = 0;
    this.res = null;
    let i = 0;
    for (const p of this.pl.values()) this.setup(p, i++);
  }
  setup(p, i) {
    p.x = [-1.2, 1.2, -1.2, 1.2][i % 4];
    p.z = [-0.7, -0.7, 0.9, 0.9][i % 4];
    p.vx = p.vz = p.kx = p.kz = 0;
    p.f = 0;
    p.cd = 0;
    p.hold = null;
    // Grills, fryers, soda and storage are private: everyone has their own set at the same spots.
    // it: item on the station, p: cooking progress or soda cooldown. Burnt food is on fire.
    p.tl = TILES.map(() => ({ it: null, p: 0 }));
    p.sto = Array(STORAGE_SLOTS).fill(null);
    p.st = { money: 0, cook: 0, fry: 0, grab: 0, serve: 0, burn: 0, bump: 0 };
  }
  add(id, name, color) {
    const p = { id, name, color, inp: { x: 0, z: 0 }, ack: 0 };
    this.setup(p, this.pl.size);
    this.pl.set(id, p);
    this.ev.push(['join', name]);
    return p;
  }
  remove(id) {
    const p = this.pl.get(id);
    if (!p) return;
    this.pl.delete(id);
    if (this.ph !== 'lobby' && p.st.money) this.gone.push(p);
    this.ev.push(['leave', p.name]);
  }

  /* ---- rounds, waves and orders ---- */
  start() {
    this.reset();
    this.ph = 'break';
    this.tm = 3; // straight into the 3-2-1
  }
  /* Seconds left of the breather, or 0 when there is none. */
  untilNext() {
    if (this.ph === 'break') return this.tm;
    const quiet = this.ph === 'play' && this.wave > 0 && !this.od.length && !this.queue;
    return quiet ? Math.max(0, this.next) : 0;
  }
  plan() {
    return roundPlan(this.round, this.pl.size || 1, this.wave);
  }
  beginRound() {
    if (this.wave) this.round++; // wave is 0 only before the very first round
    this.wave = 0;
    this.queue = 0;
    this.next = 0;
    this.ev.push(['round', this.round]);
  }
  beginWave() {
    const plan = this.plan();
    this.wave++;
    this.queue += plan.size;
    this.next = BREATHER;
    this.arrive = 0;
    if (plan.waves > 1) this.ev.push(['wave', this.wave]);
  }
  spawn() {
    // bigger orders unlock over time and gradually become the usual ones
    const pool = RECIPES.map((q, i) => [
      i,
      q[2] > this.round ? 0 : q[3] * (1 + ((q[1].length - 1) * Math.min(this.round, 20)) / 10),
    ]);
    let s = Math.random() * pool.reduce((a, b) => a + b[1], 0),
      r = 0;
    for (const [i, w] of pool) {
      s -= w;
      if (w && s <= 0) {
        r = i;
        break;
      }
    }
    const items = RECIPES[r][1],
      T = this.plan().patience(items.length);
    const o = { id: this.oid++, r, t: T, T, got: items.map(() => 0), by: [] };
    this.od.push(o);
    this.queue--;
    this.ev.push(['order', o.id]);
  }
  mult() {
    return Math.min(4, 1 + 0.5 * Math.floor(this.combo / 2));
  }
  /* Hand one item to the most urgent customer who still needs it. */
  serve(p, T) {
    const k = p.hold.k;
    if (this.ph === 'lobby' && FOOD_READY.includes(k)) {
      p.hold = null;
      this.ev.push(['part', T.x, T.z, 0]);
      return;
    }
    const needs = (o) => RECIPES[o.r][1].findIndex((q, i) => q === k && !o.got[i]);
    const o = this.od.filter((o) => needs(o) >= 0).sort((a, b) => a.t - b.t)[0];
    if (!o) {
      this.tell(p, ['wrong']);
      return;
    }
    const slot = needs(o);
    o.got[slot] = 1;
    o.by[slot] = p;
    p.hold = null;
    p.st.serve++;
    if (o.got.includes(0)) {
      this.ev.push(['part', T.x, T.z, o.id]);
      return;
    }
    this.od.splice(this.od.indexOf(o), 1);
    this.served++;
    this.combo++;
    this.best = Math.max(this.best, this.combo);
    const m = this.mult(),
      items = RECIPES[o.r][1],
      worth = items.reduce((a, q) => a + PRICE[q], 0),
      pay = Math.round(worth * (1 + (0.6 * o.t) / o.T) * m);
    this.money += pay;
    // split the money by who served what; rounding goes to whoever finished the order
    let rest = pay;
    items.forEach((q, i) => {
      const cut = Math.floor((pay * PRICE[q]) / worth);
      o.by[i].st.money += cut;
      rest -= cut;
    });
    p.st.money += rest;
    this.ev.push(['serve', T.x, T.z, pay, o.id, p.id, m]);
  }

  /* ---- using stations ---- */
  deny(p) {
    this.tell(p, ['deny']);
  }
  /* An event only this player should see and hear. */
  tell(p, e) {
    e.to = p.id;
    this.ev.push(e);
  }
  give(p, k) {
    p.hold = k ? { k } : null;
    this.tell(p, [k ? 'pick' : 'put', p.x, p.z]);
  }
  press(p, ti) {
    const T = TILES[ti],
      t = T && p.tl[ti],
      h = p.hold && p.hold.k;
    if (!T || boxDist(T, p.x, p.z) > 1.5) return; // also rejects far-away targets from clients
    const bin = BINS[T.k];
    if (bin) {
      if (!h) {
        if (bin === 'salad') p.st.grab++;
        return this.give(p, bin);
      }
      if (h === bin) return this.give(p, null); // put it back
      if (makesBurger(h, bin)) return this.build(p);
      return this.deny(p);
    }
    switch (T.k) {
      case 'G':
        if (!t.it) {
          if (h !== 'patty') return this.deny(p);
          t.it = p.hold;
          t.p = 0;
          p.hold = null;
          p.st.cook++;
          this.tell(p, ['sear', T.x, T.z]);
          return;
        }
        if (t.it.k === 'patty') return this.deny(p);
        if (h && !makesBurger(h, t.it.k)) return this.deny(p);
        if (h) this.build(p);
        else this.give(p, t.it.k); // burnt food too, which puts the fire out
        t.it = null;
        t.p = 0;
        return;
      case 'F':
        if (!t.it) {
          t.it = { k: 'frying' };
          t.p = 0;
          p.st.fry++;
          this.tell(p, ['sear', T.x, T.z]);
          return;
        }
        if (h || t.it.k === 'frying') return this.deny(p);
        this.give(p, t.it.k);
        t.it = null;
        t.p = 0;
        return;
      case 'S':
        if (h || t.p > 0) return this.deny(p);
        p.st.grab++;
        t.p = 1;
        this.give(p, 'soda');
        this.tell(p, ['pour', T.x, T.z]);
        return;
      case 's': {
        const s = p.sto[T.slot];
        if (!h && !s) return;
        if (s && makesBurger(h, s.k)) {
          p.sto[T.slot] = null;
          return this.build(p);
        }
        p.sto[T.slot] = p.hold; // store, take, or swap
        p.hold = s;
        this.tell(p, [s ? 'pick' : 'put', p.x, p.z]);
        return;
      }
      case 'T':
        if (!h) return this.deny(p);
        p.hold = null;
        this.ev.push(['trash', T.x, T.z]);
        return;
      case 'V':
        if (!h) return this.deny(p);
        return this.serve(p, T);
    }
  }
  build(p) {
    p.hold = { k: 'burger' };
    this.tell(p, ['built', p.x, p.z]);
  }

  /* ---- one 60 Hz step ---- */
  step() {
    this.stepPlayers();
    this.stepStations();
    this.stepShift();
  }
  stepPlayers() {
    const P = [...this.pl.values()];
    for (const p of P) stepBody(p, p.inp.x, p.inp.z);
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) this.bump(P[i], P[j]);
    for (const p of P) if (p.bt > 0) p.bt -= DT;
  }
  bump(a, b) {
    let dx = b.x - a.x,
      dz = b.z - a.z;
    const d = Math.hypot(dx, dz);
    if (d >= R * 2) return;
    if (d < 1e-4) {
      dx = 1;
      dz = 0;
    } else {
      dx /= d;
      dz /= d;
    }
    const o = (R * 2 - d) / 2;
    a.x -= dx * o;
    a.z -= dz * o;
    b.x += dx * o;
    b.z += dz * o;
    const rel = (a.vx + a.kx - b.vx - b.kx) * dx + (a.vz + a.kz - b.vz - b.kz) * dz;
    if (rel > 3) {
      const f = Math.min(rel * 0.62, 6.5);
      a.kx -= dx * f * 0.7;
      a.kz -= dz * f * 0.7;
      b.kx += dx * f;
      b.kz += dz * f;
      if (!(a.bt > 0)) {
        a.bt = 0.35;
        (Math.hypot(a.kx, a.kz) > Math.hypot(b.kx, b.kz) ? a : b).st.bump++;
        this.ev.push(['bump', (a.x + b.x) / 2, (a.z + b.z) / 2]);
      }
    }
    collide(a);
    collide(b);
  }
  stepStations() {
    const burn = this.plan().burn;
    for (const p of this.pl.values())
      for (const T of TILES) {
        const t = p.tl[T.i];
        if (T.k === 'S' && t.p > 0) t.p = Math.max(0, t.p - DT / SODA_COOLDOWN);
        if (!COOK_TIME[T.k] || !t.it || t.it.k.endsWith('_b')) continue;
        // progress 0..1 cooks, 1..2 burns
        t.p += DT / (t.p < 1 ? COOK_TIME[T.k] : burn);
        if (t.p >= 1 && (t.it.k === 'patty' || t.it.k === 'frying')) {
          t.it = { k: T.k === 'G' ? 'patty_c' : 'fries' };
          this.tell(p, ['cooked', T.x, T.z]);
        }
        if (t.p >= 2) {
          t.it = { k: T.k === 'G' ? 'patty_b' : 'fries_b' };
          p.st.burn++;
          this.tell(p, ['burn', T.x, T.z]);
        }
      }
  }
  stepShift() {
    if (this.ph === 'prep') {
      if ((this.tm -= DT) <= 0) this.ph = 'play';
    } else if (this.ph === 'break') {
      if ((this.tm -= DT) <= 0) {
        this.ph = 'prep'; // the round number is on screen, customers come right after
        this.tm = 1.8;
        this.beginRound();
      }
    } else if (this.ph === 'play') {
      const plan = this.plan();
      // once a wave is fully dealt with, count down the breather, then send the next one
      if (!this.queue && !this.od.length && this.wave < plan.waves && (this.next -= DT) <= 0)
        this.beginWave();
      // a wave walks in one after another, half a second apart
      if (this.queue > 0 && this.od.length < 8 && (this.arrive -= DT) <= 0) {
        this.arrive = 0.5;
        this.spawn();
      }
      for (const o of [...this.od])
        if ((o.t -= DT) <= 0) {
          this.od.splice(this.od.indexOf(o), 1);
          this.strikes++;
          this.combo = 0;
          this.ev.push(['expire', o.id]);
          if (this.strikes >= MAX_LOST) return this.finish();
        }
      if (this.wave >= plan.waves && !this.queue && !this.od.length) {
        this.ev.push(['clear', this.round]);
        this.ph = 'break';
        this.tm = BREATHER;
      }
    }
  }
  finish() {
    this.ph = 'over';
    this.od = [];
    const P = [...this.pl.values(), ...this.gone],
      tot = (k) => P.reduce((a, p) => a + p.st[k], 0) || 1;
    const titles = [
      ['money', 'Head Chef', 1.3],
      ['serve', 'Star Server', 1.05],
      ['cook', 'Grill Sergeant', 1],
      ['fry', 'Fry Guru', 1],
      ['grab', 'Soda & Salad Boss', 0.95],
      ['burn', 'Kitchen Menace', 0.95],
      ['bump', 'Human Bumper Car', 0.8],
    ];
    const c = [];
    for (const p of P) for (const [k, n, w] of titles) if (p.st[k]) c.push([p.id, n, (p.st[k] / tot(k)) * w]);
    c.sort((a, b) => b[2] - a[2]);
    const got = {},
      used = {};
    for (const [i, n] of c)
      if (!got[i] && !used[n]) {
        got[i] = n;
        used[n] = 1;
      }
    this.res = {
      round: this.round,
      money: this.money,
      served: this.served,
      best: this.best,
      list: P.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        title: got[p.id] || 'Moral Support',
        st: p.st,
      })).sort((a, b) => b.st.money - a.st.money),
    };
    this.ev.push(['over']);
  }

  /* What everyone may see. Each player's own stations and storage are added by snapFor(). */
  snap() {
    const r = (v) => Math.round(v * 1000) / 1000;
    return {
      ph: this.ph,
      tm: r(this.tm),
      rd: this.round,
      wv: this.wave,
      nx: r(this.untilNext()),
      wn: this.round >= LAST_ROUND ? 0 : this.plan().waves,
      m: this.money,
      s: this.strikes,
      cb: this.combo,
      mu: this.mult(),
      od: this.od.map((o) => [o.id, o.r, r(o.t), r(o.T), o.got]),
      pl: [...this.pl.values()].map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        x: r(p.x),
        z: r(p.z),
        f: r(p.f),
        vx: r(p.vx + p.kx),
        vz: r(p.vz + p.kz),
        kx: r(p.kx),
        kz: r(p.kz),
        h: p.hold,
        ack: p.ack,
      })),
      res: this.ph === 'over' ? this.res : null,
    };
  }
  snapFor(id, base = this.snap()) {
    const p = this.pl.get(id),
      r = (v) => Math.round(v * 1000) / 1000;
    return {
      ...base,
      sto: p ? p.sto : [],
      tl: p ? p.tl.map((t, i) => [i, t.it, r(t.p)]).filter((a) => a[1] || a[2]) : [],
    };
  }
}
