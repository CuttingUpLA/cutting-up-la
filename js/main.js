// Cutting Up: Los Angeles. Game states, scoring, collisions, camera and the main loop.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from './mesh.js';
import { Renderer, nightEnvironment, bend } from './render.js';
import { World, DISTRICTS, ROAD_HALF } from './world.js';
import { Traffic } from './traffic.js';
import { Effects } from './effects.js';
import { Player, MPH } from './player.js';
import { CARS, carById } from './cardata.js';
import { buildCar, makeCarMaterials } from './carbody.js';
import { plateTexture } from './textures.js';
import { audio } from './audio.js';
import { save, store } from './save.js';
import { ui } from './ui.js';
import { playlist } from './music.js';
import { effPhys, lookOf, fillMissions, settleMissions, checkMilestones, missionVal, missionText, ROMAN, hustle, rollPeriodic, settlePeriodic, perList, perVal, perText } from './progress.js';
import { Pickups, HEAL } from './pickups.js';
import { liveryTexture, stickerTexture } from './textures.js';
import { Studio, applyDecals, decalsOf } from './decals.js';
import { STATIONS } from './beats.js';
import { cloud } from './cloud.js';
import { Street } from './street.js';
import { XP, addXp, levelOf, masteryBonus, settleMastery, ensureGarage, veteranXp, dailyState } from './career.js';

const $ = id => document.getElementById(id), R = (a, b) => a + Math.random() * (b - a), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const STEP = 1 / 120;
const game = { mode: 'loading', score: 0, shown: 0, near: 0, dist: 0, chain: 0, mult: 0, maxMult: 0, comboT: 0, comboMax: 4.5, time: 0, slow: 1, reason: '' };
const held = new Set(); let r, world, traffic, fx, player, cam, pickups, studio, street;

// ------------------------------------------------------------------ input
const pressed = a => held.has(save.settings.keys[a]) || held.has({ accel: 'ArrowUp', brake: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', boost: 'ShiftRight' }[a]);
function readInput() { return { thr: +pressed('accel'), brk: +pressed('brake'), steer: pressed('right') - pressed('left'), hb: pressed('handbrake'), boost: pressed('boost') }; }
addEventListener('keydown', e => {
  if (ui.waiting) return; const K = save.settings.keys;
  if (game.mode === 'play' || game.mode === 'crash') { if (!e.metaKey && !e.ctrlKey) e.preventDefault(); }
  if (radio.key(e)) { e.preventDefault(); return; }
  if (e.repeat) return; held.add(e.code);
  if (e.code === 'Escape' && document.getElementById('crate').className === 'on') { document.getElementById('cr-done').click(); return; }
  if (e.code === 'Escape') { if (game.mode === 'play') go('pause'); else if (ui.screen === 'pause') go('resume'); else if (ui.screen === 'settings') go('back'); else if (ui.screen === 'garage' && ui.studioOn) ui.closeStudio(); else if (['garage', 'cars', 'stats', 'results', 'missions', 'shop'].includes(ui.screen)) go('menu'); }
  if (game.mode === 'play') { if (e.code === K.camera) cam.next(); if (e.code === K.horn) audio.horn(0, true); if (e.code === K.hop) hydraulics(); if (e.code === K.ability) ability(); }
  if (e.code === K.song && ['play', 'menu', 'pause'].includes(game.mode)) { if (audio.station === 'tapes') playlist.next(); else audio.nextTrack(); }
  if (e.code === K.radio && game.mode === 'play') { audio.start(); radio.down(); }
  if (game.mode === 'crash' && e.code === 'Enter' && game.crashT > 1.4) showResults();
});
addEventListener('keyup', e => { held.delete(e.code); if (e.code === save.settings.keys.radio) radio.up(); });
addEventListener('blur', () => { held.clear(); if (game.mode === 'play') go('pause'); });
document.addEventListener('visibilitychange', () => { if (document.hidden && game.mode === 'play') go('pause'); if (audio.ctx) document.hidden ? audio.ctx.suspend() : audio.ctx.resume(); });

// ------------------------------------------------------------------ camera
const INTRO = 2.8;
class CameraRig {
  constructor(c) { this.c = c; this.shake = 0; this.kick = 0; this.ox = this.oy = 0; this.intro = 9; this.gx = 2.5; this.gy = .2; this.gz = 6.2; this.kind = 0; this.x = 0; this.idle = 9; this.fov = 62; this.t = 0; this.pos = V3(0, 2, 7); this.look = V3(0, 1, -8); this.drag();
  }
  drag() { // look around with the mouse in the garage and while driving
    const el = $('view'); let on = false, px = 0, py = 0; const target = document; 
    target.addEventListener('pointerdown', e => { if (e.target.closest('button,input,aside,.strip,.solid')) return; if (game.mode === 'garage' && studio.down(e, ui.carId)) return; on = true; px = e.clientX; py = e.clientY; });
    target.addEventListener('pointermove', e => { if (studio.dragging) return studio.move(e); if (!on) return; const k = .002 + save.settings.sensitivity * .009, dx = (e.clientX - px) * k, dy = (e.clientY - py) * k; px = e.clientX; py = e.clientY; this.idle = 0; if (game.mode === 'garage') { this.gx -= dx; this.gy = clamp(this.gy + dy, .03, 1.1); } else { this.ox = clamp(this.ox - dx, -3, 3); this.oy = clamp(this.oy + dy, -.15, .7); } });
    addEventListener('pointerup', () => { on = false; this.held = false; studio.up(); }); addEventListener('wheel', e => { if (game.mode === 'garage' && (e.target === r.gl.domElement || e.target.id === 'garage')) this.gz = clamp(this.gz + e.deltaY * .004, 4.4, 7.6); }, { passive: true });
  }
  next() { this.kind = (this.kind + 1) % 3; }
  punch(a) { if (save.settings.shake) this.shake = Math.min(1.4, this.shake + a); }
  update(dt, real) {
    const c = this.c, P = player, L = P.L, t = this.t += real; this.idle += real; let fov = 50, roll = 0; const off = V3(0, 0, 0);
    if (game.mode === 'garage') { if (this.idle > 2.5 && !ui.studioOn) this.gx += real * .16; const d = (ui.studioOn ? Math.min(this.gz, 4.9) : this.gz) + (L - 4.6) * .8; this.pos.set(Math.sin(this.gx) * Math.cos(this.gy) * d, .62 + Math.sin(this.gy) * d, Math.cos(this.gx) * Math.cos(this.gy) * d); this.pos.x = clamp(this.pos.x, -9, 9); this.pos.z = clamp(this.pos.z, -7.6, 7.8); this.look.set(0, .62, 0); fov = 44; c.setViewOffset(innerWidth, innerHeight, -innerWidth * (innerWidth > 900 ? .13 : .1), innerHeight * .035, innerWidth, innerHeight); }
    else if (game.mode === 'menu') { const a = 2.62 + .34 * Math.sin(t * .13), d = 7.6 + .5 * Math.sin(t * .21); this.pos.set(Math.sin(a) * d + P.x, .95 + .25 * Math.sin(t * .17), Math.cos(a) * d); this.look.set(P.x, .78, 0); fov = 40; c.setViewOffset(innerWidth, innerHeight, -innerWidth * .2, -innerHeight * .05, innerWidth, innerHeight); }
    else if (game.mode === 'crash' || game.mode === 'results') {
      c.clearViewOffset(); const q = smooth(0, 1.5, game.crashT), a = lerp(game.camA, game.camA + 1.15, q) + game.crashT * .09, d = lerp(8, 6.3, q) + (game.mode === 'results' ? 1.2 : 0), y = P.wreck ? P.wreck.y : 0;
      const want = V3(clamp(P.x + Math.sin(a) * d, -11.2, 11.2), 1.15 + .5 * Math.sin(game.crashT * .4), Math.cos(a) * d); this.pos.lerp(want, 1 - Math.exp(-real * 3.4)); const lx = game.mode === 'results' ? 1.6 * Math.cos(a) : 0; this.look.lerp(V3(P.x + lx, .8 + y * .95, 0), 1 - Math.exp(-real * 7)); fov = lerp(54, 46, q); roll = .05 * Math.sin(game.crashT * .6 + 1);
    } else {
      c.clearViewOffset(); const v = P.v, sp = clamp(v / 75), k = lerp(5, 11, save.settings.sensitivity); this.x = damp(this.x, P.x, k, dt); if (this.idle > 1.1) { this.ox = damp(this.ox, 0, 4, real); this.oy = damp(this.oy, 0, 4, real); }
      this.kick = damp(this.kick, P.boosting ? 1 : 0, 5, dt); const [bd, bh, ly, bf] = [[5.5, 1.98, 1.05, 60], [4.2, 1.42, .95, 64], [-.35, 1.16, .95, 72]][this.kind], hood = this.kind === 2;
      const d = hood ? bd : bd + L * .12 + sp * .7 + this.kick * .65 - clamp(P.acc * -.03, 0, .5), a = this.ox + (hood ? -P.yaw * .6 : -P.yaw * .28), cx = hood ? P.x : this.x * .93;
      this.pos.set(cx + Math.sin(a) * d, bh + Math.sin(this.oy) * 5 + (hood ? P.heave + P.pitch : 0), Math.cos(a) * d + (hood ? -.9 : 0)); this.look.set(hood ? cx - Math.sin(a) * 20 : lerp(cx, P.x, .5) + P.vx * .12 - Math.sin(this.ox) * 6, ly, -Math.cos(a) * 9 - 4 * (1 - Math.abs(this.ox) / 3)); if (hood) this.look.z = -20 * Math.cos(a);
      fov = bf + sp * 19 + this.kick * 9; roll = -P.steer * .016 * sp - P.roll * .12;
      this.airK = damp(this.airK || 0, P.air || P.onRamp ? 1 : 0, P.air || P.onRamp ? 2.6 : 3.2, real); // jumps: swing out to the side for a wide shot
      if (this.airK > .004) { const k = this.airK * this.airK * (3 - 2 * this.airK), y = P.air ? P.air.y : P.rampY || 0, aa = .95 * (this.airSide || 1), dd = 7.4;
        this.pos.lerp(V3(P.x + Math.sin(aa) * dd, 1.1 + y * .6, Math.cos(aa) * dd - 1.2), k); this.look.lerp(V3(P.x, .65 + y * .95, -1.6), k); fov = lerp(fov, 57, k); roll *= 1 - k; }
      if (this.intro < INTRO) { // start of a run: a crane shot that drifts down from high above and settles in behind the car
        this.intro += real; const q = smooth(0, 1, this.intro / INTRO), e = q * q * (3 - 2 * q), a = 1.25 * (1 - e) + this.ox, h = lerp(13, this.pos.y, e), dd = lerp(15, d, e);
        this.pos.set(lerp(P.x, cx, e) + Math.sin(a) * dd, h, Math.cos(a) * dd); this.look.lerp(V3(P.x, .7, -2), 1 - smooth(.15, 1, this.intro / INTRO)); fov = lerp(40, fov, e); roll *= e;
      } if (save.settings.shake) { const q = smooth(.5, 1.05, sp) * .022 + this.kick * .012; off.set(Math.sin(t * 47) * q * .6 + Math.sin(t * 31) * q * .5, Math.sin(t * 53 + 1) * q, 0); }
    }
    this.shake = damp(this.shake, 0, 6.5, real); const q = this.shake * .16; off.x += R(-q, q); off.y += R(-q, q);
    this.fov = damp(this.fov, fov, game.mode === 'play' ? 5 : 9, real); if (this.snap) { this.fov = fov; this.x = P.x; this.snap = false; }
    const f2 = this.fov * (c.aspect < 1.2 ? 1.25 : 1); if (Math.abs(c.fov - f2) > .01) { c.fov = f2; c.updateProjectionMatrix(); fx.resize(innerHeight * r.gl.getPixelRatio(), f2); }
    c.position.copy(this.pos).add(off); c.up.set(Math.sin(roll), Math.cos(roll), 0); c.lookAt(this.look.x + off.x * .4, this.look.y + off.y * .4, this.look.z);
  }
}

// ------------------------------------------------------------------ scoring
function award(text, base, tier, cls) { const pts = Math.round(base * Math.max(1, game.mult)); game.score += pts; if (game.x2T > 0) game.x2Bonus += pts; ui.pop(text, pts, cls); return pts; }
function nearMiss(c, gap, side) {
  const P = player, mph = P.mph, tier = gap < .38 ? 3 : gap < .78 ? 2 : 1, [name, base] = tier === 3 ? ['INSANE', 350] : tier === 2 ? ['TOO CLOSE', 200] : ['NEAR MISS', 100];
  game.near++; game.chain++; game.comboT = game.comboMax; const m = Math.min(12, 1 + Math.floor(game.chain / 2)), up = m > game.mult; game.mult = m; game.maxMult = Math.max(game.maxMult, m); ui.combo(m, up); if (up && m > 1) { ui.pop('COMBO x' + m, 0, 'c'); audio.comboUp(Math.min(m, 10)); }
  award(name, base, tier, 't' + tier); if (tier === 3) game.insane++; game.xp += XP.near[tier];
  if (c.vip && !c.vipPaid) { c.vipPaid = true; const cash = c.vip === 'armored' ? 3000 : 2000; award(c.vip === 'armored' ? 'ARMORED TRUCK' : 'VIP PASS', 1500, 3, 't3'); getCash(cash, 'VIP'); game.vips++; game.xp += XP.vip; audio.vip(); fx.cash(c.x, 1.2, -(c.s - P.s), 2); } audio.score(tier, game.chain); P.boost = Math.min(1, P.boost + .07 + tier * .035);
  if (mph > 105) award('HIGH SPEED', Math.round((mph - 100) / 5) * 10, 1, 's');
  const last = game.lastPass, now = game.time; if (last && last.side !== side && now - last.t < .28 && now - (game.splitT ?? -9) > 2) { game.splitT = now; award('SPLIT THE GAP', 500, 3, 't3'); } else if (last && last.side !== side && now - last.t < 1.7 && now - (game.weaveT ?? -9) > 2.2) { game.weaveT = now; award('TRAFFIC WEAVING', 350, 2, 't2'); }
  game.lastPass = { side, t: now }; cam.punch(.1 + tier * .13); if (tier === 3) game.bullet = .16; audio.whoosh(side * .8, 18 + P.v - c.v, c.big); if (Math.random() < .16 + tier * .14) audio.horn(side * .7); if (Math.random() < .3) c.brakeT = .5;
}
function dropCombo(msg) { if (game.mult > 1 && msg) { ui.pop('COMBO LOST', 0, 'bad'); audio.comboLost(); } game.chain = 0; game.mult = 0; game.comboT = 0; ui.combo(0); }

function checkTraffic(dt) {
  const P = player;
  for (const c of traffic.cars) {
    if (c.loose) continue; const dx = c.x - P.x, ds = c.s - P.s, hw = (P.W + c.W) / 2 * .97, hl = (P.L + c.L) / 2 * .97, ax = Math.abs(dx), as = Math.abs(ds), side = Math.sign(dx) || 1;
    if (c.jumpCd > 0) { c.jumpCd -= dt; if (as < hl + 2) continue; }
    if (P.air && P.air.y > c.H * .8) { c.pass = null; c.scored = true; continue; } // sailing over it
    if (c.ramp && ax < hw && as < hl && ds > 0 && !P.air && !P.onRamp && ax < c.W / 2 - .15 && P.v - c.v > 5) { P.onRamp = { c }; cam.airSide = P.x > 0 ? -1 : 1; c.jumpCd = 4; audio.hit(.25); continue; } // start climbing
    if (ax < hw && as < hl) { if (hit(c, dx, ds, hw - ax, hl - as, side)) return; c.pass = null; c.scored = true; continue; }
    // near miss: remember the tightest gap while alongside, pay out once the car is behind us
    if (as < hl) { const gap = ax - hw; if (!c.pass) c.pass = { gap, front: ds > 0 || c.was > 0 }; else c.pass.gap = Math.min(c.pass.gap, gap); c.pass.side = side; }
    else { if (c.pass && ds < 0 && c.pass.front && !c.scored && c.pass.gap < 1.42 && P.v - c.v > 3.5 && P.v > 15) { c.scored = true; nearMiss(c, c.pass.gap, c.pass.side); } if (c.pass && ds < 0 && !c.scored && P.v - c.v > 6 && c.pass.gap < 5) { c.scored = true; audio.whoosh(side * .7, (P.v - c.v) * .7, c.big); } c.pass = null; if (ds > 12) c.scored = false; }
    c.was = ds;
  }
}

// ------------------------------------------------------------------ collisions
function hurt(amount, lx, lz, depth) { const P = player; game.cleanT = 0; if (street.job) street.job.clean = false; endDrift(false); P.health = Math.max(0, P.health - amount); P.dent(lx, .62, lz, .95, depth); ui.hurt(clamp(amount / 22, .3, 1)); cam.punch(clamp(amount / 20, .3, 1.1)); dropCombo(true); }
function hit(c, dx, ds, px, ps, side) {
  const P = player, close = P.v - c.v, glance = px < .42 || px < ps * .34;
  if (!glance && ds > 0 && close > 12.5) { wreck(c, close, side, c.big ? 'You found the back of something large.' : 'Straight into somebody\u2019s trunk.'); return true; }
  const fresh = c.hitCd <= 0; c.hitCd = .7; c.to = null; c.sig = 0;
  if (glance) {
    const rel = Math.abs(P.vx - c.vx); P.x -= side * px * .65; c.x += side * px * .4; if (fresh) { const z = -clamp(ds * .5, -P.L / 2, P.L / 2); fx.sparks(P.x + side * P.W / 2, .6, z, 22, side * -2, 4); audio.hit(clamp(rel / 9 + close / 50, .25, 1)); hurt(6 + rel * 1.5 + Math.max(0, close) * .28, side * P.W / 2, z, .16); P.v = Math.max(P.v - 3 - Math.abs(close) * .16, 0); P.wobble = .85; if (Math.random() < .8) audio.horn(side * .6); }
    P.vx = -side * (2 + rel * .35); P.yaw *= .4; c.vx = side * (2.2 + rel * .4); c.brakeT = .8;
  } else if (ds > 0) { P.s -= ps; const v = P.v; P.v = Math.max(0, c.v - 2); c.v += Math.max(0, v - c.v) * .55; c.brakeT = 0; if (fresh) { fx.sparks(P.x + dx * .5, .6, -P.L / 2, 20, 0, 3); fx.glass(P.x, .7, -P.L / 2, 10, 0); audio.hit(clamp(close / 14, .3, 1)); hurt(9 + Math.max(0, close) * 1.5, dx * .4, -P.L / 2, .22); P.wobble = .6; } }
  else { c.s -= ps; const v = c.v; c.v = Math.max(0, P.v - 3); P.v += Math.max(0, v - P.v) * .5; if (fresh) { audio.hit(.4); hurt(6 + Math.max(0, v - P.v), -dx * .4, P.L / 2, .18); P.wobble = .5; } }
  if (P.health <= 0) { wreck(c, Math.max(18, close), side, 'One hit too many.'); return true; } return false;
}
function walls(dt) {
  const P = player; if (street.inZone(P.s)) { const cl = ROAD_HALF - 3.3 - P.W / 2; if (Math.abs(P.x) > cl) { P.x = Math.sign(P.x) * cl; P.vx = 0; } } // keep off the crowd
  const lim = ROAD_HALF - P.W / 2 - .12; if (Math.abs(P.x) < lim) { game.scrapeT = 0; return; }
  const side = Math.sign(P.x), vin = P.vx * side; P.x = side * lim; game.scrapeT = (game.scrapeT || 0) - dt;
  if (vin > 2.6) { audio.hit(clamp(vin / 12, .2, 1)); fx.sparks(P.x + side * P.W / 2, .55, -P.L * .25, 26, -side * 3, 5); P.v *= 1 - clamp(vin * .022, .04, .3); hurt(vin * 1.25, side * P.W / 2, -P.L * .3, .04 + vin * .012); P.wobble = clamp(vin / 9, .3, 1); P.vx = -side * vin * .42; P.yaw = -side * Math.abs(P.yaw) * .35; }
  else { P.vx = Math.min(0, vin) * side; if (P.v > 6) { P.v -= 7 * dt; fx.sparks(P.x + side * P.W / 2, .5, R(-1.8, 1.6), 2, -side * 2, 6); if (game.scrapeT <= 0) { game.scrapeT = .1; audio.scrape(); P.health -= .8; if (game.mult > 1) dropCombo(true); } } }
  if (P.health <= 0) wreck(null, 22, side, 'The barrier always wins.');
}

function wreck(c, closing, side, why) {
  const P = player; if (radio.open) radio.pick(radio.sel); if (game.warp > 0) { game.warp = 0; audio.warp(false); } game.mode = 'crash'; game.crashT = 0; game.stage = 0; game.drift.t = 0; ui.drift(0, 0); game.reason = why; game.camA = side > 0 ? -.5 : .5; dropCombo(false); P.health = 0; ui.hud(game, P);
  P.dent(side * .4, .65, -P.L / 2, 1.7, .55); P.startWreck(closing, -side || 1); if (c) traffic.knock(c, c.v + closing * .6, side * R(1, 3.5), clamp(closing / 22, .7, c.big ? .9 : 1.7));
  for (const o of traffic.cars) if (o !== c && !o.loose && o.s > P.s - 60 && o.s < P.s + 40) o.brakeT = 4; fx.sparks(P.x, .7, -P.L / 2, 90, 0, 0); fx.glass(P.x, .9, -P.L / 2, 60, -6); cam.punch(1.4); game.flash = .55; audio.engineOff(.1); audio.crash(); audio.drive({ rpm: 0, redline: 1, load: 0, v: 0, skid: 0, slow: .1 }); ui.wasted(0); ui.wasted(1); $('hud').classList.remove('on');
  save.wrecks++; bank();
}
function bank() { // fold the finished run into permanent progress
  if (game.banked) return; game.banked = true; game.score = Math.round(game.score); game.newBest = game.score > save.best; const mb = masteryBonus(player.car.id); game.x2Bonus = Math.round(game.x2Bonus); game.earned = Math.round((game.score + game.x2Bonus) * (hustle(player.car) + mb)); game.hustleBonus = game.earned - game.score - game.x2Bonus; game.earned += Math.round(game.cash); save.cashTotal += Math.round(game.cash); save.jumps += game.jumps; save.bestJump = Math.max(save.bestJump, game.bestAir); save.bags += game.bags; save.jobs += game.jobs; save.vips += game.vips; save.donuts += game.donuts; save.takeovers += game.takeovers; save.points += game.earned; save.earned += game.earned; save.best = Math.max(save.best, game.score); save.distance += game.dist; save.nearMisses += game.near; save.highestCombo = Math.max(save.highestCombo, game.maxMult); save.topSpeed = Math.max(save.topSpeed, Math.round(game.top)); save.timeDriven += game.time; save.driftTotal += game.driftPts; save.insaneTotal += game.insane;
  game.perFinished = settlePeriodic(game); game.finished = settleMissions(game); for (const h of checkMilestones(null)) game.msHits.push(h);
  game.xpDrive = Math.round(game.xp + game.dist / 1609.34 * XP.mile + game.driftPts * XP.drift); game.xp += game.dist / 1609.34 * XP.mile + game.driftPts * XP.drift + game.finished.length * XP.mission + game.perFinished.reduce((a, f) => a + (f.kind === 'd' ? XP.daily : XP.weekly), 0) + game.msHits.length * XP.milestone; game.xp = Math.round(game.xp);
  game.lvl0 = levelOf(); game.levelUps = addXp(game.xp, player.car.id, game.xpDrive); game.lvl1 = levelOf(); game.mastery = settleMastery(player.car.id); store();
}
function showResults() { if (game.mode !== 'crash') return; game.mode = 'results'; ui.wasted(3); ui.results(game, game.newBest && game.score > 0); }

// ------------------------------------------------------------------ state changes
function showCar(id, look) { const c = carById(id); player.load(c, look || lookOf(c), effPhys(c)); player.reset(); applyDecals(player.model, decalsOf(c.id)); }
function milestoneToasts(hits) { for (const h of hits) { ui.toast('Milestone reached', `${h.m.name} ${ROMAN[h.tier]}`, h.pay, 'collect in Missions'); audio.score(2, 6); } ui.badge(); }
function startRun() {
  showCar(save.selected); world.mode(false); world.behind = 90; world.reset(World.starts[Math.floor(Math.random() * World.starts.length)]); fx.burning = false; fx.reset(); pickups.reset(); street.reset(); player.x = LANE_START; player.v = 24; player.gear = 1; traffic.reset(0);
  Object.assign(game, { mode: 'play', score: 0, shown: 0, near: 0, dist: 0, chain: 0, mult: 0, maxMult: 0, comboT: 0, time: 0, slow: 1, banked: false, top: 0, area: '', lastPass: null, splitT: -9, weaveT: -9, bullet: 0, flash: 0, stage: 0, crashT: 0, death: 0, warp: 0, warpCd: 0, hopScore: -9, driftPts: 0, insane: 0, boostT: 0, cleanT: 0, cleanBest: 0, drift: { t: 0, pts: 0, idle: 0 }, chk: 0, level: 1, missDone: new Set(), perDone: new Set(), perFinished: [], msHits: [], msGuap: 0, missionGuap: 0, finished: [], xp: 0, x2T: 0, x2Bonus: 0, cash: 0, cashN: 0, bags: 0, jumps: 0, bestAir: 0, donuts: 0, jobs: 0, vips: 0, takeovers: 0, levelUps: [], mastery: [], liveL: levelOf().L }); save.games++; fillMissions(); rollPeriodic(); store(); setTimeout(() => milestoneToasts(checkMilestones(game)), 900);
  ui.wasted(0); ui.hudReset(player.car.name); ui.show('play'); ui.combo(0); held.clear(); cam.snap = true; cam.intro = 0; cam.ox = cam.oy = 0; audio.start(); audio.engine(player.car, player.look?.exhaust); ui.tips(true); clearTimeout(game.tipT); game.tipT = setTimeout(() => ui.tips(false), save.games < 4 ? 8000 : 3500); acc = 0;
}
const LANE_START = 0;
function toMenu() { bank0(); pickups?.reset(); game.mode = 'menu'; world.mode(false); world.behind = 420; showCar(save.selected); world.reset(World.starts[Math.floor(Math.random() * World.starts.length)]); player.v = 19; player.x = 0; traffic.reset(0, false); fx.burning = false; fx.reset(); audio.quiet(); ui.wasted(0); ui.show('menu'); cam.snap = true; acc = 0; }
function bank0() { if (['play', 'pause'].includes(game.mode) && !game.banked) bank(); }
function go(where) {
  if (where === 'play' || where === 'restart') { bank0(); startRun(); }
  else if (where === 'menu' || where === 'quit') { if (game.mode === 'menu') ui.show('menu'); else toMenu(); }
  else if (where === 'garage') { bank0(); game.mode = 'garage'; world.mode(true); traffic.reset(0, false); for (const c of traffic.opp) traffic.retire(c); traffic.opp = []; fx.burning = false; fx.reset(); ui.wasted(0); audio.quiet(); cam.snap = true; cam.gx = 2.5; cam.gy = .16; ui.show('garage'); }
  else if (where === 'pause') { if (radio.open) radio.pick(radio.sel); game.mode = 'pause'; held.clear(); audio.drive({ rpm: player.rpm, redline: player.car.redline, load: 0, v: 0, skid: 0, vol: 0 }); ui.show('pause', false); }
  else if (where === 'resume') { game.mode = 'play'; held.clear(); ui.show('play', false); acc = 0; }
  else if (where === 'back') ui.show(game.mode === 'pause' ? 'pause' : 'menu', game.mode !== 'pause');
  else ui.show(where);
}

// ------------------------------------------------------------------ main loop
let last = 0, acc = 0;
function frame(now) { requestAnimationFrame(frame); const real = Math.min(.1, (now - last) / 1000 || .016); last = now; if (r.sized && (r.sized[0] !== innerWidth || r.sized[1] !== innerHeight)) { r.resize(); fx.resize(innerHeight * r.gl.getPixelRatio(), cam.c.fov); } tick(real); } // catch size changes the resize event missed (common on first load)
function tick(real, draw = true) {
  const P = player; let ds = 0, dt = real, speedFx = 0, death = 0; if (game.mode !== 'loading' && !document.hidden) r.adapt(real);
  if (game.mode === 'play') {
    game.bullet = Math.max(0, (game.bullet || 0) - real); abilityTick(real); game.slow = damp(game.slow, radio.open ? .35 : game.warp > 0 ? .34 : P.air || P.onRamp ? .5 : game.bullet > 0 ? .45 : 1, game.warp > 0 ? 6 : P.air || P.onRamp || game.slow < .6 ? 4.5 : 16, real); dt = Math.min(real, .05) * game.slow; const s0 = P.s, inp = readInput(); acc += dt; let ended = false;
    while (acc >= STEP && !ended) { acc -= STEP; P.step(STEP, inp); rampTick(); walls(STEP); if (game.mode === 'play') { traffic.update(STEP, P.s, P, game.dist, game.time); checkTraffic(STEP); } ended = game.mode !== 'play'; }
    ds = P.s - s0; game.time += dt; game.dist += ds; { const inc = ds * .12 * clamp(P.v / 30, 0, 2.4); game.score += inc; if (game.x2T > 0) { game.x2Bonus += inc; game.x2T -= dt; } } game.top = Math.max(game.top, P.mph); game.shown = damp(game.shown, game.score, 12, real); if (game.score - game.shown < 1) game.shown = game.score;
    const got = pickups.update(dt, P.s, P, traffic, P.health); if (got) { const before = P.health; P.health = Math.min(100, P.health + HEAL * got); if (P.health >= 100 && before < 100) P.repair(); fx.slurp(P.x, 1.2, -P.L * .2); audio.slurp(); const gain = Math.round(P.health - before); if (gain > 0) { ui.pop(P.health >= 100 ? 'FULLY PATCHED' : 'SLUSHIE', 0, 'slush'); ui.pop(`+${gain} BODY`, 0, 's'); } else award('BRAIN FREEZE', 150, 1, 'slush'); }
    if (game.mode === 'play') { street.update(dt, P, game, traffic, fx, streetCb); landing(); ui.street(street, game); }
    game.cleanT += dt; game.cleanBest = Math.max(game.cleanBest, game.cleanT); if (P.boosting) game.boostT += dt; if (game.mode === 'play') { drift(dt); progressChecks(dt); ui.hudExtra(game, P, traffic, world, pickups); }
    if (game.mult > 0 && (game.comboT -= dt) <= 0) dropCombo(true); audio.heat = clamp(game.mult / 6); drivingFx(dt); if (game.mode === 'play') { ui.hud(game, P); audio.drive({ rpm: P.rpm, redline: P.car.redline, load: P.thr, v: P.v, skid: P.skid, boost: P.boosting, slow: game.warp > 0 ? game.slow : 1, cine: !!(P.air || P.onRamp) }); }
    const d = DISTRICTS[world.districtAt(P.s)].name; if (d !== game.area) { game.area = d; ui.area(d); } speedFx = smooth(38, 78, P.v) * .75 + (P.boosting ? .45 : 0);
  } else if (game.mode === 'crash' || game.mode === 'results') {
    game.crashT += real; const T = game.crashT, want = game.mode === 'results' ? .6 : T < .1 ? .5 : T < .85 ? .13 : T < 1.25 ? .45 : T < 3 ? .14 : .5; game.slow = damp(game.slow, want, 9, real); dt = Math.min(real, .05) * game.slow; const s0 = P.s; if (T < 25) P.stepWreck(dt); traffic.update(dt, P.s, { ...P, v: P.v, s: P.s, x: P.x, L: P.L, W: P.W }, game.dist); ds = P.s - s0;
    if (game.stage === 0 && T > .85) { game.stage = 1; fx.burning = true; fx.explode(P.x, .9 + P.wreck.y, -P.L * .2, 0); P.char(); P.wreck.vy += 1.5; P.wreck.rz *= 1.3; cam.punch(1.4); game.flash = .25; audio.explosion(); } if (game.stage === 1 && T > 1.5) { game.stage = 2; ui.wasted(2); audio.wasted(); cam.punch(.6); } if (T > 4.7 && game.mode === 'crash') showResults();
    if (fx.burning) { game.fireT = (game.fireT || 0) + dt; while (game.fireT > .012) { game.fireT -= .012; fx.burn(P.x, .7 + P.wreck.y, -P.L * .15); } fx.light.position.set(P.x, 1.9, -P.L * .2); fx.blast = Math.max(fx.blast, .035); } game.death = damp(game.death || 0, T < 1.2 ? 0 : game.mode === 'results' ? .38 : 1, 4, real); death = game.death;
  } else if (game.mode === 'menu') { ds = P.v * real; P.s += ds; P.spin += ds / P.car.shape.wr; P.x = 0; P.rpm = 1500; P.heave = Math.sin(P.s * .5) * .004; P.roll = Math.sin(P.s * .05) * .004; traffic.update(real, P.s, null, 0); }
  else if (game.mode === 'pause') dt = 0;
  if (game.mode !== 'pause') { game.flash = damp(game.flash || 0, 0, 7, real); world.update(game.mode === 'garage' ? 0 : P.s, ds, dt); P.pose(dt, game.mode === 'garage'); fx.update(dt, ds, P.s, real); r.scene.environmentRotation.x = game.mode === 'garage' ? .3 : -(P.s * Math.PI / 4 / 20) % (Math.PI * 2); r.scene.environmentIntensity = game.mode === 'garage' ? 1.1 : game.mode === 'menu' ? 1 : .68; cam.update(dt, real); }
  { const want = game.mode === 'crash' ? clamp(.5 + (game.slow - .13) * 1.35, .5, 1) : 1; game.mRate = damp(game.mRate ?? 1, want, 5, real); audio.musicRate(game.mRate); }
  if (draw) r.render(real, { speed: speedFx, death, flash: game.flash || 0, warp: game.mode === 'play' ? clamp(game.warp || 0, 0, 1) : 0, menu: radio.open ? 1 : 0 });
}
// ---- special moves
// ---- radio: tap to change station, hold to open the wheel
const radio = {
  open: false, sel: 0, t: 0,
  list() { return STATIONS; },
  down() { if (this.timer || this.open) return; this.timer = setTimeout(() => { this.timer = null; this.show(); }, 220); },
  up() { if (this.timer) { clearTimeout(this.timer); this.timer = null; this.cycle(); } else if (this.open) this.pick(this.sel); },
  cycle() { const L = STATIONS.filter(s => s.id !== 'tapes' || playlist.tracks.length), i = L.findIndex(s => s.id === audio.station); audio.setStation(L[(i + 1) % L.length].id); },
  show() { this.open = true; this.sel = Math.max(0, STATIONS.findIndex(s => s.id === audio.station)); ui.radioWheel(true, this.sel, i => { this.sel = i; }, i => this.pick(i)); },
  pick(i) { this.open = false; ui.radioWheel(false); const S = STATIONS[i]; if (S.id !== audio.station) audio.setStation(S.id); else ui.radioCard(S.id); },
  key(e) { if (!this.open) return false; const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code]; if (!d) return false; this.sel = (this.sel + d + STATIONS.length) % STATIONS.length; ui.radioWheel(true, this.sel); return true; },
};
function hydraulics() { // lowriders only: throw the body up off the springs
  const P = player; if (!P.car.hop || P.hopT > 0) return; P.hopT = .9; audio.hydraulic(); cam.punch(.15);
  if (P.v > 15 && game.time - (game.hopScore ?? -9) > 2.5) { game.hopScore = game.time; award('HYDRAULICS', 60, 1, 's'); }
}
const WARP_LEN = 4, WARP_CD = 14;
function ability() {
  const P = player; if (P.car.ability !== 'warp' || game.warpCd > 0 || game.warp > 0) return;
  game.warp = WARP_LEN; game.warpCd = WARP_LEN + WARP_CD; audio.warp(true); cam.punch(.25); ui.pop('TIME WARP', 0, 't3');
}
function abilityTick(real) {
  if (game.warp > 0 && (game.warp -= real) <= 0) { game.warp = 0; audio.warp(false); } game.warpCd = Math.max(0, (game.warpCd || 0) - real);
  ui.ability(player.car, game.warp > 0 ? game.warp / WARP_LEN : 1 - game.warpCd / (WARP_LEN + WARP_CD), game.warp > 0);
}
function drift(dt) { // hold the handbrake and slide to build points; any hit loses them
  const P = player, D = game.drift, on = P.v > 11 && (P.hb ? P.slip > 2.4 : D.t > 0 && P.slip > 1.6);
  if (on) { D.t += dt; D.idle = 0; D.pts += P.slip * P.v * dt * 1.1; } else if (D.t > 0 && (D.idle += dt) > .4) endDrift(true);
  ui.drift(D.t > .3 ? D.pts : 0, clamp(P.slip / 9));
}
function endDrift(ok) {
  const D = game.drift; if (!D?.t) return; const t = D.t, base = Math.round(D.pts); D.t = D.pts = D.idle = 0; ui.drift(0, 0);
  if (!ok) { if (t > .6) ui.pop('DRIFT LOST', 0, 'bad'); return; } if (t < .6 || base < 40) return;
  if (t > 1.5) { game.chain++; game.comboT = game.comboMax; const m = Math.min(12, 1 + Math.floor(game.chain / 2)), up = m > game.mult; game.mult = m; game.maxMult = Math.max(game.maxMult, m); ui.combo(m, up); }
  game.driftPts += base; award(t > 3 ? 'MEGA DRIFT' : 'DRIFT', base, 2, t > 3 ? 't3' : 't2'); audio.score(t > 3 ? 3 : 2, game.chain);
}
function getCash(n, label) { if (game.x2T > 0) { n *= 2; label = label ? label + ' 2X' : '2X'; } game.cash += n; ui.cash(game.cash, n, label); }
const streetCb = {
  cash(n) { getCash(n); game.xp += XP.cash; audio.cash(game.cashN); },
  x2() { game.x2T = Math.min(40, Math.max(0, game.x2T) + 20); audio.levelUp(); ui.pop('2X GUAP', 0, 't3'); cam.punch(.2); game.xp += XP.cash * 10; },
  bag(n) { getCash(n, 'CASH BAG'); game.bags++; game.xp += XP.bag; audio.bag(); ui.pop('CASH BAG', 0, 't3'); cam.punch(.25); },
  jobStart(J) { audio.job(true); ui.pop('HUSTLE JOB', 0, 'c'); ui.toast('Hustle job', `Deliver the package ${(J.dist / 1609.34).toFixed(1)} miles ahead`, 0, `${Math.round(J.time)} seconds, don't get hit`); },
  jobDone(ok, pay, J) { if (ok) { getCash(pay, 'DELIVERED'); game.jobs++; game.xp += XP.job; audio.job(true); audio.cashed(); ui.pop(J.clean ? 'CLEAN DELIVERY' : 'DELIVERED', 0, 't3'); } else { audio.job(false); ui.pop('JOB FAILED', 0, 'bad'); } },
  takeoverAhead() { ui.pop('TAKEOVER AHEAD', 0, 'c'); audio.crowd(.4); },
  takeoverIn() { audio.crowd(1); ui.pop('DO DONUTS', 0, 's'); },
  donut(n) { game.donuts++; award(n > 1 ? `DONUT x${n}` : 'DONUT', 600, 2, 't2'); game.xp += XP.donut; audio.crowd(.7); },
  takeoverEnd(pay, Z) { if (Z.hype < 3 && !Z.donuts) return; game.takeovers++; getCash(pay, 'TAKEOVER'); game.xp += XP.takeover; audio.crowd(1.2); ui.pop(Z.hype > 70 ? 'CROWD WENT CRAZY' : 'TAKEOVER', 0, 't3'); },
  vipAhead(c) { ui.pop(c.vip === 'armored' ? 'ARMORED TRUCK AHEAD' : 'VIP AHEAD', 0, 'c'); audio.vip(); },
};
/** Climbing a ramp truck: the car rides up the ramp surface nose-first, then takes off from the top. */
function rampTick() {
  const P = player, Rm = P.onRamp; if (!Rm) return; const c = Rm.c, rl = c.ramp.len, rh = c.ramp.h, u = P.s - (c.s - c.L / 2) + P.L * .1;
  if (!c.g.visible || c.loose || Math.abs(P.x - c.x) > c.W / 2 + .15 || P.v - c.v < 1.5) { const y = P.rampY; P.onRamp = null; P.rampY = 0; if (y > .15) P.launch(0, y, P.rampPitch); P.rampPitch = 0; return; } // slid off the side or stalled
  if (u >= rl) { const vy = clamp(4 + (P.v - c.v) * .32, 6, 12.5); P.onRamp = null; P.launch(vy, rh + .05, P.rampPitch); P.rampY = P.rampPitch = 0; cam.airSide = P.x > 0 ? -1 : 1; audio.launch(); cam.punch(.35); ui.pop('LAUNCH', 0, 'c'); return; }
  P.rampY = clamp(u / rl, 0, 1) * rh; P.rampPitch = -Math.atan2(rh, rl) * clamp((u + P.L * .55) / (P.L * .9), 0, 1); P.vx *= .9; // nose lifts as the front wheels climb
}
function landing() {
  const P = player, L = P.landed; if (!L) return; P.landed = null; game.jumps++; game.bestAir = Math.max(game.bestAir, L.t); game.xp += XP.jump;
  award(L.t > 1.6 ? 'HUGE AIR' : 'BIG AIR', Math.round(L.t * 900 + L.top * 250), 3, 't3'); if (L.clean) { award('CLEAN LANDING', 500, 2, 't2'); game.xp += XP.landing; } else { P.wobble = .9; ui.pop('SKETCHY LANDING', 0, 'bad'); }
  audio.land(clamp(L.hard / 10, .3, 1)); cam.punch(clamp(L.hard / 14, .2, .8)); fx.sparks(P.x, .2, 0, 18, 0, -3);
}
function progressChecks(dt) {
  if ((game.chk += dt) < .25) return; game.chk = 0;
  const live = levelOf(save.xp + game.xp + game.dist / 1609.34 * XP.mile).L; if (live > game.liveL) { game.liveL = live; ui.toast('Level up', `Level ${live}`, 0, 'rewards after the run'); audio.levelUp(); }
  for (const m of save.missions.active) if (!game.missDone.has(m) && missionVal(m, game) >= m.goal) { game.missDone.add(m); ui.toast('Mission complete', missionText(m), m.reward, 'collect after the run'); audio.score(3, 8); }
  for (const [kind, m] of perList()) if (!m.done && !game.perDone.has(m) && perVal(m, game) >= m.goal) { game.perDone.add(m); ui.toast(kind === 'd' ? 'Daily complete' : 'Weekly complete', perText(m), m.reward, 'collect after the run'); audio.score(3, 8); }
  const hits = checkMilestones(game); for (const h of hits) game.msHits.push(h); milestoneToasts(hits);
  const lvl = Math.min(9, 1 + Math.floor(game.time / 40)); if (lvl > game.level) { game.level = lvl; ui.pop('TRAFFIC LEVEL ' + lvl, 0, 's'); }
}
function drivingFx(dt) {
  const P = player, m = P.model.info, abs = P.s;
  for (const [i, a, sd] of [[0, m.axF, -1], [1, m.axF, 1], [2, m.axR, -1], [3, m.axR, 1]]) { const rear = i > 1, on = P.skid > .28 && (rear || P.brk > .7); if (on) { const x = P.x + sd * m.track + Math.sin(P.yaw) * a, S = abs + a; fx.mark(i, x, S, .11, clamp(P.skid * .8)); if (Math.random() < P.skid * dt * 55) fx.tyre(x, -a, P.skid, 6); } else fx.lift(i); }
  if (P.v > 22 && Math.random() < dt * P.v * .35) fx.smoke.emit(P.x + R(-.8, .8), .12, P.L / 2 + .1, R(-.6, .6), R(.3, 1.1), R(2, 6), R(.25, .5), .25, 1.3, [.3, .25, .2], .055); // road spray
  if (street?.zone?.in && !street.zone.done && (P.skid > .35 || Math.abs(P.spinV) > 1)) { // takeover smoke show: thick clouds off the rear tyres
    const ph = -(P.yaw + P.spinA), cs = Math.cos(ph), sn = Math.sin(ph), pv = P.pivot || { x: 0, z: 0 }, k = clamp(Math.abs(P.spinV) / 4 + P.skid * .6, 0, 1.4);
    for (const sd of [-1, 1]) { const lx = sd * m.track, lz = -m.axR, x = P.x + pv.x + lx * cs + lz * sn, z = pv.z - lx * sn + lz * cs; for (let n = 0; n < 3; n++) if (Math.random() < dt * 70 * k) fx.smoke.emit(x + R(-.3, .3), .25, z + R(-.3, .3), R(-1.2, 1.2) + P.spinV * sd * .3, R(.5, 1.6), R(-1, 1.5), R(1.6, 2.8), .8, R(4, 6.5), [.82, .8, .78], .2, { drag: .7 }); }
  }
  if (P.health < 55 && Math.random() < dt * 26) fx.engineSmoke(P.x, 1, -P.L * .36, 1 - P.health / 55); P.flamed = Math.max(0, (P.flamed || 0) - dt); const tr = P.look?.trail || 'stock'; if (P.boosting && tr === 'streaks') for (const s of [1, -1]) if (Math.random() < dt * 100) fx.streak(P.x + s * P.W * .38, .78, P.L / 2); if (P.boosting || P.flamed > 0) for (const [x] of P.car.shape.exhaust || []) for (const s of [1, -1]) if (Math.random() < dt * 60) { if (P.boosting) fx.trail(tr, P.x + s * x, .28, P.L / 2 + .12, game.time); else fx.flame(P.x + s * x, .28, P.L / 2 + .12); }
}

// ------------------------------------------------------------------ boot
function zeroToSixty(car, phys) { const dummy = Object.create(Player.prototype); Object.assign(dummy, { car, phys: phys || { ...car.phys, nos: 1 }, model: null, fx: { sparks() {} } }); dummy.gearTop = Array.from({ length: car.gears }, (_, i) => dummy.phys.top / MPH * Math.pow((i + 1) / car.gears, .86) * (i === car.gears - 1 ? 1.22 : 1.02)); dummy.reset(); let t = 0; while (dummy.v * MPH < 60 && t < 20) { dummy.step(STEP, { thr: 1, brk: 0, steer: 0, hb: 0, boost: 0 }); t += STEP; } return t; }
function thumbnails(mats) { // studio shot of every car for the menus
  const W = 400, H = 200, rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.UnsignedByteType }), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(16.5, W / H, .1, 50), out = {}; s.environment = r.scene.environment; s.environmentIntensity = 1.6; s.environmentRotation.x = .35;
  const a = new THREE.DirectionalLight(0xffd2a0, 3.2); a.position.set(5, 6, -5); const b = new THREE.DirectionalLight(0x6fb4ff, 1.6); b.position.set(-6, 3, 4); s.add(a, b, new THREE.HemisphereLight(0xffc890, 0x20140c, 1.1)); const w0 = bend.value.w; bend.value.w = 0; const px = new Uint8Array(W * H * 4), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H);
  for (const car of CARS) { const m = buildCar(car.shape, mats, car.colors[0]); s.add(m.root); const d = 1 + (car.shape.L - 4.6) * .12; c.position.set(7.6 * d, 2.5 * d, -9.4 * d); c.lookAt(0, .62, 0); r.gl.setRenderTarget(rt); r.gl.setClearColor(0, 0); r.gl.clear(); r.gl.render(s, c); r.gl.readRenderTargetPixels(rt, 0, 0, W, H, px); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H - 1 - y) * W + x) * 4, o = (y * W + x) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = 255 * Math.pow(px[i + k] / 255, 1 / 2.2); im.data[o + 3] = px[i + 3]; } g.putImageData(im, 0, 0); out[car.id] = cv.toDataURL(); s.remove(m.root); m.root.traverse(q => q.geometry?.dispose()); }
  r.gl.setRenderTarget(null); rt.dispose(); bend.value.w = w0; return out;
}
async function boot() {
  const bar = $('loadbar'), txt = $('loadtext'), next = async (t, p) => { txt.textContent = t; bar.style.width = p * 100 + '%'; await new Promise(q => setTimeout(q, 0)); };
  fillMissions(); await playlist.load(); playlist.shuffle = save.settings.shuffle; audio.onTrack = (n, by) => { if (audio.station !== 'tapes' && audio.station !== 'off') ui.radioCard(audio.station, n, by); };
  audio.onStation = S => { save.settings.station = S.id; store(); if (S.id === 'tapes') { if (!playlist.tracks.length) ui.radioCard('tapes', 'No tapes yet. Add songs in Settings.'); else playlist.setOn(true); } else playlist.setOn(false); if (S.id === 'off') ui.radioCard('off', ''); ui.beatList?.(); };
  audio.onStart = () => { audio.setStation(save.settings.station || (playlist.tracks.length ? 'tapes' : 'wc'), true); };
  ui.init(); try { await Promise.race([Promise.all(['40px Anton', '600 40px "Barlow Condensed"', '40px "Sedgwick Ave Display"', '40px Monoton', '40px UnifrakturMaguntia', '40px "Permanent Marker"'].map(f => document.fonts.load(f))), new Promise(q => setTimeout(q, 8000))]); } catch { /* fall back to system fonts */ }
  r = new Renderer($('view')); r.gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); $('loadtext').textContent = 'Graphics reset, reloading...'; $('loading').classList.add('on'); setTimeout(() => location.reload(), 600); }); r.setQuality(save.settings.quality); r.scene.environment = nightEnvironment(r.gl);
  world = new World(r); let i = 0; for (const t of world.build()) await next(t, i++ / 30); const mats = makeCarMaterials(plateTexture(), { livery: liveryTexture(), sticker: stickerTexture() });
  fx = new Effects(r); traffic = new Traffic(r, mats, world.mats); for (const t of traffic.build()) await next(t, i++ / 30); player = new Player(r, mats, fx); pickups = new Pickups(r); street = new Street(r); ui.streetMarks = P => street.marks(P); studio = new Studio(r, () => player.model); ui.studioCtl = studio; cam = new CameraRig(r.camera);
  await next('Polishing ten cars', .94); ui.thumbs = thumbnails(mats); ui.atlas = { livery: mats.livery.map.image.toDataURL(), sticker: mats.sticker.map.image.toDataURL() }; for (const c of CARS) ui.perf[c.id] = zeroToSixty(c);
  ui.on = { go, car: (id, look) => showCar(id, look), zts: (c, p) => zeroToSixty(c, p), milestones: () => milestoneToasts(checkMilestones(null)), setting(k, v) { if (k === 'quality') { r.setQuality(v); cam.c = r.camera; } else if (k === 'shuffle') playlist.shuffle = v; else if (['master', 'music', 'sfx', 'musicOn'].includes(k)) { audio.set(k, v); if (k === 'musicOn') { playlist.setOn(v && audio.station === 'tapes'); audio.setMusicOn(v); } } }, rev: (c, ex) => { audio.engine(c, ex || lookOf(c).exhaust); const t0 = performance.now(), f = () => { const t = (performance.now() - t0) / 1000; if (t > 1.5 || game.mode !== 'garage') return audio.quiet(); const q = t < .55 ? smooth(0, .5, t) : 1 - smooth(.55, 1.4, t); audio.drive({ rpm: c.engine.idle + (c.redline * .92 - c.engine.idle) * q, redline: c.redline, load: q, v: 0, skid: 0 }); requestAnimationFrame(f); }; f(); }, bought: c => ui.on.rev(c) };
  Object.assign(audio.cfg, { master: save.settings.master, music: save.settings.music, musicOn: save.settings.musicOn, sfx: save.settings.sfx }); addEventListener('resize', () => { r.resize(); fx.resize(innerHeight * r.gl.getPixelRatio(), cam.c.fov); cam.c.fov += .02; }); addEventListener('pointerdown', () => audio.start(), { once: true }); addEventListener('keydown', () => audio.start(), { once: true });
  // warm up shaders for both scenes so the first run doesn't hitch
  await next('Compiling the night', .98); world.mode(true); showCar(save.selected); world.reset(0); traffic.reset(0); world.mode(false); world.update(0, 0, 0); fx.sparks(0, 1, 0, 3); fx.tyre(0, 0, 1, 1); fx.update(.01, 0, 0); for (const c of world.live.values()) c.g.visible = true; r.gl.compile(r.scene, r.camera);
  ensureGarage(); const vet = veteranXp(); toMenu(); ui.badge(); $('loading').classList.remove('on'); ui.menuExtras(); if (vet.length) ui.toast('Welcome back', `Your driving so far earned you level ${levelOf().L}`, 0, 'collect the rewards in Missions'); setTimeout(() => ui.dailyPopup?.(), 700);
  // optional Google sign-in; saves are only swapped while sitting in the menus
  audio.tapeEl = () => playlist.el;
  cloud.onChange = () => ui.acct(); cloud.canSwap = () => game.mode === 'menu';
  cloud.onLoad = () => { if (game.mode === 'menu') { showCar(save.selected); ui.show(ui.screen || 'menu', false); } ui.bank(); ui.badge(); }; ui.acct(); if (!window.__noCloud) cloud.init(); last = performance.now(); if (!window.__manual) requestAnimationFrame(frame);
  window.CUT = { street, studio, pickups, game, player, traffic, world, fx, r, cam, go, tick, held, save, ui, audio, wreck };
}
boot().then(() => { try { sessionStorage.removeItem('cu-retry'); } catch { /* storage blocked */ } }).catch(e => { console.error(e); let tried = true; try { tried = !!sessionStorage.getItem('cu-retry'); if (!tried) sessionStorage.setItem('cu-retry', '1'); } catch { /* storage blocked */ }
  if (!tried && !window.__manual) { $('loadtext').textContent = 'Hit a snag loading. Trying again...'; setTimeout(() => location.reload(), 900); } else $('loadtext').textContent = 'The game could not start: ' + e.message + '. Try refreshing. It needs a browser with WebGL 2 turned on.'; });
