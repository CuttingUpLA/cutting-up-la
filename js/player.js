// The player's car: arcade handling, gearbox, suspension, boost, dents and the final wreck.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from './mesh.js';
import { buildCar, setFinish } from './carbody.js';
import { additive } from './render.js';
import { glowTexture } from './textures.js';
import { audio } from './audio.js';

export const MPH = 2.23694;
const R = (a, b) => a + Math.random() * (b - a);
const shadeMat = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

export class Player {
  constructor(r, mats, fx) {
    this.r = r; this.mats = mats; this.fx = fx; this.root = new THREE.Group(); r.world.add(this.root);
    this.spot = new THREE.SpotLight(0xffe9c8, 0, 120, .52, .75, 1.25); this.root.add(this.spot, this.spot.target);
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); shadeMat.alphaMap ??= glowTexture(.65);
    this.shade = new THREE.Mesh(g, shadeMat); this.shade.position.y = .022; this.shade.renderOrder = 4; this.shade.frustumCulled = false; this.root.add(this.shade); r.noReflect.push(this.shade);
    this.redGlow = new THREE.Mesh(g, additive({ map: glowTexture(1.5), color: 0xff1a08, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.redGlow.position.y = .03; this.redGlow.frustumCulled = false; this.redGlow.renderOrder = 5; this.root.add(this.redGlow); r.noReflect.push(this.redGlow);
    this.glow = new THREE.Mesh(g, additive({ map: glowTexture(1.2), color: 0xff7a1c, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.glow.position.y = .03; this.glow.frustumCulled = false; this.glow.renderOrder = 5; this.root.add(this.glow); r.noReflect.push(this.glow); this.drop = 0;
    this.cache = {}; this.reset();
  }
  /** Swap the visible car. */
  load(car, look, phys) {
    this.phys = phys || { ...car.phys, nos: 1 }; this.look = look; this.gearTop = Array.from({ length: car.gears }, (_, i) => this.phys.top / MPH * Math.pow((i + 1) / car.gears, .86) * (i === car.gears - 1 ? 1.22 : 1.02));
    this.glow.visible = look.glow !== null; if (look.glow !== null) this.glow.material.color.set(look.glow).multiplyScalar(1.1); this.drop = look.drop;
    const key = car.id + JSON.stringify([look.color, look.finish, look.rim, look.livery, look.sticker]); if (this.key === key) { this.color = look.color; this.applyPaint(); return; } this.key = key; this.car = car; const color = look.color;
    if (this.model) { this.root.remove(this.model.root); this.model.root.traverse(o => o.geometry?.dispose()); for (const k of ['paint', 'paint2', 'tail', 'tailart', 'head', 'drl']) this.model.mats[k].dispose(); }
    const m = this.model = buildCar({ ...car.shape, ...(look.rim !== undefined ? { rimColor: look.rim } : {}), livery: look.livery, sticker: look.sticker }, this.mats, color); m.root.traverse(o => { o.frustumCulled = false; }); this.root.add(m.root); this.color = color;
    this.L = car.shape.L; this.W = car.shape.W; this.shade.scale.set(this.W * 1.5, 1, this.L * 1.24); this.redGlow.scale.set(5.4, 1, 6); this.redGlow.position.z = this.L / 2 + 1.6;
    this.spot.position.set(0, .75, -this.L / 2 + .1); this.spot.target.position.set(0, -.9, -this.L / 2 - 24);
    this.panels = [...m.body.children]; this.orig = this.panels.map(o => o.geometry.attributes.position.array.slice()); this.dented = false; this.glow.scale.set(this.W * 1.9, 1, this.L * 1.15); this.applyPaint();
  }
  applyPaint() { const M = this.model.mats; M.paint.color.set(this.color); setFinish(M.paint, this.look.finish); M.paint2.color.set(this.car.shape.paint2 ?? this.color); if (M.paint2 !== M.paint) setFinish(M.paint2, this.look.finish); }
  reset() {
    Object.assign(this, { hopT: 0, s: 0, x: 0, v: 0, vx: 0, yaw: 0, yawV: 0, steer: 0, thr: 0, brk: 0, gear: 0, rpm: 800, shiftT: 0, boost: 1, boosting: false, health: 100, wobble: 0, skid: 0, pitch: 0, pitchV: 0, roll: 0, rollV: 0, heave: 0, heaveV: 0, acc: 0, spin: 0, wreck: null, time: 0, hb: false, popCd: 0, air: null, landed: null, onRamp: null, rampY: 0, rampPitch: 0, spinA: 0, spinV: 0, spinTot: 0, donutOK: false, lastThr: 0 });
    if (this.model) { this.model.root.position.set(0, 0, 0); this.model.root.rotation.set(0, 0, 0); this.repair(); }
  }
  repair() {
    const M = this.model; if (this.dented) this.panels.forEach((o, i) => { o.geometry.attributes.position.array.set(this.orig[i]); o.geometry.attributes.position.needsUpdate = true; o.geometry.computeVertexNormals(); const n = o.geometry.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getX(i) ** 2 + n.getY(i) ** 2 + n.getZ(i) ** 2 < 1e-10) n.setXYZ(i, 0, 1, 0); }); this.dented = false;
    this.applyPaint(); M.mats.head.emissiveIntensity = 3.2; M.mats.drl.emissiveIntensity = 4; this.lights = 1;
  }
  /** Push bodywork in around a local point. */
  dent(lx, ly, lz, rad, depth) {
    this.dented = true; const c = new THREE.Vector3(lx, ly, lz);
    for (const o of this.panels) {
      const p = o.geometry.attributes.position; let hit = false;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.hypot(x - c.x, (y - c.y) * .8, z - c.z); if (d < rad) { const k = (1 - d / rad) ** 1.5 * depth, n = Math.sin(x * 23 + z * 17) * Math.sin(y * 29 + z * 11), len = Math.hypot(x, z * .45) || 1; p.setXYZ(i, x - x / len * k * (.8 + n * .6), y - k * .22 * (1 + n), z - z * .45 / len * k * (.9 + n * .5)); hit = true; } }
      if (hit) { p.needsUpdate = true; o.geometry.computeVertexNormals(); const n = o.geometry.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getX(i) ** 2 + n.getY(i) ** 2 + n.getZ(i) ** 2 < 1e-10) n.setXYZ(i, 0, 1, 0); }
    }
  }
  get mph() { return this.v * MPH; }
  /** Leave the ground off a ramp. */
  launch(vy, y0 = .05, rx0 = -.3) { this.air = { y: y0, vy, rx: rx0, rz: 0, t: 0, top: y0 }; this.pitchV = 0; }

  /** One fixed physics step. inp: {thr, brk, steer, hb, boost} each 0..1 (steer -1..1). */
  step(dt, inp) {
    const P = this.phys, sick = this.health < 35 ? .88 : 1;
    this.time += dt; this.thr = damp(this.thr, inp.thr, inp.thr > this.thr ? 7 : 12, dt); this.brk = damp(this.brk, inp.brk, 12, dt); this.hb = inp.hb;
    this.steer = damp(this.steer, inp.steer, Math.abs(inp.steer) > Math.abs(this.steer) ? 7.5 : 10, dt);
    const was = this.boosting; this.boosting = inp.boost && this.boost > (was ? 0 : .12) && inp.thr > .1; if (this.boosting) this.boost = Math.max(0, this.boost - dt * .36 / P.nos); else this.boost = Math.min(1, this.boost + dt * .055);
    const top = P.top / MPH * (this.boosting ? 1.13 : 1) * sick;
    // gearbox
    this.shiftT = Math.max(0, this.shiftT - dt); const rel = this.car.redline, idle = this.car.engine.idle; let gr = this.v / this.gearTop[this.gear];
    if (gr > .97 && this.gear < this.car.gears - 1 && this.shiftT <= 0) { this.gear++; this.shiftT = .16; audio.shift(); if (this.thr > .8 && Math.random() < .5) { this.popCd = .01; audio.pop(.8); } }
    else if (this.gear > 0 && this.v < this.gearTop[this.gear - 1] * (this.thr > .6 ? .8 : .58) && this.shiftT <= 0) { this.gear--; this.shiftT = .12; }
    gr = this.v / this.gearTop[this.gear]; const slip = this.gear === 0 ? this.thr * .45 * Math.max(0, 1 - this.v / 9) : 0; this.rpm = damp(this.rpm, clamp(Math.max(idle, gr * rel + slip * rel), idle, rel * 1.01) + (this.rpm > rel * .985 ? R(-220, 0) : 0), this.shiftT > 0 ? 16 : 13, dt);
    // longitudinal
    const r = clamp(this.v / top), torque = .82 + .3 * Math.sin(clamp(this.rpm / rel) * 2.4); let a = 0;
    if (this.shiftT <= .04) a += this.thr * P.accel * 1.1 * torque * Math.max(-.2, 1 - Math.pow(r, 2.3)) * (this.boosting ? 1.55 * P.boost : 1) * sick;
    a -= this.brk * P.brake * smooth(0, 1.5, this.v); a -= (.45 + .0009 * this.v * this.v) * (1 - this.thr) * smooth(0, .8, this.v); if (this.hb) a -= (this.thr > .5 ? 2.4 : 6.5) * smooth(0, 2, this.v); if (this.v > top) a -= 5; a -= Math.abs(this.yaw) * Math.abs(this.steer) * 1.6;
    if (this.air) a = -.4 - .0006 * this.v * this.v; // no drive in the air
    this.acc = damp(this.acc, a, 10, dt); this.v = Math.max(0, this.v + a * dt);
    // steering: heading chases the wheel, and sideways speed chases the heading through tyre grip
    this.wobble = Math.max(0, this.wobble - dt * .7); const wob = this.wobble * Math.sin(this.time * 17) * .5;
    const lat = P.lat * (this.hb ? 1.5 : 1), maxYaw = Math.min(.5, lat / Math.max(this.v, 7)) * smooth(0, 5, this.v); const want = clamp(this.steer + wob, -1.2, 1.2) * maxYaw;
    this.yaw = damp(this.yaw, want, P.turn * (this.hb ? 1.25 : 1.75) * (this.air ? .25 : 1), dt); const grip = P.grip * (this.hb ? .3 : 1) * lerp(1, .82, this.brk) * (this.air ? .05 : 1), tv = this.v * Math.sin(this.yaw), slipV = Math.abs(tv - this.vx); this.vx = damp(this.vx, tv, grip, dt);
    this.slip = slipV; const heavy = this.brk > .75 && this.v > 14 ? .45 : 0; this.skid = damp(this.skid, clamp(smooth(3.4, 8.5, slipV) + (this.hb && this.v > 5 ? .7 : 0) + heavy + (slip > .3 && this.gear === 0 && this.thr > .9 ? .35 : 0)), 12, dt);
    this.s += this.v * Math.cos(this.yaw) * dt; this.x += this.vx * dt;
    this.landRx = damp(this.landRx || 0, 0, 9, dt);
    if (this.air) { const A = this.air; A.t += dt; A.vy -= 15 * dt; A.y += A.vy * dt; A.top = Math.max(A.top, A.y); A.rx = damp(A.rx, A.vy < 0 && A.y < 1.3 ? -.06 : clamp(-Math.atan2(A.vy, Math.max(this.v, 8)) * 1.35, -.5, .55), A.vy < 0 && A.y < 1.3 ? 5 : 3.2, dt); // climb nose-up, tip over at the peak, flare level for touchdown A.rz = Math.sin(A.t * 3.1) * .035 - this.steer * .06; // nose follows the flight path like a plane
      if (A.y <= 0) { this.landed = { t: A.t, top: A.top, clean: Math.abs(this.yaw) < .22, hard: -A.vy }; this.landRx = A.rx; this.air = null; this.pitchV += .9; this.heaveV -= Math.min(2.6, -A.vy * .18); this.wobble = Math.max(this.wobble, .25); } }
    // donuts: only inside a takeover, handbrake + steer at low speed spins the car on the spot
    const spinning = this.donutOK && !this.air && this.hb && Math.abs(inp.steer) > .25 && this.v < 26;
    this.spinDir = spinning ? Math.sign(inp.steer) : this.spinDir || 1; const spinWant = spinning ? this.spinDir * (3.4 + this.thr * 2.2) : 0; // more gas, faster spin
    this.spinV = damp(this.spinV, spinWant, spinning ? 1.7 : 2.2, dt); if (spinning) { this.v = damp(this.v, 2.6, 1.1, dt); this.skid = Math.max(this.skid, .9); }
    this.spinA += this.spinV * dt; this.spinTot += Math.abs(this.spinV) * dt;
    if (!spinning && Math.abs(this.spinV) < 1.2) { const home = Math.round(this.spinA / (Math.PI * 2)) * Math.PI * 2; this.spinA = damp(this.spinA, home, 2.6, dt); } // roll out to straight
    // suspension springs
    const spr = (p, v, t, k, d) => { const acc = (t - p) * k - v * d; v += acc * dt; return [p + v * dt, v]; };
    [this.pitch, this.pitchV] = spr(this.pitch, this.pitchV, clamp(this.acc * .0034 * P.roll, -.05, .034), 95, 10); [this.roll, this.rollV] = spr(this.roll, this.rollV, clamp((tv - this.vx) * .0105 * P.roll + this.steer * smooth(5, 30, this.v) * .012 * P.roll, -.11, .11), 80, 9);
    const rough = (Math.sin(this.s * .9) * .4 + Math.sin(this.s * 2.3 + 1) * .3 + Math.sin(this.s * .21) * .8) * .009 * smooth(4, 40, this.v); [this.heave, this.heaveV] = spr(this.heave, this.heaveV, rough, 140, 9);
    this.spin += this.v * dt / this.car.shape.wr; this.popCd -= dt; const ex = this.look?.exhaust, pk = ex?.pops ?? 1;
    if (inp.thr < .1 && this.rpm > rel * (pk > 2 ? .5 : .7) && this.popCd <= 0 && (this.car.engine.drive > 1.6 || pk > 1.2)) { this.popCd = R(.12, .6) / pk; audio.pop(.6 * Math.min(1.7, Math.sqrt(pk))); this.flamed = .1 * Math.min(2.5, pk); }
    if (this.lastThr > .7 && inp.thr < .2 && this.rpm > rel * .55 && (ex?.flutter || this.car.engine.turbo)) audio.flutter?.(ex?.flutter ? 1 : .5); this.lastThr = inp.thr;
  }

  /** Throw the car after a fatal hit. */
  startWreck(closing, side) { this.wreck = { vs: this.v * .5, vx: this.vx * .6 + side * 2, vy: 2.1 + closing * .035, y: 0, ax: 0, ay: 0, az: 0, rx: R(.25, .7) * -1, ry: side * R(1.4, 2.4) || 1.5, rz: -side * R(2.2, 3.4) || 2.4, dead: 0 }; this.brk = this.thr = 0; this.skid = 0; }
  stepWreck(dt) {
    const w = this.wreck; w.vy -= 9.8 * dt; w.y += w.vy * dt; this.s += w.vs * dt; this.x += w.vx * dt; this.v = w.vs; w.ax += w.rx * dt; w.ay += w.ry * dt; w.az += w.rz * dt;
    if (Math.abs(this.x) > 10.8) { this.x = clamp(this.x, -10.8, 10.8); w.vx *= -.45; this.fx.sparks(this.x + Math.sign(this.x), .6, 0, 20, 0, 0); }
    if (w.y < 0) { if (w.vy < -2) { this.fx.sparks(this.x, .2, R(-1, 1), 26, 0, 2); audio.hit(.7); } w.y = 0; w.vy = w.vy < -1.6 ? -w.vy * .32 : 0; const f = Math.exp(-2.1 * dt); w.vs *= f; w.vx *= f; w.ry *= f; w.rx *= .4; w.rz *= .5; const a = Math.round(w.az / Math.PI) * Math.PI; w.az = damp(w.az, a, 6, dt); w.ax = damp(w.ax, 0, 6, dt); }
  }
  char() { const M = this.model.mats; for (const k of ['paint', 'paint2']) { M[k].color.set(0x0a0908); M[k].roughness = .95; M[k].clearcoat = 0; } M.head.emissiveIntensity = M.drl.emissiveIntensity = 0; this.lights = 0; }

  /** Copy physics into the scene. */
  pose(dt, garage = false) {
    const m = this.model, w = this.wreck; this.root.position.set(this.x, 0, 0);
    if (w) { const up = Math.abs(Math.sin(w.az / 2)), h = this.car.shape.H; m.root.position.y = w.y + up * h * .96; m.root.rotation.set(w.ax, w.ay, w.az, 'YXZ'); } else { const A = this.air; m.root.position.y = A ? A.y : this.rampY || 0; const ph = -this.spinA, ax = m.info.axF || 1.3; this.pivot = { x: ax * Math.sin(ph), z: -ax + ax * Math.cos(ph) }; m.root.position.x = this.pivot.x; m.root.position.z = this.pivot.z; /* donuts swing around the front wheels */ m.root.rotation.set(A ? A.rx : this.rampPitch || this.landRx || 0, -this.yaw - this.spinA - clamp((this.v * Math.sin(this.yaw) - this.vx) * .02, -.35, .35), A ? A.rz : 0, 'YXZ'); }
    m.body.position.y = this.heave - this.drop; if (this.car.hop && !w) { if (this.hopT > 0) { this.hopT = Math.max(0, this.hopT - dt); const k = 1 - this.hopT / .9, h = Math.sin(Math.PI * Math.min(1, k * 1.25)) * (k < .8 ? 1 : 0); m.body.position.y += h * .42; m.body.rotation.x += -Math.sin(Math.PI * k) * .09; m.body.rotation.z += Math.sin(Math.PI * 2 * k) * .03; } else if (this.v < 3) { const t = performance.now() / 1000, h = Math.max(0, Math.sin(t * 2.4)) ** 6; m.body.position.y += h * .2; m.body.rotation.x += Math.sin(t * 2.4 - .5) * h * .04; } } m.body.rotation.set(this.pitch, 0, this.roll);
    for (const q of m.wheels) { q.steer.rotation.z = q.sd * (this.look?.camber || 0); q.steer.rotation.y = q.front ? -this.steer * .42 * lerp(1, .35, clamp(this.v / 45)) : 0; q.spin.rotation.x = -this.spin * q.sd * 1 * (this.hb && !q.front ? 0 : 1); const c = (q.front ? 1 : -1) * this.pitch * 1.4 + q.sd * this.roll * .8; q.steer.position.y = q.base + clamp(this.heave * .25 + c * .12, -.02, .02); }
    const on = this.lights, br = !w && (this.brk > .08 || this.hb); m.mats.tail.emissiveIntensity = damp(m.mats.tail.emissiveIntensity, on * (br ? 7 : 1.1), 28, dt); m.mats.tail.color.set(br ? 0x6a0804 : 0x220000); m.mats.tailart.color.setScalar(on * (br ? 5.5 : 2.4) + (garage ? .6 : 0));
    this.redGlow.material.color.setRGB(on * (br ? .62 : .13), on * .02, 0); this.redGlow.visible = !w; if (this.look) this.glow.visible = this.look.glow !== null && !w; this.shade.visible = !w || w.y < .6;
    this.spot.intensity = garage || w ? 0 : 420 * on; m.mats.head.emissiveIntensity = garage ? 1.2 : on * 3.2;
  }
}
