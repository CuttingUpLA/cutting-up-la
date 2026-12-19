// Takeover crowd: a low-poly West Coast street crowd. Each body part group is its own instanced mesh,
// so clothes, skin, headwear and gear vary person to person, and everyone animates with one matrix.
import * as THREE from 'three';
import { Bag } from './mesh.js';
import { glowTexture } from './textures.js';

const R = (a, b) => a + Math.random() * (b - a), pk = a => a[Math.floor(Math.random() * a.length)], chance = p => Math.random() < p;
const UP = new THREE.Vector3(0, 1, 0), V = (...a) => new THREE.Vector3(...a);
/** Tapered cylinder between two points; sx/sz squash it across (for torsos). */
function limb(b, slot, a, c, r0, r1 = r0, sx = 1, sz = 1, seg = 8) {
  const A = V(...a), C = V(...c), d = C.clone().sub(A), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, seg, 1);
  b.geo(slot, g, new THREE.Matrix4().compose(A.clone().add(C).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(sx, 1, sz)), 0xffffff);
}
function ball(b, slot, p, r, sx = 1, sy = 1, sz = 1, detail = 1) { b.geo(slot, new THREE.IcosahedronGeometry(r, detail), new THREE.Matrix4().compose(V(...p), new THREE.Quaternion(), V(sx, sy, sz)), 0xffffff); }
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// arm poses: [elbow, wrist] for the right arm; the left mirrors unless given
const POSES = {
  cheer: { r: [[.36, 1.7, .05], [.42, 2.0, .1]] },
  phone: { r: [[.3, 1.48, .24], [.2, 1.68, .32]], l: [[-.29, 1.12, .03], [-.3, .87, .07]] },
  crossed: { r: [[.27, 1.17, .13], [-.12, 1.3, .2]], l: [[-.27, 1.2, .14], [.13, 1.32, .19]] },
};
function arms(shirt, skin, pose) {
  for (const sd of [1, -1]) {
    const P = POSES[pose], [e, w] = sd > 0 ? P.r : P.l || P.r.map(p => [-p[0], p[1], p[2]]), s = [sd * .25, 1.42, 0];
    limb(shirt, 'p', s, lerp3(s, e, .6), .078, .07); // short sleeve of the tee
    limb(skin, 'p', lerp3(s, e, .55), e, .052, .05); limb(skin, 'p', e, w, .05, .04); ball(skin, 'p', lerp3(e, w, 1.12), .045, 1, 1.15, .8, 0);
  }
}
function torso(b) { limb(b, 'p', [0, .78, 0], [0, 1.46, 0], .2, .225, 1.28, .74, 10); for (const sd of [1, -1]) ball(b, 'p', [sd * .2, 1.41, 0], .1, 1.1, .8, 1, 1); } // long oversized tee

const SHIRT = [[0xf0f0ec, 8], [0x141418, 4], [0x8e8e90, 2], [0x1e2a44, 1], [0x4a5a72, 2], [0x58564e, 1], [0x9a9ca2, 1], [0x3a2a5a, 1]];
const PANTS = [[0xa8946a, 5], [0x141418, 3], [0x1e2638, 2], [0x4a4a4c, 1], [0x5a6a8a, 2]];
const SKIN = [0x5a3420, 0x7a4a2e, 0x9a6a46, 0xb98a62, 0x3e2216, 0xc89a72, 0x6e4228];
const HAT = [[0x111114, 6], [0xe8e8e4, 1], [0x6a6a6e, 1], [0x1a2a5a, 2], [0x1a3a8a, 1]];
const wpick = L => { let t = Math.random() * L.reduce((a, x) => a + x[1], 0); for (const [c, w] of L) if ((t -= w) < 0) return c; return L[0][0]; };

export class Crowd {
  constructor(len, half) {
    this.g = new THREE.Group(); const people = [], rows = [[half - 2.05, 115], [half - .95, 125]];
    for (const side of [-1, 1]) for (const [xr, n] of rows) for (let k = 0; k < n; k++) {
      const shorts = chance(.28), hat = pk(['cap', 'cap', 'cap', 'beanie', 'bandana', 'buzz', 'none']);
      people.push({ x: side * (xr + R(-.35, .35)), z: (k / n) * len + R(-1.3, 1.3), side, ph: R(0, 6.28), sp: R(4.5, 7.5), pose: pk(['cheer', 'cheer', 'cheer', 'phone', 'phone', 'crossed']), legs: shorts ? 'S' : 'L', hat, glasses: chance(.45), chain: chance(.35), h: R(.94, 1.07), w: R(.95, 1.2), lean: R(-.06, .06), turn: R(-.5, .5),
        cs: wpick(SHIRT), cp: wpick(PANTS), ck: pk(SKIN), ch: wpick(HAT) });
    }
    // geometry per part group
    const parts = {}, mat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, emissive: 0x3a2c22, emissiveIntensity: .5, ...o });
    const add = (key, bag, m, colorOf) => { parts[key] = { geo: bag.geometry('p'), mat: m, colorOf, who: [] }; };
    for (const L of ['L', 'S']) { const b = new Bag(), w = new Bag();
      if (L === 'L') for (const sd of [1, -1]) limb(b, 'p', [sd * .11, .9, 0], [sd * .125, .1, .01], .1, .118); // baggy pants, flared at the cuff
      else for (const sd of [1, -1]) { limb(b, 'p', [sd * .11, .9, 0], [sd * .12, .42, .01], .12, .125); limb(w, 'p', [sd * .12, .44, .01], [sd * .12, .1, .01], .066, .062); } // Dickies shorts, tall socks
      ball(b, 'p', [0, .86, 0], .17, 1.32, .7, .8); for (const sd of [1, -1]) ball(w, 'p', [sd * .125, .06, .05], .085, 1, .6, 1.75, 1); // crotch, white sneakers
      add('pants' + L, b, mat({ roughness: .95 }), p => p.cp); add('white' + L, w, mat({ color: 0xe6e4de, vertexColors: true, emissive: 0x504a44 }), null); }
    for (const pose of Object.keys(POSES)) { const s = new Bag(), k = new Bag(); torso(s); arms(s, k, pose); limb(k, 'p', [0, 1.44, 0], [0, 1.56, 0], .062, .058); ball(k, 'p', [0, 1.67, .005], .112, .95, 1.15, 1.02); ball(k, 'p', [0, 1.65, .112], .022, 1, 1, 1, 0);
      add('shirt_' + pose, s, mat({ roughness: .9 }), p => p.cs); add('skin_' + pose, k, mat({ roughness: .55, emissive: 0x2a1a10 }), p => p.ck); }
    { const b = new Bag(); ball(b, 'p', [0, 1.715, -.005], .124, 1, .62, 1.05); b.box('p', 0, 1.7, .14, .21, .022, .16, 0xffffff); add('cap', b, mat(), p => p.ch); } // snapback, flat brim
    { const b = new Bag(); ball(b, 'p', [0, 1.735, -.005], .127, 1, .82, 1.04); limb(b, 'p', [0, 1.665, 0], [0, 1.71, 0], .128, .128, 1, 1.02); add('beanie', b, mat(), p => p.ch); }
    { const b = new Bag(); limb(b, 'p', [0, 1.69, 0], [0, 1.745, 0], .121, .121, .97, 1.04); ball(b, 'p', [0, 1.755, -.01], .112, 1, .5, 1.04); ball(b, 'p', [0, 1.71, -.13], .035, 1, 1, 1, 0); add('bandana', b, mat(), p => 0x121214); } // black bandana with a knot
    { const b = new Bag(); ball(b, 'p', [0, 1.71, -.01], .118, 1, .7, 1.05); add('buzz', b, mat({ roughness: .9 }), p => 0x18120e); } // buzzed hair
    { const b = new Bag(); b.box('p', 0, 1.655, .108, .2, .048, .03, 0xffffff); for (const sd of [1, -1]) b.box('p', sd * .1, 1.665, .05, .012, .018, .11, 0xffffff); add('glasses', b, mat({ color: 0x050505, emissive: 0x000000, roughness: .2, metalness: .3 }), null); } // wraparound shades
    { const b = new Bag(); b.geo('p', new THREE.TorusGeometry(.11, .011, 5, 14), new THREE.Matrix4().compose(V(0, 1.4, .07), new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -1.25), V(1, 1, 1)), 0xffffff); add('chain', b, mat({ color: 0xffd34a, emissive: 0xc98a10, emissiveIntensity: .9, metalness: .9, roughness: .25 }), null); }
    { const b = new Bag(); b.box('p', .2, 1.72, .33, .075, .14, .012, 0xffffff); add('phone', b, mat({ color: 0x0a0a0c, emissive: 0x000000 }), null); }
    // who wears what
    for (const p of people) { p.slots = [];
      const use = k => { const P = parts[k]; p.slots.push([k, P.who.length]); P.who.push(p); };
      use('pants' + p.legs); use('white' + p.legs); use('shirt_' + p.pose); use('skin_' + p.pose); if (p.hat !== 'none') use(p.hat); if (p.glasses) use('glasses'); if (p.chain && p.pose !== 'crossed') use('chain'); if (p.pose === 'phone') use('phone'); }
    const col = new THREE.Color();
    for (const [k, P] of Object.entries(parts)) { if (!P.who.length) continue; const im = new THREE.InstancedMesh(P.geo, P.mat, P.who.length); im.frustumCulled = false; if (P.colorOf) P.who.forEach((p, i) => im.setColorAt(i, col.set(P.colorOf(p)))); this.g.add(im); P.im = im; }
    this.parts = parts; this.people = people;
    // phone screens and camera flashes
    const n = people.length, pos = new Float32Array(n * 3), cl = new Float32Array(n * 3), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    this.phones = new THREE.Points(pg, new THREE.PointsMaterial({ size: .3, map: glowTexture(1.4), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.phones.frustumCulled = false; this.g.add(this.phones);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.t = 0;
    this.pose(0, .1, 0, 0);
  }
  /** hype 0..1 drives how hard they bounce; px/pz is the car in crowd space, so heads turn to follow it. */
  pose(t, hype, px, pz) {
    const { m, q, e, v, s } = this, pos = this.phones.geometry.attributes.position, col = this.phones.geometry.attributes.color;
    for (let i = 0; i < this.people.length; i++) {
      const p = this.people[i], cheer = p.pose === 'cheer', bounce = Math.max(0, Math.sin(t * p.sp + p.ph)) ** 2 * (cheer ? .06 + hype * .34 : p.pose === 'phone' ? .02 + hype * .08 : 0);
      const yaw = Math.atan2(px - p.x, pz + p.z) * .85 + p.turn * .3 + Math.sin(t * 1.1 + p.ph) * (p.pose === 'crossed' ? .06 : .18);
      e.set(0, yaw, p.lean + (p.pose === 'crossed' ? Math.sin(t * 2 + p.ph) * .02 : Math.sin(t * p.sp * .5 + p.ph) * .04 * (1 + hype)), 'YXZ'); q.setFromEuler(e); v.set(p.x, bounce, -p.z); s.set(p.w, p.h, p.w); m.compose(v, q, s);
      for (const [k, idx] of p.slots) this.parts[k].im.setMatrixAt(idx, m);
      if (p.pose === 'phone') { v.set(.2, 1.72, .35).applyMatrix4(m); pos.setXYZ(i, v.x, v.y, v.z); const f = Math.random() < hype * .006 ? 3 : 0; col.setXYZ(i, .5 + f, .6 + f, .75 + f); }
      else { pos.setXYZ(i, p.x, 1.9 * p.h + bounce, -p.z); const f = Math.random() < hype * .004 ? 2.5 : 0; col.setXYZ(i, f, f, f); }
    }
    for (const P of Object.values(this.parts)) if (P.im) P.im.instanceMatrix.needsUpdate = true; pos.needsUpdate = col.needsUpdate = true;
  }
}
