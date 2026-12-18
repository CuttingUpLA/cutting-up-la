// Geometry helpers: collect many small shapes and merge them into one mesh per material.
import * as THREE from 'three';

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();
const _c = new THREE.Color();

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));

/** Small seeded random generator so scenery is the same on every load. */
export function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + f() * (hi - lo);
  f.int = (lo, hi) => Math.floor(f.range(lo, hi + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  return f;
}

export class Bag {
  constructor() { this.slots = {}; }

  slot(k) { return (this.slots[k] ??= { p: [], n: [], u: [], c: [], i: [] }); }

  /**
   * Add a rows x cols grid of [x,y,z] points with smooth shading.
   * mat may be a material key, or a function (row, col) => key to split one surface between materials.
   */
  grid(mat, rows, color = 0xffffff, uv = null) {
    const R = rows.length, C = rows[0].length;
    const nor = new Float32Array(R * C * 3);
    const at = (r, c) => rows[r][c];
    const face = (a, b, c, ia, ib, ic) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (const i of [ia, ib, ic]) { nor[i * 3] += x; nor[i * 3 + 1] += y; nor[i * 3 + 2] += z; }
    };
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) {
      const a = r * C + c, b = a + 1, d = a + C, e = d + 1;
      face(at(r, c), at(r + 1, c), at(r, c + 1), a, d, b);
      face(at(r, c + 1), at(r + 1, c), at(r + 1, c + 1), b, d, e);
    }
    const neighbour = (r, c) => { // borrow the nearest usable normal, or point up
      for (let d = 1; d < Math.max(R, C); d++) for (const [dr, dc] of [[d, 0], [-d, 0], [0, d], [0, -d]]) { const rr = r + dr, cc = c + dc; if (rr < 0 || cc < 0 || rr >= R || cc >= C) continue; const j = (rr * C + cc) * 3; if (nor[j] ** 2 + nor[j + 1] ** 2 + nor[j + 2] ** 2 > 1e-12) { _n.set(nor[j], nor[j + 1], nor[j + 2]); return; } }
      _n.set(0, 1, 0);
    };
    const fn = typeof mat === 'function' ? mat : () => mat;
    const maps = {};
    _c.set(color);
    const vert = (k, r, c) => {
      const s = this.slot(k), m = (maps[k] ??= new Map()), id = r * C + c;
      if (m.has(id)) return m.get(id);
      const i = s.p.length / 3, p = at(r, c);
      _n.set(nor[id * 3], nor[id * 3 + 1], nor[id * 3 + 2]); if (_n.lengthSq() < 1e-12) neighbour(r, c); _n.normalize(); // a point where the surface pinches has no direction of its own
      s.p.push(p[0], p[1], p[2]); s.n.push(_n.x, _n.y, _n.z);
      s.u.push(uv ? lerp(uv[0], uv[2], c / (C - 1)) : c / (C - 1), uv ? lerp(uv[1], uv[3], r / (R - 1)) : r / (R - 1)); s.c.push(_c.r, _c.g, _c.b);
      m.set(id, i); return i;
    };
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) {
      const k = fn(r, c); if (!k) continue;
      const a = vert(k, r, c), b = vert(k, r, c + 1), d = vert(k, r + 1, c), e = vert(k, r + 1, c + 1);
      this.slots[k].i.push(a, d, b, b, d, e);
    }
    return this;
  }

  /** Add a three.js geometry, transformed and tinted. uv = [u0,v0,u1,v1] remaps into an atlas cell. */
  geo(k, g, m, color = 0xffffff, uv = null) {
    const s = this.slot(k), base = s.p.length / 3;
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    _nm.getNormalMatrix(m); _c.set(color);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(m);
      _n.fromBufferAttribute(N, i).applyMatrix3(_nm); if (_n.lengthSq() < 1e-12) _n.set(0, 1, 0); _n.normalize();
      s.p.push(_v.x, _v.y, _v.z); s.n.push(_n.x, _n.y, _n.z);
      let u = U ? U.getX(i) : 0, v = U ? U.getY(i) : 0;
      if (uv) { u = uv[0] + u * (uv[2] - uv[0]); v = uv[1] + v * (uv[3] - uv[1]); }
      s.u.push(u, v); s.c.push(_c.r, _c.g, _c.b);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) s.i.push(base + g.index.getX(i));
    else for (let i = 0; i < P.count; i++) s.i.push(base + i);
    return this;
  }

  /** Box centred on x,z and standing on y. */
  box(k, x, y, z, w, h, d, color, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d, 1, 1, o.seg || 1);
    if (o.tile) { // uv in metres / tile so window grids keep their scale
      const U = g.attributes.uv, N = g.attributes.normal, P = g.attributes.position;
      const off = o.off || 0;
      for (let i = 0; i < U.count; i++) {
        const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i));
        const a = nx > .5 ? P.getZ(i) : P.getX(i);
        if (ny > .5) U.setXY(i, 0, 0);
        else U.setXY(i, a / o.tile[0] + off, (P.getY(i) + h / 2) / o.tile[1]);
      }
    }
    return this.geo(k, g, mat4(x, y + h / 2, z, o.rx, o.ry, o.rz), color, o.uv);
  }

  /** Flat quad facing +z before rotation. */
  quad(k, x, y, z, w, h, color, o = {}) {
    return this.geo(k, new THREE.PlaneGeometry(w, h, o.sx || 1, o.sy || 1), mat4(x, y, z, o.rx, o.ry, o.rz), color, o.uv);
  }

  cyl(k, x, y, z, r0, r1, h, color, o = {}) {
    return this.geo(k, new THREE.CylinderGeometry(r1, r0, h, o.seg || 8, 1, !!o.open), mat4(x, y + h / 2, z, o.rx, o.ry, o.rz), color);
  }

  geometry(k) {
    const s = this.slots[k], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(s.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(s.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(s.c, 3));
    g.setIndex(s.i);
    return g;
  }

  /** Build a group with one mesh per material. */
  group(mats) {
    const g = new THREE.Group();
    for (const k of Object.keys(this.slots)) {
      if (!this.slots[k].i.length) continue;
      const m = new THREE.Mesh(this.geometry(k), mats[k]);
      if (!mats[k]) throw new Error('No material: ' + k);
      m.name = k; m.frustumCulled = false;
      if (mats[k].userData.order) m.renderOrder = mats[k].userData.order;
      g.add(m);
    }
    return g;
  }
}

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _one = new THREE.Vector3(1, 1, 1);
export function mat4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(_v.set(x, y, z).clone(), _q, sx === 1 && sy === 1 && sz === 1 ? _one : new THREE.Vector3(sx, sy, sz));
}
