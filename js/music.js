// The player's own songs. Files stay in this browser (IndexedDB); nothing is uploaded.
import { audio } from './audio.js';

const DB = 'cutting-up-la-music', ST = 'tracks';
const open = () => new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function tx(mode, f) { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(ST, mode), q = f(t.objectStore(ST)); t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error); }); }
export const cleanName = n => n.replace(/\.[^.]+$/, '').replace(/^[0-9a-f]{8}-/i, '').replace(/_/g, ' ').replace(/\s*-?\s*\(?(official\s+(music\s+)?(video|audio)|dir\.?\s+.*)\)?/gi, '').replace(/\b(ain|don|can|won|isn|didn) t\b/gi, "$1't").replace(/\s+/g, ' ').trim();

export const playlist = {
  tracks: [], cur: null, el: null, shuffle: true, stored: true, onChange: null, onPlay: null, played: [],
  async load() { try { this.tracks = ((await tx('readonly', s => s.getAll())) || []).sort((a, b) => a.order - b.order); } catch { this.stored = false; } },
  async add(files) {
    let o = Date.now(), n = 0;
    for (const f of files) {
      if (!/^audio\//.test(f.type) && !/\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(f.name)) continue;
      const rec = { id: o + '-' + Math.random().toString(36).slice(2), name: cleanName(f.name), blob: f, order: o++ };
      this.tracks.push(rec); n++; try { await tx('readwrite', s => s.put(rec)); } catch { this.stored = false; }
    }
    this.onChange?.(); if (n) { if (audio.station !== 'tapes') audio.setStation('tapes'); if (!this.cur) this.next(); } return n;
  },
  async remove(id) {
    this.tracks = this.tracks.filter(t => t.id !== id); try { await tx('readwrite', s => s.delete(id)); } catch { /* still removed for this session */ }
    if (this.cur?.id === id) this.next(); this.onChange?.();
  },
  stop() { if (this.el) { this.el.pause(); URL.revokeObjectURL(this.el.src); this.el.onended = null; this.el = null; } this.cur = null; },
  next() {
    if (!audio.ctx) return; this.stop(); const T = this.tracks;
    if (!T.length) { if (audio.station === 'tapes') audio.setStation('wc'); this.onChange?.(); return; }
    let t; if (this.shuffle && T.length > 1) { const pool = T.filter(x => !this.played.includes(x.id)); t = (pool.length ? pool : T.filter(x => x.id !== this.last))[Math.floor(Math.random() * (pool.length || T.length - 1))]; if (!pool.length) this.played = []; }
    else { const i = T.findIndex(x => x.id === this.last); t = T[(i + 1) % T.length]; }
    this.played.push(t.id); this.last = t.id; this.cur = t;
    const el = this.el = new Audio(URL.createObjectURL(t.blob)); el.preservesPitch = true; el.playbackRate = audio.mRate || 1; el.onended = () => this.next(); el.onerror = () => setTimeout(() => this.next(), 300);
    audio.ctx.createMediaElementSource(el).connect(audio.trackIn);
    if (audio.cfg.musicOn && audio.station === 'tapes') { el.play().catch(() => {}); this.onPlay?.(t); } this.onChange?.();
  },
  setOn(on) { if (!this.el) { if (on && this.tracks.length) this.next(); return; } on ? this.el.play().catch(() => {}) : this.el.pause(); },
};
