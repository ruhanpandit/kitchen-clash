// All sound effects and music, synthesized with Web Audio.
'use strict';

const Snd = {
  ctx: null,
  mute: false,
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    const c = (this.ctx = new A());
    this.out = c.createGain();
    this.out.gain.value = this.mute ? 0 : 0.55;
    const cp = c.createDynamicsCompressor();
    this.out.connect(cp);
    cp.connect(c.destination);
    const b = (this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.siz = this.loop('highpass', 3800, 0.5);
    this.fry = this.loop('bandpass', 520, 1.2);
    this.wat = this.loop('bandpass', 1500, 0.7);
    this.spr = this.loop('bandpass', 2600, 0.4);
    this.nt = c.currentTime + 0.1;
    this.beat = 0;
  },
  loop(ty, f, q) {
    const c = this.ctx,
      s = c.createBufferSource(),
      fl = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.noise;
    s.loop = true;
    fl.type = ty;
    fl.frequency.value = f;
    fl.Q.value = q;
    g.gain.value = 0;
    s.connect(fl);
    fl.connect(g);
    g.connect(this.out);
    s.start(0, Math.random() * 2);
    return g;
  },
  tone(f, d, ty = 'sine', v = 0.3, at = 0, f2) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + at,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = ty;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    o.connect(g);
    g.connect(this.out);
    o.start(t);
    o.stop(t + d + 0.02);
  },
  hiss(d, f, v = 0.3, ty = 'bandpass', at = 0, q = 1, f2) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + at,
      s = c.createBufferSource(),
      fl = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.noise;
    fl.type = ty;
    fl.Q.value = q;
    fl.frequency.setValueAtTime(f, t);
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    s.connect(fl);
    fl.connect(g);
    g.connect(this.out);
    s.start(t, Math.random());
    s.stop(t + d);
  },
  chop() {
    this.hiss(0.05, 2300, 0.5, 'bandpass', 0, 1.5);
    this.tone(190, 0.07, 'triangle', 0.4, 0, 90);
  },
  ding() {
    for (const [f, v] of [
      [2093, 0.28],
      [4186, 0.13],
      [5587, 0.07],
      [6271, 0.04],
    ])
      this.tone(f, 1.3, 'sine', v);
    this.hiss(0.02, 6000, 0.2);
  },
  cash(m) {
    [659, 784, 988, 1319].forEach((f, i) =>
      this.tone(f * (1 + (m - 1) * 0.06), 0.16, 'square', 0.07, 0.12 + i * 0.055),
    );
    this.hiss(0.18, 7000, 0.12, 'highpass', 0.1);
  },
  splash() {
    this.hiss(0.4, 900, 0.5, 'bandpass', 0, 0.8, 2600);
    this.tone(420, 0.13, 'sine', 0.15, 0.05, 900);
  },
  jingle(n, ty = 'triangle', v = 0.2, s = 0.11) {
    n.forEach((f, i) => f && this.tone(f, s * 2.4, ty, v, i * s));
  },
  play(e) {
    if (!this.ctx) return;
    switch (e[0]) {
      case 'pick':
        this.tone(420, 0.08, 'sine', 0.25, 0, 700);
        break;
      case 'put':
        this.tone(260, 0.08, 'sine', 0.3, 0, 150);
        this.hiss(0.03, 1500, 0.12);
        break;
      case 'deny':
        this.tone(170, 0.11, 'square', 0.07);
        this.tone(130, 0.14, 'square', 0.07, 0.09);
        break;
      case 'sear':
        this.hiss(0.8, 5200, 0.4, 'highpass');
        break;
      case 'done':
        this.jingle([880, 1320], 'sine', 0.18, 0.06);
        break;
      case 'cooked':
        this.jingle([1175, 1175, 1568], 'sine', 0.2, 0.09);
        break;
      case 'splash':
      case 'washed':
        this.splash();
        if (e[0] === 'washed') this.tone(1760, 0.25, 'sine', 0.14, 0.2);
        break;
      case 'serve':
        this.ding();
        this.cash(e[6] || 1);
        break;
      case 'wrong':
        this.jingle([220, 185], 'sawtooth', 0.1, 0.14);
        break;
      case 'order':
        this.jingle([784, 1047], 'triangle', 0.18, 0.09);
        this.hiss(0.12, 3500, 0.1);
        break;
      case 'expire':
        this.jingle([392, 349, 311, 233], 'sawtooth', 0.11, 0.13);
        break;
      case 'burn':
        this.hiss(0.7, 500, 0.7, 'lowpass', 0, 1, 120);
        break;
      case 'out':
        this.hiss(0.9, 3500, 0.3, 'highpass');
        break;
      case 'trash':
        this.tone(110, 0.18, 'triangle', 0.4, 0, 60);
        this.hiss(0.12, 900, 0.25);
        break;
      case 'bump':
        this.tone(150, 0.16, 'sine', 0.55, 0, 70);
        this.tone(520, 0.1, 'triangle', 0.12, 0, 260);
        break;
      case 'dash':
        this.hiss(0.2, 700, 0.3, 'bandpass', 0, 1, 2400);
        break;
      case 'dirty':
        this.tone(1500, 0.07, 'triangle', 0.14);
        this.tone(1240, 0.09, 'triangle', 0.14, 0.07);
        break;
      case 'day':
        this.jingle([523, 659, 784, 1047, 0, 784, 1047], 'triangle', 0.24, 0.1);
        break;
      case 'clear':
        this.jingle([523, 523, 523, 698, 880, 0, 784, 880, 1047], 'triangle', 0.24, 0.1);
        break;
      case 'join':
        this.jingle([523, 784], 'sine', 0.2, 0.08);
        break;
      case 'leave':
        this.jingle([523, 392], 'sine', 0.2, 0.08);
        break;
      case 'over':
        this.jingle([523, 494, 440, 392, 0, 330, 0, 262], 'sawtooth', 0.13, 0.17);
        break;
    }
  },
  update(o) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime,
      s = (g, v) => g.gain.setTargetAtTime(v, t, 0.08);
    s(this.siz, o.cook ? (0.05 + 0.035 * o.cook) * (0.75 + Math.random() * 0.5) : 0);
    s(this.fry, o.fry ? 0.2 + 0.1 * o.fry * Math.random() : 0);
    s(this.wat, o.wash ? 0.13 + Math.random() * 0.09 : 0);
    s(this.spr, o.spray ? 0.3 : 0);
    if (o.fry && Math.random() < 0.22)
      this.tone(180 + Math.random() * 340, 0.05, 'sine', 0.09, 0, 500 + Math.random() * 300);
    if (o.fire && t > (this.al || 0)) {
      this.al = t + 0.62;
      this.tone(1180, 0.16, 'square', 0.07);
      this.tone(930, 0.16, 'square', 0.07, 0.2);
    }
    // diner jukebox: swung walking bass with off-beat chords
    if (t > this.nt + 1) this.nt = t + 0.05;
    while (this.nt < t + 0.15) {
      const b = this.beat++,
        ch = [
          [130.8, 1],
          [110, 0],
          [146.8, 0],
          [98, 1],
        ][(b >> 3) & 3],
        r = ch[0],
        th = ch[1] ? 1.26 : 1.189,
        sw = 60 / 138 / 2,
        at = this.nt - t,
        v = o.play ? 1 : 0.55;
      if (b % 2 === 0)
        this.tone(
          [r, r * th, r * 1.498, r * 1.682][(b >> 1) & 3] / (r > 120 ? 2 : 1),
          0.24,
          'triangle',
          0.17 * v,
          at,
        );
      else {
        for (const m of [1, th, 1.498]) this.tone(r * 2 * m, 0.1, 'triangle', 0.032 * v, at);
      }
      this.hiss(0.04, 8000, (b % 4 === 2 ? 0.05 : 0.02) * v, 'highpass', at);
      this.nt += b % 2 ? sw * 0.7 : sw * 1.3;
    }
  },
  toggle() {
    this.mute = !this.mute;
    if (this.out) this.out.gain.value = this.mute ? 0 : 0.55;
    $('bSnd').innerHTML = this.mute ? '&#128263;' : '&#128266;';
  },
};
const $ = (i) => document.getElementById(i);
