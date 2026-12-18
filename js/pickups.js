// Slushie cups that float over the lanes. Drive through one to patch up the car.
import * as THREE from 'three';
import { Bag } from './mesh.js';
import { additive } from './render.js';
import { glowTexture } from './textures.js';
import { LANES } from './world.js';

const R = (a, b) => a + Math.random() * (b - a);
export const HEAL = 30;
export class Pickups {
  constructor(r) {
    this.root = new THREE.Group(); r.world.add(this.root); this.items = []; this.free = []; this.t = 0;
    const b = new Bag(), PI = Math.PI;
    b.cyl('cup', 0, 0, 0, .19, .27, .62, 0xf4f1ea, { seg: 20 });
    b.cyl('band', 0, .2, 0, .225, .25, .2, 0xffffff, { seg: 20, open: true });
    b.geo('slush', new THREE.SphereGeometry(.27, 20, 10, 0, PI * 2, 0, PI / 2), new THREE.Matrix4().makeTranslation(0, .6, 0).multiply(new THREE.Matrix4().makeScale(1, .85, 1)), 0xffffff);
    b.cyl('lid', 0, .58, 0, .285, .285, .04, 0xffffff, { seg: 20 });
    b.cyl('straw', .06, .55, 0, .028, .028, .62, 0xffffff, { seg: 8, rz: -.18 });
    this.mats = {
      cup: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, emissive: 0x262626 }),
      band: new THREE.MeshBasicMaterial({ color: new THREE.Color(.15, .6, 1.4), side: THREE.DoubleSide }),
      slush: new THREE.MeshStandardMaterial({ color: 0xff2a5a, emissive: 0xff1a4a, emissiveIntensity: .55, roughness: .3 }),
      lid: new THREE.MeshStandardMaterial({ color: 0xdfe8ff, transparent: true, opacity: .45, roughness: .1 }),
      straw: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .3, .3) }),
    };
    this.proto = b.group(this.mats); this.proto.children.forEach(m => { m.frustumCulled = false; });
    this.haloMat = additive({ map: glowTexture(1.6), color: new THREE.Color(.05, .16, .4) }); this.poolMat = additive({ map: glowTexture(1.3), color: new THREE.Color(.06, .22, .55), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.plane = new THREE.PlaneGeometry(1, 1); this.r = r;
  }
  make() {
    const g = this.free.pop(); if (g) { g.visible = true; return g; }
    const n = new THREE.Group(), cup = this.proto.clone(); cup.scale.setScalar(1.9); n.add(cup); n.userData.cup = cup;
    const halo = new THREE.Mesh(this.plane, this.haloMat); halo.scale.set(3.6, 3.6, 1); halo.position.y = 1.5; halo.renderOrder = 6; n.add(halo);
    const pool = new THREE.Mesh(this.plane, this.poolMat); pool.rotation.x = -Math.PI / 2; pool.scale.set(5, 5, 1); pool.renderOrder = 5; n.add(pool); n.userData.pool = pool; this.r.noReflect.push(pool);
    n.traverse(o => { o.frustumCulled = false; }); this.root.add(n); return n;
  }
  reset() { for (const it of this.items) { it.g.visible = false; this.free.push(it.g); } this.items = []; this.t = R(6, 12); }
  /** Returns how many were picked up this frame. */
  update(dt, s, P, traffic, health) {
    this.t -= dt;
    if (this.t <= 0 && this.items.length < 3) {
      this.t = health < 60 ? R(5, 9) : R(11, 20); const at = s + R(260, 330), lanes = [0, 1, 2, 3, 4].filter(l => !traffic.cars.some(c => Math.abs(c.x - LANES[l]) < 2.2 && Math.abs(c.s - at) < 40));
      if (lanes.length) { const l = lanes[Math.floor(Math.random() * lanes.length)]; this.items.push({ s: at, x: LANES[l], g: this.make(), ph: Math.random() * 6 }); }
    }
    let got = 0;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i], d = it.s - s; it.ph += dt;
      if (P && Math.abs(it.x - P.x) < P.W / 2 + .75 && Math.abs(d) < P.L / 2 + .7) { got++; this.items.splice(i, 1); it.g.visible = false; this.free.push(it.g); continue; }
      if (d < -40) { this.items.splice(i, 1); it.g.visible = false; this.free.push(it.g); continue; }
      it.g.position.set(it.x, 0, -d); const c = it.g.userData.cup; c.position.y = .75 + Math.sin(it.ph * 2.6) * .18; c.rotation.y = it.ph * 1.8;
    }
    return got;
  }
}
