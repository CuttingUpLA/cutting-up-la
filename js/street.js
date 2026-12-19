// Things to chase on the freeway (v1.5): cash stacks, cash bags in risky spots, hustle-job deliveries,
// takeover zones with a crowd, plus the schedule for ramp trucks and VIP traffic.
import * as THREE from 'three';
import { Bag, clamp, damp } from './mesh.js';
import { additive } from './render.js';
import { Crowd } from './crowd.js';
import { glowTexture } from './textures.js';
import { LANES, ROAD_HALF } from './world.js';

const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
export const CASH = 150, JOB_BASE = 4000, TAKEOVER_LEN = 420;

function label(text, fg, bg, w = 512, h = 128, font = 'Anton, Impact, sans-serif') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 18); g.fill(); g.strokeStyle = fg; g.lineWidth = 6; g.stroke();
  g.fillStyle = fg; g.font = `${h * .58}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false });
}

export class Street {
  constructor(r) {
    this.r = r; this.root = new THREE.Group(); r.world.add(this.root); this.items = []; this.free = { cash: [], bag: [], pkg: [], x2: [] };
    const glow = glowTexture(1.5);
    // cash stack: two bundles of bills with a paper band
    const c = new Bag(); for (const [y, a] of [[0, .2], [.2, -.25]]) { c.box('bill', 0, y, 0, .62, .19, .3, 0xffffff, { ry: a }); c.box('band', 0, y - .005, 0, .14, .2, .31, 0xffffff, { ry: a }); }
    const cm = { bill: new THREE.MeshStandardMaterial({ color: 0x5fae5a, emissive: 0x2a8a3a, emissiveIntensity: .6, roughness: .6 }), band: new THREE.MeshStandardMaterial({ color: 0xe8e0c8, emissive: 0x806a40, emissiveIntensity: .4 }) };
    this.cashProto = c.group(cm);
    // duffel bag full of Guap
    const b = new Bag(); b.cyl('bag', 0, -.45, 0, .34, .34, .9, 0xffffff, { rz: Math.PI / 2, seg: 14 }); b.box('gold', 0, .02, 0, .92, .08, .7, 0xffffff); for (const x of [-.22, .22]) b.box('strap', x, .2, 0, .06, .34, .5, 0xffffff);
    const bm = { bag: new THREE.MeshStandardMaterial({ color: 0x111114, roughness: .7 }), gold: new THREE.MeshStandardMaterial({ color: 0xd9a63a, emissive: 0xffb020, emissiveIntensity: 1.2, roughness: .3, metalness: .6 }), strap: new THREE.MeshStandardMaterial({ color: 0x2a2a2a }) };
    this.bagProto = b.group(bm);
    // hustle package: a taped box
    const p = new Bag(); p.box('box', 0, 0, 0, .7, .55, .55, 0xffffff); p.box('tape', 0, .002, 0, .72, .57, .1, 0xffffff); p.box('tape', 0, .002, 0, .1, .57, .57, 0xffffff);
    this.pkgProto = p.group({ box: new THREE.MeshStandardMaterial({ color: 0xa87a44, emissive: 0x4a2a10, emissiveIntensity: .5, roughness: .8 }), tape: new THREE.MeshStandardMaterial({ color: 0xff9a2a, emissive: 0xff7a10, emissiveIntensity: 1.6 }) });
    const x = new Bag(); x.cyl('coin', 0, -.06, 0, .55, .55, .12, 0xffffff, { rx: Math.PI / 2, seg: 20 }); x.cyl('rim', 0, -.07, 0, .6, .6, .1, 0xffffff, { rx: Math.PI / 2, seg: 20 });
    this.x2Proto = x.group({ coin: new THREE.MeshStandardMaterial({ color: 0xffd34a, emissive: 0xffa010, emissiveIntensity: 1.3, metalness: .7, roughness: .25 }), rim: new THREE.MeshStandardMaterial({ color: 0x8a5a0a, emissive: 0x6a3a00, emissiveIntensity: .8, metalness: .8, roughness: .3 }) });
    this.x2Label = label('2X', '#1a1204', '#ffd34a', 256, 128);
    this.halo = { x2: additive({ map: glow, color: new THREE.Color(.9, .7, .1) }), cash: additive({ map: glow, color: new THREE.Color(.1, .55, .15) }), bag: additive({ map: glow, color: new THREE.Color(.8, .5, .05) }), pkg: additive({ map: glow, color: new THREE.Color(.9, .35, .05) }) };
    this.beamMat = additive({ map: glowTexture(1.1), color: new THREE.Color(.9, .4, .05) });
    this.plane = new THREE.PlaneGeometry(1, 1);
    // drop zone: two glowing posts and a strip across every lane
    this.drop = new THREE.Group(); const dz = additive({ map: glowTexture(1.2), color: new THREE.Color(.95, .45, .05), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const strip = new THREE.Mesh(this.plane, dz); strip.rotation.x = -Math.PI / 2; strip.scale.set(ROAD_HALF * 2, 8, 1); strip.position.y = .04; strip.renderOrder = 5; this.drop.add(strip); r.noReflect.push(strip);
    for (const s of [-1, 1]) { const post = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(1.1), color: 0xff8a2a, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); post.scale.set(1.6, 14, 1); post.position.set(s * (ROAD_HALF - .6), 7, 0); this.drop.add(post); }
    const sign = new THREE.Sprite(label('DROP OFF', '#ffb35c', '#1a0e04ee')); sign.scale.set(8, 2, 1); sign.position.y = 9; this.drop.add(sign);
    this.drop.traverse(o => { o.frustumCulled = false; }); this.drop.visible = false; this.root.add(this.drop);
    // takeover: a crowd on both shoulders, phone lights, and a banner
    this.crowdObj = new Crowd(TAKEOVER_LEN, ROAD_HALF); this.crowd = this.crowdObj.g; this.crowd.visible = false; this.root.add(this.crowd);
    this.banner = new THREE.Sprite(label('TAKEOVER', '#ff4a9a', '#12060cee')); this.banner.scale.set(12, 3, 1); this.banner.visible = false; this.root.add(this.banner);
    this.reset();
  }
  make(kind) {
    const f = this.free[kind].pop(); if (f) { f.visible = true; return f; }
    const n = new THREE.Group(), body = (kind === 'cash' ? this.cashProto : kind === 'bag' ? this.bagProto : kind === 'x2' ? this.x2Proto : this.pkgProto).clone(); if (kind === 'x2') { const t = new THREE.Sprite(this.x2Label); t.scale.set(1.6, .8, 1); t.position.y = 2.3; n.add(t); } n.add(body); n.userData.body = body;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(1.6), color: this.halo[kind].color, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.setScalar(kind === 'cash' ? 2.2 : 4.2); halo.position.y = 1; n.add(halo);
    if (kind !== 'cash') { const beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(1.1), color: kind === 'pkg' ? 0xff7a10 : 0xffc020, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: .55, transparent: true })); beam.scale.set(1.1, 16, 1); beam.position.y = 8; n.add(beam); }
    n.traverse(o => { o.frustumCulled = false; }); this.root.add(n); return n;
  }
  drop1(it) { it.g.visible = false; this.free[it.kind].push(it.g); }
  reset() {
    for (const it of this.items) this.drop1(it); this.items = []; this.job = null; this.zone = null; this.offer = null;
    this.t = { x2: R(30, 50), cash: R(6, 10), bag: R(30, 50), job: R(35, 55), take: R(70, 110), ramp: R(18, 30), vip: R(25, 40) };
    this.drop.visible = false; this.crowd.visible = false; this.banner.visible = false; this.flashT = 0;
  }
  /** Spots on the road that are open at distance s, so nothing spawns inside a car. */
  openLanes(s, traffic, gap = 14) { return [0, 1, 2, 3, 4].filter(l => !traffic.cars.some(c => Math.abs(c.x - LANES[l]) < 2.2 && Math.abs(c.s - s) < gap + c.L / 2)); }
  inZone(s) { const z = this.zone; return !!z && s > z.s0 - 20 && s < z.s1 + 10; }
  /** Minimap markers. */
  marks(P) { const out = []; for (const it of this.items) out.push({ s: it.s, x: it.x, r: it.kind === 'cash' ? 2.2 : 4, col: it.kind === 'cash' ? '#5fe07a' : it.kind === 'bag' || it.kind === 'x2' ? '#ffc13a' : '#ff8a2a' }); if (this.job) out.push({ s: this.job.to, x: 0, r: 6, col: '#ff8a2a', ring: true }); if (this.zone) out.push({ s: (this.zone.s0 + this.zone.s1) / 2, x: 0, r: 7, col: '#ff4a9a', ring: true }); return out; }

  /** Runs every frame of a run. cb receives events; returns nothing. */
  update(dt, P, game, traffic, fx, cb) {
    const s = P.s, T = this.t; for (const k in T) T[k] -= dt;
    // cash stacks: lines and zig-zags ahead
    if (T.cash <= 0) { T.cash = R(12, 20); const at = s + R(300, 360), n = 5 + Math.floor(Math.random() * 4), zig = Math.random() < .45; let lane = pick(this.openLanes(at, traffic, 50 + n * 9) .length ? this.openLanes(at, traffic, 50 + n * 9) : [2]);
      for (let i = 0; i < n; i++) { if (zig && i && i % 2 === 0) lane = clamp(lane + pick([-1, 1]), 0, 4); this.items.push({ kind: 'cash', s: at + i * 9, x: LANES[lane], g: this.make('cash'), ph: i * .4 }); } }
    // cash bags: tucked next to a car or against the wall, where it's risky to grab
    if (T.bag <= 0) { T.bag = R(40, 70); const c = pick(traffic.cars.filter(o => !o.loose && o.s > s + 220 && o.s < s + 420)), at = c ? c.s : s + 320;
      let x = c ? c.x + pick([-1, 1]) * (c.W / 2 + 1.25) : pick([-1, 1]) * (ROAD_HALF - 1.4); x = clamp(x, -ROAD_HALF + 1.3, ROAD_HALF - 1.3);
      const pay = Math.round(R(25, 55)) * 100; this.items.push({ kind: 'bag', s: at, x, g: this.make('bag'), ph: 0, pay, ride: c && Math.random() < .5 ? c : null, dx: c ? x - c.x : 0 }); }
    // 2x Guap token
    if (T.x2 <= 0) { T.x2 = R(45, 75); const at = s + R(320, 380), L = this.openLanes(at, traffic, 24); if (L.length && !this.inZone(at)) this.items.push({ kind: 'x2', s: at, x: LANES[pick(L)], g: this.make('x2'), ph: 0 }); else T.x2 = 5; }
    // hustle job offer
    if (!this.job && !this.zone && T.job <= 0 && !this.items.some(i => i.kind === 'pkg')) { T.job = R(60, 95); const at = s + R(320, 380), L = this.openLanes(at, traffic, 20); if (L.length) this.items.push({ kind: 'pkg', s: at, x: LANES[pick(L)], g: this.make('pkg'), ph: 0 }); else T.job = 4; }
    // takeover
    if (!this.zone && !this.job && T.take <= 0) { T.take = R(110, 160); const s0 = s + 650; this.zone = { s0, s1: s0 + TAKEOVER_LEN, hype: 0, donuts: 0, drift: 0, in: false, done: false, last: 0 }; traffic.block = [s0 - 30, s0 + TAKEOVER_LEN + 30]; this.crowd.visible = this.banner.visible = true; cb.takeoverAhead?.(); }
    // special traffic
    if (T.ramp <= 0) { T.ramp = R(26, 42); if (!this.inZone(s + 480)) traffic.spawnSpecial('ramp', s + 480); }
    if (T.vip <= 0) { T.vip = R(38, 60); if (!this.inZone(s + 470)) { const c = traffic.spawnSpecial(Math.random() < .7 ? 'gold' : 'armored', s + 470); if (c) cb.vipAhead?.(c); } }

    // items: bob, spin, collect, retire
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i]; it.ph += dt; if (it.ride && !it.ride.loose && it.ride.g.visible) { it.s = it.ride.s; it.x = clamp(it.ride.x + it.dx, -ROAD_HALF + 1.3, ROAD_HALF - 1.3); }
      const d = it.s - s, b = it.g.userData.body, airY = P.air ? P.air.y : 0;
      if (Math.abs(it.x - P.x) < P.W / 2 + (it.kind === 'cash' ? .55 : .7) && Math.abs(d) < P.L / 2 + .6 && airY < 1.6) {
        this.items.splice(i, 1); this.drop1(it);
        if (it.kind === 'cash') { game.cashN = (game.cashN || 0) + 1; cb.cash?.(CASH, it); fx.cash?.(it.x, .9, -d); }
        else if (it.kind === 'bag') { cb.bag?.(it.pay, it); fx.cash?.(it.x, 1, -d, 3); }
        else if (it.kind === 'x2') { cb.x2?.(); fx.cash?.(it.x, 1, -d, 3); }
        else this.startJob(P, cb);
        continue;
      }
      if (d < -40 || d > 700) { this.items.splice(i, 1); this.drop1(it); continue; }
      it.g.position.set(it.x, 0, -d); b.position.y = (it.kind === 'cash' ? .8 : .9) + Math.sin(it.ph * 3) * .15; b.rotation.y = it.ph * (it.kind === 'cash' ? 2.4 : it.kind === 'x2' ? 3 : 1.4);
    }
    // job: count down, deliver
    const J = this.job; if (J) { J.left -= dt; const d = J.to - s; this.drop.visible = d < 900; this.drop.position.set(0, 0, -d);
      if (d <= 0) { this.job = null; this.drop.visible = false; const pay = Math.round((JOB_BASE + Math.max(0, J.left) * 120 + (J.clean ? 2500 : 0)) / 50) * 50; cb.jobDone?.(true, pay, J); }
      else if (J.left <= 0) { this.job = null; this.drop.visible = false; cb.jobDone?.(false, 0, J); } }
    // takeover zone: crowd, phones, hype from drifts and donuts
    const Z = this.zone; if (Z) {
      const d0 = Z.s0 - s; this.crowd.position.set(0, 0, -d0); this.banner.position.set(0, 7.5, -d0 + 4); this.flashT += dt;
      const inside = s > Z.s0 && s < Z.s1; P.donutOK = inside;
      if (inside && !Z.in) { Z.in = true; Z.spin0 = P.spinTot; cb.takeoverIn?.(); }
      if (inside) { const slide = P.skid > .4 && P.v > 3 ? P.skid * (2 + P.v * .1) : 0; Z.drift += slide * dt; Z.hype = Math.min(100, Z.hype + slide * dt * 3.2 - dt * .8);
        const turns = Math.floor((P.spinTot - Z.spin0) / (Math.PI * 2)); if (turns > Z.donuts) { Z.donuts = turns; Z.hype = Math.min(100, Z.hype + 9); cb.donut?.(Z.donuts); } Z.hype = Math.max(0, Z.hype); }
      // the crowd gets louder with hype: more phones up, more flashes
      if (d0 < 260 && s < Z.s1 + 60) this.crowdObj.pose(this.flashT, Z.in ? .25 + Z.hype / 100 * .75 : .15, P.x, d0);
      if (s > Z.s1 && !Z.done) { Z.done = true; P.donutOK = false; const pay = Math.round((5000 + Z.hype * 400 + Z.donuts * 2500 + Z.drift * 25) / 100) * 100; /* takeovers pay big */ cb.takeoverEnd?.(pay, Z); }
      if (s > Z.s1 + 120) { this.zone = null; traffic.block = null; this.crowd.visible = this.banner.visible = false; }
    }
  }
  startJob(P, cb) { const dist = R(1500, 2300), time = dist / 36 + 8; this.job = { to: P.s + dist, dist, time, left: time, clean: true }; cb.jobStart?.(this.job); }
}
