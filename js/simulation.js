// The host's authoritative game: cooking, orders, fire, days, scoring.
'use strict';

class Sim {
  constructor() {
    this.pl = new Map();
    this.ph = 'lobby';
    this.ev = [];
    this.reset();
  }
  reset() {
    this.tl = TILES.map((T) => ({
      it: T.k === 'G' ? { k: 'pan', c: null, p: 0 } : T.k === 'E' ? { k: 'ext' } : null,
      n: T.k === 'P' ? 4 : 0,
      p: 0,
      fire: 0,
      ft: 0,
    }));
    this.od = [];
    this.oid = 1;
    this.dq = [];
    this.money = 0;
    this.strikes = 0;
    this.day = 1;
    this.served = 0;
    this.combo = 0;
    this.best = 0;
    this.tm = 0;
    this.res = null;
    this.haz = 0;
    let i = 0;
    for (const p of this.pl.values()) {
      this.place(p, i++);
      p.hold = null;
      p.st = this.stats();
    }
  }
  stats() {
    return { chop: 0, cook: 0, serve: 0, wash: 0, burn: 0, fire: 0, bump: 0 };
  }
  place(p, i) {
    p.x = [-3.5, 3.5, -3.5, 3.5][i % 4];
    p.z = [-2, -2, 2, 2][i % 4];
    p.vx = p.vz = p.kx = p.kz = 0;
    p.f = 0;
    p.cd = 0;
  }
  add(id, name, color) {
    const p = { id, name, color, inp: { x: 0, z: 0, e: 0 }, ack: 0, hold: null, work: 0, st: this.stats() };
    this.place(p, this.pl.size);
    this.pl.set(id, p);
    this.ev.push(['join', name]);
    return p;
  }
  remove(id) {
    const p = this.pl.get(id);
    if (!p) return;
    this.pl.delete(id);
    const h = p.hold;
    this.ev.push(['leave', p.name]);
    if (!h) return; // return anything reusable to the kitchen
    if (h.k === 'dirty') this.tl[TILES.find((T) => T.k === 'D').i].n += h.n;
    else if (h.k === 'plate') this.tl[TILES.find((T) => T.k === 'P').i].n++;
    else if (h.k === 'pan' || h.k === 'ext') {
      delete h.fire;
      const free = (k) => TILES.find((T) => T.k === k && !this.tl[T.i].it && !this.tl[T.i].fire);
      const T = (h.k === 'pan' && free('G')) || (h.k === 'ext' && free('E')) || free('c');
      if (T) this.tl[T.i].it = h;
    }
  }
  start() {
    this.reset();
    this.ph = 'prep';
    this.tm = 4;
    this.beginDay();
  }
  beginDay() {
    const n = this.pl.size || 1,
      d = this.day;
    this.left = 3 + d + n;
    if (this.left > 22) this.left = 22;
    this.next = 0;
    this.haz = d >= 4 ? 18 + Math.random() * 30 : 0;
    this.ev.push(['day', d]);
  }
  burnTime() {
    return Math.max(6, 11.5 - this.day * 0.5);
  }
  spawn() {
    const d = this.day,
      pool = RECIPES.map((r, i) => [
        i,
        r[2] > d ? 0 : r[4] * (1 + Math.max(0, (r[2] - 1) * Math.min(d, 12) * 0.05)),
      ]).filter((a) => a[1] > 0);
    let s = Math.random() * pool.reduce((a, b) => a + b[1], 0),
      r = 0;
    for (const [i, w] of pool) {
      s -= w;
      if (s <= 0) {
        r = i;
        break;
      }
    }
    const n = this.pl.size || 1,
      T = Math.max(34, 88 - d * 4 + RECIPES[r][1].length * 5) * (n === 1 ? 1.3 : n === 2 ? 1.1 : 1);
    const o = { id: this.oid++, r, t: T, T };
    this.od.push(o);
    this.left--;
    this.ev.push(['order', o.id]);
    this.next = Math.max(5.5, (23 - d * 1.4) * [1.35, 1, 0.8, 0.68][Math.min(n, 4) - 1]);
  }
  deny(p) {
    this.ev.push(['deny', p.id]);
  }
  put(p) {
    this.ev.push(['put', p.x, p.z]);
  }
  pick(p) {
    this.ev.push(['pick', p.x, p.z]);
  }
  fireAhead(p) {
    let r = null,
      b = 2.7;
    TILES.forEach((T) => {
      const t = this.tl[T.i];
      if (!t.fire) return;
      const dx = T.x - p.x,
        dz = T.z - p.z,
        d = Math.hypot(dx, dz);
      if (d < b && (dx * Math.sin(p.f) + dz * Math.cos(p.f)) / d > 0.6) {
        b = d;
        r = T;
      }
    });
    return r;
  }
  /* Move food between a plate/pan and another item. Returns 1 if b's food was consumed. */
  merge(pl, b) {
    // pl is a plate, b is source item
    if (b.k === 'pan') {
      if (b.c === 'patty_c' && canAdd(pl.c, 'patty_c')) {
        pl.c.push('patty_c');
        b.c = null;
        b.p = 0;
        return 2;
      }
      return 0;
    }
    if (canAdd(pl.c, b.k)) {
      pl.c.push(b.k);
      return 1;
    }
    return 0;
  }
  press(p, ti) {
    const h = p.hold,
      T = TILES[ti],
      t = T && this.tl[ti];
    if (h && h.k === 'ext') {
      if (this.fireAhead(p)) return;
      if (T && !t.it && !t.fire && (T.k === 'c' || T.k === 'E')) {
        t.it = h;
        p.hold = null;
        this.put(p);
      }
      return;
    }
    if (!T || T.k === '#') return;
    if (boxDist(T, p.x, p.z) > 1.5) return; // reject far-away targets from clients
    if (t.fire) {
      if (!h && t.it && t.it.k === 'pan') {
        p.hold = t.it;
        p.hold.fire = 1;
        t.it = null;
        t.fire = 0;
        this.pick(p);
      } else this.deny(p);
      return;
    }
    const k = T.k,
      g = CRATE[k];
    if (g) {
      if (!h) {
        p.hold = { k: g };
        return this.pick(p);
      }
      if (h.k === 'plate' && canAdd(h.c, g)) {
        h.c.push(g);
        return this.put(p);
      }
      if (h.k === 'pan' && !h.c && g === 'patty') {
        h.c = g;
        h.p = 0;
        return this.put(p);
      }
      if (h.k === g) {
        p.hold = null;
        return this.put(p);
      }
      return this.deny(p);
    }
    switch (k) {
      case 'T':
        if (!h || h.k === 'dirty') return this.deny(p);
        if (h.k === 'plate') {
          if (!h.c.length) return this.deny(p);
          h.c = [];
        } else if (h.k === 'pan') {
          if (!h.c && !h.fire) return this.deny(p);
          if (h.fire) p.st.fire++;
          h.c = null;
          h.p = 0;
          delete h.fire;
        } else p.hold = null;
        return void this.ev.push(['trash', T.x, T.z]);
      case 'D':
        if (!h && t.n) {
          p.hold = { k: 'dirty', n: t.n };
          t.n = 0;
          return this.pick(p);
        }
        if (h && h.k === 'dirty') {
          h.n += t.n;
          t.n = 0;
          return this.pick(p);
        }
        return this.deny(p);
      case 'K':
        if (h && h.k === 'dirty') {
          t.n += h.n;
          p.hold = null;
          this.ev.push(['splash', T.x, T.z]);
          return;
        }
        if (h || !t.n) this.deny(p);
        return;
      case 'P':
        if (!h) {
          if (t.n) {
            t.n--;
            p.hold = { k: 'plate', c: [] };
            return this.pick(p);
          }
          return this.deny(p);
        }
        if (h.k === 'plate' && !h.c.length) {
          t.n++;
          p.hold = null;
          return this.put(p);
        }
        if (t.n) {
          const q = { k: 'plate', c: [] },
            m = this.merge(q, h);
          if (m === 1) {
            t.n--;
            p.hold = q;
            return this.put(p);
          }
        }
        return this.deny(p);
      case 'V':
        if (!h || h.k !== 'plate' || !h.c.length) return this.deny(p);
        return this.serve(p, h, T);
      case 'G':
        if (!t.it) {
          if (h && h.k === 'pan') {
            t.it = h;
            p.hold = null;
            if (h.fire) {
              t.fire = 1;
              t.ft = 0;
              delete h.fire;
            }
            return this.put(p);
          }
          return this.deny(p);
        }
        if (!h) {
          if (t.it.c) {
            p.hold = t.it;
            t.it = null;
            return this.pick(p);
          }
          return this.deny(p);
        }
        if (h.k === 'patty' && !t.it.c) {
          t.it.c = 'patty';
          t.it.p = 0;
          p.hold = null;
          p.st.cook++;
          return void this.ev.push(['sear', T.x, T.z]);
        }
        if (h.k === 'plate' && this.merge(h, t.it)) return this.pick(p);
        return this.deny(p);
      case 'F':
        if (!t.it) {
          if (h && h.k === 'potato_c') {
            t.it = h;
            t.p = 0;
            p.hold = null;
            p.st.cook++;
            return void this.ev.push(['sear', T.x, T.z]);
          }
          return this.deny(p);
        }
        if (t.it.k === 'potato_c') return this.deny(p);
        if (!h) {
          p.hold = t.it;
          t.it = null;
          t.p = 0;
          return this.pick(p);
        }
        if (h.k === 'plate' && this.merge(h, t.it)) {
          t.it = null;
          t.p = 0;
          return this.pick(p);
        }
        return this.deny(p);
      case 'b':
        if (!t.it) {
          if (h && (CHOP[h.k] || /^(lettuce|tomato|onion|potato)_c$/.test(h.k))) {
            t.it = h;
            t.p = 0;
            p.hold = null;
            return this.put(p);
          }
          return this.deny(p);
        }
        if (CHOP[t.it.k]) {
          if (h) this.deny(p);
          return;
        } // hold to chop
        if (!h) {
          p.hold = t.it;
          t.it = null;
          return this.pick(p);
        }
        if (h.k === 'plate' && this.merge(h, t.it)) {
          t.it = null;
          return this.pick(p);
        }
        return this.deny(p);
      default: // plain counter
        if (!t.it) {
          if (!h) return;
          t.it = h;
          p.hold = null;
          if (h.fire) {
            t.fire = 1;
            t.ft = 0;
            delete h.fire;
          }
          return this.put(p);
        }
        if (!h) {
          p.hold = t.it;
          t.it = null;
          return this.pick(p);
        }
        if (t.it.k === 'plate') {
          const m = this.merge(t.it, h);
          if (m) {
            if (m === 1) p.hold = null;
            return this.put(p);
          }
        }
        if (h.k === 'plate') {
          const m = this.merge(h, t.it);
          if (m) {
            if (m === 1) t.it = null;
            return this.pick(p);
          }
        }
        if (t.it.k === 'pan' && !t.it.c && h.k === 'patty') {
          t.it.c = 'patty';
          t.it.p = 0;
          p.hold = null;
          return this.put(p);
        }
        if (h.k === 'pan' && !h.c && t.it.k === 'patty') {
          h.c = 'patty';
          h.p = 0;
          t.it = null;
          return this.put(p);
        }
        if (h.k === 'dirty' && t.it.k === 'dirty') {
          t.it.n += h.n;
          p.hold = null;
          return this.put(p);
        }
        return this.deny(p);
    }
  }
  serve(p, h, T) {
    if (this.ph === 'lobby') {
      p.hold = null;
      this.dq.push(2);
      this.ev.push(['serve', T.x, T.z, 0, 0, p.id, 1]);
      return;
    }
    const s = key(h.c),
      o = this.od.filter((o) => key(RECIPES[o.r][1]) === s).sort((a, b) => a.t - b.t)[0];
    if (!o) {
      this.combo = 0;
      this.ev.push(['wrong', T.x, T.z]);
      return;
    }
    this.od.splice(this.od.indexOf(o), 1);
    p.hold = null;
    p.st.serve++;
    this.served++;
    this.combo++;
    this.best = Math.max(this.best, this.combo);
    const m = this.mult(),
      pay = Math.round(RECIPES[o.r][3] * (1 + (0.6 * o.t) / o.T) * m);
    this.money += pay;
    this.dq.push(5);
    this.ev.push(['serve', T.x, T.z, pay, o.id, p.id, m]);
    if (!this.od.length && this.left > 0) this.next = Math.min(this.next, 2.5);
  }
  mult() {
    return Math.min(4, 1 + 0.5 * Math.floor(this.combo / 2));
  }
  ignite(i) {
    const t = this.tl[i];
    t.fire = 1;
    t.ft = 0;
    if (t.it && t.it.k === 'pan' && t.it.c) t.it.c = 'patty_b';
    this.ev.push(['burn', TILES[i].x, TILES[i].z]);
  }
  step() {
    const dt = DT,
      P = [...this.pl.values()];
    for (const p of P) {
      stepBody(p, p.inp.x, p.inp.z);
      if (p.hold && p.hold.k === 'pan' && p.hold.fire) p.fireT = (p.fireT || 0) + dt;
    }
    for (let i = 0; i < P.length; i++)
      for (let j = i + 1; j < P.length; j++) {
        const a = P[i],
          b = P[j];
        let dx = b.x - a.x,
          dz = b.z - a.z,
          d = Math.hypot(dx, dz);
        if (d >= R * 2) continue;
        if (d < 1e-4) {
          dx = 1;
          dz = 0;
          d = 1;
        } else {
          dx /= d;
          dz /= d;
        }
        const o = (R * 2 - Math.hypot(b.x - a.x, b.z - a.z)) / 2;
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
    for (const p of P) {
      if (p.bt > 0) p.bt -= dt;
      p.work = 0;
      if (!p.inp.e) continue;
      const h = p.hold;
      if (h && h.k === 'ext') {
        p.work = 3;
        const T = this.fireAhead(p);
        if (T) {
          const t = this.tl[T.i];
          t.ft = 0;
          t.fire -= dt * 0.95;
          if (t.fire <= 0) {
            t.fire = 0;
            p.st.fire++;
            this.ev.push(['out', T.x, T.z]);
          }
        }
        continue;
      }
      if (h) continue;
      const i = findTarget(p),
        T = TILES[i];
      if (!T) continue;
      const t = this.tl[i];
      if (t.fire) continue;
      if (T.k === 'b' && t.it && CHOP[t.it.k]) {
        p.work = 1;
        t.p += dt / 1.9;
        if (t.p >= 1) {
          t.p = 0;
          t.it = { k: t.it.k + '_c' };
          p.st.chop++;
          this.ev.push(['done', T.x, T.z]);
        }
      } else if (T.k === 'K' && t.n) {
        p.work = 2;
        t.p += dt / 2.1;
        if (t.p >= 1) {
          t.p = 0;
          t.n--;
          this.tl[TILES.find((q) => q.k === 'P').i].n++;
          p.st.wash++;
          this.ev.push(['washed', T.x, T.z]);
        }
      }
    }
    const bt = this.burnTime();
    this.tl.forEach((t, i) => {
      const T = TILES[i];
      if (t.fire) {
        t.fire = Math.min(1, t.fire + dt * 0.12);
        t.ft += dt;
        if (t.ft > 9) {
          t.ft = 0;
          const nb = TILES.filter(
            (q) =>
              Math.abs(q.x - T.x) + Math.abs(q.z - T.z) === 1 && /[cGFb]/.test(q.k) && !this.tl[q.i].fire,
          );
          if (nb.length) {
            this.ignite(nb[(Math.random() * nb.length) | 0].i);
            this.ev.push(['spread']);
          }
        }
        return;
      }
      if (T.k === 'G' && t.it && t.it.c && t.it.c !== 'patty_b') {
        const a = t.it;
        a.p += dt / (a.p < 1 ? 7 : bt);
        if (a.c === 'patty' && a.p >= 1) {
          a.c = 'patty_c';
          this.ev.push(['cooked', T.x, T.z]);
        }
        if (a.p >= 2) {
          this.blame(T);
          this.ignite(i);
        }
      }
      if (T.k === 'F' && t.it && t.it.k !== 'fries_b') {
        t.p += dt / (t.p < 1 ? 6 : bt * 1.15);
        if (t.it.k === 'potato_c' && t.p >= 1) {
          t.it = { k: 'fries' };
          this.ev.push(['cooked', T.x, T.z]);
        }
        if (t.p >= 2) {
          t.it = { k: 'fries_b' };
          this.blame(T);
          this.ignite(i);
        }
      }
    });
    for (let i = this.dq.length; i--;)
      if ((this.dq[i] -= dt) <= 0) {
        this.dq.splice(i, 1);
        this.tl[TILES.find((q) => q.k === 'D').i].n++;
        this.ev.push(['dirty']);
      }
    if (this.ph === 'prep') {
      if ((this.tm -= dt) <= 0) this.ph = 'play';
    } else if (this.ph === 'play') {
      if (this.left > 0 && this.od.length < 6 && (this.next -= dt) <= 0) this.spawn();
      if (this.haz > 0 && (this.haz -= dt) <= 0) {
        const c = TILES.filter(
          (T) => T.k === 'G' && !this.tl[T.i].fire && !(this.tl[T.i].it && this.tl[T.i].it.c),
        );
        if (c.length) {
          this.ignite(c[(Math.random() * c.length) | 0].i);
          this.ev.push(['hazard']);
        }
      }
      for (const o of [...this.od])
        if ((o.t -= dt) <= 0) {
          this.od.splice(this.od.indexOf(o), 1);
          this.strikes++;
          this.combo = 0;
          this.ev.push(['expire', o.id]);
          if (this.strikes >= 3) {
            this.finish();
            return;
          }
        }
      if (!this.left && !this.od.length) {
        const b = 5 + this.day * 5;
        this.money += b;
        this.ev.push(['clear', this.day, b]);
        this.day++;
        this.ph = 'break';
        this.tm = 4;
      }
    } else if (this.ph === 'break') {
      if ((this.tm -= dt) <= 0) {
        this.ph = 'prep';
        this.tm = 4;
        this.beginDay();
      }
    }
  }
  blame(T) {
    let b = null,
      d = 1e9;
    for (const p of this.pl.values()) {
      const q = Math.hypot(p.x - T.x, p.z - T.z);
      if (q < d) {
        d = q;
        b = p;
      }
    }
    if (b) b.st.burn++;
  }
  finish() {
    this.ph = 'over';
    this.od = [];
    const P = [...this.pl.values()],
      tot = (k) => P.reduce((a, p) => a + p.st[k], 0) || 1;
    const TT = [
        ['serve', 'Head Chef', 1.15],
        ['wash', 'Dishwasher MVP', 1],
        ['burn', 'Kitchen Menace', 0.95],
        ['chop', 'Chop Champion', 1],
        ['cook', 'Grill Sergeant', 1],
        ['fire', 'Fire Marshal', 1.05],
        ['bump', 'Human Bumper Car', 0.8],
      ],
      c = [];
    for (const p of P) for (const [k, n, w] of TT) if (p.st[k]) c.push([p.id, n, (p.st[k] / tot(k)) * w]);
    c.sort((a, b) => b[2] - a[2]);
    const got = {},
      used = {};
    for (const [i, n] of c)
      if (!got[i] && !used[n]) {
        got[i] = n;
        used[n] = 1;
      }
    this.res = {
      day: this.day - 1,
      money: this.money,
      served: this.served,
      best: this.best,
      list: P.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        title: got[p.id] || 'Moral Support',
        st: p.st,
        sc: p.st.serve * 4 + p.st.cook * 2 + p.st.chop * 1.5 + p.st.wash * 2 + p.st.fire * 2 - p.st.burn,
      })).sort((a, b) => b.sc - a.sc),
    };
    this.ev.push(['over']);
  }
  snap() {
    const r = (v) => Math.round(v * 1000) / 1000;
    return {
      ph: this.ph,
      tm: r(this.tm),
      day: this.day,
      m: this.money,
      s: this.strikes,
      cb: this.combo,
      mu: this.mult(),
      left: this.left || 0,
      od: this.od.map((o) => [o.id, o.r, r(o.t), r(o.T)]),
      tl: this.tl
        .map((t, i) => [i, t.it, t.n, r(t.p), r(t.fire)])
        .filter((a) => a[1] || a[2] || a[3] || a[4]),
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
        w: p.work,
        ack: p.ack,
      })),
      res: this.ph === 'over' ? this.res : null,
    };
  }
}
