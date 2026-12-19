// Guap economy: missions, milestones, performance upgrades and style parts.
import { save, store } from './save.js';
import { CARS } from './cardata.js';
import { RARITY, RARITIES, LIVERIES, STICKERS, TRAILS, cellUV } from './cosmetics.js';

const R = (a, b) => a + Math.random() * (b - a), round = (n, s) => Math.round(n / s) * s;
export const num = n => Math.round(n).toLocaleString('en-US');
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

// ------------------------------------------------------------------ performance upgrades (3 levels each, per car)
export const UPGRADES = [
  { k: 'engine', name: 'Engine', what: 'Acceleration', step: '+9% per level', apply: (p, l) => { p.accel *= 1 + .09 * l; } },
  { k: 'turbo', name: 'Turbo and tune', what: 'Top speed', step: '+6 mph per level', apply: (p, l) => { p.top += 6 * l; } },
  { k: 'brakes', name: 'Brakes', what: 'Stopping power', step: '+12% per level', apply: (p, l) => { p.brake *= 1 + .12 * l; } },
  { k: 'tires', name: 'Tires', what: 'Grip', step: '+9% per level', apply: (p, l) => { p.grip *= 1 + .09 * l; p.lat *= 1 + .06 * l; } },
  { k: 'suspension', name: 'Suspension', what: 'Turn-in and body roll', step: '+8% per level', apply: (p, l) => { p.turn *= 1 + .08 * l; p.roll *= 1 - .15 * l; } },
  { k: 'nitrous', name: 'Nitrous', what: 'Boost power and tank size', step: '+30% tank per level', apply: (p, l) => { p.boost *= 1 + .1 * l; p.nos = 1 + .3 * l; } },
  { k: 'hustle', name: 'Side hustle', what: 'Guap from every run', step: '+10% per level', apply: () => {} },
];
export const MAX_LEVEL = 3;
export const level = (id, k) => save.upgrades[id]?.[k] ?? 0;
const RVAL = { rare: 1500000, epic: 3000000, legendary: 5000000, mythic: 8000000 };
export const carValue = car => car.ex ? RVAL[car.ex] : car.price;
export const upgradeCost = (car, l) => round((12000 + carValue(car) * .06) * [1, 2, 3.5][l], 500);
export const hustle = car => 1 + .1 * level(car.id, 'hustle');
export function effPhys(car, extra) {
  const p = { ...car.phys, nos: 1 };
  for (const u of UPGRADES) { const l = extra?.k === u.k ? extra.l : level(car.id, u.k); if (l) u.apply(p, l); }
  return p;
}
export function buyUpgrade(car, k) {
  const l = level(car.id, k); if (l >= MAX_LEVEL) return 'max'; const c = upgradeCost(car, l); if (save.points < c) return 'poor';
  save.points -= c; (save.upgrades[car.id] ??= {})[k] = l + 1; save.upgradesBought++; store(); return 'ok';
}

// ------------------------------------------------------------------ style parts
const P = (id, name, color, finish) => ({ id, name, color, finish, price: 25000 });
/** Exhaust swaps change the engine note; mod() adjusts the synth, pops scales backfires and flames. */
export const EXHAUSTS = [
  { id: 'stock', name: 'Stock', price: 0, pops: 1, mod: () => ({}) },
  { id: 'straight', name: 'Straight pipe', price: 35000, pops: 1.6, mod: e => ({ tone: e.tone * 1.6, gain: e.gain * 1.25, uneven: e.uneven + .12 }) },
  { id: 'muscle', name: 'Muscle rumble', price: 60000, pops: 1.3, mod: e => ({ f1: e.f1 * .82, uneven: Math.min(.8, e.uneven + .25), gain: e.gain * 1.2, dec: e.dec * .8 }) },
  { id: 'turbo', name: 'Turbo flutter', price: 90000, pops: .8, flutter: true, mod: e => ({ turbo: (e.turbo || 0) + 1.3 }) },
  { id: 'rotary', name: 'Rotary brap', price: 120000, pops: 2, mod: e => ({ uneven: 0, f2: e.f2 * 1.45, tone: e.tone * 1.8, dec: e.dec * 1.3 }) },
  { id: 'crackle', name: 'Pop and bang tune', price: 150000, pops: 3.5, mod: e => ({ tone: e.tone * 1.3, gain: e.gain * 1.1 }) },
];
let masteryLv = () => 0; export const setMasteryFn = f => { masteryLv = f; };
export const STYLE = {
  paint: { name: 'Paint', opts: [P('candy-red', 'Candy red', 0x8c0610, 'candy'), P('sodium', 'Sodium orange', 0xd0541a, 'candy'), P('electric', 'Electric blue', 0x0c46c8, 'candy'), P('purple', 'Midnight purple', 0x2a0d3e, 'pearl'), P('pearl', 'Pearl white', 0xe8e5de, 'pearl'), P('matte', 'Matte black', 0x0e0e10, 'matte'), P('olive', 'Satin olive', 0x48503a, 'matte'), P('freeway', 'Freeway grey', 0x76797b, 'matte'), P('chrome', 'Chrome', 0xc8ccd2, 'chrome'), P('gold', 'Gold chrome', 0xb4842a, 'chrome'), { ...P('mgold', 'Mastery gold', 0xd9a63a, 'candy'), price: 0, mastery: 3 }] },
  rim: { name: 'Wheels', opts: [{ id: 'stock', name: 'Stock', price: 0 }, { id: 'black', name: 'Gloss black', color: 0x141416, price: 150000 }, { id: 'chrome', name: 'Chrome', color: 0xeceef0, price: 15000 }, { id: 'gold', name: 'Gold', color: 0xb8913a, price: 15000 }, { id: 'bronze', name: 'Bronze', color: 0x7a5130, price: 15000 }, { id: 'white', name: 'White', color: 0xdedcd6, price: 15000 }] },
  glow: { name: 'Underglow', kit: 40000, opts: [{ id: 'off', name: 'Off', price: 0 }, { id: 'orange', name: 'Orange', color: 0xff7a1c }, { id: 'red', name: 'Red', color: 0xff1c24 }, { id: 'blue', name: 'Blue', color: 0x2f9cff }, { id: 'green', name: 'Green', color: 0x2fff86 }, { id: 'purple', name: 'Purple', color: 0xa64dff }, { id: 'white', name: 'White', color: 0xe8f0ff }] },
  drop: { name: 'Stance', opts: [{ id: 'stock', name: 'Stock', drop: 0, price: 0 }, { id: 'low', name: 'Lowered', drop: .035, price: 20000 }, { id: 'slammed', name: 'Slammed', drop: .065, price: 40000 }] },
  exhaust: { name: 'Exhaust', opts: EXHAUSTS },
  camber: { name: 'Camber', opts: [{ id: 'stock', name: 'Stock', deg: 0, price: 0 }, { id: 'mild', name: 'Mild', deg: 3, price: 15000 }, { id: 'aggressive', name: 'Aggressive', deg: 7, price: 30000 }, { id: 'extreme', name: 'Extreme', deg: 12, price: 50000 }] },
  livery: { name: 'Livery', global: 1, opts: [{ id: 'none', name: 'None', price: 0 }, ...LIVERIES] },
  sticker: { name: 'Sticker', global: 1, opts: [{ id: 'none', name: 'None', price: 0 }, ...STICKERS] },
  trail: { name: 'Boost trail', global: 1, opts: [{ id: 'stock', name: 'Blue flame', price: 0 }, ...TRAILS] },
};
/** Shop price of a global cosmetic; 0 means crate only. */
export const shopPrice = o => (o.rarity && !o.src ? RARITY[o.rarity].price : 0);
const st = id => (save.style[id] ??= { own: [] });
export const optPrice = (slot, o) => o?.mastery ? 0 : slot === 'glow' ? (o.id === 'off' ? 0 : STYLE.glow.kit) : STYLE[slot]?.global ? (o.rarity ? shopPrice(o) : 0) : o.price ?? 0;
export const crateOnly = (slot, o) => !!(STYLE[slot]?.global && o.rarity && !shopPrice(o));
export function owns(id, slot, o) { if (slot === 'paint' && typeof o === 'number') return true; if (o?.mastery) return masteryLv(id) >= o.mastery; if (STYLE[slot]?.global) return !o.rarity || save.items.includes(o.id); const s = st(id); return optPrice(slot, o) === 0 || s.own.includes(slot === 'glow' ? 'glow' : slot + ':' + o.id); }
export const current = (car, slot) => { const s = save.style[car.id] || {}; return slot === 'paint' ? (s.paint ?? save.paint[car.id] ?? car.colors[0]) : (s[slot] ?? STYLE[slot].opts[0].id); };
export function setStyle(car, slot, val) { st(car.id)[slot] = val; store(); }
/** Today's deals: four buyable cosmetics at 30 to 60% off, the same for everyone on the same day. Resets at local midnight. */
export function dailyDeals(now = new Date()) {
  const day = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate(); let a = day * 2654435761 >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pool = [...LIVERIES.map(o => ['livery', o]), ...STICKERS.map(o => ['sticker', o]), ...TRAILS.map(o => ['trail', o])].filter(([, o]) => shopPrice(o));
  const out = [], off = [30, 40, 50, 60]; while (out.length < 4) { const [kind, o] = pool[Math.floor(r() * pool.length)]; if (!out.some(d => d.o.id === o.id)) out.push({ kind, o, off: off[out.length] }); }
  out.sort(() => r() - .5); for (const d of out) d.price = round(shopPrice(d.o) * (100 - d.off) / 100, 100);
  const next = new Date(now); next.setHours(24, 0, 0, 0); return { day, deals: out, ends: next };
}
export function buyDeal(d) { if (save.items.includes(d.o.id)) return 'no'; if (save.points < d.price) return 'poor'; save.points -= d.price; save.items.push(d.o.id); store(); return 'ok'; }
export function buyItem(o) { const p = shopPrice(o); if (!p || save.items.includes(o.id)) return 'no'; if (save.points < p) return 'poor'; save.points -= p; save.items.push(o.id); store(); return 'ok'; }
export function buyStyle(car, slot, o) { if (STYLE[slot].global) { const r = buyItem(o); if (r === 'ok') setStyle(car, slot, o.id); return r; } const p = optPrice(slot, o); if (save.points < p) return 'poor'; save.points -= p; st(car.id).own.push(slot === 'glow' ? 'glow' : slot + ':' + o.id); st(car.id)[slot] = o.id; store(); return 'ok'; }
/** Everything the 3D model needs to dress a car. preview = {slot, val} shows an unbought part. */
export function lookOf(car, preview) {
  const g = slot => (preview?.slot === slot ? preview.val : current(car, slot)), p = g('paint'), prem = STYLE.paint.opts.find(o => o.id === p);
  return { color: prem ? prem.color : +p, finish: prem ? prem.finish : 'gloss', rim: STYLE.rim.opts.find(o => o.id === g('rim'))?.color, glow: STYLE.glow.opts.find(o => o.id === g('glow'))?.color ?? null, drop: STYLE.drop.opts.find(o => o.id === g('drop'))?.drop ?? 0, camber: (STYLE.camber.opts.find(o => o.id === g('camber'))?.deg ?? 0) * Math.PI / 180,
    exhaust: EXHAUSTS.find(o => o.id === g('exhaust')) || EXHAUSTS[0],
    livery: (o => o ? cellUV('livery', o.i) : null)(LIVERIES.find(o => o.id === g('livery'))), sticker: (o => o ? cellUV('sticker', o.i) : null)(STICKERS.find(o => o.id === g('sticker'))), trail: g('trail') };
}

// ------------------------------------------------------------------ missions: three single-run goals at a time
const mi = n => (n < 1 ? n.toFixed(1) : num(n));
export const MISSIONS = {
  near: { text: n => `Get ${n} near misses in one run`, goals: [6, 12, 20, 32], val: g => g.near },
  combo: { text: n => `Reach a x${n} combo`, goals: [3, 4, 6, 8], val: g => g.maxMult },
  dist: { text: n => `Drive ${n} miles in one run`, goals: [1, 2, 3.5, 6], val: g => g.dist / 1609.34, fmt: v => v.toFixed(1) },
  drift: { text: n => `Score ${num(n)} drift points in one run`, goals: [400, 1200, 3000, 7000], val: g => g.driftPts },
  speed: { text: n => `Hit ${n} mph`, goals: [115, 135, 150, 165], val: g => g.top },
  score: { text: n => `Score ${num(n)} in one run`, goals: [2000, 5000, 10000, 20000], val: g => g.score },
  time: { text: n => `Survive ${n} minute${n > 1 ? 's' : ''}`, goals: [1, 2, 4, 7], val: g => g.time / 60, fmt: v => v.toFixed(1) },
  insane: { text: n => `Pull off ${n} INSANE pass${n > 1 ? 'es' : ''}`, goals: [1, 3, 6, 10], val: g => g.insane },
  clean: { text: n => `Drive ${n} minute${n > 1 ? 's' : ''} without a scratch`, goals: [.5, 1, 2, 3], val: g => g.cleanBest / 60, fmt: v => v.toFixed(1) },
  boost: { text: n => `Boost for ${n} seconds in one run`, goals: [8, 20, 40, 60], val: g => g.boostT, fmt: v => v.toFixed(0) },
};
export const REWARD = [1500, 3000, 6000, 10000];
export const missionText = m => MISSIONS[m.k].text(m.goal);
export const missionVal = (m, g) => MISSIONS[m.k].val(g);
export const fmtVal = (m, v) => (MISSIONS[m.k].fmt || mi)(Math.min(v, m.goal));
function newMission(skip) {
  const used = new Set([...save.missions.active.map(m => m.k), ...skip]), pool = Object.keys(MISSIONS).filter(k => !used.has(k));
  const k = pool[Math.floor(Math.random() * pool.length)], tier = Math.max(0, Math.min(3, Math.floor(save.missions.done / 4) + (Math.random() < .35 ? 1 : 0) - (Math.random() < .2 ? 1 : 0)));
  return { k, goal: MISSIONS[k].goals[tier], reward: REWARD[tier], tier };
}
export function fillMissions() { const a = save.missions.active; while (a.length < 3) a.push(newMission([])); store(); }
export const swapCost = m => round(m.reward * .25, 50);
export function swapMission(i) { const a = save.missions.active, m = a[i], c = swapCost(m); if (save.points < c) return 'poor'; save.points -= c; a[i] = newMission([m.k]); store(); return 'ok'; }
/** End of run: pay out and replace finished missions. Returns the finished ones. */
export function settleMissions(g) {
  const a = save.missions.active, done = [];
  a.forEach((m, i) => { if (missionVal(m, g) >= m.goal) { done.push(m); a[i] = null; } });
  for (const m of done) { save.missions.ready.push({ text: missionText(m), reward: m.reward }); save.missions.done++; }
  save.missions.active = a.filter(Boolean); fillMissions(); return done;
}

// ------------------------------------------------------------------ daily and weekly missions: progress adds up across every run in the period
const PER = {
  near: { text: n => `Get ${num(n)} near misses`, val: g => g.near, d: [40, 70, 110], w: [300, 500, 800] },
  miles: { text: n => `Drive ${n} miles`, val: g => g.dist / 1609.34, fmt: v => v.toFixed(1), d: [5, 8, 12], w: [30, 50, 80] },
  drift: { text: n => `Score ${num(n)} drift points`, val: g => g.driftPts, d: [3000, 6000, 12000], w: [25000, 50000, 90000] },
  score: { text: n => `Score ${num(n)} points in total`, val: g => g.score, d: [20000, 40000, 70000], w: [150000, 300000, 500000] },
  runs: { text: n => `Finish ${n} run${n > 1 ? "s" : ""}`, val: g => g.banked ? 1 : 0, d: [4, 6, 10], w: [25, 40, 60] },
  insane: { text: n => `Pull off ${n} INSANE passes`, val: g => g.insane, d: [5, 10, 16], w: [30, 60, 100] },
  boost: { text: n => `Boost for ${num(n)} seconds`, val: g => g.boostT, fmt: v => num(v), d: [90, 150, 240], w: [600, 1000, 1600] },
  combo: { text: n => `Reach a x${n} combo`, best: true, val: g => g.maxMult, d: [5, 6, 8], w: [8, 10, 12] },
  run: { text: n => `Score ${num(n)} in a single run`, best: true, val: g => g.score, d: [8000, 15000, 25000], w: [30000, 50000, 80000] },
  speed: { text: n => `Hit ${n} mph`, best: true, val: g => g.top, d: [140, 150, 160], w: [165, 172, 180] },
};
export const PER_PAY = { d: [25000, 45000, 75000], w: [150000, 275000, 450000] };
const ymd = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const weekStart = (now = new Date()) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
/** Milliseconds until the daily (local midnight) and weekly (Monday midnight) reset. */
export function resetIn(now = new Date()) { const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), wk = weekStart(now); wk.setDate(wk.getDate() + 7); return { d: day - now, w: wk - now }; }
function roll(kind) { const keys = Object.keys(PER).sort(() => Math.random() - .5).slice(0, 3); return keys.map((k, t) => ({ k, goal: PER[k][kind][t], reward: PER_PAY[kind][t], prog: 0, done: false })); }
/** Hands out fresh daily and weekly missions when the period has turned over. */
export function rollPeriodic(now = new Date()) {
  const P = save.periodic, day = ymd(now), wk = ymd(weekStart(now)); let ch = false;
  if (P.day !== day || P.daily.length !== 3) { P.day = day; P.daily = roll('d'); ch = true; }
  if (P.week !== wk || P.weekly.length !== 3) { P.week = wk; P.weekly = roll('w'); ch = true; }
  if (ch) store(); return P;
}
export const perText = m => PER[m.k].text(m.goal);
export const perFmt = (m, v) => (PER[m.k].fmt || (x => num(Math.floor(x))))(Math.min(v, m.goal));
/** Progress including the run in progress (g may be null). */
export const perVal = (m, g) => !g ? m.prog : PER[m.k].best ? Math.max(m.prog, PER[m.k].val(g)) : m.prog + PER[m.k].val(g);
export const perList = () => [...save.periodic.daily.map(m => ['d', m]), ...save.periodic.weekly.map(m => ['w', m])];
/** End of run: fold the run into the period's progress. Returns finished ones as {kind, m}. */
export function settlePeriodic(g) {
  rollPeriodic(); const out = [];
  for (const [kind, m] of perList()) { if (m.done) continue; m.prog = perVal(m, g); if (m.prog >= m.goal) { m.done = true; out.push({ kind, m }); save.missions.ready.push({ text: `${kind === 'd' ? 'Daily' : 'Weekly'}: ${perText(m)}`, reward: m.reward }); save.perDone[kind]++; } }
  return out;
}

// ------------------------------------------------------------------ milestones: lifetime goals that pay out automatically
const MS_PAY = [500, 1500, 3000, 6000, 10000, 20000, 40000, 80000, 160000, 320000, 600000];
export const MILESTONES = [
  { k: 'miles', name: 'Mileage', text: n => `Drive ${n} miles total`, tiers: [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500], val: (s, g) => (s.distance + (g?.dist || 0)) / 1609.34, fmt: v => v.toFixed(1) },
  { k: 'near', name: 'Close shaves', text: n => `Get ${num(n)} near misses`, tiers: [10, 50, 150, 400, 1000, 2500, 5000, 10000, 25000], val: (s, g) => s.nearMisses + (g?.near || 0) },
  { k: 'drift', name: 'Sideways', text: n => `Score ${num(n)} drift points`, tiers: [1000, 10000, 40000, 120000, 400000, 1e6, 2.5e6, 6e6], val: (s, g) => s.driftTotal + (g?.driftPts || 0) },
  { k: 'runs', name: 'Regular', text: n => `Start ${n} runs`, tiers: [5, 20, 50, 100, 250, 500, 1000], val: s => s.games },
  { k: 'speed', name: 'Terminal velocity', text: n => `Hit ${n} mph`, tiers: [100, 125, 150, 170, 190], val: (s, g) => Math.max(s.topSpeed, g?.top || 0) },
  { k: 'combo', name: 'Chain gang', text: n => `Reach a x${n} combo`, tiers: [3, 5, 7, 10, 12, 15], val: (s, g) => Math.max(s.highestCombo, g?.maxMult || 0) },
  { k: 'time', name: 'Night shift', text: n => `Drive for ${n} minutes in total`, tiers: [10, 30, 60, 180, 600, 1200, 2400], val: (s, g) => (s.timeDriven + (g?.time || 0)) / 60, fmt: v => v.toFixed(0) },
  { k: 'cars', name: 'Collector', text: n => `Own ${n} cars`, tiers: [2, 4, 6, 8, 10, 13, 16], val: s => s.owned.length },
  { k: 'wrench', name: 'Wrench', text: n => `Buy ${n} upgrade${n > 1 ? 's' : ''}`, tiers: [1, 5, 15, 30, 60, 100, 150], val: s => s.upgradesBought },
  { k: 'errands', name: 'Errand runner', text: n => `Finish ${n} mission${n > 1 ? 's' : ''}`, tiers: [1, 5, 15, 40, 100, 250, 500], val: s => s.missions.done },
  { k: 'best', name: 'High roller', text: n => `Score ${num(n)} in a single run`, tiers: [5000, 15000, 30000, 60000, 100000, 200000], val: (s, g) => Math.max(s.best, g?.score || 0) },
  { k: 'insane', name: 'Certified insane', text: n => `Pull off ${num(n)} INSANE passes`, tiers: [10, 50, 150, 400, 1000, 2500], val: (s, g) => s.insaneTotal + (g?.insane || 0) },
  { k: 'bankroll', name: 'Bankroll', text: n => `Earn ${num(n)} Guap in total`, tiers: [100000, 1e6, 5e6, 2e7, 5e7, 1e8], val: s => s.earned },
  { k: 'daily', name: 'Clocked in', text: n => `Finish ${n} daily mission${n > 1 ? 's' : ''}`, tiers: [3, 15, 45, 120, 300], val: s => s.perDone.d },
  { k: 'weekly', name: 'Week in, week out', text: n => `Finish ${n} weekly mission${n > 1 ? 's' : ''}`, tiers: [1, 6, 18, 45, 100], val: s => s.perDone.w },
  { k: 'slips', name: 'Pink slip addict', text: n => `Open ${n} Pink Slip${n > 1 ? 's' : ''}`, tiers: [1, 10, 25, 60, 150], val: s => Object.values(s.crates).reduce((a, b) => a + (+b || 0), 0) },
  { k: 'drip', name: 'Drip', text: n => `Own ${n} cosmetics`, tiers: [3, 10, 20, 32, 44], val: s => s.items.length },
  { k: 'club', name: 'Exclusive club', text: n => `Own ${n} exclusive car${n > 1 ? 's' : ''}`, tiers: [1, 2, 4, 6], val: s => s.owned.filter(id => CARS.find(c => c.id === id)?.ex).length },
  { k: 'air', name: 'Frequent flyer', text: n => `Launch off ${num(n)} ramp${n > 1 ? 's' : ''}`, tiers: [1, 10, 40, 120, 300, 750], val: (s, g) => s.jumps + (g?.jumps || 0) },
  { k: 'bagman', name: 'Bag man', text: n => `Grab ${num(n)} cash bag${n > 1 ? 's' : ''}`, tiers: [1, 10, 40, 100, 250], val: (s, g) => s.bags + (g?.bags || 0) },
  { k: 'courier', name: 'Courier', text: n => `Deliver ${num(n)} hustle job${n > 1 ? 's' : ''}`, tiers: [1, 5, 20, 60, 150], val: (s, g) => s.jobs + (g?.jobs || 0) },
  { k: 'donuts', name: 'Smoke show', text: n => `Spin ${num(n)} donut${n > 1 ? 's' : ''} at takeovers`, tiers: [1, 10, 50, 150, 400], val: (s, g) => s.donuts + (g?.donuts || 0) },
  { k: 'vipclub', name: 'VIP list', text: n => `Pass ${num(n)} VIP car${n > 1 ? 's' : ''}`, tiers: [1, 10, 40, 120, 300], val: (s, g) => s.vips + (g?.vips || 0) },
  { k: 'totaled', name: 'Totaled', text: n => `Wreck ${num(n)} times`, tiers: [10, 50, 150, 400, 1000], val: s => s.wrecks },
];
export const msPay = i => MS_PAY[Math.min(i, MS_PAY.length - 1)];
export const reached = (m, g) => { let t = 0; while (t < m.tiers.length && m.val(save, g) >= m.tiers[t]) t++; return t; };
/** Tiers newly reached since the last check, for the "ready to collect" toast. Nothing is paid here. */
export function checkMilestones(g) {
  const hits = [];
  for (const m of MILESTONES) { const seen = Math.max(save.msSeen[m.k] ?? 0, save.ms[m.k] || 0), t = reached(m, g); for (let i = seen; i < t; i++) hits.push({ m, tier: i, pay: msPay(i) }); if (t > seen) save.msSeen[m.k] = t; }
  if (hits.length) store(); return hits;
}
/** Everything waiting for the Collect button. */
export function readyList() {
  const out = save.missions.ready.map((r, i) => ({ kind: 'mission', i, text: r.text, pay: r.reward, label: r.kind === 'level' ? 'Level up' : r.kind === 'mastery' ? 'Car mastery' : /^(Daily|Weekly):/.test(r.text) ? 'Mission complete' : 'Mission complete' }));
  for (const m of MILESTONES) { const c = save.ms[m.k] || 0, t = reached(m); for (let i = c; i < t; i++) out.push({ kind: 'ms', k: m.k, tier: i, text: `${m.name} ${ROMAN[i]}`, pay: msPay(i) }); }
  return out;
}
export const readyCount = () => readyList().length;
export function collect(item) {
  if (item.kind === 'mission') { const r = save.missions.ready.splice(save.missions.ready.findIndex(x => x.text === item.text && x.reward === item.pay), 1)[0]; if (!r) return 0; }
  else { if ((save.ms[item.k] || 0) !== item.tier) return 0; save.ms[item.k] = item.tier + 1; }
  save.points += item.pay; save.earned += item.pay; store(); return item.pay;
}

// ------------------------------------------------------------------ Pink Slips: crates with odds shown up front
export const CRATES = [
  { id: 'corner', name: 'Corner Store Bag', price: 400000, blurb: 'Mostly stickers and vinyl. Every so often, a set of keys.', w: { common: 80, rare: 17.5, epic: 2.2, legendary: .27, mythic: .03 }, carBias: .5, color: '#3f7a4a' },
  { id: 'swap', name: 'Swap Meet Crate', price: 1500000, blurb: 'Better stuff from the back of the truck.', w: { common: 56, rare: 32, epic: 9.4, legendary: 2.2, mythic: .4 }, carBias: 1, color: '#2a6bd8' },
  { id: 'slip', name: 'Pink Slip', price: 5000000, blurb: 'Rare or better every time. A car is guaranteed within 15.', w: { common: 0, rare: 66, epic: 25, legendary: 7.5, mythic: 1.5 }, carBias: 1.6, pity: 15, color: '#ff4a9a' },
];
const pool = r => [...CARS.filter(c => c.ex === r && !c.level).map(c => ({ kind: 'car', item: c, w: 1 })), ...LIVERIES.filter(o => o.rarity === r && !o.src).map(o => ({ kind: 'livery', item: o, w: 1 })), ...STICKERS.filter(o => o.rarity === r && !o.src).map(o => ({ kind: 'sticker', item: o, w: 1 })), ...TRAILS.filter(o => o.rarity === r && !o.src).map(o => ({ kind: 'trail', item: o, w: 1 }))];
export const carOdds = c => { const W = Object.values(c.w).reduce((a, b) => a + b, 0); let p = 0; for (const r of RARITIES) { const P = pool(r); const cars = P.filter(x => x.kind === 'car').length; if (!P.length || !c.w[r]) continue; const tot = P.reduce((a, x) => a + (x.kind === 'car' ? c.carBias : 1), 0); p += c.w[r] / W * cars * c.carBias / tot; } return p; };
export function openCrate(id) {
  const c = CRATES.find(x => x.id === id); if (save.points < c.price) return null; save.points -= c.price; save.crates[id] = (save.crates[id] || 0) + 1;
  const forceCar = c.pity && (save.pity = (save.pity || 0) + 1) >= c.pity;
  let rar, pick;
  for (let tries = 0; tries < 50 && !pick; tries++) {
    let x = Math.random() * Object.values(c.w).reduce((a, b) => a + b, 0); rar = RARITIES.find(r => (x -= c.w[r]) < 0) || 'rare';
    let P = pool(rar); if (forceCar) P = P.filter(q => q.kind === 'car'); if (!P.length) continue;
    const tot = P.reduce((a, q) => a + (q.kind === 'car' ? c.carBias : 1), 0); let y = Math.random() * tot; pick = P.find(q => (y -= q.kind === 'car' ? c.carBias : 1) < 0) || P[0];
  }
  const res = { crate: c, rarity: rar, ...pick, dup: false, refund: 0 };
  if (pick.kind === 'car') { if (c.pity) save.pity = 0; if (save.owned.includes(pick.item.id)) res.dup = true; else save.owned.push(pick.item.id); }
  else if (save.items.includes(pick.item.id)) res.dup = true; else save.items.push(pick.item.id);
  if (res.dup) { res.refund = RARITY[rar].refund; save.points += res.refund; }
  store(); return res;
}
export const carsList = CARS;
