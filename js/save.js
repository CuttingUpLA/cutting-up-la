// Persistent progress. Everything lives under one localStorage key; unknown or damaged saves fall back to defaults.
const KEY = 'cutting-up-la-v1';
let ok = true;
export const DEFAULT_KEYS = { accel: 'KeyW', brake: 'KeyS', left: 'KeyA', right: 'KeyD', handbrake: 'Space', boost: 'ShiftLeft', camera: 'KeyC', horn: 'KeyH', song: 'KeyN', hop: 'KeyQ', ability: 'KeyE', radio: 'KeyR' };
const defaults = () => ({
  owner: '', points: 0, owned: ['ls400'], selected: 'ls400', paint: {},
  best: 0, distance: 0, timeDriven: 0, driftTotal: 0, upgradesBought: 0, upgrades: {}, style: {}, ms: {}, missions: { active: [], done: 0, ready: [] }, msSeen: {}, items: [], crates: {}, pity: 0, nearMisses: 0, highestCombo: 0, games: 0, earned: 0, topSpeed: 0, wrecks: 0, insaneTotal: 0, xp: 0, xpMigrated: false, mastery: {}, masteryPaid: {}, garage: {}, incomeTotal: 0, daily: { last: '', streak: 0, total: 0 }, seenVersion: '', jumps: 0, bestJump: 0, bags: 0, cashTotal: 0, jobs: 0, vips: 0, donuts: 0, takeovers: 0, perDone: { d: 0, w: 0 }, periodic: { day: '', week: '', daily: [], weekly: [] },
  settings: { master: .8, music: .75, musicOn: true, shuffle: true, station: '', sfx: .85, quality: 'high', sensitivity: .5, shake: true, keys: { ...DEFAULT_KEYS } },
});
/** Fills a stored object out with defaults, so old or partial saves still load. */
export function normalize(s, keepSettings) {
  const d = defaults();
  if (s && typeof s === 'object') {
    for (const k of Object.keys(d)) if (k in s && typeof s[k] === typeof d[k]) d[k] = k === 'settings' ? { ...d.settings, ...s.settings, keys: { ...d.settings.keys, ...(s.settings?.keys || {}) } } : s[k];
    if (!Array.isArray(d.owned) || !d.owned.includes('ls400')) d.owned = ['ls400'];
    if (!d.owned.includes(d.selected)) d.selected = 'ls400';
    d.missions.ready ??= []; for (const k of Object.keys(d.ms)) d.msSeen[k] ??= d.ms[k];
    if (d.settings.music === .45) d.settings.music = .75; // old default was too quiet
  }
  if (keepSettings) d.settings = keepSettings;
  return d;
}
export const save = (() => { try { return normalize(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { ok = false; return defaults(); } })();
/** Swap in a whole save (from the cloud), keeping this device's settings. */
export function replaceSave(obj) { const keep = save.settings; for (const k of Object.keys(save)) delete save[k]; Object.assign(save, normalize(obj, keep)); store(); }
export const hooks = { onStore: null };
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); ok = true; } catch { ok = false; } hooks.onStore?.(); return ok; }
export function wipe() { replaceSave(null); }
export const canSave = () => ok;
