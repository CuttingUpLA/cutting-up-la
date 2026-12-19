// Built-in soundtrack: ten original instrumentals in Los Angeles styles, synthesised live.
// Each track is a small score (drums, bass, chords, lead) played by a step sequencer.

const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const Q = { 9: [0, 4, 7, 10, 14], 13: [0, 4, 10, 14, 21], m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], maj7: [0, 4, 7, 11], 7: [0, 4, 7, 10], m: [0, 3, 7], dim: [0, 3, 6], sus: [0, 5, 7, 10] };
const SCALE = { minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], harmonic: [0, 2, 3, 5, 7, 8, 11], penta: [0, 3, 5, 7, 10] };
const C = (...a) => a.map(x => (Array.isArray(x) ? x : [x, 'm7']));

// Laid-back 90s G-funk in the Dre and Snoop tradition: Moog bass with slides, high whistle leads, Rhodes and clav, big snares.
export const BEATS = [
  { name: 'Crenshaw Cruise', style: 'gfunk', bpm: 92, swing: .2, root: 40, scale: 'dorian', bars: 40, seed: 11,
    chords: C([0, 'm9'], [0, 'm9'], [5, '13'], [5, '13']),
    drums: { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.xxx.x.x.xxx.x.', o: '..............x.', sh: '.x.x.x.x.x.x.x.x' },
    bass: { type: 'moog', pat: [[0, 0, 3], [3, 0, 1], [4, 12, 1, 1], [6, 10, 2], [8, 0, 2], [10, 7, 1], [11, 10, 1], [13, 12, 1, 1], [14, 7, 2]] }, pad: 'rhodes', clav: [2, 6, 10, 14], ooh: 1, lead: { type: 'whistle', oct: 3, density: .5 } },
  { name: 'Long Beach Lean', style: 'gfunk', bpm: 94, swing: .18, root: 41, scale: 'dorian', bars: 40, seed: 29,
    chords: C([0, 'm7'], [0, 'm7'], [5, '9'], [5, '9']),
    drums: { k: 'x......x..x.....', s: '....x.......x...', c: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', o: '......x.......x.', sh: '' },
    bass: { type: 'moog', pat: [[0, 0, 2], [2, 0, 1], [3, 12, 1, 1], [5, 10, 1], [6, 7, 2], [8, 5, 2], [10, 7, 1], [11, 0, 3]] }, pad: 'rhodes', ooh: 1, lead: { type: 'whistle', oct: 3, density: .45 } },
  { name: 'Sunday Lowrider', style: 'gfunk', bpm: 90, swing: .22, root: 36, scale: 'dorian', bars: 40, seed: 47,
    chords: C([0, 'm9'], [0, 'm9'], [5, '9'], [5, '9'], [3, 'maj7'], [3, 'maj7'], [2, 'm7'], [7, '9']),
    drums: { k: 'x.........x..x..', s: '....x.......x...', h: 'x.xxx.x.x.xxx.x.', o: '..............x.', sh: '.x.x.x.x.x.x.x.x' },
    bass: { type: 'moog', pat: [[0, 0, 3], [3, 12, 1, 1], [4, 10, 2], [7, 7, 1], [8, 0, 3], [12, 3, 1], [13, 5, 1], [14, 7, 2]] }, pad: 'rhodes', clav: [3, 7, 11, 15], lead: { type: 'talk', oct: 2, density: .45 } },
  { name: 'Sodium Lights', style: 'gfunk', bpm: 88, swing: .2, root: 43, scale: 'dorian', bars: 40, seed: 61,
    chords: C([0, 'm9'], [0, 'm9'], [5, '9'], [5, '9'], [3, 'maj7'], [3, 'maj7'], [2, 'm7'], [7, '9']),
    drums: { k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', o: '......x.........', sh: '.x.x.x.x.x.x.x.x' },
    bass: { type: 'moog', pat: [[0, 0, 4], [4, 12, 1, 1], [5, 10, 1], [6, 7, 2], [10, 0, 2], [12, 10, 2], [14, 12, 2, 1]] }, pad: 'strings', ooh: 1, lead: { type: 'whistle', oct: 3, density: .4 } },
  { name: 'Pacific Coast Heat', style: 'gfunk', bpm: 96, swing: .16, root: 45, scale: 'dorian', bars: 40, seed: 83,
    chords: C([0, 'm7'], [0, 'm7'], [5, '9'], [5, '9'], [-4, 'maj7'], [-4, 'maj7'], [-5, '7'], [-5, '7']),
    drums: { k: 'x.....x.x.....x.', s: '....x.......x...', c: '............x...', h: 'xxxxxxxxxxxxxxxx', sh: '' },
    bass: { type: 'moog', pat: [[0, 0, 1], [1, 12, 1, 1], [3, 0, 1], [5, 10, 1], [6, 12, 1], [8, 0, 1], [10, 7, 1], [11, 5, 1], [13, 3, 1], [14, 12, 1, 1]] }, pad: 'rhodes', clav: [2, 7, 10, 15], lead: { type: 'talk', oct: 2, density: .5 } },
  { name: 'Late Night Lowrider', style: 'gfunk', bpm: 84, swing: .24, root: 38, scale: 'dorian', bars: 36, seed: 97,
    chords: C([0, 'm9'], [0, 'm9'], [5, '13'], [5, '13']),
    drums: { k: 'x.........x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', sh: '.x.x.x.x.x.x.x.x' },
    bass: { type: 'moog', pat: [[0, 0, 5], [6, 7, 2], [8, 0, 3], [11, 12, 1, 1], [12, 10, 2], [14, 7, 2]] }, pad: 'rhodes', ooh: 1, lead: { type: 'whistle', oct: 3, density: .35 } },
];
/** Beats produced by JV, streamed from the game's own music folder. */
export const FILES = {
  'peysoh': ['Boyle Heights Nights', 'Prod.JV'], 'youngjoc': ['Pacoima Pull Up', 'Prod.JV x Eli'], 'gfunk-bxb': ['Crenshaw Sunday', 'Prod.JV'],
  'antpeep': ['Slauson Swap Meet', 'Prod.JV'], 'bareface-ebk': ['Figueroa After Dark', 'Prod.JV'], 'me-u-flip': ['Venice Boardwalk', 'Prod.JV'],
  '1kay': ['Long Beach Lows', 'Prod.JV'], '03greedo': ['Watts Towers', 'Prod.JV'], 'otm-peysoh': ['Inglewood Hustle', 'Prod.JV'],
  'peysoh-guerro-1': ['Whittier Blvd', 'Prod.JV'], 'peysoh-guerro-2': ['Whittier Blvd II', 'Prod.JV'], 'shoreline-party': ['Echo Park Kickback', 'Prod.JV'],
  'shoreline': ['Hawthorne Blvd', 'Prod.JV'], 'socal': ['SoCal Summer', 'Prod.JV'], 'splurge-guerro': ['Highland Park', 'Prod.JV'],
  'trackmoney-wood': ['Leimert Park', 'Prod.JV'], '1takejay-kalan': ['San Pedro Docks', 'Prod.JV'], 'gfunk-snoop': ['Sunset and Vine', 'Prod.JV x Timdub'],
  'chill-la': ['PCH at Dusk', 'Prod.JV'],
};
/** Per-file loudness correction measured from the masters, so stations sit at an even level. */
export const FILE_GAIN = {"03greedo": 0.514, "1kay": 0.395, "1takejay-kalan": 0.632, "antpeep": 0.348, "bareface-ebk": 0.264, "chill-la": 0.98, "gfunk-bxb": 1.125, "gfunk-snoop": 1.607, "me-u-flip": 0.317, "otm-peysoh": 0.632, "peysoh-guerro-1": 0.408, "peysoh-guerro-2": 0.618, "peysoh": 0.418, "shoreline-party": 0.514, "shoreline": 0.557, "socal": 0.59, "splurge-guerro": 0.332, "trackmoney-wood": 0.686, "youngjoc": 0.433};
export const itemName = it => (it.s !== undefined ? BEATS[it.s].name : FILES[it.f][0]);
export const itemBy = it => (it.s !== undefined ? 'Cutting Up house band' : FILES[it.f][1]);

// Radio stations. Your Tapes plays the player's own songs; Radio off is silence.
export const STATIONS = [
  { id: 'wc', name: 'West Coast Classics', freq: '93.1', tag: 'WCC', color: '#ff8420', items: [0, 1, 2, 3, 4, 5].map(s => ({ s })).concat(['gfunk-bxb', 'gfunk-snoop', 'chill-la'].map(f => ({ f }))) },
  { id: 'socal', name: 'SoCal Slaps', freq: '101.9', tag: 'SCS', color: '#ff2a6a', items: ['peysoh', '1kay', '03greedo', 'otm-peysoh', 'peysoh-guerro-1', 'peysoh-guerro-2', 'shoreline-party', 'shoreline', 'socal', 'splurge-guerro', 'trackmoney-wood', '1takejay-kalan'].map(f => ({ f })) },
  { id: 'norcal', name: 'NorCal Knock', freq: '94.9', tag: 'NCK', color: '#3fbcff', items: ['youngjoc', 'antpeep', 'bareface-ebk', 'me-u-flip'].map(f => ({ f })) },
  { id: 'tapes', name: 'Your Tapes', freq: 'TAPE', tag: 'TAPE', color: '#4fbf3a', items: null },
  { id: 'off', name: 'Radio off', freq: '', tag: 'OFF', color: '#8a8378', items: null },
];
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Two-bar hook built from the track's scale, repeated with a changed ending. */
function melody(T) {
  const r = rng(T.seed), sc = SCALE[T.scale], out = [], dens = T.lead.density; let deg = 4, step = 0;
  while (step < 32) {
    const len = T.style === 'nervous' ? [2, 3, 4, 6][Math.floor(r() * 4)] : [1, 2, 2, 3, 4][Math.floor(r() * 5)];
    if (r() < dens || step === 0) { deg = Math.max(0, Math.min(sc.length * 2 - 1, deg + Math.round((r() - .5) * 4))); out.push([step, deg, len]); }
    step += len;
  }
  const alt = out.map(([s, d, l]) => [s, s >= 24 ? Math.max(0, d + (r() < .5 ? -2 : 2)) : d, l]);
  return { a: out, b: alt, note: d => T.root + 12 * (T.lead.oct + 1) + sc[d % sc.length] + 12 * Math.floor(d / sc.length) };
}

export class BeatBox {
  constructor(a) {
    this.a = a; const c = this.c = a.ctx; this.bus = c.createGain(); this.bus.gain.value = .8; this.pre = c.createGain(); this.pre.gain.value = .55; this.pre.connect(this.bus); this.bus.connect(a.music); this.mus = this.bus;
    const vs = c.createGain(); vs.gain.value = .5; this.bus.connect(vs); vs.connect(a.verb); this.send = c.createGain(); this.send.gain.value = 1; this.send.connect(a.verb);
    const sh = this.shaper = c.createWaveShaper(), k = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; k[i] = Math.tanh(x * 2.6); } sh.curve = k; const so = c.createGain(); so.gain.value = .4; sh.connect(so); so.connect(this.pre);
    this.order = [0]; this.ix = 0; this.heat = 0; this.active = false; this.rate = 1; this.cents = 0;
  }
  play(i, t0) { this.order = [i]; this.ix = 0; this.active = true; this.begin(t0 ?? this.c.currentTime + .05); }
  stop() { this.active = false; }
  /** Tape-style speed: <1 plays slower and lower (crash slow motion). Applies from the next scheduled note. */
  setRate(r) { this.rate = r; this.cents = 0; } // tempo only: notes keep their pitch
  get track() { return BEATS[this.order[this.ix % this.order.length]]; }
  begin(t0) { const T = this.track; this.T = T; this.ti = this.order[this.ix % this.order.length]; this.pre.gain.setTargetAtTime(.55 * (T.gain || 1), t0, .05); this.mel = melody(T); this.bar = 0; this.step = 0; this.next = t0; this.prev808 = null; this.prevLead = null; }

  // ---------------------------------------------------------------- instruments
  env(g, t, v, a, len, rel = .06) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + Math.max(a, len - rel)); g.gain.exponentialRampToValueAtTime(.0001, t + len); }
  osc(type, f, t, len, v, dest, o = {}) {
    const c = this.c, s = c.createOscillator(), g = c.createGain(); s.type = type; if (o.from) { s.frequency.setValueAtTime(o.from, t); s.frequency.exponentialRampToValueAtTime(f, t + (o.gl ?? .06)); } else s.frequency.setValueAtTime(f, t);
    if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.tl ?? len)); s.detune.value = (o.det || 0) + this.cents; let n = s;
    if (o.lp) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(o.lp, t); if (o.lpTo) l.frequency.exponentialRampToValueAtTime(o.lpTo, t + len); l.Q.value = o.q ?? .8; s.connect(l); n = l; }
    if (o.vib) { const lf = c.createOscillator(), lg = c.createGain(); lf.frequency.value = o.vib; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .018, t + Math.min(.4, len * .6)); lf.connect(lg); lg.connect(s.frequency); lf.start(t); lf.stop(t + len + .05); }
    this.env(g, t, v, o.atk ?? .005, len, o.rel); n.connect(g); g.connect(dest || this.pre); if (o.verb) g.connect(this.send); s.start(t); s.stop(t + len + .05); return s;
  }
  noise(t, len, v, f, type = 'highpass', q = .7, dest) { const c = this.c, s = c.createBufferSource(), g = c.createGain(), l = c.createBiquadFilter(); s.buffer = this.a.noise; s.detune.value = this.cents; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(l); l.connect(g); g.connect(dest || this.pre); s.start(t, Math.random()); s.stop(t + len + .02); return g; }
  kick(t, hard) { this.osc('sine', 46, t, hard ? .45 : .32, .95, this.shaper, { from: hard ? 180 : 140, gl: .06 }); this.noise(t, .012, .25, 2500); }
  snare(t) { this.osc('triangle', 215, t, .14, .34, null, { to: 168 }); const g = this.noise(t, .24, .34, 1900, 'bandpass', .8); g.connect(this.send); this.noise(t, .09, .2, 6200); this.noise(t + .008, .12, .16, 1200, 'bandpass', 1.2); }
  clap(t, big) { for (const d of [0, .011, .023]) this.noise(t + d, big ? .16 : .12, .3, 1400, 'bandpass', 1.1); const g = this.noise(t + .03, .4, .08, 1600, 'bandpass', .8); g.connect(this.send); }
  snap(t) { this.noise(t, .05, .4, 2900, 'bandpass', 3); this.osc('sine', 1800, t, .02, .1); }
  rim(t) { this.osc('square', 820, t, .04, .08, null, { lp: 3000 }); this.noise(t, .03, .15, 3000, 'bandpass', 2); }
  hat(t, open, v = 1) { this.noise(t, open ? .22 : .035, (open ? .09 : .065) * v, 8000); }
  shaker(t) { this.noise(t, .06, .035, 6500, 'bandpass', .8); }
  bass(t, note, len, slide) {
    const T = this.T, f = mtof(note), d = len * this.S;
    if (T.bass.type === '808') {
      const from = slide && this.prev808 ? this.prev808 : null; this.osc('sine', f, t, d + .1, .75, this.shaper, from ? { from, gl: .09 } : { from: f * 1.6, gl: .03 }); this.prev808 = f;
    } else { const from = slide && this.prevBass ? this.prevBass : null, o = from ? { from, gl: .07 } : {}; for (const det of [-7, 7]) this.osc('sawtooth', f, t, d * .95, .12, null, { lp: 1100 + this.heat * 600, lpTo: 220, q: 7, det, ...o }); this.osc('sine', f, t, d * .95, .36, null, o); this.prevBass = f; }
  }
  pad(t, notes, len) {
    const P = this.T.pad, d = len * this.S;
    for (const m of notes) {
      const f = mtof(m);
      if (P === 'rhodes') { this.osc('sine', f, t, d, .05, null, { verb: 1, atk: .01 }); this.osc('sine', f * 2, t, Math.min(d, .5), .022, null, { atk: .003 }); }
      else if (P === 'eerie') { this.osc('triangle', f, t, d, .028, null, { atk: .4, det: -9, lp: 1200, verb: 1 }); this.osc('triangle', f * 1.003, t, d, .02, null, { atk: .5, det: 9, lp: 900 }); }
      else if (P === 'strings') { for (const det of [-10, 10]) this.osc('sawtooth', f, t, d, .012, null, { lp: 1600, det, atk: .5, verb: 1 }); }
      else this.osc('sawtooth', f, t, d, .022, null, { lp: 900 + this.heat * 700, lpTo: 420, det: (Math.random() - .5) * 16, atk: .03, verb: 1 });
    }
  }
  talk(t, f, len, v = .07) { // a talkbox-ish vowel: buzz through two moving formants
    const c = this.c, s = c.createOscillator(), g = c.createGain(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), d = len; s.type = 'sawtooth'; s.detune.value = this.cents; s.frequency.setValueAtTime(this.prevLead || f, t); s.frequency.exponentialRampToValueAtTime(f, t + .08);
    for (const [fl, a, b] of [[f1, 750, 320], [f2, 1200, 850]]) { fl.type = 'bandpass'; fl.Q.value = 6; fl.frequency.setValueAtTime(b, t); fl.frequency.exponentialRampToValueAtTime(a, t + .1); fl.frequency.exponentialRampToValueAtTime(b, t + d); s.connect(fl); fl.connect(g); }
    this.env(g, t, v * 3, .02, d); g.connect(this.pre); g.connect(this.send); s.start(t); s.stop(t + d + .05); this.prevLead = f;
  }
  lead(t, note, len) {
    const L = this.T.lead.type, f = mtof(note), d = len * this.S;
    if (L === 'whistle') { this.osc('sine', f, t, d, .085, null, { from: this.prevLead || f, gl: .1, vib: 5.5, atk: .03, verb: 1 }); this.osc('sawtooth', f, t, d, .014, null, { from: this.prevLead || f, gl: .1, lp: 2200, atk: .03 }); }
    else if (L === 'bell') { this.osc('sine', f, t, 1.4, .07, null, { verb: 1, atk: .002 }); this.osc('sine', f * 2.76, t, .5, .025, null, { atk: .002 }); this.osc('sine', f * 5.4, t, .2, .012, null, { atk: .001 }); }
    else if (L === 'piano') { this.osc('triangle', f, t, .9, .09, null, { lp: 2600, lpTo: 500, atk: .002, verb: 1 }); this.osc('sine', f * 2, t, .35, .03, null, { atk: .002 }); }
    else if (L === 'talk') this.talk(t, f, d);
    else { this.osc('square', f, t, Math.min(d, .22), .035, null, { lp: 3200, lpTo: 900, atk: .003, verb: 1 }); this.osc('sine', f * 2, t, .12, .02); }
    if (L !== 'talk') this.prevLead = f;
  }
  clav(t, notes) { for (const m of notes) { const f = mtof(m); this.osc('square', f, t, .11, .03, null, { lp: 2400, lpTo: 700, q: 3, atk: .002 }); } }
  ooh(t, notes, len) { // a soft choir "ooh": buzz through two vowel formants
    const c = this.c, d = len * this.S;
    for (const m of notes) { const s = c.createOscillator(), g = c.createGain(); s.type = 'sawtooth'; s.frequency.value = mtof(m); for (const [fq, q] of [[320, 6], [800, 8]]) { const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = fq; fl.Q.value = q; s.connect(fl); fl.connect(g); } this.env(g, t, .07, .4, d, .4); g.connect(this.pre); g.connect(this.send); s.start(t); s.stop(t + d + .05); }
  }
  stab(t, notes, piano) { for (const m of notes) piano ? this.osc('triangle', mtof(m), t, .5, .05, null, { lp: 2400, lpTo: 400, verb: 1 }) : this.osc('square', mtof(m), t, .1, .03, null, { lp: 2600, verb: 1 }); }

  // ---------------------------------------------------------------- sequencer
  tick(on) {
    const c = this.c; if (!this.active || !this.T) return;
    while (this.next < c.currentTime + .18) {
      const T = this.T, S = this.S = 60 / T.bpm / 4 / this.rate, p = this.step % 16, bar = this.bar, nb = T.bars, sw = p % 2 ? S * T.swing : 0, t = this.next + sw;
      const ch = T.chords[bar % T.chords.length], root = T.root + ch[0], intro = bar < 4, outro = bar >= nb - 4, hook = !intro && !outro && Math.floor((bar - 4) / 8) % 2 === 1, fill = bar % 8 === 7 && p >= 12, D = T.drums, hit = (pat, i = p) => pat && pat[i] && pat[i] !== '.';
      if (on) {
        if (!outro || bar < nb - 2) {
          if (hit(D.k) && !intro && !fill) this.kick(t, T.style !== 'gfunk');
          if (hit(D.s) && (!intro || bar >= 2)) this.snare(t);
          if (hit(D.c) && !intro) this.clap(t, T.style === 'jerk'); if (hit(D.c2) && hook) this.clap(t);
          if (hit(D.sn)) this.snap(t); if (hit(D.r) && !intro) this.rim(t);
          if (fill && p % 2 === 0 && T.style !== 'nervous') this.snare(t);
          if (D.h && D.h[p] && D.h[p] !== '.') { const ch2 = D.h[p], n = ch2 === '3' ? 3 : ch2 === '2' ? 2 : 1; for (let i = 0; i < n; i++) this.hat(t + i * S / n, false, intro ? .6 : 1 + this.heat * .3); }
          if (hit(D.o) && !intro) this.hat(t, true); if (hit(D.sh) || (this.heat > .5 && p % 2)) this.shaker(t);
        }
        if (!intro && !outro) for (const [q, m, l, sl] of T.bass.pat) if (q === p) this.bass(t, root + m - 12, l, !!sl);
        if (T.pad && p === 0) this.pad(t, Q[ch[1]].map(i => root + 12 + i), 16);
        if (T.talk && hook && T.talk.includes(p)) this.talk(t, mtof(root + 24 + Q[ch[1]][2]), S * 4, .05);
        if (T.clav && !intro && !outro && T.clav.includes(p)) this.clav(t, Q[ch[1]].slice(1, 4).map(i => root + 24 + i));
        if (T.ooh && hook && p === 0) this.ooh(t, Q[ch[1]].slice(0, 3).map(i => root + 24 + i), 16);
        if (T.stab && !intro && T.stab.pat.includes(p)) this.stab(t, Q[ch[1]].slice(0, 3).map(i => root + 12 * T.stab.oct + i), T.stab.piano);
        if (hook || (outro && bar < nb - 1) || (!intro && T.style === 'nervous' && bar % 4 >= 2)) { const M = this.mel, ph = ((bar % 4) >= 2 ? M.b : M.a), off = (bar % 2) * 16; for (const [s, d, l] of ph) if (s === p + off) this.lead(t, M.note(d), l); }
      }
      this.next += S; if (++this.step % 16 === 0) { this.bar++; if (this.bar >= T.bars) { this.active = false; this.onEnd?.(); return; } }
    }
    if (this.next < c.currentTime) this.next = c.currentTime + .05;
  }
}
