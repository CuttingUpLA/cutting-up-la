// Civilian traffic: spawning, car-following, signalled lane changes, surprise braking, and knocked-loose wrecks.
import * as THREE from 'three';
import { Bag, clamp, damp, lerp } from './mesh.js';
import { TRAFFIC } from './cardata.js';
import { buildTrafficProto, addWheel, paintMaterial, axleBag } from './carbody.js';
import { LANES, OPP_X } from './world.js';
import { additive } from './render.js';
import { glowTexture } from './textures.js';

const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const COLORS = [0xd6d5cf, 0x0c0d0f, 0x7c8186, 0xa9acaf, 0x3a3f45, 0x7a1519, 0x1f3556, 0x2e4636, 0x8a6a3c, 0x55221c, 0xb9a98a, 0x39566b];

function bigRig(kind) {
  const b = new Bag(), K = 0x0a0a0a, w = kind === 'bus' ? 2.5 : 2.4, wheel = { wr: .48, tw: .3, rim: .28, spokes: { n: 8, w: .07 }, rimColor: 0x8a8a88 };
  const L = { truck: 7.6, bus: 11.8, semi: 15.5 }[kind], H = { truck: 3.35, bus: 3.1, semi: 3.95 }[kind], f = -L / 2, rr = L / 2;
  const axles = new Map(), at = (x, z) => { if (!axles.has(z)) axles.set(z, axleBag()); addWheel(axles.get(z), wheel, new THREE.Matrix4().makeTranslation(x, 0, 0).multiply(new THREE.Matrix4().makeRotationY(x > 0 ? 0 : Math.PI))); };
  const lamps = (zf, zr, y) => { for (const s of [1, -1]) { b.box('head', s * w * .37, y, zf - .03, .36, .2, .06); b.box('tail', s * w * .42, y + .05, zr + .03, .22, .34, .06); b.box('tail', s * w * .4, H - .18, zr + .02, .12, .07, .05); } };
  b.box('trim', 0, .45, 0, w * .8, .35, L - .4, K);
  if (kind === 'bus') {
    b.box('paint', 0, .38, 0, w, 1.05, L); b.box('glass', 0, 1.43, 0, w - .05, 1.05, L - .06); b.box('paint', 0, 2.48, 0, w, H - 2.5, L); b.box('trim', 0, H, .5, w * .8, .22, L * .7, 0x55524c);
    for (let i = 0; i < 7; i++) for (const s of [1, -1]) { b.box('paint', s * (w / 2 - .01), 1.4, f + .9 + i * (L - 1.8) / 6, .05, 1.1, .12); if (i < 6) b.box('cab', s * (w / 2 - .02), 1.62, f + .9 + (i + .5) * (L - 1.8) / 6, .012, .72, (L - 1.8) / 6 - .34); }
    b.box('cab', 0, 2.6, f - .02, 1.5, .26, .04); b.box('glass', 0, 1.55, rr + .01, 1.9, .9, .04); b.box('trim', 0, .62, rr + .01, 1.5, .62, .05, 0x15130f); b.box('cab', .5, 2.58, rr + .02, .7, .22, .03); b.box('trim', 0, .36, rr + .06, w, .2, .12, K); for (const z of [f + 2.4, rr - 2.8]) for (const s of [1, -1]) { b.box('trim', s * (w / 2 - .01), .36, z, .06, .72, 1.2, K); at(s * (w / 2 - .13), z); }
    lamps(f, rr, .72);
  } else {
    const cab = kind === 'semi' ? 3.2 : 2.1, ch = kind === 'semi' ? 3.1 : 2.5, z0 = f + cab;
    b.box('paint', 0, .6, f + cab / 2, w * .94, ch - 1.5, cab); b.box('glass', 0, ch - .95, f + cab / 2 - .02, w * .9, .72, cab); b.box('paint', 0, ch - .25, f + cab / 2 + .06, w * .92, .3, cab - .1);
    for (const s of [1, -1]) b.box('paint', s * w * .445, ch - .97, f + cab * .72, .09, .78, cab * .5);
    b.box('trim', 0, .85, f - .02, w * .5, .55, .06, 0x1b1b1b); b.box('chrome', 0, .5, f - .06, w * .94, .24, .16);
    const bl = rr - z0 - .25, bz = z0 + .25 + bl / 2, col = 0x8d897f;
    b.box('trim', 0, 1.05, bz, w, H - 1.05, bl, col); b.box('trim', 0, 1.0, bz, w + .03, .1, bl + .02, 0x3a3a3a);
    for (const s of [1, -1]) b.quad('graf', s * (w / 2 + .012), 1.06 + (H - 1.1) / 2, bz, bl * .96, H - 1.35, 0xffffff, { ry: s * Math.PI / 2, uv: kind === 'semi' ? [.05, .51, .75, .74] : [.3, .26, .7, .49] });
    b.box('trim', 0, 1.1, rr + .01, w * .92, H - 1.25, .02, 0x5e5b54); b.box('trim', 0, 1.1, rr + .025, .03, H - 1.25, .02, 0x333333);
    for (const s of [1, -1]) { at(s * (w / 2 - .16), f + 1.2); for (const z of kind === 'semi' ? [f + 4.3, f + 5.4, rr - 1.4, rr - 2.5] : [rr - 1.7]) at(s * (w / 2 - .16), z); }
    lamps(f, rr, .8);
  }
  const geos = {}; for (const k of Object.keys(b.slots)) if (b.slots[k].i.length) geos[k] = b.geometry(k);
  return { geos, info: { W: w, L, H }, spec: {}, axles: [...axles].map(([z, ab]) => ({ z, wr: .48, geo: ab.geometry('w') })) };
}

/** A flatbed with a fold-down ramp at the back. Hit it straight and fast to fly. */
function rampTruck() {
  const b = new Bag(), K = 0x0a0a0a, w = 2.45, L = 10.4, f = -L / 2, rr = L / 2, cab = 2.3, ch = 2.6, z0 = f + cab, wheel = { wr: .46, tw: .3, rim: .27, spokes: { n: 8, w: .07 }, rimColor: 0x8a8a88 };
  const axles = new Map(), at = (x, z) => { if (!axles.has(z)) axles.set(z, axleBag()); addWheel(axles.get(z), wheel, new THREE.Matrix4().makeTranslation(x, 0, 0).multiply(new THREE.Matrix4().makeRotationY(x > 0 ? 0 : Math.PI))); };
  const rl = 3.4, rh = 1.05, deckEnd = rr - rl; b.box('trim', 0, .45, (f + .2 + deckEnd) / 2, w * .8, .35, deckEnd - f - .2, K); // frame stops where the ramp begins
  b.box('paint', 0, .6, f + cab / 2, w * .94, ch - 1.5, cab); b.box('glass', 0, ch - .95, f + cab / 2 - .02, w * .9, .72, cab); b.box('paint', 0, ch - .25, f + cab / 2 + .06, w * .92, .3, cab - .1);
  b.box('trim', 0, .85, f - .02, w * .5, .55, .06, 0x1b1b1b); b.box('chrome', 0, .5, f - .06, w * .94, .24, .16);
  for (const s of [-.6, -.2, .2, .6]) b.box('blink', s, ch + .05, f + .5, .3, .12, .22); // amber light bar
  const deckL = rr - z0 - 3.4; b.box('trim', 0, 1.05, z0 + .15 + deckL / 2, w, .14, deckL, 0x3c3a36); // flat deck
  for (const s of [1, -1]) b.box('trim', s * (w / 2 - .05), 1.05, z0 + .15 + deckL / 2, .1, .32, deckL, 0x24231f);
  const hyp = Math.hypot(rl, rh), a = Math.atan2(rh, rl), zc = rr - rl / 2; // the ramp: high at the front, touching the road at the back
  b.box('trim', 0, .63 - .07, zc, w * .92, .14, hyp, 0x55524c, { rx: a });
  for (const s of [1, -1]) b.box('paint', s * w * .47, .7 - .1, zc, .1, .2, hyp, 0xffffff, { rx: a }); // yellow side rails
  b.box('trim', 0, .9, deckEnd + .1, w * .9, .25, .2, 0x24231f); // hinge
  for (let i = 0; i < 5; i++) { const t = (i + .5) / 5, z = rr - rl + rl * t, y = 1.15 - rh * t; b.box('amber', 0, y + .01, z, w * .7, .02, .16, 0xffffff, { rx: a }); }
  for (const s of [1, -1]) { b.box('tail', s * w * .47, .2, rr - .2, .14, .1, .12); b.box('tail', s * w * .44, 1.0, deckEnd - .05, .22, .14, .06); }
  b.box('head', w * .37, .8, f - .03, .36, .2, .06); b.box('head', -w * .37, .8, f - .03, .36, .2, .06);
  for (const s of [1, -1]) { at(s * (w / 2 - .16), f + 1.2); at(s * (w / 2 - .16), rr - 4.2); at(s * (w / 2 - .16), rr - 5.3); }
  const geos = {}; for (const k of Object.keys(b.slots)) if (b.slots[k].i.length) geos[k] = b.geometry(k);
  return { geos, info: { W: w, L, H: ch + .2, ramp: { len: rl, h: rh } }, spec: {}, axles: [...axles].map(([z, ab]) => ({ z, wr: .46, geo: ab.geometry('w') })) };
}
function vipSprite() { // floating gold tag over VIP traffic
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#fff2b0'); q.addColorStop(.5, '#e0a82a'); q.addColorStop(1, '#8a5a0a');
  g.fillStyle = '#120c04'; g.beginPath(); g.roundRect(8, 30, 240, 80, 18); g.fill(); g.strokeStyle = q; g.lineWidth = 6; g.stroke(); g.fillStyle = q; g.font = '64px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$ VIP $', 128, 72);
  g.beginPath(); g.moveTo(98, 30); g.lineTo(108, 6); g.lineTo(128, 22); g.lineTo(148, 6); g.lineTo(158, 30); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false });
}

const KINDS = [ // key, weight, speed factor
  ['sedan', 24, 1], ['oldsedan', 12, .96], ['hatch', 14, 1.02], ['suv', 18, 1], ['pickup', 11, .99], ['van', 7, .95], ['taxi', 4, 1.05], ['truck', 6, .88], ['bus', 3, .84], ['semi', 4, .84],
];
const TOTAL = KINDS.reduce((a, k) => a + k[1], 0);
const randomKind = () => { let r = Math.random() * TOTAL; for (const k of KINDS) if ((r -= k[1]) < 0) return k; return KINDS[0]; };

export class Traffic {
  constructor(r, mats, worldMats) {
    this.root = new THREE.Group(); r.world.add(this.root); this.mats = { ...mats, graf: worldMats.graf }; this.cars = []; this.free = {}; this.protos = {};
    this.paints = COLORS.map(c => paintMaterial(c, false)); this.special = { taxi: paintMaterial(0xc08a12, false), bus: paintMaterial(0xb4521a, false) };
    const gt = glowTexture(1.6), g = new Bag(); // light thrown on the road
    for (const s of [-.55, .55]) g.quad('g', s, .03, -8.5, 4.6, 15, 0x7a6544, { rx: -Math.PI / 2, sy: 2 });
    g.quad('g', 0, .035, 2.2, 5.4, 6.6, 0x5a0a05, { rx: -Math.PI / 2 }); this.glowGeo = g.geometry('g');
    this.glowMat = additive({ map: gt, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const a = new Bag(); a.quad('s', 0, .025, 0, 1, 1, 0xffffff, { rx: -Math.PI / 2 }); this.shadeGeo = a.geometry('s');
    this.shadeMat = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .8, alphaMap: glowTexture(.7), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .55 });
    const bl = new THREE.BoxGeometry(.16, .12, .08); this.blinkGeo = bl; this.r = r; this.opp = []; this.density = 1; this.heat = 1;
  }
  *build() { for (const [k] of KINDS) { yield 'Filling the freeway'; this.protos[k] = k === 'truck' || k === 'bus' || k === 'semi' ? bigRig(k) : buildTrafficProto(TRAFFIC[k]); this.free[k] = []; } this.protos.ramp = rampTruck(); this.free.ramp = []; this.special.ramp = paintMaterial(0xc9a01a, false); this.vipPaint = { gold: paintMaterial(0xd4a02a, false), armored: paintMaterial(0x4d5a63, false) }; this.vipMat = vipSprite(); this.vipGlow = additive({ map: glowTexture(1.4), color: new THREE.Color(.9, .6, .1), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); }

  make(kind) {
    const c = this.free[kind].pop(); if (c) { c.paint.material = this.special[kind] || pick(this.paints); c.g.visible = true; if (c.mark) c.mark.visible = c.vglow.visible = false; c.vip = null; return c; }
    const p = this.protos[kind], g = new THREE.Group(), body = new THREE.Group(), out = { kind, g, body, info: p.info, L: p.info.L, W: p.info.W, H: p.info.H }; g.add(body);
    for (const k of Object.keys(p.geos)) { const m = new THREE.Mesh(p.geos[k], k === 'paint' ? this.special[kind] || pick(this.paints) : this.mats[k]); m.frustumCulled = false; body.add(m); if (k === 'paint') out.paint = m; if (k === 'tail') out.tail = m; }
    out.axles = p.axles.map(a => { const m = new THREE.Mesh(a.geo, this.wheelMat); m.position.set(0, a.wr, a.z); m.frustumCulled = false; m.userData.wr = a.wr; body.add(m); return m; });
    const glow = new THREE.Mesh(this.glowGeo, this.glowMat); glow.frustumCulled = false; glow.renderOrder = 5; g.add(glow); this.r.noReflect.push(glow); out.glow = glow; glow.scale.z = 1; glow.position.z = 0;
    const sh = new THREE.Mesh(this.shadeGeo, this.shadeMat); sh.scale.set(out.W * 1.5, 1, out.L * 1.25); sh.frustumCulled = false; sh.renderOrder = 4; g.add(sh); this.r.noReflect.push(sh);
    out.blink = [-1, 1].map(s => { const q = new THREE.Group(); for (const z of [-out.L / 2 + .12, out.L / 2 + .01]) { const m = new THREE.Mesh(this.blinkGeo, this.mats.blink); m.position.set(s * out.W * .44, .62, z); m.frustumCulled = false; q.add(m); } q.visible = false; body.add(q); return q; });
    this.root.add(g); return out;
  }
  retire(c) { c.g.visible = false; if (c.mark) c.mark.visible = c.vglow.visible = false; c.vip = null; c.ramp = null; this.free[c.kind].push(c); }

  reset(s, populate = true) {
    for (const c of [...this.cars, ...this.opp]) this.retire(c); this.cars = []; this.opp = []; this.spawnT = 0; this.block = null; this.wave = Math.random() * 10;
    if (populate) for (let q = 90; q < 540; q += R(16, 34)) this.spawn(s + q, s);
    for (let i = 0; i < 9; i++) this.oncoming(s + i * 68 - 60);
  }
  oncoming(s) { const k = randomKind()[0], c = this.make(k); c.s = s; c.lane = Math.floor(Math.random() * 5); c.x = OPP_X + LANES[c.lane]; c.v = -R(24, 33); c.body.rotation.set(0, 0, 0); c.body.position.set(0, 0, 0); c.tail.material = this.mats.tail; c.blink.forEach(b => { b.visible = false; }); c.glow.visible = true; this.opp.push(c); }

  spawn(s, ps, behind = false) {
    if (this.block && s > this.block[0] - 15 && s < this.block[1] + 15) return false; // takeover: the crew has the freeway shut down
    const [kind, , f] = randomKind(), big = kind === 'truck' || kind === 'bus' || kind === 'semi';
    const order = [0, 1, 2, 3, 4].sort(() => Math.random() - .5), p = this.protos[kind], L = p.info.L;
    // never build a wall: keep at least two lanes open in any 34 m window
    const near = new Set(this.cars.filter(c => Math.abs(c.s - s) < 17 + (L + c.L) / 2).map(c => c.lane)); if (near.size >= 3) return false;
    for (const l of order) {
      if (big && l < 2) continue;
      if (this.cars.some(c => (c.lane === l || c.to === l) && Math.abs(c.s - s) < (c.L + L) / 2 + 9)) continue;
      const c = this.make(kind); Object.assign(c, { vip: null, ramp: null, jumpCd: 0, s, lane: l, to: null, x: LANES[l], vx: 0, big, want: (27.5 - l * 1.15 + R(-2.4, 2.6)) * f, acc: 0, brakeT: 0, nextBrake: R(6, 26), nextLane: R(2, 14), sig: 0, sigT: 0, pass: null, scored: false, loose: null, yaw: 0, hitCd: 0, honk: 0, bob: Math.random() * 9 });
      c.v = c.want; if (behind) c.v += 3; c.body.rotation.set(0, 0, 0); c.body.position.set(0, 0, 0); c.g.rotation.set(0, 0, 0); c.tail.material = this.mats.tail; c.glow.visible = true; c.blink.forEach(b => { b.visible = false; }); this.cars.push(c); return true;
    }
    return false;
  }

  /** Put a ramp truck or a VIP car on the road at s. type: 'ramp' | 'gold' | 'armored'. */
  spawnSpecial(type, s) {
    const kind = type === 'ramp' ? 'ramp' : type === 'armored' ? 'truck' : 'oldsedan', p = this.protos[kind], L = p.info.L, lanes = type === 'gold' ? [0, 1, 2, 3, 4] : [1, 2, 3, 4];
    const ok = lanes.filter(l => !this.cars.some(c => (c.lane === l || c.to === l) && Math.abs(c.s - s) < (c.L + L) / 2 + 14)).sort(() => Math.random() - .5); if (!ok.length) return null;
    const l = ok[0], c = this.make(kind), want = type === 'ramp' ? R(19, 22) : type === 'armored' ? R(21, 24) : R(23, 26);
    Object.assign(c, { vip: type === 'ramp' ? null : type, ramp: type === 'ramp' ? p.info.ramp : null, jumpCd: 0, s, lane: l, to: null, x: LANES[l], vx: 0, big: kind !== 'oldsedan', want, acc: 0, brakeT: 0, nextBrake: 999, nextLane: type === 'ramp' ? 999 : R(6, 14), sig: 0, sigT: 0, pass: null, scored: false, loose: null, yaw: 0, hitCd: 0, honk: 0, bob: Math.random() * 9, v: want });
    c.body.rotation.set(0, 0, 0); c.body.position.set(0, 0, 0); c.g.rotation.set(0, 0, 0); c.tail.material = this.mats.tail; c.glow.visible = true; c.blink.forEach(b => { b.visible = false; });
    if (c.vip) { c.paint.material = this.vipPaint[c.vip]; if (!c.mark) { c.mark = new THREE.Sprite(this.vipMat); c.mark.scale.set(2.6, 1.3, 1); c.mark.renderOrder = 9; c.g.add(c.mark); c.vglow = new THREE.Mesh(this.shadeGeo, this.vipGlow); c.vglow.scale.set(c.W * 2.6, 1, c.L * 1.5); c.vglow.position.y = .03; c.vglow.renderOrder = 5; c.vglow.frustumCulled = false; c.g.add(c.vglow); this.r.noReflect.push(c.vglow); } c.mark.position.y = c.H + 1.3; c.mark.visible = c.vglow.visible = true; }
    this.cars.push(c); return c;
  }

  clear(lane, c, P) { // is there room for c to move into lane?
    for (const o of this.cars) if (o !== c && !o.loose && (o.lane === lane || o.to === lane)) { const d = o.s - c.s, g = (o.L + c.L) / 2; if (Math.abs(d) < g + 7 || (d < 0 && d > -g - 7 - Math.max(0, o.v - c.v) * 2.2)) return false; }
    if (P && Math.abs(P.x - LANES[lane]) < 3) { const d = P.s - c.s, g = (P.L + c.L) / 2; if (d < g + 8 && d > -g - 10 - Math.max(0, P.v - c.v) * 1.9) return false; }
    return true;
  }

  /** P = player {s,x,v,L,W} or null in the menu. */
  update(dt, s, P, dist, time = 0) {
    const M = this.mats;
    if (P) {
      this.wave += dt * .05; const want = Math.round((15 + 7 * Math.sin(this.wave * 2.1) + 4 * Math.sin(this.wave * 5.3) + Math.min(19, time / 10)) * this.density); this.want = clamp(want, 9, 40); this.heat = 1 + Math.min(1.2, time / 200);
      this.spawnT -= dt; if (this.spawnT <= 0 && this.cars.length < this.want) { this.spawnT = .12; if (P.v < 21 && Math.random() < .5) this.spawn(s - R(95, 110), s, true); else this.spawn(s + R(430, 545), s); }
      const sorted = this.cars;
      for (const c of sorted) {
        if (c.loose) { this.tumble(c, dt); continue; }
        // follow whoever is ahead in this lane, including the player
        let gap = 1e9, lv = 0; for (const o of sorted) if (o !== c && (o.lane === c.lane || o.to === c.lane || (c.to !== null && (o.lane === c.to || o.to === c.to)))) { const d = o.s - c.s; if (d > 0) { const g = d - (o.L + c.L) / 2; if (g < gap) { gap = g; lv = o.loose ? 0 : o.v; } } }
        if (Math.abs(P.x - c.x) < (P.W + c.W) / 2 + .25 && P.s > c.s) { const g = P.s - c.s - (P.L + c.L) / 2; if (g < gap) { gap = g; lv = P.v; } }
        if (this.block && c.s < P.s && c.s < this.block[0]) { const g = this.block[0] - 6 - c.s - c.L / 2; if (g < gap) { gap = Math.max(.5, g); lv = 0; } } // stop short of a takeover
        const safe = 4 + c.v * .95; let a = 1.6 * (1 - (c.v / c.want) ** 4); if (gap < safe * 3) { const q = 4 + Math.max(0, c.v * .9 + c.v * (c.v - lv) / 8); a -= 2.2 * (q / Math.max(gap, .8)) ** 2; }
        // surprise braking, but never right in the player's face
        c.nextBrake -= dt; if (c.nextBrake < 0) { const d = c.s - P.s, tt = d / Math.max(4, P.v - c.v); if (d < 0 || tt > 1.5 || Math.abs(P.x - c.x) > 2.6) c.brakeT = R(.6, 1.7); c.nextBrake = R(9, 30) / this.heat; }
        if (c.brakeT > 0) { c.brakeT -= dt; a = Math.min(a, -4.6); }
        c.acc = clamp(a, -9, 2.2); c.v = Math.max(0, c.v + c.acc * dt); c.s += c.v * dt;
        // lane changes: signal first, then move
        c.nextLane -= dt;
        if (c.to === null && c.sig === 0 && c.nextLane < 0) { const dir = gap < 30 ? (Math.random() < .5 ? -1 : 1) : pick([-1, 1]), l = c.lane + dir; if (l >= (c.big ? 2 : 0) && l < 5 && this.clear(l, c, P)) { c.sig = dir; c.sigT = R(.9, 1.5); } c.nextLane = R(5, 18) / this.heat; }
        if (c.sig && c.to === null) { c.sigT -= dt; if (c.sigT <= 0) { const l = c.lane + c.sig; if (this.clear(l, c, P)) c.to = l; else c.sig = 0; } }
        if (c.to !== null) { const tx = LANES[c.to], d = tx - c.x, v = clamp(d * 1.5, -2.5, 2.5); c.vx = damp(c.vx, v, 4, dt); if (Math.abs(d) < .1) { c.lane = c.to; c.to = null; c.sig = 0; } }
        else c.vx = damp(c.vx, clamp((LANES[c.lane] - c.x) * 1.6, -3.5, 3.5), c.hitCd > 0 ? 1.2 : 4, dt);
        c.hitCd = Math.max(0, c.hitCd - dt); c.x = clamp(c.x + c.vx * dt, -10.9, 10.9); c.yaw = damp(c.yaw, -c.vx / Math.max(8, c.v) * 1.1, 8, dt);
        c.tail.material = c.acc < -1 ? M.brake : M.tail; const on = (performance.now() / 360 + c.bob) % 2 < 1; c.blink[0].visible = c.sig < 0 && on; c.blink[1].visible = c.sig > 0 && on;
        c.body.rotation.x = damp(c.body.rotation.x, clamp(-c.acc * .006, -.03, .04) * -1, 5, dt); c.body.rotation.z = damp(c.body.rotation.z, c.vx * .008, 5, dt); c.body.position.y = Math.sin(c.s * .4 + c.bob) * .006;
      }
      // if every lane ahead is blocked at the same spot, hurry one car along
      for (const c of sorted) if (c.s > s && c.s < s + 170) { const row = sorted.filter(o => Math.abs(o.s - c.s) < 9); if (new Set(row.map(o => o.lane)).size >= 4) { const o = row.reduce((a, b) => (a.lane < b.lane ? a : b)); o.v += 4 * dt; o.want = Math.min(34, o.want + 3 * dt); o.brakeT = 0; } }
      for (let i = this.cars.length - 1; i >= 0; i--) { const c = this.cars[i], d = c.s - s; if (d < -125 || d > 570 || (this.block && !c.loose && c.s > this.block[0] - 5 && c.s < this.block[1] && d > 160)) { this.retire(this.cars[i]); this.cars.splice(i, 1); } }
    }
    for (const c of this.cars) { c.g.position.set(c.x, 0, -(c.s - s)); if (c.mark?.visible) c.mark.position.y = c.H + 1.3 + Math.sin(time * 3 + c.bob) * .15; if (!c.loose) c.g.rotation.y = c.yaw; for (const a of c.axles) a.rotation.x = -c.s / a.userData.wr; }
    for (const c of this.opp) { c.s += c.v * dt; if (c.s < s - 70 - (P ? 0 : 260)) c.s = s + R(520, 600); else if (c.s > s + 640) c.s = s - 60; c.g.position.set(c.x, 0, -(c.s - s)); c.g.rotation.y = Math.PI; for (const a of c.axles) a.rotation.x = c.s / a.userData.wr; }
  }
  /** Send a car flying. */
  knock(c, vs, vx, power) { c.loose = { vs, vx, vy: R(1, 2.6) * power, y: 0, rx: R(-1.5, 1.5) * power, ry: R(-3.5, 3.5) * power, rz: R(-2.4, 2.4) * power, ax: 0, ay: 0, az: 0 }; c.glow.visible = false; c.tail.material = this.mats.brake; c.blink.forEach(b => { b.visible = false; }); }
  tumble(c, dt) {
    const l = c.loose; l.vy -= 9.8 * dt; l.y += l.vy * dt; c.s += l.vs * dt; c.x += l.vx * dt; if (Math.abs(c.x) > 10.6) { c.x = clamp(c.x, -10.6, 10.6); l.vx *= -.4; }
    l.ax += l.rx * dt; l.ay += l.ry * dt; l.az += l.rz * dt; if (l.y < 0) { l.y = 0; l.vy = Math.abs(l.vy) > 1.5 ? -l.vy * .3 : 0; const f = Math.exp(-1.6 * dt); l.vs *= f; l.vx *= f; l.ry *= f; l.rx *= .3; l.rz *= .3; l.ax = damp(l.ax, 0, 5, dt); l.az = damp(l.az, 0, 5, dt); }
    c.v = l.vs; c.body.position.y = l.y + Math.abs(Math.sin(l.az)) * .8; c.body.rotation.set(l.ax, l.ay, l.az);
  }
}
