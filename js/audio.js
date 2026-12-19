// All sound is synthesised with the Web Audio API. Nothing is downloaded.
import { clamp, lerp } from './mesh.js';
import { BeatBox, STATIONS, BEATS, itemName, itemBy, FILE_GAIN } from './beats.js';

const R = (a, b) => a + Math.random() * (b - a);
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

class AudioSystem {
  constructor() { this.ctx = null; this.engines = {}; this.cfg = { master: .8, music: .45, musicOn: true, sfx: .85 }; this.combo = 0; }

  /** Must run from a click or key press. */
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(), g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.ratio.value = 5; this.out.attack.value = .004; this.out.release.value = .16;
    this.master = g(this.cfg.master); this.out.connect(this.master); this.master.connect(c.destination);
    this.sfx = g(this.cfg.sfx); this.sfx.connect(this.out); this.music = g(0); this.music.connect(this.out);
    // your own songs skip the effects compressor so engines can't push them down; a light limiter keeps peaks clean
    this.trackIn = g(1); this.trackLP = c.createBiquadFilter(); this.trackLP.type = 'lowpass'; this.trackLP.frequency.value = 20000; this.trackVol = g(0); const lim = c.createDynamicsCompressor(); lim.threshold.value = -2; lim.ratio.value = 14; lim.attack.value = .002; lim.release.value = .2;
    this.trackIn.connect(this.trackLP); this.trackLP.connect(this.trackVol); this.trackVol.connect(lim); lim.connect(this.master);
    this.world = c.createBiquadFilter(); this.world.type = 'lowpass'; this.world.frequency.value = 20000; this.world.connect(this.sfx); // muffled in slow motion
    const len = c.sampleRate * 2, b = this.noise = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3); }
    this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = g(.35); this.verb.connect(vg); vg.connect(this.sfx);
    const loop = (type, f, q, vol = 0, dest = this.world) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = R(.9, 1.1); const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const a = g(vol); s.connect(fl); fl.connect(a); a.connect(dest); s.start(0, Math.random()); return { f: fl.frequency, g: a.gain }; };
    this.wind = loop('bandpass', 500, .5); this.tyre = loop('lowpass', 260, .4); this.skid1 = loop('bandpass', 1150, 7); this.skid2 = loop('bandpass', 1900, 9); this.hiss = loop('highpass', 5200, .3); this.city = loop('lowpass', 190, .3, .0); this.whistle = loop('bandpass', 2600, 12);
    this.boostN = loop('bandpass', 900, 1.2);
    this.applyVolumes(); this.ambient(); this.startMusic(); this.onStart?.();
  }
  set(k, v) { this.cfg[k] = v; this.applyVolumes(); }
  applyVolumes() { if (!this.ctx) return; const t = this.ctx.currentTime; this.master.gain.setTargetAtTime(this.cfg.master, t, .04); this.sfx.gain.setTargetAtTime(this.cfg.sfx, t, .04); const m = this.cfg.musicOn && !this.radioOff ? this.cfg.music : 0; this.music.gain.setTargetAtTime(m * 1.15, t, .12); this.trackVol.gain.setTargetAtTime(m * 1.3, t, .12); }
  /** Tune the radio. 'tapes' routes the player's own songs; 'off' is silence. */
  setStation(id, quiet) {
    const S = STATIONS.find(s => s.id === id) || STATIONS[0]; this.station = S.id; this.own = S.id === 'tapes'; this.radioOff = S.id === 'off';
    this.stopRadio(); if (S.items && this.ctx) { this.queue = [...S.items].sort(() => Math.random() - .5); this.qi = 0; this.fails = 0; this.playItem(); }
    this.applyVolumes(); if (!quiet && this.ctx) this.tune(); this.onStation?.(S); return S;
  }
  stopRadio() { this.beats?.stop(); if (this.radioEl) this.radioEl.pause(); this.item = null; }
  /** Play the current queue entry: a live-synthesised beat or one of the music files. */
  playItem() {
    const it = this.item = this.queue[this.qi % this.queue.length];
    if (it.s !== undefined) { if (this.radioEl) this.radioEl.pause(); this.beats.play(it.s, this.ctx.currentTime + .08); }
    else {
      this.beats.stop(); let el = this.radioEl;
      if (!el) { el = this.radioEl = new Audio(); el.preload = 'auto'; el.preservesPitch = true; this.radioGain = this.ctx.createGain(); this.ctx.createMediaElementSource(el).connect(this.radioGain); this.radioGain.connect(this.trackIn); el.onended = () => this.nextItem(); el.onerror = () => { if (++this.fails < 6) setTimeout(() => this.nextItem(), 400); }; el.onplaying = () => { this.fails = 0; }; }
      this.radioGain.gain.setValueAtTime(FILE_GAIN[it.f] ?? .5, this.ctx.currentTime); el.src = 'music/' + it.f + '.mp3'; if (this.cfg.musicOn) el.play().catch(() => {});
    }
    this.onTrack?.(itemName(it), itemBy(it));
  }
  nextItem() { if (!this.queue?.length || !STATIONS.find(s => s.id === this.station)?.items) return; this.qi++; this.playItem(); }
  setMusicOn(on) { if (this.radioEl && this.item?.f) on ? this.radioEl.play().catch(() => {}) : this.radioEl.pause(); 
  }
  tune() { this.burst(0, .35, .18, { f: 2600, q: .6, dest: this.music }); this.tone(1400, .02, .08, .04, { type: 'square', lp: 3000, dest: this.music }); }

  // ---------------------------------------------------------------- engines
  /** Render a loop of exhaust pulses at 3000 rpm. Cylinder count, spacing, resonance and roughness differ per car. */
  engineBuffer(e, harsh) {
    const c = this.ctx, sr = c.sampleRate, cycle = 60 / 3000 * 2, N = 10, len = Math.round(cycle * N * sr), b = c.createBuffer(1, len, sr), d = b.getChannelData(0);
    let seed = e.f1 * 13 + e.cyl; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const off = [], amp = []; for (let i = 0; i < e.cyl; i++) { off.push((rnd() - .5) * e.uneven * .5); amp.push(1 - rnd() * e.uneven * 1.5); }
    const tail = Math.floor(sr * .05);
    for (let n = 0; n < N; n++) for (let i = 0; i < e.cyl; i++) {
      const t0 = (n + (i + off[i]) / e.cyl) * cycle + (rnd() - .5) * .0005, a = amp[i] * (1 + (rnd() - .5) * .2), s0 = Math.round(t0 * sr);
      for (let k = 0; k < tail; k++) { const t = k / sr, env = Math.exp(-t * e.dec) * Math.min(1, k / 8); let v = Math.sin(6.2832 * e.f1 * t) + .55 * Math.sin(6.2832 * e.f2 * t + .6) * Math.exp(-t * e.dec * .7); if (harsh) v += .32 * Math.sin(6.2832 * e.f2 * 2.3 * t) * Math.exp(-t * e.dec) + (rnd() - .5) * .5 * Math.exp(-t * 220); d[(s0 + k + len) % len] += v * env * a; }
    }
    let mean = 0, pk = 0; for (const v of d) mean += v; mean /= len; for (let i = 0; i < len; i++) { d[i] = Math.tanh((d[i] - mean) * (harsh ? e.drive : .7)); pk = Math.max(pk, Math.abs(d[i])); } for (let i = 0; i < len; i++) d[i] /= pk || 1; return b;
  }
  engine(car, ex) {
    if (!this.ctx) return; this.engineOff(.08); const c = this.ctx, e = ex && ex.id !== 'stock' ? { ...car.engine, ...ex.mod(car.engine) } : car.engine, key = car.id + ':' + (ex?.id || 'stock'), b = this.engines[key] ??= [this.engineBuffer(e, false), this.engineBuffer(e, true)];
    const mix = c.createGain(); mix.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .8; lp.frequency.value = 500; const body = c.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = e.f1 * 1.5; body.gain.value = 5; body.Q.value = .9;
    const mk = bf => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = bf; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(lp); s.start(); return { s, g }; };
    const soft = mk(b[0]), hard = mk(b[1]); lp.connect(body); body.connect(mix); mix.connect(this.world);
    const tb = c.createOscillator(), tg = c.createGain(); tb.type = 'sine'; tg.gain.value = 0; tb.connect(tg); tg.connect(mix); tb.start();
    this.eng = { e, car, mix, lp, soft, hard, tb, tg }; return this.eng;
  }
  engineOff(t = .25) { const e = this.eng; if (!e) return; this.eng = null; const n = this.ctx.currentTime; e.mix.gain.cancelScheduledValues(n); e.mix.gain.setTargetAtTime(0, n, t / 3); for (const s of [e.soft.s, e.hard.s, e.tb]) s.stop(n + t + .1); }

  /** Called every frame with the driving state. */
  drive(o) {
    if (!this.ctx) return; const t = this.ctx.currentTime, set = (p, v, k = .04) => p.setTargetAtTime(v, t, k), E = this.eng, sl = o.slow ?? 1;
    if (E) {
      const { e } = E, rn = clamp(o.rpm / o.redline), rate = o.rpm / 3000 * lerp(.45, 1, sl);
      set(E.soft.s.playbackRate, rate, .025); set(E.hard.s.playbackRate, rate, .025); set(E.soft.g.gain, (1 - o.load * .75) * .6); set(E.hard.g.gain, .12 + o.load * .7);
      set(E.lp.frequency, 260 + e.tone * (.25 + rn * 1.5) * (.45 + o.load * .75)); set(E.mix.gain, e.gain * (o.vol ?? 1) * (.16 + rn * .13 + o.load * .12));
      if (e.turbo) { set(E.tb.frequency, 1800 + rn * 5200 * e.turbo); set(E.tg.gain, o.load * rn * .035 * e.turbo); }
    }
    const v = clamp(o.v / 75); set(this.wind.g, v * v * .34, .1); set(this.wind.f, 350 + v * 900, .1); set(this.tyre.g, Math.min(1, o.v / 25) * .15, .1); set(this.hiss.g, v * .035, .1); // wet-road hiss
    const k = clamp(o.skid ?? 0); set(this.skid1.g, k * .5, .03); set(this.skid2.g, k * k * .28, .03); set(this.skid1.f, 1000 + v * 330 + Math.sin(t * 23) * 50, .02);
    set(this.boostN.g, o.boost ? .13 : 0, .08); set(this.boostN.f, 700 + v * 1500, .1); set(this.world.frequency, sl < .9 ? 420 : 20000, .05); set(this.trackLP.frequency, o.cine ? 480 : sl < .9 ? 1600 : 20000, o.cine ? .12 : .25); // jumps: muffle the music for a cinematic beat
  }
  quiet() { if (!this.ctx) return; this.engineOff(); this.drive({ rpm: 0, redline: 1, load: 0, v: 0, skid: 0 }); }

  // ---------------------------------------------------------------- one-shots
  tone(f, t0, len, vol, o = {}) {
    const c = this.ctx, s = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0; s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide ?? len));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (o.atk ?? .004)); g.gain.exponentialRampToValueAtTime(.0001, t + len); let n = s; if (o.lp) { const f2 = c.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.lp; s.connect(f2); n = f2; } n.connect(g); this.route(g, o); s.start(t); s.stop(t + len + .05);
  }
  burst(t0, len, vol, o = {}) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + t0; s.buffer = this.noise; s.playbackRate.value = o.rate ?? 1; f.type = o.type || 'bandpass'; f.Q.value = o.q ?? .8; f.frequency.setValueAtTime(o.f ?? 1000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.atk ?? .003)); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(g); this.route(g, o); s.start(t, Math.random()); s.stop(t + len + .05);
  }
  route(g, o) { let n = g; if (o.pan !== undefined && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); g.connect(p); n = p; } n.connect(o.dest || this.sfx); if (o.verb) n.connect(this.verb); }

  click() { if (this.ctx) { this.tone(190, 0, .07, .22, { type: 'square', to: 90, lp: 900 }); this.burst(0, .03, .12, { f: 3000 }); } }
  hover() { if (this.ctx) this.burst(0, .025, .05, { f: 4200, q: 3 }); }
  deny() { if (this.ctx) { this.tone(130, 0, .14, .22, { type: 'sawtooth', lp: 700 }); this.tone(98, .1, .2, .22, { type: 'sawtooth', lp: 600 }); } }
  buy() { if (this.ctx) { [60, 67, 72, 76, 79, 84].forEach((m, i) => this.tone(mtof(m), i * .065, .5, .13, { type: 'triangle', verb: 1 })); this.burst(.02, .25, .18, { f: 6000, q: 2 }); this.tone(55, 0, .6, .4, { to: 38 }); } }
  shift() { if (this.ctx) this.burst(0, .07, .1, { f: 500, to: 180, type: 'lowpass' }); }
  pop(load) { if (this.ctx) { this.burst(0, .06, .22 * load, { f: 420, to: 120, type: 'lowpass', dest: this.world }); if (Math.random() < .6) this.burst(.07, .05, .15 * load, { f: 600, to: 140, type: 'lowpass', dest: this.world }); } }
  /** Rising pentatonic chime; climbs with the combo. */
  score(tier, combo) {
    if (!this.ctx) return; const sc = [0, 3, 5, 7, 10], i = Math.min(combo, 16), n = 64 + sc[i % 5] + 12 * Math.floor(i / 5) * .999, notes = [n, n + 7, n + 12, n + 15].slice(0, 1 + tier);
    notes.forEach((m, k) => { this.tone(mtof(m), k * .045, .42, .13, { type: 'triangle', verb: 1 }); this.tone(mtof(m + 12), k * .045, .2, .05, { verb: 1 }); }); this.burst(0, .16, .1 + tier * .04, { f: 2400, to: 7000, q: 1.5 }); if (tier > 1) this.tone(70, 0, .3, .4, { to: 40 });
  }
  comboUp(m) { if (this.ctx) { this.tone(mtof(52 + m), 0, .5, .12, { type: 'sawtooth', lp: 1800, to: mtof(64 + m), glide: .12, verb: 1 }); this.tone(60, 0, .35, .4, { to: 36 }); } }
  slurp() { if (!this.ctx) return; this.burst(0, .5, .4, { f: 1800, to: 300, q: 4 }); for (let i = 0; i < 6; i++) this.tone(R(500, 1100), .08 + i * .05, .08, .1, { to: R(900, 1600) }); [72, 76, 79, 84].forEach((m, i) => this.tone(mtof(m), .25 + i * .05, .35, .1, { type: 'triangle', verb: 1 })); }
  coin(i, n) { if (this.ctx) this.tone(mtof(76 + (i % 5) * 2 + Math.floor(i / 5) * 2), 0, .18, .07, { type: 'triangle', verb: 1 }); }
  /** v1.5 sounds */
  cash(i = 0) { if (this.ctx) { this.tone(mtof(84 + (i % 4) * 2), 0, .16, .08, { type: 'square', lp: 4200 }); this.tone(mtof(91 + (i % 4) * 2), .045, .22, .07, { type: 'triangle', verb: 1 }); } }
  bag() { if (!this.ctx) return; this.burst(0, .12, .35, { f: 3200, q: 1.5 }); [72, 76, 79, 84, 88].forEach((m, i) => this.tone(mtof(m), .05 + i * .045, .5, .1, { type: 'triangle', verb: 1 })); this.tone(70, 0, .45, .5, { to: 40 }); }
  levelUp() { if (!this.ctx) return; [[60, 0], [64, .09], [67, .18], [72, .27], [76, .4], [79, .4], [84, .4]].forEach(([m, t]) => this.tone(mtof(m), t, .9, .11, { type: 'sawtooth', lp: 2600, verb: 1 })); this.burst(.38, .6, .18, { f: 7000, q: 1.2, verb: 1 }); this.tone(65, .38, .8, .5, { to: 35 }); }
  vip() { if (this.ctx) [88, 91, 96].forEach((m, i) => this.tone(mtof(m), i * .07, .35, .07, { type: 'triangle', verb: 1 })); }
  launch() { if (!this.ctx) return; this.burst(0, .5, .3, { f: 900, to: 3200, q: 1, dest: this.world }); this.tone(90, 0, .3, .35, { to: 160, dest: this.world }); }
  land(k) { if (!this.ctx) return; this.tone(70, 0, .35, .7 * k, { to: 30, dest: this.world }); this.burst(0, .18, .4 * k, { f: 600, to: 150, type: 'lowpass', dest: this.world }); }
  flutter(k = 1) { if (!this.ctx) return; for (let i = 0; i < 7; i++) this.burst(i * .045, .035, .12 * k * (1 - i / 9), { f: 1800 - i * 120, q: 4, dest: this.world }); this.burst(0, .22, .14 * k, { f: 5200, to: 2400, q: 1.4, dest: this.world }); }
  crowd(k = 1) { if (!this.ctx) return; for (let i = 0; i < 3; i++) this.burst(i * .08, 1.1 + Math.random() * .5, .12 * k, { f: 900 + Math.random() * 900, q: .7, verb: 1 }); }
  job(ok) { if (!this.ctx) return; (ok ? [67, 71, 74, 79] : [62, 58, 55]).forEach((m, i) => this.tone(mtof(m), i * .08, .4, .1, { type: 'square', lp: 2400, verb: 1 })); }
  cashed() { if (!this.ctx) return; [60, 64, 67, 72, 76].forEach((m, i) => this.tone(mtof(m), i * .03, .7, .1, { type: 'triangle', verb: 1 })); this.burst(0, .3, .2, { f: 5000, q: 2 }); this.tone(55, 0, .5, .3, { to: 40 }); }
  rattle(k) { if (this.ctx) { this.burst(0, .07, .15 + k * .25, { f: 400 + k * 600, q: 3 }); this.tone(90 + k * 60, 0, .08, .2 * k, { type: 'square', lp: 400 }); } }
  riser(len) { if (!this.ctx) return; this.burst(0, len, .35, { f: 300, to: 4000, q: 3, atk: len * .9 }); this.tone(110, 0, len, .12, { type: 'sawtooth', to: 440, lp: 1200, atk: len * .8 }); }
  reveal(r) { if (!this.ctx) return; const lv = ['common', 'rare', 'epic', 'legendary', 'mythic'].indexOf(r), base = 60 + lv * 2; [0, 4, 7, 12, 16, 19, 24].slice(0, 3 + lv).forEach((m, i) => this.tone(mtof(base + m), i * .06, 1.4, .11, { type: 'triangle', verb: 1 })); this.burst(0, .8 + lv * .3, .3 + lv * .1, { f: 6000, to: 1500, q: 1, verb: 1 }); this.tone(50, 0, 1, .5, { to: 30 }); if (lv >= 3) this.tone(mtof(base + 36), .3, 2, .05, { verb: 1 }); }
  hydraulic() { if (!this.ctx) return; this.burst(0, .25, .35, { f: 2400, to: 600, q: 1.5 }); this.tone(70, 0, .12, .4, { type: 'square', lp: 300 }); this.burst(.45, .1, .3, { f: 300, type: 'lowpass' }); this.tone(55, .45, .2, .5, { to: 35 }); }
  warp(on) { if (!this.ctx) return; const t = this.ctx.currentTime; if (on) { this.tone(880, 0, 1.2, .12, { to: 110, glide: .8, verb: 1 }); this.burst(0, 1, .25, { f: 5000, to: 300, q: 2, verb: 1 }); } else { this.tone(110, 0, .7, .1, { to: 880, glide: .5, verb: 1 }); } if (this.mus) this.mus.gain.setTargetAtTime(on ? .35 : .8, t, .3); if (this.trackLP) this.trackLP.frequency.setTargetAtTime(on ? 900 : 20000, t, .2); }
  comboLost() { if (this.ctx) this.tone(300, 0, .35, .1, { type: 'triangle', to: 110 }); }
  whoosh(pan, rel, big) { if (this.ctx) this.burst(0, big ? .55 : .34, clamp(rel / 40) * (big ? .75 : .5), { f: big ? 520 : 900, to: big ? 160 : 260, q: .7, atk: .06, pan, dest: this.world }); }
  horn(pan = 0, own = false) { if (!this.ctx) return; const b = own ? 392 : pickHorn(), l = own ? .5 : R(.35, 1.1); for (const q of [b, b * 1.26]) this.tone(q, own ? 0 : R(.05, .25), l, own ? .13 : .1, { type: 'sawtooth', lp: 1900, to: own ? q : q * .86, atk: .02, pan, verb: 1 }); }
  hit(p) { if (!this.ctx) return; this.burst(0, .22, .5 + p * .4, { f: 900, to: 150, type: 'lowpass' }); this.burst(0, .12, .3 * p + .12, { f: 3400, q: 2 }); this.tone(120, 0, .22, .5 * p + .2, { to: 45 }); for (const f of [523, 811, 1370]) this.tone(f * R(.9, 1.1), 0, R(.15, .5), .07, { type: 'square', lp: 2600 }); }
  scrape() { if (this.ctx) this.burst(0, .16, .16, { f: R(1800, 3600), q: 3 }); }
  crash() {
    if (!this.ctx) return; this.hit(1); this.burst(0, 1.6, .9, { f: 2600, to: 120, type: 'lowpass', verb: 1 }); this.tone(95, 0, 2.2, .9, { to: 26, glide: 1.6 }); for (let i = 0; i < 16; i++) this.tone(R(1800, 6500), R(.05, 1.1), R(.05, .25), .035, { type: 'triangle', pan: R(-.8, .8), verb: 1 });
  }
  explosion() { if (!this.ctx) return; this.burst(0, 3.2, 1, { f: 1400, to: 45, type: 'lowpass', atk: .01, verb: 1 }); this.burst(0, .5, .8, { f: 3800, to: 500, type: 'lowpass' }); this.tone(72, 0, 2.6, 1, { to: 22, glide: 1.4 }); }
  wasted() { if (!this.ctx) return; for (const m of [26, 33, 38, 41]) this.tone(mtof(m), 0, 4.2, .16, { type: 'sawtooth', lp: 420, atk: .03, verb: 1 }); this.tone(mtof(26), 0, 3, .6, { to: mtof(21), glide: 2.6 }); this.tone(mtof(62), .0, 3.5, .05, { to: mtof(61), verb: 1, atk: .6 }); }

  ambient() { // distant sirens, dogs of the night, far-off horns
    const next = () => { if (this.ctx.state === 'running') { const t = this.ctx.currentTime; this.city.g.setTargetAtTime(.12, t, 1); const r = Math.random(), pan = R(-.9, .9); if (r < .4) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'triangle'; const L = R(4, 8); for (let i = 0; i < L * 2; i++) o.frequency.linearRampToValueAtTime(i % 2 ? 1150 : 640, t + (i + 1) * .5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.014, t + L * .5); g.gain.linearRampToValueAtTime(0, t + L); o.frequency.setValueAtTime(640, t); o.connect(g); this.route(g, { pan, verb: 1 }); o.start(t); o.stop(t + L); } else if (r < .7) this.tone(pickHorn(), 0, R(.3, .9), .012, { type: 'sawtooth', lp: 900, pan, verb: 1, atk: .04 }); else for (let i = 0; i < 24; i++) this.burst(i * .085, .07, .05 * Math.sin(i / 24 * Math.PI), { f: 160, type: 'lowpass', pan }); } this.ambT = setTimeout(next, R(5000, 13000)); }; next();
  }

  // ---------------------------------------------------------------- built-in soundtrack (see beats.js)
  startMusic() { this.beats = new BeatBox(this); this.mus = this.beats.bus; this.musT = setInterval(() => { this.beats.heat = this.heat || 0; this.beats.tick(this.cfg.musicOn && this.cfg.music > 0 && !this.radioOff); }, 40); this.beats.onEnd = () => this.nextItem(); }
  nextTrack() { this.nextItem(); }
  playItemOf(stationId, k) { const S = STATIONS.find(s => s.id === stationId); if (!S?.items) return; if (this.station !== stationId) this.setStation(stationId, true); const want = S.items[k], i = this.queue.findIndex(q => q.s === want.s && q.f === want.f); this.stopRadio(); this.qi = i < 0 ? 0 : i; this.playItem(); }
}
const pickHorn = () => [311, 349, 370, 415, 440][Math.floor(Math.random() * 5)];
/** Slow every music source down together (synth beats, radio mp3s and Your Tapes), keeping the pitch. */
AudioSystem.prototype.musicRate = function (r) {
  r = Math.round(Math.max(.4, Math.min(1, r)) * 40) / 40; if (r === this.mRate) return; this.mRate = r; // small steps so media elements don't stutter
  this.beats?.setRate(r);
  for (const el of [this.radioEl, this.tapeEl?.()]) if (el) { el.preservesPitch = true; el.playbackRate = r; } // slower, same key
};
export const audio = new AudioSystem();
