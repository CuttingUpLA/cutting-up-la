// Turns a car specification (see cardata.js) into a 3D model.
// Everything is lofted from a few curves: side profile, plan shape, cabin outline, light outlines.
// Model space: x = right, y = up, forward = -z. Inside this file "f" means distance forward (z = -f).
import * as THREE from 'three';
import { Bag, clamp, lerp, smooth, mat4 } from './mesh.js';
import { furaiLights } from './textures.js';

/** Smooth monotone curve through [x,y] points sorted by x. */
function curve(pts) {
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) {
    if (i === 0) m.push(d[0]); else if (i === n - 1) m.push(d[n - 2]);
    else m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  }
  return x => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

export function buildCarBag(s, { step = 0.07, wheels = true } = {}) {
  const bag = new Bag();
  const W = s.W / 2, Lf = s.L / 2, Lr = -s.L / 2;
  const axF = Lf - s.fo, axR = axF - s.wb, wr = s.wr;
  const cf = s.cf ?? .5, kf = s.kf ?? .2, cr = s.cr ?? .4, kr = s.kr ?? .14, pe = s.pe ?? 2.6;
  const rocker = s.rocker ?? .2, belt = s.belt;
  const top = curve(s.top);
  const flare = s.flare ?? 0, R = wr + (s.archGap ?? .055);

  // ---- surface functions -------------------------------------------------
  const plan = f => {
    let k = 1;
    const tf = (f - (Lf - cf)) / cf, tr = ((Lr + cr) - f) / cr;
    if (tf > 0) k -= kf * Math.pow(Math.min(tf, 1), pe);
    if (tr > 0) k -= kr * Math.pow(Math.min(tr, 1), pe);
    return k;
  };
  const sideX = (f, y) => {
    const v = clamp((y - rocker) / (belt - rocker));
    const a = s.tuck ?? .05, b = s.tumble ?? .03;
    let m = v < .5 ? 1 - a * (1 - v / .5) ** 2 : 1 - b * ((v - .5) / .5) ** 2;
    m += flare * ((s.flareF ?? 1) * Math.exp(-(((f - axF) / .42) ** 2)) + (s.hips ?? 1) * Math.exp(-(((f - axR) / .46) ** 2))) * smooth(0, .5, v) * (1 - .5 * v);
    if (s.crease) m += .012 * Math.exp(-(((y - s.crease) / .035) ** 2));
    return W * plan(f) * m;
  };
  const bowF = s.bowF ?? .12, bowR = s.bowR ?? .08, rakeF = s.rakeF ?? 0, rakeR = s.rakeR ?? 0;
  const bF = s.bumpF ?? [.5, .05], bR = s.bumpR ?? [.52, .05];
  const deform = (x, y, f) => {
    const af = smooth(Lf - .55, Lf, f), ar = smooth(Lr + .45, Lr, f), q = (x / W) ** 2;
    const nf = f + af * (-bowF * q + rakeF * (y - .55) + bF[1] * (smooth(bF[0] + .035, bF[0] - .02, y)) - .05 * smooth(.3, .18, y))
      - ar * (-bowR * q + rakeR * (y - .6) + bR[1] * (smooth(bR[0] + .035, bR[0] - .02, y)) - .05 * smooth(.32, .2, y));
    return [x, y, -nf];
  };
  const endF = (x, front) => { // forward position of the nose/tail surface at a given x
    const k = front ? kf : kr, c = front ? cf : cr, a = Math.abs(x) / W;
    const t = a <= 1 - k ? 1 : Math.pow(clamp((1 - a) / k), 1 / pe);
    return front ? Lf - c + c * t : Lr + c - c * t;
  };
  const topY = f => {
    const rn = .07, df = Lf - f, dr = f - Lr;
    let y = top(f);
    if (df < rn) y -= (s.noseR ?? .05) * (1 - Math.sqrt(1 - ((rn - df) / rn) ** 2));
    if (dr < rn) y -= .03 * (1 - Math.sqrt(1 - ((rn - dr) / rn) ** 2));
    return y;
  };
  const bottom = f => {
    for (const a of [axF, axR]) { const d = Math.abs(f - a); if (d < R) return wr + Math.sqrt(R * R - d * d) * (s.archH ?? 1); }
    return rocker + .05 * smooth(Lr + .5, Lr, f);
  };

  // ---- stations along the car -------------------------------------------
  const st = new Set();
  const n = Math.round(s.L / step);
  for (let i = 0; i <= n; i++) {
    const f = lerp(Lr, Lf, i / n);
    if (Math.abs(f - axF) > R + .02 && Math.abs(f - axR) > R + .02) st.add(f);
  }
  for (const e of [.004, .015, .035, .07]) { st.add(Lf - e); st.add(Lr + e); }
  for (const a of [axF, axR]) {
    const N = step > .1 ? 8 : 14;
    for (let i = 0; i <= N; i++) st.add(a + Math.cos(Math.PI * i / N) * R * .9999);
    st.add(a + R + .001); st.add(a - R - .001);
  }
  const F = [...st].sort((a, b) => a - b);

  // ---- lower body --------------------------------------------------------
  const r = s.edge ?? .06, M = step > .1 ? 7 : 12, K = 4, T = 5;
  const half = (f) => {
    const yb = bottom(f), yt = Math.max(topY(f), yb + r + .04), pts = [];
    for (let i = 0; i <= M; i++) { const y = lerp(yb, yt - r, i / M); pts.push([sideX(f, y), y]); }
    const X = pts[M][0];
    for (let i = 1; i <= K; i++) { const a = i / K * Math.PI / 2; pts.push([X - r + r * Math.cos(a), yt - r + r * Math.sin(a)]); }
    const crown = (s.crown ?? .025) * smooth(Lr, Lr + .3, f) * smooth(Lf, Lf - .35, f);
    for (let i = 1; i <= T; i++) {
      const x = (X - r) * (1 - i / T), u = x / (X - r);
      let y = yt + crown * (1 - u * u);
      if (s.hood && f > s.ws) y += s.hood * Math.exp(-(((Math.abs(x) - .34) / .09) ** 2)) * smooth(Lf, Lf - .5, f);
      pts.push([x, y]);
    }
    return pts;
  };
  const ring = f => { const h = half(f); return [...h, ...h.slice(0, -1).reverse().map(p => [-p[0], p[1]])]; };
  const rows = F.map(f => ring(f).map(p => deform(p[0], p[1], f)));
  const cols = rows[0].length;
  const lower = s.paint2 !== undefined;
  bag.grid((i, c) => {
    const cc = Math.min(c, cols - 2 - c);
    return lower && cc < M - 1 ? 'paint2' : 'paint';
  }, rows);
  // nose and tail faces
  for (const f of [Lf, Lr]) {
    const h = half(f), cr2 = [];
    for (const p of h) { const row = []; for (let i = 0; i <= 12; i++) row.push(deform(p[0] * (1 - i / 6), p[1], f)); cr2.push(row); }
    bag.grid(i => (lower && i < M - 1 ? 'paint2' : 'paint'), cr2);
  }

  // ---- dark underside and wheel wells ------------------------------------
  const BLACK = 0x060606;
  bag.box('trim', 0, rocker - .03, -(s.ws + axR) / 2, (W - .27) * 2, belt - .16 - rocker, s.ws - axR, BLACK);
  bag.box('trim', 0, rocker - .03, -(axF + axR) / 2, (W - .27) * 2, .38, s.wb + .5, BLACK);
  bag.box('trim', 0, rocker - .01, -(axF + axR) / 2, W * 1.8, .12, s.wb - 2 * R - .02, BLACK);
  { const f1 = Lf - .15 - (kf > .2 ? cf * .75 : 0), f0 = Lr + .15 + (kr > .2 ? cr * .6 : 0); bag.box('trim', 0, rocker + .04, -(f0 + f1) / 2, W * 1.5, .2, f1 - f0, BLACK); }
  for (const a of [axF, axR]) for (const sd of [-1, 1]) {
    const g = new THREE.CylinderGeometry(R * .995, R * .995, .3, 14, 1, true, -Math.PI / 2, Math.PI);
    bag.geo('trim', g, new THREE.Matrix4().makeTranslation(sd * (W - .17), wr, -a).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2 * 1)), BLACK);
  }

  // ---- cabin -------------------------------------------------------------
  const { ws, rf, rr, rg, H } = s;
  const ease = (t, e) => t * (1 + e) - e * t * t;
  const gh = f => {
    if (f >= rf) return lerp(topY(ws) - .01, H - .012, ease(clamp((ws - f) / (ws - rf)), s.wsC ?? .18));
    if (f <= rr) return lerp(topY(rg) - .01, H - .012, ease(clamp((f - rg) / (rr - rg)), s.rgC ?? .2));
    const t = (f - rr) / (rf - rr); return H - .012 + .02 * 4 * t * (1 - t) * .6;
  };
  const wb = s.gwb ?? .92, wt = s.gwt ?? .68, fm = (ws + rg) / 2, hl = (ws - rg) / 2;
  const cabX = (f, y) => W * lerp(wb, wt, clamp((y - belt) / (H - belt), -.2, 1)) * (1 - (s.cabTaper ?? .07) * ((f - fm) / hl) ** 2);
  const gs = new Set([ws, rf, rr, rg]);
  const gn = step > .1 ? 4 : 9;
  for (const [a, b] of [[rg, rr], [rr, rf], [rf, ws]]) for (let i = 1; i < gn; i++) gs.add(lerp(a, b, i / gn));
  const G = [...gs].sort((a, b) => a - b);
  const cr3 = s.roofR ?? .075;
  const sideRows = [[], []], cornerRows = [[], []], topRows = [];
  for (const f of G) {
    const h = gh(f), base = Math.min(topY(f) - .03 - Math.max(0, -(s.crown ?? 0)), h - .001), rr2 = Math.min(cr3, Math.max(.004, (h - base) * .6));
    const y1 = h - rr2;
    for (const [j, sd] of [[0, 1], [1, -1]]) {
      const a = []; for (let i = 0; i <= 4; i++) { const y = lerp(base, y1, i / 4); a.push([sd * cabX(f, y), y, -f]); }
      sideRows[j].push(a);
      const X = cabX(f, y1), c = [];
      for (let i = 0; i <= 4; i++) { const t = i / 4 * Math.PI / 2; c.push([sd * (X - cr3 * (1 - Math.cos(t))), y1 + rr2 * Math.sin(t), -f]); }
      cornerRows[j].push(c);
    }
    const X = cabX(f, y1) - cr3, t = [];
    const cv = .02;
    for (let i = 0; i <= 8; i++) { const u = 1 - i / 4; t.push([X * u, h + cv * (1 - u * u), -f - (f > rf ? .05 : f < rr ? -.04 : 0) * (1 - u * u) * smooth(H, belt, h)]); }
    topRows.push(t);
  }
  const roofMat = s.roof ?? 'paint';
  for (const j of [0, 1]) { bag.grid('glass', sideRows[j]); bag.grid(s.pillarA === 'trim' ? i => (G[i] >= rf - .001 ? 'trim' : roofMat) : roofMat, cornerRows[j], s.pillarA === 'trim' ? 0x0a0a0a : 0xffffff); }
  bag.grid(i => (G[i] >= rf - .001 || G[i + 1] <= rr + .001 ? 'glass' : roofMat), topRows);

  // ---- decals that hug the surface ---------------------------------------
  const patch = (k, q, map, color = 0xffffff, nx = 4, ny = 2, uv = null) => {
    const rw = [];
    for (let j = 0; j <= ny; j++) {
      const row = [], v = j / ny;
      for (let i = 0; i <= nx; i++) {
        const u = i / nx;
        row.push(map(lerp(lerp(q[0][0], q[1][0], u), lerp(q[3][0], q[2][0], u), v), lerp(lerp(q[0][1], q[1][1], u), lerp(q[3][1], q[2][1], u), v)));
      }
      rw.push(row);
    }
    bag.grid(k, rw, color, uv);
  };
  const onEnd = (front, e) => (x, y) => {
    const lim = W * (1 - (front ? kf : kr) * Math.pow(.5, pe)); // lamps wrap only part-way round the corner
    x = clamp(x, -lim, lim);
    return deform(x, y, endF(x, front) + (front ? e : -e));
  };
  const onSide = (sd, e) => (f, y) => { const p = deform(sideX(f, y) + e, y, f); p[0] *= sd; return p; };
  const onCab = (sd, e) => (f, y) => [sd * (cabX(f, y) + e), y, -f];
  const flip = q => q.map(p => [-p[0], p[1]]);
  const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const COL = { black: 0x070707, dark: 0x141414, grey: 0x5a5d60, white: 0xe9e9e4 };

  for (const [list, front] of [[s.front, true], [s.rear, false]]) for (const d of list) {
    const k = d.k, e = d.e ?? .008, color = d.color ?? (k === 'trim' ? COL.black : 0xffffff);
    const map = onEnd(front, e), sides = d.mid ? [1] : [1, -1];
    for (const sd of sides) {
      if (d.q) patch(k, sd > 0 ? d.q : flip(d.q), map, color, d.nx ?? 6, 2);
      if (d.c) { // round lamp
        const [cx, cy, rad] = d.c, rw = [];
        for (const rr3 of [0, rad * .55, rad * .85, rad]) { const row = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2; row.push(map(sd * cx + Math.cos(a) * rr3, cy + Math.sin(a) * rr3)); } rw.push(row); }
        bag.grid(k, rw, color);
      }
      if (d.slats) { // grille bars
        const [x0, x1, y0, y1, num, dir, sk] = d.slats;
        for (let i = 0; i < num; i++) {
          const t = (i + .5) / num, w = .28 / num;
          const q = dir === 'v' ? rect(lerp(x0, x1, t - w), lerp(x0, x1, t + w), y0, y1) : rect(x0, x1, lerp(y0, y1, t - w), lerp(y0, y1, t + w));
          patch(sk ?? 'chrome', sd > 0 ? q : flip(q), onEnd(front, e + .006), d.sc ?? 0xffffff, 4, 1);
        }
      }
      if (d.frame) {
        const [x0, x1, y0, y1, t, fk] = d.frame;
        for (const q of [rect(x0 - t, x1 + t, y1, y1 + t), rect(x0 - t, x1 + t, y0 - t, y0), rect(x0 - t, x0, y0, y1), rect(x1, x1 + t, y0, y1)])
          patch(fk ?? 'chrome', sd > 0 ? q : flip(q), onEnd(front, e + .008), 0xffffff, 4, 1);
      }
    }
  }
  // number plate
  if (s.plateR) patch('plate', rect(-.155, .155, s.plateR - .075, s.plateR + .075), onEnd(false, .014), 0xffffff, 2, 1);

  // sides: seams, handles, mouldings, pillars
  const seam = (f, y0, y1, lean = 0) => { for (const sd of [1, -1]) patch('trim', [[f - .006, y0], [f + .006, y0], [f + .006 + lean, y1], [f - .006 + lean, y1]], onSide(sd, .003), 0x050505, 1, 6); };
  const ySill = rocker + .09;
  for (const [f, lean] of s.doors) { const y0 = Math.abs(f - axR) < R + .02 ? wr + Math.sqrt(Math.max(0, R * R - (f - axR) ** 2)) + .02 : ySill; seam(f, y0, topY(f) - r, lean ?? 0); }
  for (const f of s.handles ?? []) for (const sd of [1, -1]) patch(s.handleMat ?? 'paint', rect(f - .085, f + .085, belt - .13, belt - .1), onSide(sd, .022), 0xffffff, 2, 1);
  for (const sd of [1, -1]) {
    const C = onCab(sd, .006);
    for (const [f0, f1, k, lean] of s.pillars ?? []) patch(k, [[f0, belt - .02], [f1, belt - .02], [f1 + (lean ?? 0), H - cr3 - .005], [f0 + (lean ?? 0), H - cr3 - .005]], C, k === 'trim' ? 0x060606 : 0xffffff, 1, 5);
    // rear pillar: from the window edge back to the rear glass line
    const inv = y => { let a = rg, b = rr; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (gh(m) - cr3 * .6 < y) a = m; else b = m; } return b; };
    const invA = y => { let a = rf, b = ws; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (gh(m) - cr3 * .6 < y) b = m; else a = m; } return a; };
    const strip = (k, ff, fr, e) => { const rw = []; for (let i = 0; i <= 8; i++) { const y = lerp(belt - .03, H - cr3 + .004, i / 8); rw.push([onCab(sd, e)(fr(y), y), onCab(sd, e)(lerp(fr(y), ff(y), .5), y), onCab(sd, e)(ff(y), y)]); } bag.grid(k, rw); };
    const [cb, ct] = s.cp; // rear pillar front edge at belt and at roof
    strip(roofMat, y => Math.max(inv(y), lerp(cb, ct, clamp((y - belt) / (H - belt - cr3)) ** (s.cpPow ?? 1))), y => inv(y), .006);
    strip(s.pillarA ?? 'paint', y => invA(y), y => Math.max(invA(y) - .06, rf - .1), .005);
    // window surround
    if (s.trim) {
      patch(s.trim, rect(cb, ws - .1, belt + .0, belt + .018), onCab(sd, .012), s.trim === 'trim' ? 0x060606 : 0xffffff, 10, 1);
      patch(s.trim, rect(ct, rf - .02, H - cr3 - .016, H - cr3 - .002), onCab(sd, .01), s.trim === 'trim' ? 0x060606 : 0xffffff, 6, 1);
    }
    for (const b of s.bands ?? []) { // body side mouldings, [y0, y1, key, colour]
      const spans = [[axR + R + .02, axF - R - .02]];
      if (!b[4]) spans.push([Lr + .12, axR - R - .02], [axF + R + .02, Lf - .12]);
      for (const [a, c] of spans) patch(b[2], rect(a, c, b[0], b[1]), onSide(sd, .012), b[3] ?? 0xffffff, 10, 1);
    }
    // mirrors
    const mg = new THREE.SphereGeometry(.1, 10, 8), mx = cabX(ws - .42, belt) + .13;
    bag.geo(s.mirrorMat ?? 'paint', mg, mat4(sd * mx, belt + .075, -(ws - .5), 0, 0, 0, .95, .68, .7));
    bag.box('trim', sd * (mx - .08), belt + .01, -(ws - .5), .12, .03, .06, BLACK);
  }
  // exhaust tips
  for (const [x, rad] of s.exhaust ?? []) for (const sd of [1, -1]) {
    const g = new THREE.CylinderGeometry(rad, rad, .16, 12, 1, false), p = deform(sd * x, .3, endF(x, false));
    bag.geo('chrome', g, mat4(p[0], rocker + .075, p[2] - .06, Math.PI / 2, 0, 0));
    bag.geo('trim', new THREE.CircleGeometry(rad * .8, 12), mat4(p[0], rocker + .075, p[2] + .025), 0x020202);
  }
  if (s.lip) { // boot lid spoiler
    const rw = [], f0 = Lr + .1, yT = topY(f0);
    for (const [df, dy] of [[.17, -.012], [.06, s.lip * .6], [-.02, s.lip], [-.035, s.lip * .8], [-.02, -.03]]) {
      const row = []; for (let i = 0; i <= 10; i++) { const x = lerp(-W * .74, W * .74, i / 10); const cw = (s.crown ?? .025) * (1 - (x / (W * .88)) ** 2) * smooth(Lr, Lr + .3, f0 + df); row.push(deform(x, topY(f0 + df) * .5 + yT * .5 + dy + cw, f0 + df)); } rw.push(row);
    }
    bag.grid('paint', rw);
  }
  // fitted vinyl: a side graphic between the wheels and a small sticker behind the front wheel
  const flipU = uv => [uv[2], uv[1], uv[0], uv[3]];
  if (s.livery) for (const sd of [1, -1]) patch('livery', rect(axR + R + .1, axF - R - .1, rocker + .13, belt - .3), onSide(sd, .02), 0xffffff, 16, 4, sd > 0 ? s.livery : flipU(s.livery));
  if (s.sticker) { const f1 = axF - R - .06, f0 = f1 - .34, y1 = belt - .07; for (const sd of [1, -1]) patch('sticker', rect(f0, f1, y1 - .34, y1), onSide(sd, .024), 0xffffff, 4, 4, sd > 0 ? s.sticker : flipU(s.sticker)); }
  for (const b of s.extra ?? []) bag.box(b.k, b.x ?? 0, b.y, -b.f, b.w, b.h, b.d, b.color ?? 0xffffff, b.o ?? {});

  const info = { axF, axR, wr, track: W - (s.tw ?? .22) / 2 - .015, W: s.W, L: s.L, H, topY, Lf, Lr };
  if (wheels) for (const a of [axF, axR]) for (const sd of [1, -1])
    addWheel(bag, s, new THREE.Matrix4().makeTranslation(sd * info.track, wr, -a).multiply(new THREE.Matrix4().makeRotationY(sd > 0 ? 0 : Math.PI)));
  return { bag, info };
}

/** Wheel with its outer face toward +x. */
export function addWheel(bag, s, m) {
  const R = s.wr, w = s.tw ?? .22, rim = s.rim ?? R * .7, h = w / 2, T = 28;
  const toX = new THREE.Matrix4().makeRotationZ(-Math.PI / 2);
  const M = m.clone().multiply(toX);
  const lathe = (k, pts, color) => bag.geo(k, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), T), M, color);
  lathe('trim', [[rim, -h], [R * .95, -h], [R, -h * .72], [R, h * .72], [R * .955, h], [rim + .012, h * 1.02], [rim, h * .9]], 0x0b0b0c);
  const rc = s.rimColor ?? 0xb9bcc0;
  lathe('rim', [[rim + .004, h * .98], [rim - .012, h * 1.0], [rim - .022, h * .72], [rim - .03, -h * .8]], rc);
  bag.geo('trim', new THREE.CircleGeometry(rim, T), m.clone().multiply(mat4(-h * .5, 0, 0, 0, Math.PI / 2, 0)), 0x050505);
  bag.geo('rim', new THREE.CylinderGeometry(rim * .72, rim * .72, .02, 24), m.clone().multiply(mat4(h * .1, 0, 0)).multiply(toX), 0x54565a);
  bag.geo('trim', new THREE.BoxGeometry(.05, rim * .5, rim * .3), m.clone().multiply(mat4(h * .2, 0, rim * .52)), s.caliper ?? 0x2a2a2a);
  const st = s.spokes ?? { n: 5, w: .08 };
  const face = h * (st.face ?? .72);
  bag.geo('rim', new THREE.CylinderGeometry(st.hub ?? .06, (st.hub ?? .06) * 1.1, .05, 16), m.clone().multiply(mat4(face, 0, 0)).multiply(toX), rc);
  bag.geo('trim', new THREE.CircleGeometry(.03, 12), m.clone().multiply(mat4(face + .027, 0, 0, 0, Math.PI / 2, 0)), 0x101010);
  if (st.dish) { // solid forged disc with small slots
    lathe('rim', [[.05, face + .012], [rim * .55, face + .015], [rim * .97, h * .86]], rc);
    for (let i = 0; i < st.n; i++) { const a = i / st.n * Math.PI * 2; bag.geo('trim', new THREE.CircleGeometry(st.w, 10), m.clone().multiply(mat4(0, 0, 0, a)).multiply(mat4(face + .018, rim * .74, 0, 0, Math.PI / 2, 0)), 0x050505); }
    return;
  }
  const r0 = .03, r1 = rim - .012, len = r1 - r0;
  const spoke = (a, wd, skew) => {
    const g = new THREE.BoxGeometry(.03, len, wd, 1, 3, 1), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const t = P.getY(i) / len + .5; P.setZ(i, P.getZ(i) * lerp(1.15, .8, t)); P.setX(i, P.getX(i) + lerp(0, h * .9 - face, t * t)); }
    g.computeVertexNormals();
    bag.geo('rim', g, m.clone().multiply(mat4(0, 0, 0, a)).multiply(mat4(face, r0 + len / 2, 0, skew || 0)), rc);
  };
  for (let i = 0; i < st.n; i++) {
    const a = i / st.n * Math.PI * 2;
    if (st.mesh) { spoke(a, st.w, .22); spoke(a, st.w, -.22); }
    else if (st.twin) { spoke(a + st.twin, st.w); spoke(a - st.twin, st.w); }
    else spoke(a, st.w);
  }
}

const lampMat = (color, power) => {
  const m = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: color, emissiveIntensity: power, roughness: .25, side: THREE.DoubleSide, vertexColors: false });
  return m;
};

/** Materials used by every car; paint is created per car. */
let _fl; const FL = () => (_fl ??= furaiLights());
export function makeCarMaterials(plateTex, decals) {
  const D = THREE.DoubleSide;
  const std = o => new THREE.MeshStandardMaterial({ side: D, ...o });
  const tail = lampMat(0xff1408, .9), brake = lampMat(0xff1c0c, 5);
  const m = {
    glass: std({ color: 0x050608, roughness: .17, metalness: .4, envMapIntensity: 1.3 }),
    trim: std({ vertexColors: true, roughness: .72 }),
    chrome: std({ color: 0xc8ccd0, roughness: .16, metalness: 1 }),
    rim: std({ vertexColors: true, roughness: .3, metalness: .85 }),
    head: std({ color: 0xcfd6dd, emissive: 0xfff0d2, emissiveIntensity: 3.2, roughness: .1 }),
    lens: std({ color: 0x9aa3ab, emissive: 0xdfe8ff, emissiveIntensity: .12, roughness: .08, metalness: .5 }),
    drl: std({ color: 0xffffff, emissive: 0xe8f1ff, emissiveIntensity: 4 }),
    amber: std({ color: 0x8a3c00, emissive: 0xff7a10, emissiveIntensity: .35, roughness: .2 }),
    blink: std({ color: 0xff8a10, emissive: 0xff8a10, emissiveIntensity: 5 }),
    redlens: std({ color: 0x4a0505, emissive: 0xff1408, emissiveIntensity: .12, roughness: .15 }),
    reverse: std({ color: 0xb9b9b4, emissive: 0xffffff, emissiveIntensity: .05, roughness: .2 }),
    plate: std({ map: plateTex, roughness: .5, emissive: 0xffffff, emissiveMap: plateTex, emissiveIntensity: .12 }),
    cab: new THREE.MeshBasicMaterial({ color: 0xffb040, side: D }),
    tailart: new THREE.MeshBasicMaterial({ map: FL().tail, color: new THREE.Color(2.4, 2.4, 2.4), transparent: true, depthWrite: false, side: D, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    noseart: new THREE.MeshBasicMaterial({ map: FL().nose, color: new THREE.Color(2.6, 2.6, 2.6), transparent: true, depthWrite: false, side: D, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    livery: std({ map: decals?.livery, transparent: true, alphaTest: .02, depthWrite: false, roughness: .35, metalness: .1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, emissive: 0xffffff, emissiveMap: decals?.livery, emissiveIntensity: .1 }),
    sticker: std({ map: decals?.sticker, transparent: true, alphaTest: .02, depthWrite: false, roughness: .3, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, emissive: 0xffffff, emissiveMap: decals?.sticker, emissiveIntensity: .12 }),
    tail, brake,
  };
  return m;
}

export function setFinish(m, finish) {
  const F = { gloss: [.34, .55, 1, 0], matte: [.62, .15, 0, 0], candy: [.2, .75, 1, 0], pearl: [.28, .45, 1, 1], chrome: [.07, 1, 1, 0] }[finish] || [.34, .55, 1, 0];
  m.roughness = F[0]; m.metalness = F[1]; m.clearcoat = F[2]; m.iridescence = F[3]; m.iridescenceIOR = 1.7; m.iridescenceThicknessRange = [180, 620]; m.clearcoatRoughness = .06;
}
export const paintMaterial = (color, hq) => hq
  ? new THREE.MeshPhysicalMaterial({ color, roughness: .34, metalness: .55, clearcoat: 1, clearcoatRoughness: .06, side: THREE.DoubleSide })
  : new THREE.MeshStandardMaterial({ color, roughness: .28, metalness: .45, side: THREE.DoubleSide });

/** Player-quality car: separate steerable, spinning wheels and its own lamp materials. */
export function buildCar(spec, mats, color) {
  const { bag, info } = buildCarBag(spec, { wheels: false });
  const own = {
    ...mats, paint: paintMaterial(color, true), tail: mats.tail.clone(), tailart: mats.tailart.clone(), head: mats.head.clone(), drl: mats.drl.clone(),
  };
  own.paint2 = spec.paint2 !== undefined ? paintMaterial(spec.paint2, true) : own.paint;
  const root = new THREE.Group(), body = bag.group(own);
  root.add(body);
  const wheels = [];
  for (const [a, front] of [[info.axF, true], [info.axR, false]]) for (const sd of [1, -1]) {
    const wb = new Bag(); addWheel(wb, spec, new THREE.Matrix4());
    const spin = wb.group(own), steer = new THREE.Group(), side = new THREE.Group();
    if (sd < 0) side.rotation.y = Math.PI;
    side.add(spin); steer.add(side); steer.position.set(sd * info.track, info.wr, -a);
    steer.rotation.order = 'YXZ'; root.add(steer); wheels.push({ steer, spin, front, sd, base: info.wr });
  }
  return { root, body, wheels, info, mats: own, spec };
}

/** Traffic car: everything merged into a handful of meshes that are shared between copies. */
export function buildTrafficProto(spec) {
  const { bag, info } = buildCarBag(spec, { step: .15, wheels: false });
  const geos = {};
  for (const k of Object.keys(bag.slots)) if (bag.slots[k].i.length) geos[k] = bag.geometry(k);
  // both wheels of an axle in one mesh so it can spin as one piece
  const ab = axleBag(); for (const sd of [1, -1]) addWheel(ab, { ...spec, spokes: { ...(spec.spokes || { n: 5, w: .08 }), mesh: false, twin: 0, n: Math.min(spec.spokes?.n || 5, 8) } }, new THREE.Matrix4().makeTranslation(sd * info.track, 0, 0).multiply(new THREE.Matrix4().makeRotationY(sd > 0 ? 0 : Math.PI)));
  const axle = ab.geometry('w');
  return { geos, info, spec, axles: [[info.axF, info.wr], [info.axR, info.wr]].map(([a, wr]) => ({ z: -a, wr, geo: axle })) };
}
/** A Bag that puts every part into one vertex-coloured mesh. */
export function axleBag() { const b = new Bag(); b.slot = function () { return (this.slots.w ??= { p: [], n: [], u: [], c: [], i: [] }); }; return b;
}
