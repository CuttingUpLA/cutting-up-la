// Menus, HUD and on-screen notifications. Talks to the game only through the callbacks in `on`.
import { CARS, carById } from './cardata.js';
import { save, store, wipe, canSave, DEFAULT_KEYS } from './save.js';
import { cloud } from './cloud.js';
import { audio } from './audio.js';
import { clamp } from './mesh.js';
import { QUALITY } from './render.js';
import { playlist } from './music.js';
import { RARITY, LIVERIES, STICKERS, TRAILS } from './cosmetics.js';
import { rollPeriodic, resetIn, perText, perFmt, dailyDeals, buyDeal, readyList, readyCount, collect, reached, CRATES, openCrate, carOdds, shopPrice, buyItem, crateOnly, hustle, effPhys, UPGRADES, MAX_LEVEL, level, upgradeCost, buyUpgrade, STYLE, owns, optPrice, current, setStyle, buyStyle, lookOf, MILESTONES, ROMAN, msPay, missionText, fmtVal, missionVal, swapCost, swapMission, fillMissions } from './progress.js';
import { drawMap } from './minimap.js';
import { BEATS, STATIONS, itemName, itemBy } from './beats.js';
import { decalsOf, MAX_DECALS } from './decals.js';

const $ = id => document.getElementById(id);
const num = n => Math.round(n).toLocaleString('en-US');
const miles = m => (m / 1609.34).toFixed(m < 160934 ? 2 : 0) + ' mi';
const trailCss = o => ({ stock: 'linear-gradient(90deg,#1a3cff,#9fc8ff)', ember: 'linear-gradient(90deg,#c22a08,#ffd04a)', toxic: 'linear-gradient(90deg,#1a8a2a,#b8ff6a)', neon: 'linear-gradient(90deg,#c21a8a,#ff9ae8)', ghost: 'linear-gradient(90deg,#8a8f9a,#f4f6ff)', rainbow: 'linear-gradient(90deg,#f33,#fc3,#3f6,#3cf,#a3f)', streaks: 'repeating-linear-gradient(0deg,#1a0806 0 6px,#ff3a1a 6px 9px)', storm: 'radial-gradient(#cfe8ff,#2a5cff 60%,#0a1440)', golddust: 'radial-gradient(#fff2b0,#c9961e 55%,#4a3008)' })[o.id] || '#333';
const hex = c => '#' + c.toString(16).padStart(6, '0');
export const keyName = c => ({ Space: 'Space', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Enter: 'Enter' }[c] || c.replace(/^Key|^Digit/, '').replace(/([a-z])([A-Z])/g, '$1 $2'));
const ACTIONS = { accel: 'Accelerate', brake: 'Brake', left: 'Steer left', right: 'Steer right', handbrake: 'Handbrake', boost: 'Boost', camera: 'Change camera', horn: 'Horn', song: 'Next song', radio: 'Radio (tap or hold)', hop: 'Hydraulics (lowrider)', ability: 'Special ability' };

export const ui = {
  on: {}, screen: 'loading', thumbs: {}, view: 0, perf: {},

  init() {
    document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { audio.start(); audio.click(); this.on.go(b.dataset.go); } });
    document.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && b !== this.hov) audio.hover(); this.hov = b; });
    $('g-prev').onclick = () => this.browse(-1); $('g-next').onclick = () => this.browse(1); $('g-buy').onclick = () => this.buyOrSelect();
    this.grunge(); this.settings(); $('h-rpm').innerHTML = Array.from({ length: 26 }, (_, i) => `<s style="height:${38 + i * 2.4}%"></s>`).join(''); this.seg = [...$('h-rpm').children];
    let armed = 0; $('st-wipe').onclick = e => { if (!armed) { armed = 1; e.target.textContent = 'Press again to erase everything'; setTimeout(() => { armed = 0; e.target.textContent = 'Erase all progress'; }, 3500); } else { wipe(); armed = 0; e.target.textContent = 'Erase all progress'; $('st-msg').textContent = 'Progress erased.'; this.stats(); this.on.car(save.selected); } };
    document.addEventListener('keydown', e => this.nav(e)); addEventListener('resize', () => this.screen === 'garage' && this.fitBody());
  },
  /** Scratched spray-paint fill for the title. */
  grunge() {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 260; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 60, 260); q.addColorStop(.05, '#ffdc92'); q.addColorStop(.36, '#ff8a24'); q.addColorStop(.7, '#d2361a'); q.addColorStop(1, '#6d0d10'); g.fillStyle = q; g.fillRect(0, 0, 1200, 260);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${Math.random() < .6 ? '20,9,4' : '255,225,160'},${Math.random() * .34})`; const s = Math.random(); g.fillRect(Math.random() * 1200, Math.random() * 260, 1 + s * s * 26, 1 + Math.random() * 2.4); } g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 120; i++) { g.globalAlpha = .5; g.fillRect(Math.random() * 1200, 130 + Math.random() * 130, Math.random() * 34, 1 + Math.random() * 2); }
    for (const e of document.querySelectorAll('.paint')) e.style.backgroundImage = `url(${c.toDataURL()})`;
  },
  show(name, swipe = true) {
    if (this.studioOn && name !== 'garage') { this.studioOn = false; this.studioCtl.active = false; $('garage').classList.remove('studio-on'); $('studio').hidden = true; $('studio-tip').hidden = true; }
    if (name !== this.screen && swipe) { const s = $('swipe'); s.classList.remove('go'); void s.offsetWidth; s.classList.add('go'); }
    this.screen = name; for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === name);
    $('hud').classList.toggle('on', name === 'play'); this.bank();
    if (name === 'menu') this.menu(); if (name === 'garage') this.garage(); if (name === 'cars') this.cars(); if (name === 'stats') this.stats(); if (name === 'missions') this.missions(); if (name === 'shop') this.shop(); this.badge(); document.activeElement?.blur?.();
  },
  nav(e) { // arrow keys walk the buttons on whichever screen is open
    const s = this.screen; if (s === 'play' || s === 'loading' || this.waiting) return;
    if (s === 'garage' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); return this.browse(e.code === 'ArrowLeft' ? -1 : 1); }
    if (s === 'garage' && e.code === 'Enter' && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); return this.buyOrSelect(); }
    if ((e.code === 'ArrowDown' || e.code === 'ArrowUp') && document.activeElement.type !== 'range') { const b = [...$(s).querySelectorAll('button')].filter(x => x.offsetParent && x.textContent), i = b.indexOf(document.activeElement), d = e.code === 'ArrowDown' ? 1 : -1; e.preventDefault(); b[(i < 0 ? (d > 0 ? 0 : b.length - 1) : i + d + b.length) % b.length]?.focus(); }
    if (e.code === 'Enter' && document.activeElement === document.body && (s === 'menu' || s === 'results')) this.on.go(s === 'menu' ? 'play' : 'restart');
  },

  menu() { const c = carById(save.selected); $('m-car').textContent = c.name; $('m-info').innerHTML = `<em>${num(save.points)}</em> Guap &nbsp; Best <em>${num(save.best)}</em>`; },

  // ---- garage
  garage(id) { if (this.studioOn) this.closeStudio();
    this.garage2(id); },
  garage2(id) { const i = CARS.findIndex(c => c.id === (id || this.jump || save.selected)); this.jump = null; this.view = i; this.strip(); this.car(); },
  strip() {
    $('g-strip').innerHTML = CARS.map((c, i) => { const own = save.owned.includes(c.id), use = save.selected === c.id, rc = c.ex ? RARITY[c.ex].color : ''; return `<button data-i="${i}" class="${own ? '' : 'locked'}" aria-current="${i === this.view}" ${c.ex ? `style="--rc:${rc}"` : ''}><img alt="" src="${this.thumbs[c.id] || ''}">${c.short}<span class="${use ? 'use' : own ? 'own' : c.ex ? 'rar' : ''}">${use ? 'Driving' : own ? 'Owned' : c.ex ? RARITY[c.ex].name : num(c.price)}</span></button>`; }).join('');
    for (const b of $('g-strip').children) b.onclick = () => { audio.click(); this.view = +b.dataset.i; this.strip(); this.car(); };
    const a = $('g-strip').children[this.view]; a?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  },

  browse(d) { audio.click(); this.view = (this.view + d + CARS.length) % CARS.length; this.strip(); this.car(); },
  car() {
    const c = CARS[this.view], own = save.owned.includes(c.id), use = save.selected === c.id;
    if (this.carId !== c.id) { this.carId = c.id; this.preview = null; this.note = ''; } if (!own) { this.tab = 'stats'; this.preview = null; } this.tab ||= 'stats';
    $('g-name').textContent = c.name; $('g-tag').textContent = c.tag; $('g-tabs').hidden = !own;
    for (const b of $('g-tabs').children) { b.setAttribute('aria-selected', b.dataset.t === this.tab); b.onclick = () => { audio.click(); this.tab = b.dataset.t; this.preview = null; this.note = ''; this.car(); }; }
    const body = $('g-body');
    if (this.tab === 'stats') {
      const P = effPhys(c), p = own ? this.on.zts(c, P) : this.perf[c.id], up = UPGRADES.some(u => level(c.id, u.k));
      const bar = (n, v, t) => `<div><dt>${n}</dt><div class="meter"><i style="width:${clamp(v) * 100}%"></i></div><dd>${t}</dd></div>`;
      body.innerHTML = `<dl id="g-stats">${bar('Top speed', (P.top - 120) / 72, Math.round(P.top) + ' mph') + bar('0 to 60', 1 - (p - 2) / 5, p.toFixed(1) + ' s') + bar('Braking', (P.brake - 10) / 9, P.brake.toFixed(1)) + bar('Handling', (P.turn * P.lat - 25) / 56, (P.turn * P.lat / 6.8).toFixed(1)) + bar('Grip', (P.grip - 4) / 6.5, P.grip.toFixed(1))}</dl>` + (up ? '<p class="small">Includes your upgrades.</p>' : '');
    } else if (this.tab === 'perf') {
      body.innerHTML = UPGRADES.map(u => { const l = level(c.id, u.k), cost = l < MAX_LEVEL ? upgradeCost(c, l) : 0; return `<div class="up"><div><b>${u.name}</b><span>${u.what}, ${u.step}</span><s class="pips">${[0, 1, 2].map(i => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</s></div><button type="button" data-k="${u.k}" class="${l < MAX_LEVEL && save.points < cost ? 'no' : ''}" ${l >= MAX_LEVEL ? 'disabled' : ''}>${l >= MAX_LEVEL ? 'Maxed' : num(cost)}</button></div>`; }).join('');
      for (const b of body.querySelectorAll('button')) b.onclick = () => { const u = UPGRADES.find(q => q.k === b.dataset.k), r = buyUpgrade(c, u.k); if (r === 'ok') { audio.buy(); this.note = `${u.name} level ${level(c.id, u.k)} installed.`; this.bank(); this.on.milestones(); } else if (r === 'poor') { audio.deny(); this.note = `You need ${num(upgradeCost(c, level(c.id, u.k)) - save.points)} more Guap.`; } this.car(); };
    } else {
      const sel = slot => (this.preview?.slot === slot ? this.preview.val : current(c, slot));
      const chip = (slot, o, i) => { const stock = typeof o === 'number', val = stock ? o : o.id, lk = !owns(c.id, slot, o), pressed = String(sel(slot)) === String(val), G = STYLE[slot].global;
        let cls = [lk ? 'lk' : '', slot === 'drop' || slot === 'camber' ? 'txt' : '', o.finish || '', G && o.rarity ? 'rr' : ''].join(' '), sty = G && o.rarity ? `--rc:${RARITY[o.rarity].color};` : '', inner = slot === 'drop' || slot === 'camber' ? o.name : '';
        if (slot === 'livery' || slot === 'sticker') { if (o.id === 'none') cls += ' off'; else { const L = slot === 'livery', k = o.i; cls += L ? ' wide' : ''; sty += `background:#2a221c url(${this.atlas[slot]}) ${(k % 4) / 3 * 100}% ${Math.floor(k / 4) / (L ? 7 : 5) * 100}%/${L ? '400% 800%' : '400% 600%'};`; } }
        else if (slot === 'trail') sty += `background:${trailCss(o)};`;
        else { const col = stock ? o : o.color ?? (slot === 'rim' ? c.shape.rimColor : null); if (col === null && slot !== 'drop' && slot !== 'camber') cls += ' off'; else if (col !== null && col !== undefined) sty += `background-color:${hex(col)};`; }
        return `<button type="button" class="${cls}" data-slot="${slot}" data-i="${i}" aria-pressed="${pressed}" title="${stock ? 'Factory paint' : o.name}${o.rarity ? ' (' + RARITY[o.rarity].name + ')' : ''}" style="${sty}">${inner}</button>`; };
      const opts = slot => (slot === 'paint' ? [...c.colors, ...STYLE.paint.opts] : STYLE[slot].opts);
      body.innerHTML = `<div class="opt"><h4>Place stickers and graphics anywhere, windows too</h4><button type="button" class="studio-btn" id="g-studio">Open decal studio</button></div>` + Object.keys(STYLE).map(slot => { const v = sel(slot), o = opts(slot).find(q => String(typeof q === 'number' ? q : q.id) === String(v)), name = typeof o === 'number' ? 'Factory paint' : o?.name, lk = o !== undefined && !owns(c.id, slot, o);
        return `<div class="opt"><h4>${STYLE[slot].name}: <em>${name}</em>${lk ? ` <span>${crateOnly(slot, o) ? 'Pink Slips only' : num(optPrice(slot, o)) + ' Guap' + (slot === 'glow' ? ', unlocks every color' : '')}</span>` : ''}</h4><div class="chips">${opts(slot).map((q, i) => chip(slot, q, i)).join('')}</div></div>`; }).join('');
      $('g-studio').onclick = () => { audio.click(); this.openStudio(); };
      for (const b of body.querySelectorAll('.chips button')) b.onclick = () => { audio.click(); const slot = b.dataset.slot, o = opts(slot)[+b.dataset.i], val = typeof o === 'number' ? o : o.id; this.note = '';
        if (owns(c.id, slot, o)) { setStyle(c, slot, val); this.preview = null; } else this.preview = { slot, val, o }; this.car(); };
    }
    const b = $('g-buy'), pv = this.preview;
    if (!own && c.ex) { b.className = 'cta no'; b.textContent = 'Pink Slips only'; this.note = `${RARITY[c.ex].name} exclusive. Win it from a crate in the Shop.`; }
    else if (!own) { const can = save.points >= c.price; b.className = 'cta' + (can ? '' : ' no'); b.textContent = `Buy for ${num(c.price)}`; if (!can) this.note = `${num(c.price - save.points)} more Guap to unlock.`; }
    else if (pv && crateOnly(pv.slot, pv.o)) { b.className = 'cta no'; b.textContent = 'Pink Slips only'; }
    else if (pv) { const pr = optPrice(pv.slot, pv.o); b.className = 'cta' + (save.points >= pr ? '' : ' no'); b.textContent = `Buy ${pv.o.name} for ${num(pr)}`; }
    else { b.className = 'cta' + (use ? ' done' : ''); b.textContent = use ? 'Selected' : 'Select car'; }
    $('g-note').textContent = this.note || '';
    this.on.car(c.id, pv ? lookOf(c, pv) : undefined); requestAnimationFrame(() => this.fitBody());
  },
  fitBody() { const b = $('g-body'), s = $('g-strip'); if (!b.offsetParent || !s.offsetParent) return; const top = b.getBoundingClientRect().top, lim = s.getBoundingClientRect().top - $('g-buy').offsetHeight - 52; b.style.maxHeight = Math.max(110, lim - top) + 'px'; },
  // ---- decal studio
  openStudio() {
    this.studioOn = true; $('garage').classList.add('studio-on'); $('studio').hidden = false; $('studio-tip').hidden = false; const S = this.studioCtl; S.active = true; S.sel = -1; S.pick = null;
    S.onChange = live => { if (live) { this.on.car(this.carId); return; } store(); this.on.car(this.carId); this.renderStudio(); };
    $('st-size').oninput = () => { const d = decalsOf(this.carId)[S.sel]; if (d) { d.size = +$('st-size').value / 100 * (d.kind === 'livery' ? .5 : .7); this.on.car(this.carId); } this.fill(); };
    $('st-rot').oninput = () => { const d = decalsOf(this.carId)[S.sel]; if (d) { d.rot = +$('st-rot').value * Math.PI / 180; this.on.car(this.carId); } this.fill(); };
    $('st-size').onchange = $('st-rot').onchange = () => store();
    $('st-del').onclick = () => { const L = decalsOf(this.carId); if (S.sel >= 0) { L.splice(S.sel, 1); S.sel = Math.min(S.sel, L.length - 1); audio.click(); store(); this.on.car(this.carId); this.renderStudio(); } };
    $('st-mirror').onclick = () => { const L = decalsOf(this.carId), d = L[S.sel]; if (!d || L.length >= MAX_DECALS) return audio.deny(); L.push({ ...d, p: [-d.p[0], d.p[1], d.p[2]], n: [-d.n[0], d.n[1], d.n[2]], rot: -d.rot }); S.sel = L.length - 1; audio.click(); store(); this.on.car(this.carId); this.renderStudio(); };
    $('st-done').onclick = () => this.closeStudio(); this.renderStudio();
  },
  fill() { for (const i of document.querySelectorAll('#studio input[type=range]')) i.style.setProperty('--v', (i.value - i.min) / (i.max - i.min) * 100 + '%'); },
  closeStudio() { this.studioOn = false; const S = this.studioCtl; S.active = false; S.pick = null; S.sel = -1; $('garage').classList.remove('studio-on'); $('studio').hidden = true; $('studio-tip').hidden = true; store(); audio.click(); this.car(); },
  renderStudio() {
    const S = this.studioCtl, L = decalsOf(this.carId), own = [...LIVERIES.filter(o => save.items.includes(o.id)).map(o => ['livery', o]), ...STICKERS.filter(o => save.items.includes(o.id)).map(o => ['sticker', o])];
    $('st-pal').innerHTML = own.length ? own.map(([k, o], i) => `<button type="button" data-i="${i}" class="${k === 'livery' ? 'wide' : ''}" title="${o.name}" style="--rc:${RARITY[o.rarity].color};background-image:url(${this.atlas[k]});background-size:${k === 'livery' ? '400% 800%' : '400% 600%'};background-position:${(o.i % 4) / 3 * 100}% ${Math.floor(o.i / 4) / (k === 'livery' ? 7 : 5) * 100}%" aria-pressed="${S.pick?.id === o.id}"></button>`).join('') : '<p class="small">You don\u2019t own any stickers or graphics yet. Get them in the Shop.</p>';
    for (const b of $('st-pal').children) if (b.dataset.i) b.onclick = () => { const [kind, o] = own[+b.dataset.i]; audio.click(); if (L.length >= MAX_DECALS) { audio.deny(); return; } S.pick = S.pick?.id === o.id ? null : { kind, id: o.id }; S.sel = -1; this.renderStudio(); };
    $('st-count').textContent = L.length;
    $('st-placed').innerHTML = L.map((d, i) => `<button type="button" data-i="${i}" aria-pressed="${i === S.sel}"></button>`).join(''); [...$('st-placed').children].forEach((b, i) => { b.textContent = (d => (d.kind === 'livery' ? LIVERIES : STICKERS).find(o => o.id === d.id)?.name)(L[i]); b.onclick = () => { S.sel = i; S.pick = null; this.renderStudio(); }; });
    const d = L[S.sel]; for (const id of ['st-size', 'st-rot', 'st-del', 'st-mirror']) $(id).disabled = !d; if (d) { $('st-size').value = Math.round(d.size / (d.kind === 'livery' ? .5 : .7) * 100); $('st-rot').value = Math.round((d.rot || 0) * 180 / Math.PI); } this.fill();
    $('studio-tip').textContent = S.pick ? 'Click anywhere on your car to stick it' : d ? 'Drag the decal to move it. Drag the background to turn the car.' : L.length ? 'Pick a decal to add, or click one on the car to edit it' : 'Pick a sticker or graphic on the left';
  },
  /** The account chip on the main menu. */
  acct() {
    const e = $('acct'); if (!e) return; const s = cloud.state; e.hidden = s === 'unavailable'; if (e.hidden) return;
    if (s === 'off' || (s === 'error' && !cloud.user)) e.innerHTML = `<button type="button" class="gbtn" data-a="in"><i>G</i>Sign in with Google</button><small></small>`;
    else if (s === 'loading') e.innerHTML = `<button type="button" class="gbtn" disabled><i>G</i>Signing in...</button><small>Loading your garage</small>`;
    else e.innerHTML = `<div class="who"><i></i><div><b></b><small></small></div></div><button type="button" class="out" data-a="out">Sign out</button>`;
    const sm = e.querySelector('small');
    if (sm && !sm.textContent) sm.textContent = s === 'error' ? cloud.msg : s === 'saving' ? 'Saving...' : s === 'saved' ? 'Progress saved to your account' : 'Save your progress across devices';
    if (cloud.user && e.querySelector('.who')) { e.querySelector('.who i').textContent = (cloud.name || '?')[0].toUpperCase(); e.querySelector('.who b').textContent = cloud.name; e.classList.toggle('err', s === 'error'); }
    else e.classList.toggle('err', s === 'error');
    const bi = e.querySelector('[data-a=in]'), bo = e.querySelector('[data-a=out]');
    if (bi) bi.onclick = () => { audio.start(); audio.click?.(); cloud.signIn(); };
    if (bo) bo.onclick = async () => { bo.disabled = true; bo.textContent = 'Saving...'; await cloud.signOut(); this.acct(); };
  },
  bank() { for (const b of document.querySelectorAll('.bank')) b.innerHTML = `${num(save.points)}<small>Guap</small>`; },
  buyOrSelect() {
    const c = CARS[this.view]; audio.start();
    if (!save.owned.includes(c.id) && c.ex) return this.on.go('shop');
    if (this.preview && crateOnly(this.preview.slot, this.preview.o)) return this.on.go('shop');
    if (this.preview && save.owned.includes(c.id)) { const pv = this.preview, r = buyStyle(c, pv.slot, pv.o); if (r === 'ok') { audio.buy(); this.preview = null; this.note = `${pv.o.name} is yours.`; this.bank(); } else { audio.deny(); this.note = `You need ${num(optPrice(pv.slot, pv.o) - save.points)} more Guap.`; } return this.car(); }
    if (save.owned.includes(c.id)) { save.selected = c.id; store(); audio.click(); this.on.rev?.(c); this.strip(); this.car(); return; }
    if (save.points < c.price) { audio.deny(); const b = $('g-buy'); b.animate([{ transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'none' }], { duration: 180, iterations: 2 }); return; }
    save.points -= c.price; save.owned.push(c.id); save.selected = c.id; store(); audio.buy(); this.on.bought?.(c); this.show('garage', false); this.note = 'It\u2019s yours. Go put it to work.'; $('g-note').textContent = this.note; this.on.milestones();
  },

  cars() {
    const card = c => { const own = save.owned.includes(c.id), use = save.selected === c.id; return `<button class="card ${own ? '' : 'locked'} ${c.ex ? 'ex ' + c.ex : ''}" data-id="${c.id}" ${c.ex ? `style="--rc:${RARITY[c.ex].color}"` : ''}><img alt="" src="${this.thumbs[c.id] || ''}">${c.ex ? `<em class="rb">${RARITY[c.ex].name}</em>` : ''}<h3>${c.name}</h3><p>${c.tag}</p><div class="ln"><span class="${use ? 'use' : own ? 'own' : 'pr'}">${use ? 'Driving' : own ? 'Owned' : c.ex ? 'Pink Slips only' : num(c.price) + ' Guap'}</span><span>${c.phys.top} mph, 0 to 60 in ${this.perf[c.id].toFixed(1)} s</span></div></button>`; };
    $('c-grid').innerHTML = CARS.filter(c => !c.ex).map(card).join(''); $('c-ex').innerHTML = CARS.filter(c => c.ex).map(card).join('');
    for (const b of document.querySelectorAll('#cars .card')) b.onclick = () => { audio.start(); audio.click(); this.jump = b.dataset.id; this.on.go('garage'); };
  },


  stats() {
    const s = save, T = [[num(s.points), 'Guap to spend', 1], [num(s.best), 'Best score', 1], [miles(s.distance), 'Total distance'], [num(s.nearMisses), 'Near misses'], ['x' + num(s.highestCombo || 1), 'Highest combo'], [num(s.games), 'Games played'], [num(s.topSpeed) + ' mph', 'Fastest speed'], [num(s.wrecks), 'Wrecks'], [num(s.earned), 'Guap earned all time'], [Math.round(s.timeDriven / 60) + ' min', 'Time driven'], [num(s.driftTotal), 'Drift points'], [num(s.missions.done), 'Missions done'], [Object.values(s.ms).reduce((a, b) => a + b, 0), 'Milestones reached'], [`${s.owned.length} of ${CARS.length}`, 'Cars owned']];
    $('st-grid').innerHTML = T.map(([v, l, w]) => `<div class="${w ? 'wide' : ''}"><b>${v}</b><span>${l}</span></div>`).join(''); if (!canSave()) $('st-msg').textContent = 'This browser is blocking storage, so progress won\u2019t be kept.';
  },

  // ---- settings
  settings() {
    const S = save.settings; $('s-form').onsubmit = e => e.preventDefault();
    for (const k of ['master', 'music', 'sfx', 'sensitivity']) { const i = $('s-' + k), f = () => { i.style.setProperty('--v', i.value + '%'); i.nextElementSibling.textContent = i.value; }; i.value = Math.round(S[k] * 100); f(); i.oninput = () => { S[k] = i.value / 100; f(); this.on.setting(k, S[k]); store(); }; if (k === 'sfx') i.onchange = () => audio.ctx && audio.score(1, 3); }
    for (const k of ['musicOn', 'shake', 'shuffle']) { const i = $('s-' + k); i.checked = S[k]; i.onchange = () => { S[k] = i.checked; audio.start(); this.on.setting(k, S[k]); store(); }; }
    const q = $('s-quality'), draw = () => { q.innerHTML = Object.entries(QUALITY).map(([k, v]) => `<button type="button" role="radio" aria-checked="${S.quality === k}" data-q="${k}">${v.label}</button>`).join(''); for (const b of q.children) b.onclick = () => { S.quality = b.dataset.q; audio.click(); this.on.setting('quality', S.quality); store(); draw(); }; }; draw();
    this.music(); this.keys(); $('s-resetkeys').onclick = () => { S.keys = { ...DEFAULT_KEYS }; store(); this.keys(); };
  },
  music() {
    const f = $('s-files'); $('s-add').onclick = () => { audio.start(); f.click(); };
    f.onchange = async () => { const n = await playlist.add([...f.files]); f.value = ''; $('s-mnote').textContent = n ? `Added ${n} song${n > 1 ? 's' : ''}. ` + (playlist.stored ? 'They\u2019re saved in this browser and never uploaded.' : 'This browser won\u2019t store them, so you\u2019ll need to add them again next visit.') : 'Those didn\u2019t look like audio files.'; };
    $('s-skip').onclick = () => { audio.start(); if (audio.station === 'tapes' && playlist.tracks.length) playlist.next(); else audio.nextTrack(); };
    playlist.onChange = () => { $('s-tracks').innerHTML = playlist.tracks.map(t => `<li class="${playlist.cur?.id === t.id ? 'now' : ''}"><span></span><button type="button" data-id="${t.id}" aria-label="Remove">Remove</button></li>`).join(''); [...$('s-tracks').children].forEach((li, i) => { li.firstChild.textContent = playlist.tracks[i].name; }); for (const b of $('s-tracks').querySelectorAll('button')) b.onclick = () => playlist.remove(b.dataset.id); };
    playlist.onPlay = t => this.radioCard('tapes', t.name);
    playlist.onChange(); this.beatList();
  },
  /** GTA-style card at the top of the screen whenever the station or song changes. */
  radioCard(id, track, by) {
    const S = STATIONS.find(s => s.id === id) || STATIONS[0], e = $('nowcard'), em = e.querySelector('.emb');
    if (track === undefined) { track = id === 'tapes' ? playlist.cur?.name || '' : id === 'off' ? '' : audio.item ? itemName(audio.item) : ''; by = id === 'tapes' || id === 'off' || !audio.item ? '' : itemBy(audio.item); }
    e.style.setProperty('--sc', S.color); em.textContent = S.tag; e.querySelector('small').textContent = S.freq ? (S.freq === 'TAPE' ? 'Your tapes' : S.freq + ' FM') : ''; e.querySelector('b').textContent = S.name; e.querySelector('span').textContent = track ? 'Now playing: ' + track : ''; e.querySelector('em').textContent = by || '';
    e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(this.npT); this.npT = setTimeout(() => e.classList.remove('on'), 4800); this.beatList();
  },
  radioWheel(open, sel, onHover, onPick) {
    const R = $('radio'); if (!open) { R.classList.remove('on'); this.wheelOn = false; this.wheelFx = 0; return; }
    if (onHover) { this.wh = onHover; this.wp = onPick; } const n = STATIONS.length;
    if (!this.wheelOn) {
      this.wheelOn = true; R.hidden = false; this.wheelFx = 1; requestAnimationFrame(() => R.classList.add('on'));
      $('rd-ring').innerHTML = STATIONS.map((s, i) => { const a = i / n * Math.PI * 2 - Math.PI / 2; return `<button type="button" data-i="${i}" style="--sc:${s.color};left:calc(50% + ${Math.cos(a) * 42}%);top:calc(50% + ${Math.sin(a) * 42}%)"><i>${s.tag}</i></button>`; }).join('');
      for (const b of $('rd-ring').children) { b.onpointerenter = () => { this.wh?.(+b.dataset.i); this.radioWheel(true, +b.dataset.i); }; b.onclick = () => this.wp?.(+b.dataset.i); }
      R.onpointermove = e => { const r = R.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); if (Math.hypot(dx, dy) < 40) return; let a = Math.atan2(dy, dx) + Math.PI / 2; if (a < 0) a += Math.PI * 2; const i = Math.round(a / (Math.PI * 2) * n) % n; if (i !== this.wsel) { this.wh?.(i); this.radioWheel(true, i); } };
    }
    this.wsel = sel; [...$('rd-ring').children].forEach((b, i) => b.setAttribute('aria-pressed', i === sel)); const S = STATIONS[sel]; $('rd-freq').textContent = S.freq ? (S.freq === 'TAPE' ? 'Your tapes' : S.freq + ' FM') : ''; $('rd-name').textContent = S.id === 'tapes' && !playlist.tracks.length ? 'Your Tapes (empty)' : S.name; R.style.setProperty('--sc', S.color);
  },
  beatList() { const L = $('s-beats'); if (!L) return; const st = audio.station || save.settings.station || 'wc';
    $('s-stations').innerHTML = STATIONS.map(s => `<button type="button" data-s="${s.id}" style="--sc:${s.color}" aria-pressed="${s.id === st}"><i>${s.tag}</i><span>${s.name}</span><small>${s.freq ? (s.freq === 'TAPE' ? (playlist.tracks.length ? playlist.tracks.length + ' songs' : 'empty') : s.freq + ' FM') : ''}</small></button>`).join('');
    for (const b of $('s-stations').children) b.onclick = () => { audio.start(); audio.setStation(b.dataset.s); this.radioCard(b.dataset.s); };
    $('s-radio-hint').textContent = `While driving, tap ${keyName(save.settings.keys.radio)} to change station, or hold it to open the radio wheel.`; const sel = STATIONS.find(x => x.id === st), cur = audio.item; L.hidden = !sel?.items;
    L.innerHTML = (sel?.items || []).map((it, k) => `<button type="button" data-k="${k}" aria-pressed="${!!cur && cur.s === it.s && cur.f === it.f}"><span></span><small></small></button>`).join('');
    [...L.children].forEach(b => { const it = sel.items[+b.dataset.k]; b.firstChild.textContent = itemName(it); b.lastChild.textContent = itemBy(it); b.onclick = () => { audio.start(); audio.playItemOf(sel.id, +b.dataset.k); this.beatList(); }; }); },
  keys() {
    const K = save.settings.keys; $('s-keys').innerHTML = Object.entries(ACTIONS).map(([a, l]) => `<div>${l}<button data-a="${a}">${keyName(K[a])}</button></div>`).join('');
    for (const b of $('s-keys').querySelectorAll('button')) b.onclick = () => {
      if (this.waiting) return; this.waiting = true; b.textContent = 'Press a key'; b.classList.add('wait');
      const h = e => { e.preventDefault(); e.stopImmediatePropagation(); removeEventListener('keydown', h, true); setTimeout(() => { this.waiting = false; }, 50); if (e.code !== 'Escape' && !e.code.startsWith('Arrow')) { const old = K[b.dataset.a]; for (const a of Object.keys(K)) if (K[a] === e.code) K[a] = old; K[b.dataset.a] = e.code; store(); } this.keys(); }; addEventListener('keydown', h, true);
    };
  },

  // ---- HUD
  missions() {
    fillMissions(); const A = save.missions.active, ready = readyList();
    $('mi-ready').innerHTML = ready.length ? `<div class="rhead"><h3>Ready to collect</h3><button type="button" class="cta" id="mi-all">Collect all ${num(ready.reduce((a, r) => a + r.pay, 0))}</button></div>` + ready.map((r, i) => `<div class="rcard" data-i="${i}"><div><small>${r.kind === 'mission' ? 'Mission complete' : 'Milestone reached'}</small><b></b></div><button type="button" class="cta">Collect <em>+${num(r.pay)}</em></button></div>`).join('') : '';
    [...$('mi-ready').querySelectorAll('.rcard')].forEach(d => { d.querySelector('b').textContent = ready[+d.dataset.i].text; d.querySelector('button').onclick = e => this.collectOne(ready[+d.dataset.i], d, e.currentTarget); });
    if ($('mi-all')) $('mi-all').onclick = () => this.collectAll();
    $('mi-list').innerHTML = A.map((m, i) => `<div class="mcard"><div><b></b><span>Reward <em>${num(m.reward)} Guap</em></span></div><button type="button" data-i="${i}">Swap for ${num(swapCost(m))}</button></div>`).join('');
    [...$('mi-list').children].forEach((d, i) => { d.querySelector('b').textContent = missionText(A[i]); });
    for (const b of $('mi-list').querySelectorAll('button')) b.onclick = () => { if (swapMission(+b.dataset.i) === 'ok') { audio.click(); this.bank(); this.missions(); } else audio.deny(); };
    rollPeriodic(); const { d, w } = resetIn(), hm = ms => { const h = Math.floor(ms / 36e5); return h >= 48 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h ${Math.floor(ms / 6e4) % 60}m`; };
    $('mi-dt').textContent = 'New ones in ' + hm(d); $('mi-wt').textContent = 'New ones in ' + hm(w);
    for (const [id, L] of [['mi-daily', save.periodic.daily], ['mi-weekly', save.periodic.weekly]]) {
      $(id).innerHTML = L.map(m => `<div class="mcard per ${m.done ? 'done' : ''}"><div><b></b><span>${m.done ? 'Done' : `${perFmt(m, m.prog)} of ${perFmt(m, m.goal)}`} · Reward <em>${num(m.reward)} Guap</em></span><div class="meter"><i style="width:${clamp(m.prog / m.goal) * 100}%"></i></div></div></div>`).join('');
      [...$(id).children].forEach((c, i) => { c.querySelector('b').textContent = perText(L[i]); });
    }
    $('ms-list').innerHTML = MILESTONES.map(m => { const t = save.ms[m.k] || 0, rc = reached(m), done = t >= m.tiers.length, goal = m.tiers[Math.min(t, m.tiers.length - 1)], v = m.val(save), f = m.fmt || num;
      return `<div class="ms ${done ? 'done' : ''} ${rc > t ? 'ready' : ''}"><b>${m.name}<small>${t ? ROMAN[t - 1] + ' of ' + ROMAN[m.tiers.length - 1] : 'Not started'}</small></b><div class="r">${done ? 'Complete' : rc > t ? 'Ready' : '+' + num(msPay(t))}<small>${done ? '' : rc > t ? 'collect above' : 'Guap'}</small></div><p>${done ? 'Every tier done.' : `${m.text(goal)}. ${f(Math.min(v, goal))} of ${f(goal)}`}</p><div class="meter"><i style="width:${done ? 100 : clamp(v / goal) * 100}%"></i></div></div>`; }).join('');
    this.badge();
  },
  /** Bills fly from the card to the Guap counter, which rolls up as each lands. */
  flyCash(from, amount, done) {
    const bank = [...document.querySelectorAll('.screen.on .bank')][0] || document.querySelector('.bank'), a = from.getBoundingClientRect(), b = bank.getBoundingClientRect(), n = Math.min(16, 6 + Math.floor(Math.log10(amount + 1) * 2.5)), start = save.points - amount;
    let landed = 0; this.counting = true;
    for (let i = 0; i < n; i++) {
      const e = document.createElement('i'); e.className = 'bill'; e.textContent = 'G'; document.body.append(e);
      const x0 = a.left + a.width * (.3 + Math.random() * .4), y0 = a.top + a.height / 2, x1 = b.left + b.width * .35, y1 = b.top + b.height / 2, mx = (x0 + x1) / 2 + (Math.random() - .5) * 220, my = Math.min(y0, y1) - 80 - Math.random() * 120, rot = (Math.random() - .5) * 720;
      const kf = []; for (let k = 0; k <= 12; k++) { const t = k / 12, u = 1 - t, x = u * u * x0 + 2 * u * t * mx + t * t * x1, y = u * u * y0 + 2 * u * t * my + t * t * y1; kf.push({ transform: `translate(${x}px,${y}px) rotate(${rot * t}deg) scale(${t < .15 ? .4 + t * 4 : 1 - t * .45})`, opacity: t > .92 ? 0 : 1 }); }
      e.animate(kf, { duration: 720 + Math.random() * 160, delay: i * 45, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'both' }).onfinish = () => {
        e.remove(); landed++; audio.coin(landed, n); const v = start + amount * landed / n; bank.innerHTML = `${num(v)}<small>Guap</small>`; bank.animate([{ transform: 'scale(1.18)', color: '#9be37a' }, { transform: 'scale(1)' }], { duration: 220 });
        if (landed === n) { this.counting = false; audio.cashed(); this.bank(); done?.(); }
      };
    }
  },
  collectOne(item, card, btn) {
    if (this.counting) return; const pay = collect(item); if (!pay) return this.missions(); audio.start(); btn.disabled = true; btn.innerHTML = `+${num(pay)}`; card.classList.add('got');
    card.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04)', background: '#2b5a2f' }, { transform: 'scale(1)' }], { duration: 260 });
    this.flyCash(btn, pay, () => card.animate([{ opacity: 1, maxHeight: card.offsetHeight + 'px' }, { opacity: 0, maxHeight: '0px', paddingTop: 0, paddingBottom: 0, marginTop: '-10px' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).onfinish = () => this.missions());
  },
  collectAll() {
    if (this.counting) return; const items = readyList(); let total = 0; for (const it of items) total += collect(it); if (!total) return; audio.start();
    const cards = [...document.querySelectorAll('#mi-ready .rcard')]; cards.forEach((c, i) => setTimeout(() => c.classList.add('got'), i * 60));
    this.flyCash($('mi-all'), total, () => this.missions());
  },
  // ---- shop and Pink Slip crates
  itemArt(kind, o) {
    if (kind === 'livery') return `<i class="art wide" style="background-image:url(${this.atlas.livery});background-size:400% 800%;background-position:${(o.i % 4) / 3 * 100}% ${Math.floor(o.i / 4) / 7 * 100}%"></i>`;
    if (kind === 'sticker') return `<i class="art sq" style="background-image:url(${this.atlas.sticker});background-size:400% 600%;background-position:${(o.i % 4) / 3 * 100}% ${Math.floor(o.i / 4) / 5 * 100}%"></i>`;
    if (kind === 'trail') return `<i class="art trail" style="background:${trailCss(o)}"></i>`;
    return `<img class="art car" alt="" src="${this.thumbs[o.id] || ''}">`;
  },
  shop() {
    const W = c => Object.values(c.w).reduce((a, b) => a + b, 0);
    $('sh-crates').innerHTML = CRATES.map(c => `<div class="crate" style="--cc:${c.color}"><div class="cbox"><span>${c.name}</span></div><div class="cinfo"><b>${c.name}</b><p>${c.blurb}</p><ul>${Object.entries(c.w).filter(([, v]) => v).map(([r, v]) => `<li style="--rc:${RARITY[r].color}"><span>${RARITY[r].name}</span><span>${(v / W(c) * 100).toFixed(v / W(c) < .01 ? 1 : 0)}%</span></li>`).join('')}</ul><p class="small">Chance of an exclusive car: ${(carOdds(c) * 100).toFixed(1)}%${c.pity ? `. Car guaranteed within ${c.pity - (save.pity || 0)} more` : ''}</p><button type="button" class="cta ${save.points < c.price ? 'no' : ''}" data-c="${c.id}">Open for ${num(c.price)}</button></div></div>`).join('');
    for (const b of $('sh-crates').querySelectorAll('button')) b.onclick = () => this.crate(b.dataset.c);
    for (const [kind, list] of [['livery', LIVERIES], ['sticker', STICKERS], ['trail', TRAILS]]) {
      $('sh-' + kind).innerHTML = list.map(o => { const own = save.items.includes(o.id), p = shopPrice(o); return `<div class="item" style="--rc:${RARITY[o.rarity].color}">${this.itemArt(kind, o)}<b>${o.name}</b><em>${RARITY[o.rarity].name}</em><button type="button" data-id="${o.id}" class="${own ? 'own' : !p ? 'crate' : save.points < p ? 'no' : ''}" ${own || !p ? 'disabled' : ''}>${own ? 'Owned' : p ? num(p) : 'Pink Slips only'}</button></div>`; }).join('');
      for (const b of $('sh-' + kind).querySelectorAll('button:not([disabled])')) b.onclick = () => { const o = list.find(x => x.id === b.dataset.id), r = buyItem(o); if (r === 'ok') { audio.buy(); this.flyCashOut?.(); this.bank(); this.shop(); } else audio.deny(); };
    }
    $('sh-note').textContent = 'Fit what you own to any car in the garage, under Style.';
    const D = dailyDeals(); $('sh-deals').innerHTML = D.deals.map((d, i) => { const own = save.items.includes(d.o.id); return `<div class="item deal" style="--rc:${RARITY[d.o.rarity].color}"><span class="off">-${d.off}%</span>${this.itemArt(d.kind, d.o)}<b>${d.o.name}</b><em>${RARITY[d.o.rarity].name} ${d.kind === 'trail' ? 'boost trail' : d.kind}</em><s>${num(shopPrice(d.o))}</s><button type="button" data-i="${i}" class="${own ? 'own' : save.points < d.price ? 'no' : ''}" ${own ? 'disabled' : ''}>${own ? 'Owned' : num(d.price)}</button></div>`; }).join('');
    for (const b of $('sh-deals').querySelectorAll('button:not([disabled])')) b.onclick = () => { const r = buyDeal(D.deals[+b.dataset.i]); if (r === 'ok') { audio.buy(); this.bank(); this.shop(); } else audio.deny(); };
    clearInterval(this.dealT); const tick = () => { if (this.screen !== 'shop') return clearInterval(this.dealT); const ms = dailyDeals().ends - new Date(), h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1000) % 60; $('sh-timer').textContent = `New deals in ${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; if (ms < 1000) setTimeout(() => this.shop(), 1200); }; tick(); this.dealT = setInterval(tick, 1000);
  },
  crate(id) {
    const c = CRATES.find(x => x.id === id); if (this.opening) return; if (save.points < c.price) { audio.deny(); return; } audio.start(); this.opening = true;
    const res = openCrate(id); if (!res) return; this.bank();
    const O = $('crate'), box = O.querySelector('.box'), rays = O.querySelector('.rays'), prize = O.querySelector('.prize'), btns = O.querySelector('.cbtns'), col = RARITY[res.rarity].color, ladder = ['common', 'rare', 'epic', 'legendary', 'mythic'], top = ladder.indexOf(res.rarity);
    O.style.setProperty('--cc', c.color); O.style.setProperty('--rc', RARITY.common.color); O.querySelector('.cname').textContent = c.name; O.className = 'on'; prize.className = 'prize'; btns.className = 'cbtns'; rays.className = 'rays';
    box.getAnimations().forEach(a => a.cancel()); box.style.opacity = 1; box.animate([{ transform: 'translateY(-60vh) rotate(-8deg)' }, { transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-14px)' }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.3,1.4,.6,1)' });
    audio.riser(2.4); let t = 650;
    for (let k = 0; k <= Math.max(2, top); k++) {
      const step = Math.min(k, top), amp = 4 + k * 4;
      setTimeout(() => { O.style.setProperty('--rc', RARITY[ladder[step]].color); audio.rattle(k / 4); box.animate([0, 1, 2, 3, 4, 5, 6].map(i => ({ transform: `translate(${(i % 2 ? 1 : -1) * amp}px,${(i % 3 - 1) * amp * .4}px) rotate(${(i % 2 ? 1 : -1) * amp * .4}deg)` })), { duration: 380 }); }, t); t += 480;
    }
    setTimeout(() => {
      box.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 320, fill: 'forwards', easing: 'ease-out' }); O.style.setProperty('--rc', col);
      O.querySelector('.flash').animate([{ opacity: .95 }, { opacity: 0 }], { duration: 700 }); rays.className = 'rays on ' + res.rarity; audio.reveal(res.rarity);
      const P = prize; P.querySelector('.rar').textContent = RARITY[res.rarity].name + (res.kind === 'car' ? ' car' : res.kind === 'trail' ? ' boost trail' : ' ' + res.kind);
      P.querySelector('.pa').innerHTML = this.itemArt(res.kind, res.item); P.querySelector('h3').textContent = res.item.name;
      P.querySelector('p').textContent = res.dup ? `Already yours. Cashed in for ${num(res.refund)} Guap.` : res.kind === 'car' ? `${res.item.phys.top} mph. Find it in your garage.` : 'Fit it to any car in the garage, under Style.';
      this.opening = false; P.className = 'prize on ' + res.rarity; if (top >= 2) this.confetti(col, top); setTimeout(() => { btns.className = 'cbtns on'; $('cr-again').textContent = `Open another for ${num(c.price)}`; $('cr-again').className = 'cta' + (save.points < c.price ? ' no' : ''); $('cr-again').onclick = () => this.crate(id); }, 700);
      if (res.kind === 'car' && !res.dup) this.on.milestones();
    }, t + 120);
    $('cr-done').onclick = () => { O.className = ''; this.shop(); };
  },
  confetti(col, lv) {
    const O = $('crate'); for (let i = 0; i < 30 + lv * 20; i++) { const e = document.createElement('i'); e.className = 'conf'; e.style.background = Math.random() < .6 ? col : ['#fff', '#ffd34a', '#ff8420'][i % 3]; O.append(e); const a = Math.random() * Math.PI * 2, v = 200 + Math.random() * 420;
      e.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * v}px,${Math.sin(a) * v * .7 + 260}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }], { duration: 1400 + Math.random() * 900, easing: 'cubic-bezier(.1,.7,.4,1)', fill: 'forwards' }).onfinish = () => e.remove(); }
  },
  badge() { const n = readyCount(), b = document.querySelector('#menu [data-go=missions]'); if (b) b.dataset.n = n || ''; },

  toast(head, text, pay, sub) {
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = '<small></small><b></b><em></em><span></span>'; t.children[0].textContent = head; t.children[1].textContent = text; t.children[2].textContent = '+' + num(pay) + ' Guap'; t.children[3].textContent = sub || '';
    $('toasts').append(t); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => t.remove(), 4300); this.bank();
  },
  ability(car, frac, on) {
    const e = $('h-abil'), has = car.ability || car.hop; e.hidden = !has; if (!has) return; const K = save.settings.keys;
    this.set('h-abil-k', keyName(car.ability ? K.ability : K.hop)); this.set('h-abil-n', car.ability ? (on ? 'Time warp active' : frac >= 1 ? 'Time warp ready' : 'Time warp charging') : 'Hydraulics');
    e.classList.toggle('on', on); e.classList.toggle('ready', !car.ability || frac >= 1); $('h-abil-u').style.transform = `scaleX(${car.ability ? clamp(frac).toFixed(3) : 1})`;
  },
  drift(pts, angle) { const e = $('h-drift'); e.classList.toggle('on', pts > 0); if (pts > 0) { this.set('h-drift-n', num(pts)); e.querySelector('u').style.transform = `scaleX(${angle.toFixed(2)})`; } },
  hudExtra(g, P, traffic, world, pickups) {
    const t = g.time; this.set('h-time', `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`); this.set('h-lvl', 'Traffic level ' + g.level);
    drawMap($('h-map'), P, traffic, world, pickups);
    if ((this.mt = (this.mt || 0) + 1) % 10) return;
    const A = save.missions.active, L = $('h-miss'); if (L.children.length !== A.length) L.innerHTML = A.map(() => '<li><span></span><b></b><i><u></u></i></li>').join('');
    A.forEach((m, i) => { const li = L.children[i], v = Math.max(0, (g.missDone.has(m) ? m.goal : Math.min(m.goal, missionVal(m, g)))), done = g.missDone.has(m); li.className = done ? 'ok' : ''; li.children[1].textContent = missionText(m); li.children[0].textContent = done ? 'Done' : `${fmtVal(m, v)}/${m.goal}`; li.querySelector('u').style.transform = `scaleX(${clamp(v / m.goal).toFixed(3)})`; });
  },
  hudReset(name) { $('h-car').textContent = name; $('pops').innerHTML = $('floats').innerHTML = ''; this.last = {}; $('h-combo').classList.remove('on'); $('h-miss').innerHTML = ''; $('h-area').innerHTML = ''; this.drift(0, 0); $('h-abil').hidden = true; $('h-best').textContent = num(save.best); },
  set(id, v) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; } },
  hud(g, P) {
    this.set('h-score', num(g.shown)); if (g.score > save.best) this.set('h-best', num(g.shown)); this.set('h-mph', Math.round(P.mph)); this.set('h-gear', P.v < .3 && P.thr < .05 ? 'N' : P.gear + 1);
    const n = Math.round(clamp((P.rpm - 400) / (P.car.redline - 400)) * 26); if (n !== this.last.seg) { this.last.seg = n; this.seg.forEach((s, i) => { s.className = i < n ? (i > 21 ? 'a h' : 'a') : ''; }); }
    $('h-boost').style.transform = `scaleX(${P.boost.toFixed(3)})`; $('h-boost').closest('.nos').classList.toggle('on', P.boosting); $('h-health').style.transform = `scaleX(${(P.health / 100).toFixed(3)})`; $('h-cond').classList.toggle('bad', P.health < 40);
    $('h-ctime').style.transform = `scaleX(${clamp(g.comboT / g.comboMax).toFixed(3)})`;
  },
  combo(m, up) { const c = $('h-combo'), b = $('h-mult'); c.classList.toggle('on', m > 0); c.classList.toggle('hot', m >= 5); b.textContent = 'x' + Math.max(1, m); if (up) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } },
  pop(text, pts, cls = '') {
    const P = $('pops'), e = document.createElement('div'); e.className = 'pop ' + cls; const s = document.createElement('span'); s.textContent = text; if (pts) { const q = document.createElement('em'); q.textContent = '+' + num(pts); s.append(q); } e.append(s); P.prepend(e); let y = 0; for (const c of [...P.children]) { c.style.top = y + 'px'; y += c.firstChild.offsetHeight + 4; } while (P.children.length > 3) P.lastChild.remove(); setTimeout(() => e.remove(), 1150);
    if (pts) { const f = document.createElement('div'); f.className = 'fl'; f.textContent = '+' + num(pts); f.style.left = innerWidth / 2 + 60 + 'px'; f.style.top = innerHeight * .34 + 'px'; $('floats').append(f); setTimeout(() => { f.remove(); const q = $('h-score'); q.classList.remove('bump'); void q.offsetWidth; q.classList.add('bump'); }, 780); }
  },
  area(n) { // a small freeway sign under the map; the old name slides out as the new one slides in
    const e = $('h-area'), b = document.createElement('b'); b.textContent = n; for (const o of e.children) { o.classList.add('out'); setTimeout(() => o.remove(), 600); } e.append(b); requestAnimationFrame(() => b.classList.add('in'));
  },
  tips(on) { const K = save.settings.keys, e = $('h-tips'); e.innerHTML = [['accel', 'Gas'], ['brake', 'Brake'], ['left', 'Left'], ['right', 'Right'], ['boost', 'Boost'], ['handbrake', 'Handbrake']].map(([k, t]) => `<span><b>${keyName(K[k])}</b>${t}</span>`).join(''); e.classList.toggle('on', on); },
  hurt(v) { $('vignette').animate([{ opacity: v }, { opacity: 0 }], { duration: 500 }); },
  wasted(stage) { const w = $('wasted'); w.classList.remove('off'); if (stage === 0) w.className = ''; if (stage === 1) w.classList.add('on'); if (stage === 2) w.classList.add('txt'); if (stage === 3) w.classList.add('off'); },

  results(g, newBest) {
    $('r-sub').textContent = newBest ? 'New best score.' : g.reason; $('r-best').textContent = num(save.best); $('r-near').textContent = num(g.near); $('r-dist').textContent = miles(g.dist); $('r-combo').textContent = 'x' + Math.max(1, g.maxMult); $('r-drift').textContent = num(g.driftPts); $('r-time').textContent = `${Math.floor(g.time / 60)}:${String(Math.floor(g.time % 60)).padStart(2, '0')}`;
    const nm = g.finished.length, nh = g.msHits.length, R = [['Score', g.score, ''], ...(g.hustleBonus ? [['Side hustle bonus', g.hustleBonus, '']] : []),
      ...(nm ? [[nm === 1 ? 'Mission: ' + missionText(g.finished[0]) : `${nm} missions complete`, g.finished.reduce((a, m) => a + m.reward, 0), ' ready']] : []),
      ...((g.perFinished || []).map(({ kind, m }) => [(kind === 'd' ? 'Daily: ' : 'Weekly: ') + perText(m), m.reward, ' ready'])),
      ...(nh ? [[nh === 1 ? `Milestone: ${g.msHits[0].m.name} ${ROMAN[g.msHits[0].tier]}` : `${nh} milestones reached`, g.msHits.reduce((a, h) => a + h.pay, 0), ' ready']] : [])];
    $('r-rewards').innerHTML = R.length > 1 ? R.map(() => '<li><span></span><em></em></li>').join('') : ''; if (R.length > 1) [...$('r-rewards').children].forEach((li, i) => { li.firstChild.textContent = R[i][0]; li.lastChild.textContent = '+' + num(R[i][1]) + R[i][2]; });
    $('r-bank').textContent = `${num(g.earned)} Guap earned. You have ${num(save.points)}.`; const n = readyCount(); $('r-collect').textContent = n ? `Collect ${n} reward${n > 1 ? 's' : ''}` : ''; $('r-collect').hidden = !n;
    const c = CARS.filter(q => !q.ex && !save.owned.includes(q.id) && q.price <= save.points).pop(); $('r-unlock').textContent = c ? `You can afford the ${c.short}. Open the garage` : ''; if (c) this.jump = c.id;
    this.show('results', false); const t0 = performance.now(), e = $('r-score'), f = () => { const q = clamp((performance.now() - t0) / 1100); e.textContent = num(g.score * (1 - (1 - q) ** 3)); if (q < 1 && this.screen === 'results') requestAnimationFrame(f); else e.textContent = num(g.score); }; f();
  },
};
