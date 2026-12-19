// Long-term progression added in v1.5: player XP and levels, car mastery, garage income,
// daily login streaks and the rotating Item Shop. All state lives in the save, so it syncs with cloud saves.
import { save, store } from './save.js';
import { CARS, carById } from './cardata.js';
import { LIVERIES, STICKERS, TRAILS, RARITY, regular } from './cosmetics.js';
import { carValue, num } from './progress.js';

export const VERSION = '1.5.4';
const round = (v, s) => Math.round(v / s) * s;
const DAY = 864e5, HOUR = 36e5;
const ymd = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const allItems = () => [...LIVERIES.map(o => ['livery', o]), ...STICKERS.map(o => ['sticker', o]), ...TRAILS.map(o => ['trail', o])];
export const itemById = id => allItems().find(([, o]) => o.id === id);
/** Seeded random from a number, so everyone sees the same shop on the same day. */
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------------ XP and levels
/** XP for each thing you do in a run. */
export const XP = { mile: 20, near: [0, 4, 8, 15], drift: 1 / 120, jump: 35, landing: 25, cash: 1, bag: 30, vip: 50, job: 150, takeover: 100, donut: 20, mission: 100, daily: 250, weekly: 750, milestone: 150 };
export const MAX_LEVEL = 100;
/** XP needed to go from level L to L + 1. */
export const xpNeed = L => round(220 * Math.pow(L, 1.1), 10);
export function levelOf(xp = save.xp) { let L = 1, x = xp; while (L < MAX_LEVEL && x >= xpNeed(L)) { x -= xpNeed(L); L++; } return { L, into: x, need: L >= MAX_LEVEL ? 1 : xpNeed(L), max: L >= MAX_LEVEL }; }
export const LEVEL_CARS = { 15: 'whittier', 30: 'inglewood', 50: 'hills' };
const LEVEL_ITEMS = Object.fromEntries(allItems().filter(([, o]) => o.src === 'level').map(([k, o]) => [o.lv, [k, o]]));
/** What reaching level L gives you. */
export function levelReward(L) { return { guap: L * 2500 + (L % 10 === 0 ? L * 5000 : 0), item: LEVEL_ITEMS[L] || null, car: LEVEL_CARS[L] ? carById(LEVEL_CARS[L]) : null }; }
/** The next few levels that hand out something beyond Guap, for the menus. */
export const nextUnlocks = (from, n = 3) => { const out = []; for (let L = from + 1; L <= MAX_LEVEL && out.length < n; L++) { const r = levelReward(L); if (r.item || r.car) out.push({ L, ...r }); } return out; };
/** Add XP. Level-ups grant their items and cars at once; the Guap waits in Missions so it can be collected. Returns the levels reached. */
export function addXp(n, carId, driven = n) {
  n = Math.max(0, Math.round(n)); if (!n) return [];
  const before = levelOf().L; save.xp += n; if (carId) save.mastery[carId] = (save.mastery[carId] || 0) + Math.max(0, Math.round(driven));
  const after = levelOf().L, ups = [];
  for (let L = before + 1; L <= after; L++) {
    const r = levelReward(L); ups.push({ L, ...r });
    save.missions.ready.push({ text: `Level ${L} reward`, reward: r.guap, kind: 'level' });
    if (r.item && !save.items.includes(r.item[1].id)) save.items.push(r.item[1].id);
    if (r.car && !save.owned.includes(r.car.id)) { save.owned.push(r.car.id); save.garage[r.car.id] = Date.now(); }
  }
  return ups;
}

// ------------------------------------------------------------------ car mastery: XP earned in a car levels that car up
export const MASTERY = [1200, 4000, 10000, 22000, 45000];
export const MASTERY_PERKS = ['25,000 Guap', '+5% Guap in this car', 'Mastery gold paint', '+10% Guap in this car', '150,000 Guap and the Mastered badge'];
export function masteryOf(id) { const x = save.mastery[id] || 0; let lv = 0; while (lv < MASTERY.length && x >= MASTERY[lv]) lv++; const lo = lv ? MASTERY[lv - 1] : 0, hi = MASTERY[lv] ?? lo; return { lv, x, into: x - lo, need: hi - lo, max: lv >= MASTERY.length }; }
/** Guap multiplier from mastery perks II and IV. */
export const masteryBonus = id => { const lv = masteryOf(id).lv; return (lv >= 2 ? .05 : 0) + (lv >= 4 ? .1 : 0); };
/** Queue the Guap rewards for any mastery tiers just reached. Returns the tiers. */
export function settleMastery(id) {
  const lv = masteryOf(id).lv, got = save.masteryPaid[id] || 0, out = [];
  for (let t = got; t < lv; t++) { out.push(t + 1); const pay = t === 0 ? 25000 : t === 4 ? 150000 : 0; if (pay) save.missions.ready.push({ text: `${carById(id).short} mastery ${['I', 'II', 'III', 'IV', 'V'][t]}`, reward: pay, kind: 'mastery' }); }
  save.masteryPaid[id] = lv; return out;
}

// ------------------------------------------------------------------ garage income: every owned car earns Guap by the hour, up to a cap
const CAP_HOURS = { rare: 8, epic: 9, legendary: 10, mythic: 12 };
export function income(c) {
  const rate = Math.max(600, round(carValue(c) * .003, 50)), hours = c.ex ? CAP_HOURS[c.ex] : c.price >= 1e6 ? 7 : c.price >= 250000 ? 6 : 5;
  return { rate, hours, cap: rate * hours };
}
/** Start the clock on any owned car that doesn't have one yet. */
export function ensureGarage(now = Date.now()) { let ch = false; for (const id of save.owned) if (typeof save.garage[id] !== 'number' || !isFinite(save.garage[id])) { save.garage[id] = now; ch = true; } if (ch) store(); }
/** Guap waiting in one car's garage spot right now. */
export function pending(id, now = Date.now()) { const c = carById(id); if (!c || !save.owned.includes(id)) return 0; const { rate, cap } = income(c), t = save.garage[id] ?? now; return Math.floor(Math.min(cap, Math.max(0, now - Math.min(t, now)) / HOUR * rate)); }
export const pendingAll = (now = Date.now()) => save.owned.reduce((a, id) => a + pending(id, now), 0);
export const fullIn = (id, now = Date.now()) => { const c = carById(id), { rate, cap } = income(c), p = pending(id, now); return p >= cap ? 0 : (cap - p) / rate * HOUR; };
/** Collect from one car, or every car when id is omitted. Returns the Guap collected. */
export function collectIncome(id, now = Date.now()) {
  let total = 0; for (const k of id ? [id] : save.owned) { const p = pending(k, now); if (p <= 0) continue; total += p; save.garage[k] = now; }
  if (total) { save.points += total; save.earned += total; save.incomeTotal += total; store(); } return total;
}

// ------------------------------------------------------------------ daily login streak
export const DAILY = [{ guap: 10000 }, { guap: 20000 }, { item: 'common', guap: 5000 }, { guap: 40000 }, { item: 'rare', guap: 10000 }, { guap: 75000 }, { item: 'epic', guap: 150000 }];
export function dailyState(now = new Date()) {
  const d = save.daily, today = ymd(now), yest = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  if (d.last === today) return { can: false, day: d.streak, today };
  return { can: true, day: d.last === yest ? d.streak % 7 + 1 : 1, today };
}
/** Claim today's reward. Item days give a random unowned item of that rarity (Guap instead if you own them all). */
export function claimDaily(now = new Date()) {
  const st = dailyState(now); if (!st.can) return null; const R = DAILY[st.day - 1], out = { day: st.day, guap: R.guap || 0, item: null };
  if (R.item) { const pool = allItems().filter(([, o]) => regular(o) && o.rarity === R.item && !save.items.includes(o.id)); if (pool.length) { out.item = pool[Math.floor(Math.random() * pool.length)]; save.items.push(out.item[1].id); } else out.guap += RARITY[R.item].refund; }
  save.points += out.guap; save.earned += out.guap; save.daily = { last: st.today, streak: st.day, total: (save.daily.total || 0) + 1 }; store(); return out;
}

// ------------------------------------------------------------------ Item Shop: the only place to buy cosmetics. Rotates at local midnight, the same for everyone.
// Featured: two big items, at least one limited (can't get it anywhere else). Daily: six regulars, two of them on sale.
export const SHOP_PRICE = { common: 45000, rare: 120000, epic: 300000, legendary: 750000, mythic: 1800000 };
export function itemShop(now = new Date()) {
  const day = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate(), r = seeded(day * 7919 + 17), pick = (L, n) => { const a = [...L], out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(r() * a.length), 1)[0]); return out; };
  const lim = pick(allItems().filter(([, o]) => o.src === 'shop'), 1).map(([kind, o]) => ({ kind, o, limited: true, price: SHOP_PRICE[o.rarity] }));
  const feat2 = pick(allItems().filter(([, o]) => regular(o) && o.rarity === 'epic'), 1).map(([kind, o]) => ({ kind, o, limited: false, price: RARITY[o.rarity].price }));
  const taken = new Set([...lim, ...feat2].map(d => d.o.id));
  const daily = pick(allItems().filter(([, o]) => regular(o) && RARITY[o.rarity].price && !taken.has(o.id) && o.rarity !== 'epic'), 6).map(([kind, o]) => ({ kind, o, limited: false, price: RARITY[o.rarity].price }));
  const off = [30, 40]; pick(daily, 2).forEach((d, k) => { d.was = d.price; d.off = off[k]; d.price = round(d.price * (100 - d.off) / 100, 500); });
  const ends = new Date(now); ends.setHours(24, 0, 0, 0); return { day, featured: [...lim, ...feat2], daily, items: [...lim, ...feat2, ...daily], ends };
}
export function buyShopItem(it) { if (save.items.includes(it.o.id)) return 'no'; if (save.points < it.price) return 'poor'; save.points -= it.price; save.items.push(it.o.id); store(); return 'ok'; }
/** Where a cosmetic you don't own can be found. */
export const sourceNote = o => o.src === 'level' ? `Level ${o.lv} reward` : o.src === 'shop' ? 'Item Shop exclusive' : 'Crates only';

export const fmtTime = ms => { const m = Math.max(0, Math.ceil(ms / 6e4)), h = Math.floor(m / 60); return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : h ? `${h}h ${m % 60}m` : `${m}m`; };
export { num };
import { setMasteryFn } from './progress.js';
setMasteryFn(id => masteryOf(id).lv);
/** One-time XP for players who were driving before levels existed: credit past runs, up to level 8. */
export function veteranXp() {
  if (save.xpMigrated) return []; save.xpMigrated = true; if (!save.games) { store(); return []; }
  let cap = 0; for (let L = 1; L < 8; L++) cap += xpNeed(L);
  const credit = Math.min(cap, Math.round(save.distance / 1609.34 * XP.mile + save.nearMisses * 5 + save.missions.done * XP.mission + save.driftTotal * XP.drift));
  const ups = addXp(credit); store(); return ups;
}
