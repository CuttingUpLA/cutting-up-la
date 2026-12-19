// Particles (sparks, smoke, fire, glass), tyre marks and the blast light.
import { TRAILS } from './cosmetics.js';
import * as THREE from 'three';
import { glowTexture } from './textures.js';
const _C = THREE.Color;

class Pool {
  constructor(n, additive, parent) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n);
    this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.o = Array.from({ length: n }, () => ({}));
    const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.s, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { map: { value: glowTexture(additive ? 1.6 : 1.1) }, k: { value: 600 } },
      vertexShader: 'attribute vec4 col; attribute float size; uniform float k; varying vec4 vc; void main(){ vc=col; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=min(size*k/max(.3,-m.z),900.); gl_Position=projectionMatrix*m; }',
      fragmentShader: `uniform sampler2D map; varying vec4 vc; void main(){ float a=texture2D(map,gl_PointCoord).r; ${additive ? 'gl_FragColor=vec4(vc.rgb*vc.a*a,1.);' : 'gl_FragColor=vec4(vc.rgb,vc.a*a);'} }`,
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = additive ? 6 : 5; parent.add(this.pts);
  }
  emit(x, y, z, vx, vy, vz, life, s0, s1, col, a, o = {}) {
    const i = this.i; this.i = (i + 1) % this.n;
    this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.life[i] = this.max[i] = life;
    this.o[i] = { s0, s1, col, a, g: o.g ?? 0, drag: o.drag ?? 0, bounce: o.bounce ?? 0, fade: o.fade ?? 1 };
  }
  update(dt, ds) { // ds: how far the world slid past the camera this step
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.s[i] = 0; this.c[i * 4 + 3] = 0; continue; }
      this.life[i] -= dt; const o = this.o[i], j = i * 3, t = 1 - Math.max(0, this.life[i]) / this.max[i], d = Math.exp(-o.drag * dt);
      this.v[j] *= d; this.v[j + 1] = this.v[j + 1] * d - o.g * dt; this.v[j + 2] *= d;
      this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt + ds;
      if (this.p[j + 1] < .04 && o.bounce) { this.p[j + 1] = .04; this.v[j + 1] *= -o.bounce; this.v[j] *= .7; this.v[j + 2] *= .7; }
      this.s[i] = o.s0 + (o.s1 - o.s0) * t; const c = i * 4; this.c[c] = o.col[0]; this.c[c + 1] = o.col[1]; this.c[c + 2] = o.col[2]; this.c[c + 3] = o.a * Math.pow(1 - t, o.fade);
    }
    for (const k of ['position', 'col', 'size']) this.g.attributes[k].needsUpdate = true;
  }
  clear() { this.life.fill(0); }
}

const R = (a, b) => a + Math.random() * (b - a);
export class Effects {
  constructor(r) {
    this.r = r; this.root = new THREE.Group(); r.world.add(this.root);
    this.fire = new Pool(900, true, this.root); this.smoke = new Pool(420, false, this.root);
    this.light = new THREE.PointLight(0xff8a30, 0, 60, 1.6); r.world.add(this.light); this.blast = 0;
    // tyre marks: ring buffer of quads
    const N = this.N = 700, g = new THREE.BufferGeometry(); this.sp = new Float32Array(N * 12); this.sa = new Float32Array(N * 16); const idx = [];
    for (let i = 0; i < N; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.sp, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.sa, 4)); g.setIndex(idx);
    this.skid = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    this.skid.frustumCulled = false; this.skid.renderOrder = 1; r.world.add(this.skid); r.noReflect.push(this.skid); this.si = 0; this.last = {};
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.94, 1, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .7, .2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); this.ring.rotation.x = -Math.PI / 2; this.ring.visible = false; r.world.add(this.ring); this.ringT = 9;
  }
  reset() { this.fire.clear(); this.smoke.clear(); this.sa.fill(0); this.skid.geometry.attributes.color.needsUpdate = true; this.last = {}; this.blast = 0; this.light.intensity = 0; this.ring.visible = false; this.ringT = 9; }
  resize(h, fov) { const k = h / (2 * Math.tan(fov * Math.PI / 360)); this.fire.mat.uniforms.k.value = this.smoke.mat.uniforms.k.value = k; }

  sparks(x, y, z, n, vx = 0, vz = 0) { for (let i = 0; i < n; i++) this.fire.emit(x, y, z, vx + R(-4, 4), R(.5, 5.5), vz + R(-5, 5), R(.25, .8), .07, .02, [6, R(2, 3.6), .7], 1, { g: 12, bounce: .4, drag: .6 }); }
  glass(x, y, z, n, vz) { for (let i = 0; i < n; i++) this.fire.emit(x, y, z, R(-5, 5), R(1, 6), vz + R(-6, 6), R(.7, 1.6), .045, .03, [.7, .85, 1.1], .9, { g: 9.8, bounce: .35, drag: .4 }); }
  tyre(x, z, amount, vz) { this.smoke.emit(x, .15, z, R(-.5, .5), R(.4, 1.1), vz * .25 + R(-.5, .5), R(.5, 1.1), .5, 2.6, [.34, .28, .23], .16 * amount, { drag: 1.4 }); }
  engineSmoke(x, y, z, k) { this.smoke.emit(x + R(-.3, .3), y, z, R(-.3, .3), R(1, 2), R(1, 3), R(.6, 1.2), .3, 1.7, k > .7 ? [.02, .02, .02] : [.2, .19, .18], .3 * k + .1, { drag: .8 }); }
  /** Boost exhaust in the style the player bought. */
  trail(kind, x, y, z, t) {
    const C = TRAILS.find(o => o.id === kind)?.col; // simple colored flames, including the v1.5 trails
    if (C) return this.fire.emit(x, y, z, R(-.2, .2), R(.1, .5), R(.5, 3), R(.08, .16), .4, .07, C, .9);
    if (kind === 'rainbow') { const h = (t * .9 + Math.random() * .08) % 1, c = new _C().setHSL(h, 1, .55); return this.fire.emit(x, y, z, R(-.2, .2), R(.1, .5), R(.5, 3), R(.12, .22), .42, .08, [c.r * 5, c.g * 5, c.b * 5], .9); }
    if (kind === 'ghost') { this.smoke.emit(x, y, z, R(-.2, .2), R(.1, .5), R(1, 3), R(.9, 1.6), .3, 2.6, [.86, .9, .98], .32, { drag: .5 }); return this.fire.emit(x, y, z, 0, 0, R(.5, 2), R(.05, .1), .3, .05, [2.4, 2.6, 3.2], .6); }
    if (kind === 'storm') { this.fire.emit(x, y, z, R(-.2, .2), R(.1, .4), R(.5, 3), R(.08, .14), .36, .06, [1.2, 2.6, 6], .9); if (Math.random() < .5) this.fire.emit(x, y, z, R(-6, 6), R(-1, 5), R(-2, 6), R(.08, .2), .06, .03, [4, 5, 7], 1, { drag: 2 }); return; }
    if (kind === 'golddust') { this.fire.emit(x, y, z, R(-.2, .2), R(.1, .4), R(.5, 2.5), R(.08, .14), .38, .07, [5, 3.2, .8], .9); return this.fire.emit(x + R(-.3, .3), y + R(-.1, .3), z, R(-1, 1), R(.3, 1.6), R(0, 2), R(.8, 1.6), .07, .02, [6, 4.4, 1.4], 1, { g: -.3, drag: .8 }); }
    if (kind === 'streaks') return;
    this.flame(x, y, z);
  }
  streak(x, y, z) { this.fire.emit(x, y, z, 0, 0, 0, .6, .26, .18, [5, .35, .2], .85); }
  slurp(x, y, z) { for (let i = 0; i < 40; i++) { const a = R(0, 6.28), v = R(2, 7); this.fire.emit(x, y, z, Math.cos(a) * v, R(1, 6), Math.sin(a) * v, R(.4, .9), .12, .04, Math.random() < .5 ? [1, 3, 7] : [6, 1, 2.4], 1, { g: 9, drag: .8 }); } }
  cash(x, y, z, k = 1) { for (let i = 0; i < 26 * k; i++) { const a = R(0, 6.28), v = R(1.5, 5) * Math.sqrt(k); this.fire.emit(x, y, z, Math.cos(a) * v, R(1.5, 6), Math.sin(a) * v, R(.4, .9), .12, .03, k > 1 ? [3, 2.2, .4] : [.6, 3, .8], .9); } }
  flame(x, y, z, vz = 0) { this.fire.emit(x, y, z, R(-.2, .2), R(.1, .5), vz + R(.5, 3), R(.06, .13), .34, .06, [.9, 1.5, 5], .9); }
  burn(x, y, z) { this.fire.emit(x + R(-.8, .8), y + R(-.2, .4), z + R(-1.3, 1.3), R(-.3, .3), R(1.2, 3.2), R(-.3, .3), R(.35, .9), R(.7, 1.2), .2, [2.4, R(.55, .95), .08], .3); if (Math.random() < .4) this.smoke.emit(x + R(-.8, .8), y + .9, z + R(-1, 1), R(-.4, .4), R(2, 4), R(-.3, .3), R(1.2, 2.4), .8, 4.4, [.015, .013, .012], .5, { drag: .5 }); }
  explode(x, y, z, vz) {
    this.blast = 1; this.light.position.set(x, y + 1.8, z + 1); this.ring.position.set(x, .12, z); this.ringT = 0; this.ring.visible = true;
    for (let i = 0; i < 54; i++) { const a = R(0, 6.28), e = R(-.1, 1.4), v = R(2, 13); this.fire.emit(x + R(-.6, .6), y + R(0, .6), z + R(-1, 1), Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v * .9 + 1, Math.sin(a) * Math.cos(e) * v + vz * .4, R(.4, 1.3), R(.7, 1.7), R(1.6, 3), [1.5, R(.22, .5), R(.01, .05)], .34, { drag: 3.2, fade: 1.5 }); }
    for (let i = 0; i < 150; i++) { const a = R(0, 6.28), v = R(5, 24), e = R(.05, 1.4); this.fire.emit(x, y + .3, z, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v + vz * .4, R(.5, 1.9), .11, .03, [7, 3.2, .7], 1, { g: 9.8, bounce: .4, drag: .5 }); }
    for (let i = 0; i < 46; i++) { const a = R(0, 6.28), v = R(1, 6); this.smoke.emit(x + R(-1, 1), y + R(0, 1.4), z + R(-1.4, 1.4), Math.cos(a) * v, R(1.5, 6), Math.sin(a) * v + vz * .3, R(1.4, 3.2), 1.4, R(4, 7), [.03, .024, .02], .62, { drag: 1.5 }); }
  }
  mark(id, x, S, w, a) { // S is absolute track distance
    const p = this.last[id]; this.last[id] = { x, S }; if (!p || S - p.S > 3 || S <= p.S) return;
    const i = this.si; this.si = (i + 1) % this.N; this.sp.set([p.x - w, .012, -p.S, p.x + w, .012, -p.S, x - w, .012, -S, x + w, .012, -S], i * 12);
    for (let k = 0; k < 4; k++) this.sa.set([.004, .004, .004, a], i * 16 + k * 4);
    this.skid.geometry.attributes.position.needsUpdate = this.skid.geometry.attributes.color.needsUpdate = true;
  }
  lift(id) { delete this.last[id]; }
  update(dt, ds, s, real = dt) {
    this.fire.update(dt, ds); this.smoke.update(dt, ds); this.skid.position.z = s;
    if (this.blast > 0) { this.light.position.z += ds; this.light.intensity = this.blast * 210 * (.8 + .2 * Math.random()); this.blast = Math.max(this.burning ? .035 : 0, this.blast - real * 1.8); } else this.light.intensity = 0;
    if (this.ring.visible) { this.ringT += dt; const q = this.ringT / .55; this.ring.position.z += ds; this.ring.scale.setScalar(1 + q * 17); this.ring.material.opacity = Math.max(0, 1 - q); if (q > 1) this.ring.visible = false; }
  }
}
