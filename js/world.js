// The city: road, scenery chunks for six districts, sky, street lamps and the garage interior.
import * as THREE from 'three';
import { Bag, rng, lerp, clamp, damp } from './mesh.js';
import * as T from './textures.js';
import { additive, unbent, wetMaterial, wet, bend } from './render.js';

export const CHUNK = 120, ROAD_HALF = 12, OPP_X = -25.4, LANES = [-7.4, -3.7, 0, 3.7, 7.4];
const PI = Math.PI;

export const DISTRICTS = {
  eastla: { name: 'East LA', fog: 0x25170c, dens: .0062, hemi: [0x8a5a34, 0x120c08, .55], sky: 0x4a2912, lamp: 0xff9a3c, n: 8 },
  industrial: { name: 'Vernon Industrial', fog: 0x1b1a10, dens: .0072, hemi: [0x77683c, 0x0d0d08, .5], sky: 0x3a3014, lamp: 0xffa244, n: 8 },
  tunnel: { name: 'Third Street Tunnel', fog: 0x2a1c0c, dens: .0075, hemi: [0xa8793c, 0x3a2814, .5], sky: 0x2a1a0c, lamp: 0xffc070, n: 5 },
  downtown: { name: 'Downtown LA', fog: 0x15151b, dens: .0056, hemi: [0x5f6880, 0x100d0c, .55], sky: 0x3b2a22, lamp: 0xffa04a, n: 8 },
  viaduct: { name: 'River Viaduct', fog: 0x161519, dens: .0046, hemi: [0x6f7488, 0x0c0c10, .55], sky: 0x452a1a, lamp: 0xffd9a6, n: 5 },
  boulevard: { name: 'Sunset Strip', fog: 0x21131a, dens: .006, hemi: [0x8a5566, 0x100a0c, .55], sky: 0x4a2418, lamp: 0xff9440, n: 8 },
};
const ORDER = ['eastla', 'industrial', 'tunnel', 'downtown', 'viaduct', 'boulevard'];
const SEQ = ORDER.flatMap(d => Array.from({ length: DISTRICTS[d].n }, (_, i) => [d, i]));

const face = { right: -PI / 2, left: PI / 2 }; // rotation that turns a flat panel toward the road
const signUV = i => { const c = i % T.SIGN_COLS, r = Math.floor(i / T.SIGN_COLS); return [c / T.SIGN_COLS + .002, 1 - (r + 1) / T.SIGN_ROWS + .004, (c + 1) / T.SIGN_COLS - .002, 1 - r / T.SIGN_ROWS - .004]; };
const storeUV = i => { const c = i % 4, r = Math.floor(i / 4) % 2; return [c / 4 + .002, r ? .004 : .504, (c + 1) / 4 - .002, r ? .496 : .996]; };
const boardUV = i => { const c = i % 2, r = Math.floor(i / 2); return [c / 2 + .001, 1 - (r + 1) / 4 + .001, (c + 1) / 2 - .001, 1 - r / 4 - .001]; };
const fwyUV = i => { const c = i % 2, r = Math.floor(i / 2); return [c / 2, 1 - (r + 1) / T.FWY_ROWS, (c + 1) / 2, 1 - r / T.FWY_ROWS]; };
const grafUV = (row, u0, u1) => [u0, 1 - (row + 1) / T.GRAF_ROWS + .003, u1, 1 - row / T.GRAF_ROWS - .003];

export class World {
  constructor(r) {
    this.r = r; this.root = new THREE.Group(); r.world.add(this.root);
    this.heading = 0; this.start = 0; this.live = new Map(); this.pools = {}; this.behind = 60; this.time = 0;
    this.mood = { fog: new THREE.Color(), sky: new THREE.Color(), h0: new THREE.Color(), h1: new THREE.Color(), lamp: new THREE.Color() };
  }

  /** Staged so the loading bar shows real progress. */
  *build() {
    const r = this.r, S = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, ...o });
    yield 'Pouring asphalt';
    const conc = T.concreteTexture(), dark = T.concreteTexture('#3f3d3a', 8, 40);
    const glow = (power) => new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(power, power, power) });
    const pool = additive({ map: T.glowTexture(1.7), vertexColors: true, color: new THREE.Color(1, 1, 1) });
    const m = this.mats = {
      solid: S(), metal: S({ roughness: .5, metalness: .6 }), conc: S({ map: conc }), dark: S({ map: dark }),
      glow: glow(2.2), hot: glow(6), dim: glow(.8), pool, halo: pool.clone(),
      copR: new THREE.MeshBasicMaterial({ color: 0xff0000 }), copB: new THREE.MeshBasicMaterial({ color: 0x0000ff }),
      copRp: additive({ map: pool.map, color: 0xff0000 }), copBp: additive({ map: pool.map, color: 0x0000ff }),
    };
    m.halo.onBeforeCompile = pool.onBeforeCompile; m.pool.userData.order = 2; m.copRp.userData.order = m.copBp.userData.order = 2;
    m.pool.polygonOffset = true; m.pool.polygonOffsetFactor = -2; m.pool.polygonOffsetUnits = -2;
    yield 'Tagging the walls'; m.graf = S({ map: T.graffitiTexture() });
    yield 'Lighting the windows';
    for (let i = 0; i < 3; i++) { const [a, b] = T.windowTextures(i); m['win' + i] = S({ map: a, emissiveMap: b, emissive: 0xffffff, emissiveIntensity: 1.5 }); }
    yield 'Bending neon'; const st = T.signTexture(); m.sign = new THREE.MeshBasicMaterial({ map: st, color: new THREE.Color(2.3, 2.3, 2.3), side: THREE.DoubleSide });
    m.store = new THREE.MeshBasicMaterial({ vertexColors: true, map: T.storeTexture(), color: new THREE.Color(1.25, 1.2, 1.15) }); yield 'Hanging billboards'; m.board = new THREE.MeshBasicMaterial({ map: T.billboardTexture(), color: new THREE.Color(.85, .82, .76) });
    m.fwy = new THREE.MeshBasicMaterial({ map: T.freewayTexture(), color: new THREE.Color(.8, .8, .8) });
    yield 'Raising downtown'; this.makeSky(); this.makeRoad(); this.makeLights();
    for (const d of ORDER) { yield 'Building ' + DISTRICTS[d].name; this.makeDistrict(d); }
    yield 'Opening the garage'; this.makeGarage();
    this.reset(0);
  }

  makeRoad() {
    const strip = (x0, x1, uScale) => {
      const p = [], n = [], u = [], i = [], z0 = 330, z1 = -640, N = 130;
      for (let k = 0; k <= N; k++) { const z = lerp(z0, z1, k / N); for (const [x, c] of [[x0, 0], [x1, 1]]) { p.push(x, 0, z); n.push(0, 1, 0); u.push(c * uScale, -z / T.ROAD_T); } if (k < N) { const a = k * 2; i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i); return g;
    };
    this.roadTex = T.roadTexture(); this.roadMat = wetMaterial(this.roadTex);
    for (const x of [0, OPP_X]) { const m = new THREE.Mesh(strip(x - 12, x + 12, 1), this.roadMat); m.frustumCulled = false; this.root.add(m); this.r.noReflect.push(m); }
    const dirt = new THREE.MeshStandardMaterial({ color: 0x14120f, roughness: 1 });
    for (const [a, b] of [[12, 330], [-330, -37.4]]) { const g = new THREE.Mesh(strip(a, b, 10), dirt); g.position.y = -.03; g.frustumCulled = false; this.root.add(g); this.r.noReflect.push(g); }
  }

  makeSky() {
    this.skyU = { top: { value: new THREE.Color(0x030407) }, low: { value: new THREE.Color(0x4a2912) }, fog: { value: new THREE.Color() }, t: { value: 0 } };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 20), new THREE.ShaderMaterial({
      side: THREE.DoubleSide, depthWrite: false, depthTest: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 top,low,fog; uniform float t;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec3 v = normalize(d); float y = max(v.y,0.); vec3 c = mix(mix(fog,low,smoothstep(0.,.07,y)), top, smoothstep(.03,.55,y));
          vec2 q = v.xz/(y+.18)*1.6 + t*.01; float k = n(q)*.5+n(q*2.1)*.3+n(q*4.3)*.2; c += low * smoothstep(.45,.85,k) * .65 * (1.-smoothstep(.1,.8,y)); gl_FragColor = vec4(c,1.); }` }));
    dome.renderOrder = -10; dome.frustumCulled = false; this.root.add(dome); this.dome = dome;
    const sky = new THREE.Mesh(new THREE.CylinderGeometry(1100, 1100, 250, 48, 1, true), unbent(new THREE.MeshBasicMaterial({ map: T.skylineTexture(), blending: THREE.CustomBlending, side: THREE.BackSide, fog: false, depthWrite: false, depthTest: false, color: new THREE.Color(1.15, 1.1, 1.05) })));
    sky.position.y = 108; sky.renderOrder = -9; sky.frustumCulled = false; this.skyline = sky; this.root.add(sky);
    // police helicopter with a searchlight, far off
    const h = this.heli = new THREE.Group(), mat = (c, p) => unbent(new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(p), fog: false }));
    const beam = new THREE.ConeGeometry(17, 150, 20, 1, true); beam.translate(0, -75, 0);
    const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying float y; varying vec3 n,v; void main(){ y=-position.y/150.; n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float y; varying vec3 n,v; void main(){ float e=pow(abs(dot(n,v)),1.6); gl_FragColor=vec4(vec3(.62,.75,1.)*e*(1.-y)*.34,1.); }' });
    this.beam = new THREE.Mesh(beam, bm); h.add(this.beam);
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 6), mat(0x07080a, 1)); b.scale.z = 2; h.add(b);
    this.heliRed = new THREE.Mesh(new THREE.SphereGeometry(.7, 6, 5), mat(0xff2010, 8)); this.heliRed.position.y = -1.6; h.add(this.heliRed);
    const w = new THREE.Mesh(new THREE.SphereGeometry(.8, 6, 5), mat(0xdfeaff, 7)); w.position.set(0, -1.4, 1.5); h.add(w);
    h.traverse(o => { o.frustumCulled = false; }); this.root.add(h);
  }

  makeLights() {
    const w = this.r.world;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x000000, .5); this.r.scene.add(this.hemi);
    this.moon = new THREE.DirectionalLight(0x8fa6d8, .28); this.moon.position.set(-30, 60, 40); w.add(this.moon, this.moon.target);
    this.lamps = []; for (let i = 0; i < 4; i++) { const p = new THREE.PointLight(0xff9a3c, 0, 34, 1.7); w.add(p); this.lamps.push(p); }
  }

  // ------------------------------------------------------------------ building blocks
  barrier(b, x, dir, h = .86) { // concrete safety wall with the sloped side toward dir
    const rows = [];
    for (let i = 0; i <= 12; i++) { const z = -i * 10; rows.push([[0, 0], [.1, .12], [.32, .34], [.42, h], [.6, h], [.7, 0]].map(([dx, y]) => [x + dir * dx, y, z])); }
    b.grid('conc', rows, 0x9a9388);
    for (let i = 0; i < 12; i++) b.box('glow', x + dir * .44, h, -i * 10 - 5, .06, .09, .1, i % 3 ? 0xa06a1a : 0xa0220f);
  }
  lamp(b, x, z, dir, color, tall = 9.2) {
    b.cyl('metal', x, 0, z, .13, .08, tall, 0x3b3a36, { seg: 6 });
    b.box('metal', x + dir * 1.6, tall - .1, z, 3.4, .09, .09, 0x3b3a36, { rz: dir * .06 });
    b.box('metal', x + dir * 3.3, tall - .02, z, .95, .14, .36, 0x2c2b28);
    b.box('hot', x + dir * 3.3, tall - .08, z, .75, .05, .26, color);
    b.quad('pool', x + dir * 4.2, .02, z, 23, 30, new THREE.Color(color).multiplyScalar(.42), { rx: -PI / 2, sy: 3 });
    b.quad('halo', x + dir * 3.3, tall - .1, z, 3.4, 3.4, new THREE.Color(color).multiplyScalar(.5));
  }
  sound(b, x, side, r, h = 5) { // tagged sound wall, 3 panels of 40 m
    for (let i = 0; i < 3; i++) { const u = r() * .3; b.quad('graf', x, h / 2, -20 - i * 40, 40, h, 0xffffff, { ry: face[side], sx: 4, uv: grafUV(r.int(0, 3), u, u + .7) }); }
    b.box('conc', x + (side === 'right' ? .22 : -.22), h - .05, -60, .6, .18, 120, 0x6d675d, { seg: 12 });
  }
  palm(b, x, z, h, r) {
    const lean = r.range(-.05, .05), n = 5, pts = [];
    for (let i = 0; i <= n; i++) pts.push([x + lean * h * (i / n) ** 2, h * i / n]);
    for (let i = 0; i < n; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; b.cyl('solid', (ax + bx) / 2, ay, z, lerp(.24, .13, i / n), lerp(.22, .12, (i + 1) / n), by - ay + .04, 0x4d3c2a, { seg: 6, rz: -(bx - ax) / (by - ay) }); }
    const [tx, ty] = pts[n]; b.geo('solid', new THREE.SphereGeometry(.5, 6, 5), new THREE.Matrix4().makeTranslation(tx, ty - .5, z), 0x5a4020);
    for (let i = 0; i < 15; i++) {
      const a = i / 15 * PI * 2 + r() * .3, up = r.range(-.25, .75), L = r.range(2, 2.9), rows = [];
      for (let k = 0; k <= 5; k++) { const t = k / 5, d = L * t, y = up * L * t - 1.25 * L * t * t * (.75 + .25 * Math.abs(up)), w = .3 * Math.sin(PI * (t * .86 + .12)); rows.push([-w, 0, w].map((q, j) => [tx + Math.cos(a) * d - Math.sin(a) * q, ty + y - (j === 1 ? 0 : w * .55), z + Math.sin(a) * d + Math.cos(a) * q])); }
      b.grid('leaf', rows, i % 3 ? 0x2f3c24 : 0x46482a);
    }
  }
  tower(b, x, z, w, h, d, r, kind) {
    const k = kind ?? r.int(0, 2), t = k === 1 ? 22 : 18;
    b.box('win' + k, x, 0, z, w, h, d, r.pick([0xffffff, 0xd8d0c4, 0xbfc6cf]), { tile: [t, t], off: r.int(0, 7) / 8, seg: 2 });
    b.box('dark', x, h, z, w + .5, .9, d + .5, 0x4a4743);
    if (r() < .6) b.box('dark', x + r.range(-.2, .2) * w, h + .9, z, w * .35, r.range(2, 5), d * .35, 0x3a3835);
    if (h > 55) { b.cyl('metal', x, h + .9, z, .2, .06, 9, 0x333333, { seg: 4 }); b.box('hot', x, h + 9.6, z, .5, .5, .5, 0xff1a10); }
  }
  shop(b, x, z, side, r, o = {}) { // corner store: lit windows, awning, sign
    const s = side === 'right' ? 1 : -1, w = o.w ?? r.range(13, 19), d = 12, h = o.h ?? r.range(4.6, 7.5), fx = x - s * d / 2;
    if (h > 9) b.box('win' + r.pick([0, 2]), x, 4.6, z, d, h - 4.6, w, 0xc9b9a4, { tile: [26, 26], off: r() });
    b.box('dark', x, 0, z, d, Math.min(h, 4.6), w, r.pick([0xa08462, 0x8c6a58, 0x7f8577, 0xa79a84, 0x7a4a3e]));
    if (h <= 9) b.box('dark', x, 4.6, z, d + .3, h - 4.6 + .3, w + .3, r.pick([0x6b4434, 0x5d5a50, 0x3f4c44]));
    const lit = r.pick([0xffd9a0, 0xfff0cf, 0xcfeaff, 0xffc27a]), n = Math.floor(w / 3.2);
    for (let i = 0; i < n; i++) { if (r() < .14) { b.quad('graf', fx - s * .05, 1.5, z - w / 2 + (i + .5) * w / n, w / n - .5, 2.6, 0xaaaaaa, { ry: face[side], uv: grafUV(r.int(0, 3), .1 * i, .1 * i + .06) }); continue; } b.quad('store', fx - s * .05, 1.5, z - w / 2 + (i + .5) * w / n, w / n - .3, 2.7, new THREE.Color(lit).multiplyScalar(r.range(.5, 1.2)), { ry: face[side], uv: storeUV(r.int(0, 7)) }); }
    if (r() < .7) b.box('solid', fx - s * .8, 3, z, 1.7, .12, w * .94, r.pick([0x7a1a18, 0x1f4a3a, 0xa5691c, 0x24405e]), { rz: s * .28 });
    const si = o.sign ?? r.int(0, 31); b.quad('sign', fx - s * .26, Math.min(h, 4.6) + .75, z, Math.min(w * .75, 10), Math.min(w * .75, 10) / 4, 0xffffff, { ry: face[side], uv: signUV(si) });
    if (r() < .55) b.quad('sign', fx - s * 1.6, r.range(5.4, 7), z + w * .42, 5.2, 1.3, 0xffffff, { uv: signUV(r.int(0, 31)) }); // blade sign facing traffic
    b.quad('pool', fx - s * 3, -.005, z, 10, w * 1.2, new THREE.Color(lit).multiplyScalar(.22), { rx: -PI / 2 });
  }
  gas(b, x, z, side, r) {
    const s = side === 'right' ? 1 : -1;
    b.box('solid', x, 5, z, 12, 1, 19, r.pick([0xb5301c, 0xd08a1e, 0x2c5f8a])); b.quad('glow', x, 4.97, z, 11, 18, 0xf2f4e6, { rx: PI / 2 });
    for (const dz of [-6, 6]) for (const dx of [-3, 3]) { b.box('metal', x + dx, 0, z + dz, .4, 5, .4, 0xb8b4aa); b.box('solid', x + dx, 0, z + dz * .45, 1, 1.9, .6, 0xd9d4c8); b.box('glow', x + dx - s * .51, 1.1, z + dz * .45, .02, .4, .4, 0x7fd0ff); }
    b.quad('pool', x, -.005, z, 30, 36, 0x99957c, { rx: -PI / 2 });
    b.quad('sign', x - s * 6.1, 5.5, z, 8, 1, 0xffffff, { ry: face[side], uv: signUV(22) });
    b.cyl('metal', x - s * 7.5, 0, z + 13, .2, .2, 8, 0x8a867c); b.quad('sign', x - s * 7.5, 8.6, z + 13.1, 4.4, 1.2, 0xffffff, { uv: signUV(22) }); b.box('glow', x - s * 7.5, 5.6, z + 13, 3.4, 2, .2, 0xd98d1c);
    this.shop(b, x + s * 15, z, side, r, { w: 16, sign: 15 });
  }
  billboard(b, x, z, side, r, i) {
    const y = r.range(9, 13), s = side === 'right' ? 1 : -1;
    b.cyl('metal', x + s * 2, 0, z - .8, .5, .45, y, 0x3a3733); b.box('metal', x, y - .5, z - .6, 14.6, .3, 1.2, 0x2d2b28);
    b.box('dark', x, y, z - .3, 14.4, 7.4, .4, 0x2a2825, { ry: -s * .18 }); b.quad('board', x, y + 3.7, z, 14, 7, 0xffffff, { ry: -s * .18, uv: boardUV(i) });
    for (const dx of [-5, 0, 5]) b.box('hot', x + dx, y - .5, z + .9, .6, .1, .2, 0xffe8c0);
  }
  gantry(b, z, r, signs) {
    for (const x of [12.9, -12.75]) b.box('metal', x, 0, z, .45, 8.4, .45, 0x55534e);
    for (const y of [7.2, 8.4]) b.box('metal', 0, y, z, 26, .2, .2, 0x55534e);
    for (let i = 0; i < 13; i++) b.box('metal', -12 + i * 2, 7.2, z, .1, 1.2, .1, 0x55534e, { rz: i % 2 ? .7 : -.7 });
    signs.forEach(([x, i]) => { b.box('dark', x, 6.3, z + .22, 7.7, 2.95, .1, 0x3a3a38); b.quad('fwy', x, 7.78, z + .3, 7.5, 2.8, 0xffffff, { uv: fwyUV(i) }); b.box('glow', x, 6.15, z + 1, 6, .06, .14, 0xfff0d0); });
  }
  overpass(b, z, r, sign) {
    const y = 6.6; b.box('conc', -10, y, z, 130, 1.7, 13, 0x8d867a); b.box('conc', -10, y + 1.7, z + 6.3, 130, .9, .35, 0x9a9386); b.box('conc', -10, y + 1.7, z - 6.3, 130, .9, .35, 0x9a9386);
    for (const x of [-12.7, 14, -39, 32, -58]) { b.box('conc', x, 0, z, x === -12.7 ? .9 : 1.5, y, 9, 0x857e72); b.quad('graf', x, 2, z + 4.52, x === -12.7 ? .9 : 1.5, 4, 0xffffff, { uv: grafUV(1, .2, .23) }); }
    const u = r() * .2; b.quad('graf', -1, y + .85, z + 6.52, 24, 1.6, 0xdddddd, { sx: 2, uv: [u, .26, u + .8, .36] });
    if (sign !== undefined) { b.box('dark', 4, y + .2, z + 6.6, 7.7, 2.9, .1, 0x333333); b.quad('fwy', 4, y + 1.65, z + 6.7, 7.5, 2.8, 0xffffff, { uv: fwyUV(sign) }); }
    for (const x of [-6, 6]) { b.box('hot', x, y - .1, z, 1.6, .08, .4, 0xffa850); b.quad('pool', x, .02, z, 16, 16, 0x8a5520, { rx: -PI / 2 }); }
    for (let i = 0; i < 5; i++) b.box(i % 2 ? 'hot' : 'glow', -50 + i * 22 + r() * 8, y + 2.2, z + 2, .7, .35, .2, i % 2 ? 0xff2a10 : 0xffe9c0); // cars crossing above
  }
  warehouse(b, x, z, side, r) {
    const s = side === 'right' ? 1 : -1, w = r.range(34, 54), d = r.range(22, 34), h = r.range(8, 13), col = r.pick([0x6a6860, 0x5b6258, 0x75604a, 0x5a5f66]), cx = x + s * d / 2;
    b.box('dark', cx, 0, z, d, h, w, col, { seg: 4 }); const ribs = Math.floor(w / 1.6);
    for (let i = 0; i < ribs; i++) b.box('dark', x - s * .06, 0, z - w / 2 + (i + .5) * w / ribs, .16, h, .2, col);
    if (r() < .5) for (let i = 0; i < 4; i++) b.box('dark', cx, h, z - w / 2 + (i + .5) * w / 4, d, 2.6, w / 4 * .5, col, { rx: .5 });
    b.quad('graf', x - s * .2, 1.9, z + w * .12, w * .55, 3.6, 0xffffff, { ry: face[side], sx: 3, uv: grafUV(r.int(0, 3), .1, .6) });
    for (let i = 0; i < 3; i++) { const q = z - w * .42 + i * 5; b.quad(i === 1 ? 'dim' : 'solid', x - s * .18, 2, q, 4, 4, i === 1 ? 0xa8763a : 0x3c3b38, { ry: face[side] }); }
    for (let i = 0; i < 3; i++) { const q = z - w * .35 + i * w * .35; b.box('hot', x - s * .5, h * .7, q, .5, .2, .7, 0xffa040); b.quad('pool', x - s * .24, h * .5, q, 9, h * 1.1, 0x7a4a1c, { ry: face[side] }); }
    if (r() < .5) b.quad('sign', x - s * .25, h * .82, z + w * .2, 11, 2.75, 0xffffff, { ry: face[side], uv: signUV(r.pick([19, 27, 30, 9, 10])) });
  }
  stack(b, x, z, r) { const h = r.range(30, 46); b.cyl('conc', x, 0, z, 2.2, 1.4, h, 0x8a8278, { seg: 12 }); for (const y of [h - 3, h - 8]) b.cyl('solid', x, y, z, 1.7, 1.6, 1.6, 0x8a2a1c, { seg: 12 }); b.box('hot', x, h, z, .7, .5, .7, 0xff1a0a); b.quad('halo', x, h + 5, z, 16, 14, 0x3a2a1c); }
  containers(b, x, z, side, r) { const s = side === 'right' ? 1 : -1, C = [0x8a2f1a, 0x2a4a5f, 0x6f6a5c, 0x3f5a3c, 0xa56a1c, 0x5a1a1c]; for (let i = 0; i < 4; i++) for (let y = 0; y < r.int(1, 4); y++) b.box('dark', x + s * 1.3 + r.range(-.2, .2), y * 2.6, z + i * 12.6, 2.45, 2.55, 12, r.pick(C)); }
  tank(b, x, z, r) { const R = r.range(6, 9), h = r.range(9, 13); b.cyl('conc', x, 0, z, R, R, h, 0xa9a294, { seg: 20 }); b.cyl('dark', x, h, z, R, .4, 1.6, 0x6d695f, { seg: 20 }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; b.box('hot', x + Math.cos(a) * R, h + .3, z + Math.sin(a) * R, .3, .3, .3, 0xffc070); } }
  poles(b, x) { for (let i = 0; i < 3; i++) { const z = -20 - i * 40; b.cyl('solid', x, 0, z, .18, .14, 11, 0x3c2d1e, { seg: 5 }); b.box('solid', x, 10, z, 2.6, .16, .16, 0x3c2d1e); b.box('solid', x, 9.2, z, 2, .14, .14, 0x3c2d1e); } for (const [dx, y] of [[-1.1, 10.2], [0, 10.3], [1.1, 10.2], [.8, 9.4]]) b.box('solid', x + dx, y, -60, .035, .035, 120, 0x0b0a09, { seg: 12 }); }
  cops(b, x, z) { // a traffic stop out past the wall
    b.box('solid', x, .3, z, 1.9, .75, 4.9, 0x111214); b.box('solid', x, 1.05, z + .2, 1.6, .5, 2.4, 0x0a0a0c); b.box('solid', x, .4, z, 1.94, .5, 1.6, 0xcfcfc8);
    b.box('copR', x - .4, 1.56, z + .1, .6, .16, .3, 0xffffff); b.box('copB', x + .4, 1.56, z + .1, .6, .16, .3, 0xffffff);
    b.quad('copRp', x - 1, 2, z + .6, 13, 9, 0xffffff); b.quad('copBp', x + 1, 2, z + .7, 13, 9, 0xffffff);
    b.quad('copRp', x - 5, .03, z, 22, 26, 0xffffff, { rx: -PI / 2 }); b.quad('copBp', x - 3, .03, z + 5, 22, 26, 0xffffff, { rx: -PI / 2 });
  }
  low(b, r, x0, x1, n, kind) { for (let i = 0; i < n; i++) this.tower(b, r.range(x0, x1), -r() * CHUNK, r.range(12, 22), r.range(7, 18), r.range(12, 22), r, kind); }

  makeDistrict(d) {
    const lampC = DISTRICTS[d].lamp, variants = d === 'tunnel' ? 3 : d === 'viaduct' ? 2 : 4;
    this.mats.leaf ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide, emissive: 0x1c140a });
    const protos = [];
    for (let v = 0; v < variants; v++) {
      const b = new Bag(), r = rng(ORDER.indexOf(d) * 1000 + v * 17 + 3);
      if (d === 'tunnel') this.tunnel(b, v, r, lampC); else {
        this.barrier(b, 12.05, 1); this.barrier(b, -12.05, -1);
        this.barrier(b, -37.6, -1);
        const tall = d === 'viaduct' ? 7.5 : 9.2;
        for (let i = 0; i < 3; i++) { this.lamp(b, 13.1, -10 - i * 40, -1, lampC, tall); this.lamp(b, -12.7, -30 - i * 40, 1, lampC, tall); this.lamp(b, -12.7, -30 - i * 40, -1, lampC, tall); }
        this[d](b, v, r);
      }
      const g = b.group(this.mats);
      protos.push({ g });
    }
    this.pools[d] = { protos, free: protos.map(() => []) };
  }

  eastla(b, v, r) {
    if (v !== 2) this.sound(b, -41, 'left', r); else { this.shop(b, -52, -30, 'left', r, { h: 6 }); this.shop(b, -52, -62, 'left', r, { h: 11 }); this.gas(b, -54, -96, 'left', r); }
    if (v === 0) { this.sound(b, 15.6, 'right', r, 4.4); this.poles(b, 18); for (let i = 0; i < 4; i++) this.palm(b, 20, -12 - i * 30, r.range(10, 15), r); this.low(b, r, 30, 60, 4, 2); this.billboard(b, 24, -70, 'right', r, 0); }
    if (v === 1) { let z = -10; while (z > -112) { const w = r.range(14, 20); this.shop(b, 27, z - w / 2, 'right', r, { w, h: r() < .35 ? 11 : 5.8 }); z -= w + r.range(1, 5); } this.poles(b, 18.4); for (let i = 0; i < 3; i++) this.palm(b, 17.4, -24 - i * 38, r.range(9, 13), r); this.gantry(b, -100, r, [[-3.7, 0], [4.6, 2]]); }
    if (v === 2) { this.gas(b, 28, -34, 'right', r); this.shop(b, 28, -78, 'right', r, { h: 6, sign: 1 }); this.shop(b, 28, -101, 'right', r, { h: 12, sign: 0 }); this.palm(b, 17, -58, 13, r); this.palm(b, 18, -66, 11, r); this.palm(b, -42, -110, 13, r); this.billboard(b, 25, -112, 'right', r, 3); }
    if (v === 3) { this.sound(b, 15.6, 'right', r, 5); this.overpass(b, -66, r, 8); this.low(b, r, 30, 70, 4, 0); this.cops(b, 22, -104); }
    this.low(b, r, -90, -60, 3, 2); this.low(b, r, 62, 95, 3, 0);
  }
  industrial(b, v, r) {
    this.warehouse(b, 20 + r() * 6, -32, 'right', r); if (v !== 1) this.warehouse(b, 20 + r() * 4, -92, 'right', r); else { this.containers(b, 18, -112, 'right', r); this.tank(b, 34, -78, r); this.tank(b, 37, -100, r); }
    if (v === 0 || v === 3) this.sound(b, -41, 'left', r, 4); this.warehouse(b, -46, -36, 'left', r);
    if (v === 1) { this.tank(b, -55, -90, r); this.tank(b, -58, -112, r); this.stack(b, 64, -50, r); this.gantry(b, -60, r, [[4.4, 5]]); }
    if (v === 2) { this.containers(b, -44, -110, 'left', r); this.overpass(b, -62, r); this.stack(b, 70, -20, r); this.stack(b, 76, -34, r); this.billboard(b, -46, -80, 'left', r, 6); } else if (v !== 1) this.warehouse(b, -46, -94, 'left', r);
    if (v === 3) { this.billboard(b, 20, -62, 'right', r, 5); this.stack(b, -80, -60, r); this.cops(b, 17, -60); }
    this.poles(b, 16.4);
  }
  downtown(b, v, r) {
    for (const s of [1, -1]) { const x0 = s > 0 ? 17 : -42, side = s > 0 ? 'right' : 'left'; let z = -2;
      while (z > -112) { const w = r.range(18, 30), d = r.range(18, 26), h = r() < .4 ? r.range(16, 30) : r.range(36, 95), x = x0 + s * d / 2; this.tower(b, x, z - w / 2, d, h, w - 1.5, r); 
        if (r() < .75) { const n = Math.floor((w - 3) / 4), lc = r.pick([0xffd2a0, 0xd5e6ff, 0xffb878]); for (let i = 0; i < n; i++) if (r() < .8) b.quad('store', x0 - s * .06, 2, z - 2.5 - i * 4, 3.8, 3.2, new THREE.Color(lc).multiplyScalar(r.range(.35, 1.1)), { ry: face[side], uv: storeUV(r.int(0, 7)) }); b.box('dark', x0 - s * .1, 4, z - w / 2, .4, .5, w - 2, 0x2a2724); }
        if (r() < .7) b.quad('sign', x0 - s * .12, r.range(5, 8), z - w / 2, 9, 2.25, 0xffffff, { ry: face[side], uv: signUV(r.int(0, 31)) });
        if (r() < .45) b.quad('sign', x0 - s * 1.1, r.range(10, 15), z - w, 9, 2.25, 0xffffff, { rz: PI / 2, uv: signUV(r.pick([0, 2, 4, 12, 23, 29, 31, 14])) });
        z -= w; } }
    for (let i = 0; i < 4; i++) this.tower(b, r.range(60, 120) * (i % 2 ? 1 : -1.1), -r() * 120, r.range(26, 36), r.range(90, 170), r.range(26, 36), r, 1);
    if (v === 0) this.gantry(b, -60, r, [[-4.2, 3], [4.2, 7]]); if (v === 1) this.overpass(b, -84, r, 9); if (v === 2) { for (const [x, z, sd, i] of [[16.6, -50, 'right', 2], [-41.6, -86, 'left', 7]]) { b.box('dark', x, 12.6, z, .5, 7.8, 14.8, 0x2a2825); b.quad('board', x + (x > 0 ? -.3 : .3), 16.5, z, 14, 7, 0xffffff, { ry: face[sd], uv: boardUV(i) }); b.box('hot', x + (x > 0 ? -1.2 : 1.2), 12.3, z, .2, .1, 9, 0xffe8c0); } } if (v === 3) { for (let i = 0; i < 4; i++) this.palm(b, 14.8, -20 - i * 28, r.range(9, 12), r); this.gantry(b, -104, r, [[4.2, 4]]); this.cops(b, 15.4, -62); }
  }
  viaduct(b, v, r) {
    const arch = (x, z0, span, H) => { const rows = []; for (let i = 0; i <= 18; i++) { const t = i / 18, y = H * 4 * t * (1 - t) - .4, z = z0 - span * t, w = lerp(1, .6, 4 * t * (1 - t)); rows.push([[-w, -w], [w, -w], [w, w], [-w, w], [-w, -w]].map(([a, c]) => [x + a, y + c, z])); }
      b.grid('conc', rows, 0xc4bcae); for (let i = 1; i < 12; i++) { const t = i / 12, y = H * 4 * t * (1 - t) - .4; if (y > 3) b.box('metal', x, .8, z0 - span * t, .08, y - .8, .08, 0xb0aca2); } for (const t of [.08, .3, .5, .7, .92]) { b.box('hot', x - Math.sign(x + 12) * .9, .9, z0 - span * t, .3, .2, .5, 0xffe2b8); b.quad('halo', x, 4 + 3 * Math.sin(PI * t), z0 - span * t, 5, 9, 0x4a3a26); } };
    for (const x of [14.6, -40]) { arch(x, 0, 60, 13); arch(x, -60, 60, 13); }
    for (let i = 0; i < 12; i++) { const x = r.range(70, 150) * (i % 2 ? 1 : -1.1), h = r.range(6, 16); b.box('win' + r.int(0, 2), x, -10, -r() * 120, r.range(12, 24), h + 8, r.range(12, 24), 0xffffff, { tile: [26, 26], off: r() }); }
    for (let i = 0; i < 10; i++) b.box('hot', r.range(50, 110) * (i % 2 ? 1 : -1.1), 1 + r() * 4, -r() * 120, .4, .4, .4, r.pick([0xffa040, 0xffd9a0, 0xff3a1a]));
    if (v === 1) this.gantry(b, -61, r, [[-4, 1], [4.2, 6]]);
  }
  boulevard(b, v, r) {
    for (const s of [1, -1]) { const side = s > 0 ? 'right' : 'left', x = s > 0 ? 25.5 : -50; let z = -2; while (z > -108) { const w = r.range(13, 19); this.shop(b, x, z - w / 2, side, r, { w, h: r() < .4 ? r.range(11, 19) : r.range(5, 6.5), sign: r.pick([2, 4, 6, 10, 11, 12, 14, 17, 20, 21, 23, 24, 25, 29, 31, 0, 15]) }); z -= w + .6; }
      for (let i = 0; i < 6; i++) this.palm(b, s > 0 ? 16.6 : -41, -8 - i * 20, r.range(11, 17), r); }
    if (v === 0) this.billboard(b, 22, -60, 'right', r, 1); if (v === 1) { this.billboard(b, -46, -40, 'left', r, 4); this.gantry(b, -90, r, [[4.2, 9]]); } if (v === 2) { this.billboard(b, 21, -30, 'right', r, 7); this.tower(b, 48, -80, 24, 52, 24, r, 2); } if (v === 3) { this.overpass(b, -100, r, 9); this.billboard(b, 22, -42, 'right', r, 2); }
    this.low(b, r, 45, 80, 4, 2); this.low(b, r, -100, -70, 4, 0);
  }
  tunnel(b, v, r, lampC) {
    const prof = [], W = 12.75, H0 = 4.2, R = 3.6; prof.push([W, 0], [W, 1.1], [W, H0]); for (let i = 1; i <= 8; i++) { const a = i / 8 * PI / 2; prof.push([W * Math.cos(a) ** .62, H0 + R * Math.sin(a) ** .8]); } const full = [...prof, ...prof.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
    const rows = []; for (let i = 0; i <= 12; i++) rows.push(full.map(([x, y]) => [x, y, -i * 10])); const C = full.length;
    b.grid((i, c) => (c < 1 || c >= C - 2 ? 'conc' : c < 2 || c >= C - 3 ? 'tile' : 'conc2'), rows, 0xd8c9a8);
    for (const x of [8.2, -8.2]) for (let i = 0; i < 12; i++) { b.box('hot', x, 6.25, -5 - i * 10, .5, .1, 4.2, 0xffb45a); }
    for (let i = 0; i < 6; i++) b.quad('pool', i % 2 ? 6 : -6, .02, -10 - i * 20, 20, 30, 0x8a5f30, { rx: -PI / 2, sy: 3 });
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) if (r() < .7) b.quad('graf', s * 12.7, 2.3, -20 - i * 40, 24, 2.6, 0xdddddd, { ry: s > 0 ? face.right : face.left, sx: 3, uv: grafUV(r.int(0, 3), .1, .72) });
    const portal = z => { // hillside face with two bores
      const ring = full.map(([x, y]) => [x, y, z]), outer = full.map(([x, y], i) => { const t = i / (C - 1); return t < .2 ? [26, y * 1.6, z] : t > .8 ? [-12.8, Math.min(16, y * 4), z] : [lerp(26, -12.8, (t - .2) / .6), 16, z]; });
      b.grid('conc', [outer, ring], 0xa79a86); b.box('conc', 60, 0, z - 1, 70, 16, 2, 0x8a8072); b.box('conc', -58, 0, z - 1, 40, 16, 2, 0x8a8072); b.box('conc', -25.4, 7.2, z - 1, 26, 8.8, 2, 0x8a8072); b.box('solid', -25.4, 0, z - 2, 26, 7.4, .4, 0x0a0704);
      b.box('conc', 0, 15.6, z + .2, 130, 1.2, 1.2, 0xb0a692); b.quad('graf', 19.5, 2.4, z + .12, 12, 4, 0xffffff, { uv: grafUV(2, .1, .4) });
      for (const x of [-9, 0, 9]) { b.box('hot', x, 9.4, z + .6, .5, .25, .5, 0xffb060); b.quad('halo', x, 10.6, z + .4, 8, 8, 0x7a4c20); }
      b.quad('sign', 0, 12.8, z + .25, 13, 2, 0xffffff, { uv: [0, 0, .001, .001] });
    };
    if (v === 0) portal(0);
    if (v === 2) { b.box('solid', -25.4, 0, -119, 26, 7.4, .4, 0x0a0704); }
    this.mats.tile ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .25, side: THREE.DoubleSide, color: 0xc9b48a }); this.mats.conc2 ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide, color: 0x8f7c5c, emissive: 0x2a1806, emissiveIntensity: .7 }); this.mats.conc.side = THREE.DoubleSide;
  }

  // ------------------------------------------------------------------ garage interior
  makeGarage() {
    const b = new Bag(), g = this.garage = new THREE.Group(), r = rng(5);
    b.box('conc', 0, 0, -8.2, 20, 5.4, .3, 0x8a8276); b.box('conc', 0, 0, 8.4, 20, 5.4, .3, 0x5a564e); b.box('conc', -9.6, 0, 0, .3, 5.4, 17, 0x777064); b.box('conc', 9.6, 0, 0, .3, 5.4, 17, 0x777064); b.box('dark', 0, 5.3, 0, 20, .3, 17, 0x55514a);
    b.quad('graf', 0, 2.35, -8.02, 15.5, 4, 0xffffff, { uv: grafUV(0, 0, .5) }); b.quad('graf', -5.6, 2.3, 8.22, 7.4, 3.9, 0xffffff, { ry: PI, uv: grafUV(2, .05, .3) }); for (let i = 0; i < 13; i++) b.box('metal', 3.6, .02 + i * .3, 8.18, 7.6, .27, .08, i % 2 ? 0x6f6a60 : 0x7c766a); b.box('dark', 3.6, 3.95, 8.15, 8, .35, .3, 0x2a2622); b.quad('sign', 3.6, 4.65, 8.2, 4.4, 1.1, 0xffffff, { ry: PI, uv: signUV(4) });
    b.quad('graf', -9.42, 2.3, -1, 12, 3.8, 0xffffff, { ry: PI / 2, uv: grafUV(1, .1, .45) }); b.quad('graf', 9.42, 2.3, 0, 12, 3.8, 0xdddddd, { ry: -PI / 2, uv: grafUV(3, .3, .65) });
    for (const x of [-3.4, 0, 3.4]) { b.box('metal', x, 4.6, 0, .34, .12, 7.2, 0x222222); b.box('hot', x, 4.55, 0, .16, .06, 7, x ? 0xffc27a : 0xffe6c4); }
    b.quad('sign', -5.9, 3.9, -7.95, 4.6, 1.15, 0xffffff, { uv: signUV(27) }); b.quad('sign', 6.2, 3.9, -7.95, 4.2, 1.05, 0xffffff, { uv: signUV(15) });
    for (let i = 0; i < 3; i++) for (let k = 0; k < r.int(2, 5); k++) { const t = new THREE.TorusGeometry(.26, .11, 8, 18); b.geo('solid', t, new THREE.Matrix4().makeRotationX(PI / 2).setPosition(-8.4 + i * .82, .12 + k * .22, -7.2), 0x111112); }
    b.box('solid', 8.4, 0, -6.6, 1.4, 1.1, 2.2, 0x8c1a14); for (let i = 0; i < 4; i++) b.box('metal', 7.68, .16 + i * .24, -6.6, .04, .03, 1.9, 0xb0aca4);
    b.box('solid', 8.5, 0, -2.5, 1.2, .9, 3.4, 0x3a3128); b.cyl('solid', 8.4, 0, 2, .32, .32, .95, 0x28465a, { seg: 12 }); b.cyl('solid', 8.2, 0, 2.9, .32, .32, .95, 0x7a2a16, { seg: 12 });
    const grp = b.group(this.mats); g.add(grp);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 17), wetMaterial(T.garageFloorTexture(), { gain: .85 })); const rot = new THREE.Matrix4().makeRotationX(-PI / 2); fl.geometry.applyMatrix4(rot); fl.material.map.repeat.set(1, 1); g.add(fl); this.r.noReflect.push(fl);
    g.traverse(o => { o.frustumCulled = false; }); g.visible = false; this.r.world.add(g);
  }

  // ------------------------------------------------------------------ runtime
  mode(garage) { this.inGarage = garage; this.garage.visible = garage; this.root.visible = !garage; bend.value.w = garage ? 0 : 1; }

  reset(seqIndex) { this.start = seqIndex * CHUNK; for (const [k, c] of this.live) this.release(c); this.live.clear(); this.snap = true; }
  static starts = ORDER.filter(d => d !== 'tunnel' && d !== 'viaduct').map(d => SEQ.findIndex(s => s[0] === d));

  at(k) { const n = SEQ.length; return SEQ[((k % n) + n) % n]; }
  districtAt(s) { return this.at(Math.floor((s + this.start) / CHUNK))[0]; }

  take(k) {
    const [d, i] = this.at(k), P = this.pools[d], n = DISTRICTS[d].n;
    const v = d === 'tunnel' ? (i === 0 ? 0 : i === n - 1 ? 2 : 1) : d === 'viaduct' ? i % 2 : (i * 3 + Math.floor(i / 4) + Math.floor(k / SEQ.length)) % P.protos.length;
    let c = P.free[v].pop();
    if (!c) { c = { d, v, g: P.protos[v].g.clone() }; c.g.children.forEach(o => { o.frustumCulled = false; if (o.name === 'pool') { this.r.noReflect.push(o); } }); }
    this.root.add(c.g); return c;
  }
  release(c) { this.root.remove(c.g); this.pools[c.d].free[c.v].push(c); }

  bendAt(s) { const q = s + this.start; return [2.1e-4 * (Math.sin(q / 430) + .55 * Math.sin(q / 1130 + 1)), 4.6e-5 * Math.sin(q / 610 + 2) + 2e-5 * Math.sin(q / 250)]; }

  update(s, ds, dt) {
    this.time += dt; const t = this.time;
    const blink = Math.floor(t * 5) % 2, sub = Math.floor(t * 20) % 2, R = blink ? (sub ? 1 : .25) : 0, B = blink ? 0 : (sub ? 1 : .25), m = this.mats;
    m.copR.color.setRGB(R * 9, 0, 0); m.copB.color.setRGB(0, B * 2, B * 11); m.copRp.color.setRGB(R * .9, R * .04, 0); m.copBp.color.setRGB(0, B * .16, B * 1.1);
    const fl = Math.sin(t * 31) > .93 ? .35 : 1; m.sign.color.setScalar(2.2 * (.94 + .06 * fl));
    if (this.inGarage) {
      this.r.scene.fog.density = .012; this.r.scene.fog.color.set(0x100c09); this.hemi.color.set(0xffe2c4); this.hemi.groundColor.set(0x3a3028); this.hemi.intensity = 2.5; this.moon.intensity = 0;
      [[-7.6, 3.6, -5.5, 15], [7.6, 3.6, -5.5, 15], [-7.4, 3.6, 6, 13], [7.4, 3.6, 6, 11]].forEach(([x, y, z, p], i) => { const l = this.lamps[i]; l.position.set(x, y, z); l.color.set(i === 3 ? 0x9fceff : 0xffdcb8); l.intensity = p; l.distance = 18; });
      wet.uS.value = 0; wet.uWet.value = .8; return;
    }
    wet.uWet.value = 1; wet.uS.value = (s + this.start) % 4096;
    this.roadTex.offset.y = (s / T.ROAD_T) % 1;
    const [bx, by] = this.bendAt(s), B4 = bend.value; B4.x = damp(B4.x, bx, this.snap ? 999 : 2, dt || 1); B4.y = damp(B4.y, by, this.snap ? 999 : 2, dt || 1);
    this.heading += B4.x * ds * 1.4; this.skyline.rotation.y = 2.18 + this.heading;
    this.heli.position.set(120 * Math.sin(t * .05 + 1) - 40 + Math.sin(this.heading) * 300, 105 + 8 * Math.sin(t * .3), -330); this.beam.rotation.set(.35 * Math.sin(t * .4), 0, .3 * Math.sin(t * .27 + 1)); this.heliRed.visible = t % 1 < .5;
    this.skyU.t.value = t;
    // chunks
    const abs = s + this.start, k0 = Math.floor((abs - this.behind) / CHUNK), k1 = Math.floor((abs + 560) / CHUNK);
    for (const [k, c] of this.live) if (k < k0 || k > k1) { this.release(c); this.live.delete(k); }
    for (let k = k0; k <= k1; k++) { let c = this.live.get(k); if (!c) this.live.set(k, c = this.take(k)); c.g.position.z = -(k * CHUNK - abs); }
    // mood eases between districts
    const D = DISTRICTS[this.districtAt(s + 40)], q = this.snap ? 1 : 1 - Math.exp(-dt * 1.1), M = this.mood, sc = this.r.scene;
    const mix = (c, hex) => c.lerp(_c.set(hex), q);
    mix(M.fog, D.fog); mix(M.sky, D.sky); mix(M.h0, D.hemi[0]); mix(M.h1, D.hemi[1]); mix(M.lamp, D.lamp);
    sc.fog.color.copy(M.fog); sc.fog.density = lerp(sc.fog.density, D.dens, q); this.skyU.fog.value.copy(M.fog); this.skyU.low.value.copy(M.sky);
    this.hemi.color.copy(M.h0); this.hemi.groundColor.copy(M.h1); this.hemi.intensity = lerp(this.hemi.intensity, D.hemi[2], q); this.moon.intensity = .2;
    // real lights hop along the four nearest street lamps
    const base = Math.round((abs - 10) / 20) - 1; const tun = D === DISTRICTS.tunnel;
    for (let i = 0; i < 4; i++) { const n = base + ((i - base) % 4 + 4) % 4, L = this.lamps[i], right = n % 2 === 0; L.position.set((right ? 1 : -1) * (tun ? 8 : 9.4), tun ? 5.6 : 8.6, -(n * 20 + 10 - abs)); L.color.copy(M.lamp); L.intensity = tun ? 95 : 190; L.distance = 34; }
    this.snap = false;
  }
}
const _c = new THREE.Color();
