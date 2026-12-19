// Every texture in the game is painted here on a canvas at load time. Business names and ads are invented.
import * as THREE from 'three';
import { rng, clamp } from './mesh.js';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, o = {}) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.anisotropy = o.aniso ?? 8;
  return t;
};
const COND = '"Barlow Condensed","Arial Narrow",sans-serif', BLOCK = 'Anton,Impact,sans-serif', TAG = '"Sedgwick Ave Display","Comic Sans MS",cursive', NEON = 'Monoton,Impact,sans-serif';

function grain(g, w, h, amount, r, size = 2) {
  for (let i = 0; i < w * h / (size * size) * amount; i++) {
    const v = r() > .5 ? 255 : 0;
    g.fillStyle = `rgba(${v},${v},${v},${r() * .09})`;
    g.fillRect(r() * w, r() * h, size * (1 + r()), size * (1 + r()));
  }
}
function fit(g, text, font, size, maxW) {
  g.font = font.replace('$', size);
  const w = g.measureText(text).width;
  if (w > maxW) g.font = font.replace('$', Math.floor(size * maxW / w));
}

// ---------------------------------------------------------------- road
export const ROAD_W = 24, ROAD_T = 24.4, LANE = 3.7;
export function roadTexture() {
  const W = 1024, H = 1024, [c, g] = canvas(W, H), r = rng(7), px = W / ROAD_W, py = H / ROAD_T;
  g.fillStyle = '#26262a'; g.fillRect(0, 0, W, H);
  grain(g, W, H, .55, r, 2);
  for (let i = -2; i <= 2; i++) { // oil line in the middle of each lane, polished wheel tracks at the sides
    const x = W / 2 + i * LANE * px;
    const gr = g.createLinearGradient(x - 40, 0, x + 40, 0);
    gr.addColorStop(0, 'rgba(5,5,6,0)'); gr.addColorStop(.5, 'rgba(5,5,6,.5)'); gr.addColorStop(1, 'rgba(5,5,6,0)');
    g.fillStyle = gr; g.fillRect(x - 40, 0, 80, H);
    for (const o of [-.8, .8]) { const a = x + o * px; const q = g.createLinearGradient(a - 14, 0, a + 14, 0); q.addColorStop(0, 'rgba(90,90,96,0)'); q.addColorStop(.5, 'rgba(90,90,96,.22)'); q.addColorStop(1, 'rgba(90,90,96,0)'); g.fillStyle = q; g.fillRect(a - 14, 0, 28, H); }
  }
  for (let i = 0; i < 14; i++) { // patches
    g.fillStyle = `rgba(${r() > .5 ? '12,12,14' : '58,57,58'},${.15 + r() * .25})`;
    g.fillRect(r() * W, r() * H, 30 + r() * 130, 30 + r() * 190);
  }
  g.lineWidth = 2.2; // tar snakes
  for (let i = 0; i < 16; i++) {
    g.strokeStyle = 'rgba(4,4,5,.85)'; g.beginPath(); let x = r() * W, y = r() * H; g.moveTo(x, y);
    for (let k = 0; k < 9; k++) { x += (r() - .5) * 44; y += r() * 42; g.lineTo(x, y); } g.stroke();
  }
  const paint = (x, y, w, h, col) => {
    g.fillStyle = col; g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(28,28,30,.8)';
    for (let i = 0; i < w * h / 34; i++) g.fillRect(x + r() * w, y + r() * h, 1 + r() * 3, 1 + r() * 5);
  };
  for (let i = -1; i <= 2; i++) { // lane dashes
    const x = W / 2 + (i - .5) * LANE * px - 3.5;
    for (let k = 0; k < 2; k++) paint(x, k * H / 2 + 40, 7, 3.7 * py, '#c9c7bd');
  }
  paint(W / 2 - 2.5 * LANE * px - 4, 0, 8, H, '#b98a25');
  paint(W / 2 + 2.5 * LANE * px - 4, 0, 8, H, '#b9b7ae');
  return tex(c, { aniso: 16 });
}

export function concreteTexture(tint = '#6d6a63', seed = 3, stains = 70) {
  const S = 512, [c, g] = canvas(S, S), r = rng(seed);
  g.fillStyle = tint; g.fillRect(0, 0, S, S); grain(g, S, S, .7, r, 2);
  for (let i = 0; i < stains; i++) {
    const x = r() * S, y = r() * S, l = 40 + r() * 200, w = 3 + r() * 16;
    const q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(10,9,8,.34)'); q.addColorStop(1, 'rgba(10,9,8,0)');
    g.fillStyle = q; g.fillRect(x, y, w, l);
  }
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.strokeRect(0, 0, S, S);
  return tex(c);
}

// ---------------------------------------------------------------- graffiti walls: 4 rows, each 40 m x 5 m
export const GRAF_ROWS = 4;
export function graffitiTexture() {
  const W = 2048, RH = 256, [c, g] = canvas(W, RH * GRAF_ROWS), r = rng(21);
  const words = ['SMOG', 'NITEOWL', 'LOWKEY', 'EASTSIDE', 'CUTNUP', 'SLEEPLESS', 'PALMA', 'REDEYE', 'HALO', 'FADED', 'VENOM', 'OSO', 'GHOST', 'ONE WAY', 'RUIN', 'DUSK'];
  const pal = [['#d8571b', '#f1b93b'], ['#2f8fbf', '#9fe0f2'], ['#a3191f', '#ef7a52'], ['#5a7d4e', '#c9d18a'], ['#c9c4b4', '#7a7669'], ['#7b2c6b', '#ea7a9f'], ['#d8a321', '#f5e3a0']];
  let wi = 0;
  for (let row = 0; row < GRAF_ROWS; row++) {
    g.save(); g.beginPath(); g.rect(0, row * RH, W, RH); g.clip(); g.translate(0, row * RH);
    g.fillStyle = ['#57534b', '#4a4844', '#5d564a', '#46484a'][row]; g.fillRect(0, 0, W, RH); grain(g, W, RH, .6, r, 2);
    for (let x = 0; x < W; x += 128) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, 0, 2, RH); }
    for (let i = 0; i < 8; i++) { g.fillStyle = ['#6e6a60', '#3d3c3a', '#78684e'][i % 3]; g.globalAlpha = .55; g.fillRect(r() * W, 60 + r() * 90, 90 + r() * 200, 60 + r() * 90); g.globalAlpha = 1; } // buffed-over paint
    for (let i = 0; i < 34; i++) { // quick handstyles
      g.save(); g.translate(r() * W, 40 + r() * 200); g.rotate((r() - .5) * .3);
      g.font = `${22 + r() * 46}px ${TAG}`; g.fillStyle = r.pick(['#101010', '#b7b4aa', '#8d1518', '#1d5f86', '#c9922a']); g.globalAlpha = .75;
      g.fillText(r.pick(words).toLowerCase(), 0, 0); g.restore();
    }
    let x = 30 + r() * 120;
    while (x < W - 380) { // big pieces
      const word = words[wi++ % words.length], p = r.pick(pal), size = 150 + r() * 46;
      g.font = `${size}px ${TAG}`; const w = g.measureText(word).width;
      g.save(); g.translate(x, 205); g.rotate((r() - .5) * .05); g.lineJoin = 'round';
      g.fillStyle = p[0]; g.globalAlpha = .2; g.beginPath(); g.ellipse(w / 2, -60, w * .62, 100, 0, 0, 7); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = '#0c0b0b'; g.lineWidth = 26; g.strokeText(word, 7, 7);
      g.strokeStyle = p[1]; g.lineWidth = 13; g.strokeText(word, 0, 0);
      const q = g.createLinearGradient(0, -size * .8, 0, 0); q.addColorStop(0, p[1]); q.addColorStop(.55, p[0]); q.addColorStop(1, '#17100e');
      g.fillStyle = q; g.fillText(word, 0, 0);
      g.strokeStyle = '#0c0b0b'; g.lineWidth = 3; g.strokeText(word, 0, 0);
      for (let i = 0; i < 12; i++) { g.fillStyle = p[0]; g.globalAlpha = .75; g.fillRect(r() * w, -10, 2 + r() * 2, 15 + r() * 40); }
      g.restore(); x += w + 60 + r() * 260;
    }
    const sh = g.createLinearGradient(0, 0, 0, RH); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(.35, 'rgba(0,0,0,0)'); sh.addColorStop(.8, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.6)');
    g.fillStyle = sh; g.fillRect(0, 0, W, RH); g.restore();
  }
  return tex(c);
}

// ---------------------------------------------------------------- windows. Returns [colour, light] maps; one tile = 8 x 8 windows
export function windowTextures(kind) {
  const N = 8, S = 512, u = S / N, [c, g] = canvas(S, S), [e, h] = canvas(S, S), r = rng(kind * 91 + 5);
  const wall = ['#2c2a28', '#1d2126', '#3a322b'][kind], lit = [['#ffb45e', '#ffd9a0', '#ff9a3c'], ['#cfe4ff', '#ffe9c4', '#9fc4f2'], ['#ffc069', '#ffe0ae', '#8fd0c0']][kind];
  g.fillStyle = wall; g.fillRect(0, 0, S, S); grain(g, S, S, .5, r); h.fillStyle = '#000'; h.fillRect(0, 0, S, S);
  for (let y = 0; y < N; y++) {
    const floorOn = r() < (kind === 1 ? .3 : 0);
    for (let x = 0; x < N; x++) {
      const px = x * u + (kind === 1 ? 4 : u * .2), py = y * u + (kind === 1 ? 14 : u * .2), w = kind === 1 ? u - 8 : u * .6, hh = kind === 1 ? u - 24 : u * .58;
      g.fillStyle = '#08090b'; g.fillRect(px, py, w, hh);
      if (r() < (floorOn ? .85 : [.3, .16, .34][kind])) {
        const col = r.pick(lit); h.globalAlpha = .35 + r() * .65; h.fillStyle = col; h.fillRect(px, py, w, hh);
        h.globalAlpha = .55; h.fillStyle = '#000'; if (r() < .5) h.fillRect(px, py, w, hh * r() * .6); h.globalAlpha = 1;
      }
      if (kind !== 1) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(px, py + hh, w, 4); }
    }
  }
  return [tex(c), tex(e)];
}

// ---------------------------------------------------------------- neon shop signs: 4 x 8 atlas
export const SIGN_COLS = 4, SIGN_ROWS = 8;
export function signTexture() {
  const W = 2048, H = 1024, cw = W / SIGN_COLS, ch = H / SIGN_ROWS, [c, g] = canvas(W, H);
  const O = '#ff7a1c', Y = '#ffcf4a', R = '#ff2a22', B = '#39c0ff', G = '#6fd08a', WH = '#fff1da';
  const list = [
    ['LIQUOR', R, 'b'], ['TACOS EL PRIMO', Y, 'p', '#7c1512'], ['24 HR DONUTS', O, 'n'], ['PAWN', Y, 'b'],
    ['MOTEL', B, 'n'], ['CHECKS CASHED', '#121212', 'p', '#e8b52c'], ['AUTO GLASS', WH, 'p', '#1d3f66'], ['LAVANDERIA', B, 'b'],
    ['SMOG CHECK', '#101010', 'p', '#dcd6c4'], ['LLANTAS  TIRES', Y, 'p', '#1b1b1d'], ['PAN DULCE', '#ff8fb0', 'n'], ['RAMEN', R, 'n'],
    ['KARAOKE', '#ff5da2', 'n'], ['BAIL BONDS 24/7', WH, 'p', '#8c1216'], ['TATTOO', R, 'b'], ['OPEN 24 HOURS', G, 'b'],
    ['CAR WASH', B, 'p', '#f0efe6'], ['JOYERIA', Y, 'n'], ['CARNICERIA', WH, 'p', '#a11a1a'], ['SELF STORAGE', WH, 'p', '#b4541a'],
    ['NITE MARKET', G, 'n'], ['POOL HALL', O, 'b'], ['GASOLINE', R, 'p', '#f3ead2'], ['ICE COLD BEER', B, 'b'],
    ['PSYCHIC', '#c08bff', 'n'], ['MARISCOS', B, 'p', '#f2efe2'], ['BURGERS', Y, 'p', '#a0220f'], ['BODY SHOP', WH, 'p', '#2c3a2c'],
    ['NO VACANCY', R, 'b'], ['COFFEE', O, 'n'], ['MUFFLERS', '#111', 'p', '#e0a61f'], ['RECORDS', B, 'n'],
  ];
  list.forEach(([t, col, kind, bg], i) => {
    const x = (i % SIGN_COLS) * cw, y = Math.floor(i / SIGN_COLS) * ch;
    g.save(); g.beginPath(); g.rect(x, y, cw, ch); g.clip(); g.translate(x, y);
    g.fillStyle = kind === 'p' ? bg : '#0b0a0b'; g.fillRect(0, 0, cw, ch); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (kind === 'p') {
      g.strokeStyle = col; g.lineWidth = 5; g.strokeRect(8, 8, cw - 16, ch - 16); g.fillStyle = col;
      fit(g, t, `$px ${BLOCK}`, 82, cw - 50); g.fillText(t, cw / 2, ch / 2 + 4);
      const r = rng(i); g.fillStyle = 'rgba(0,0,0,.28)'; for (let k = 0; k < 60; k++) g.fillRect(r() * cw, r() * ch, 2 + r() * 10, 2 + r() * 20); g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, 0, cw, ch);
    } else {
      g.shadowColor = col; g.shadowBlur = 26; g.strokeStyle = col; g.lineWidth = 4; g.strokeRect(12, 12, cw - 24, ch - 24);
      fit(g, t, `$px ${kind === 'n' ? NEON : BLOCK}`, kind === 'n' ? 74 : 84, cw - 60);
      g.fillStyle = col; g.fillText(t, cw / 2, ch / 2 + 5); g.shadowBlur = 8; g.globalAlpha = .55; g.fillStyle = '#fff'; g.fillText(t, cw / 2, ch / 2 + 5);
    }
    g.restore();
  });
  return tex(c, { clamp: true });
}

// ---------------------------------------------------------------- billboards: 2 x 4 atlas
export function billboardTexture() {
  const W = 2048, H = 2048, cw = 1024, ch = 512, [c, g] = canvas(W, H);
  const cell = (i, f) => { g.save(); g.translate((i % 2) * cw, Math.floor(i / 2) * ch); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); f(); g.restore(); };
  const T = (t, x, y, s, col, font = BLOCK, al = 'left', mw = 940) => { g.textAlign = al; g.textBaseline = 'alphabetic'; fit(g, t, `$px ${font}`, s, mw); g.fillStyle = col; g.fillText(t, x, y); };
  cell(0, () => { g.fillStyle = '#e9b71f'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#a3131a'; g.fillRect(0, 0, 330, ch); T('REAR', 40, 190, 130, '#fff'); T('ENDED?', 40, 320, 130, '#fff', BLOCK, 'left', 270); T('LOPEZ & LOUD', 370, 220, 150, '#17130f', BLOCK, 'left', 620); T('We yell so you don\u2019t have to', 374, 310, 60, '#17130f', COND, 'left', 600); T('CALL  555-0199', 370, 440, 110, '#a3131a', BLOCK, 'left', 620); });
  cell(1, () => { const q = g.createLinearGradient(0, 0, 0, ch); q.addColorStop(0, '#2a0d33'); q.addColorStop(.55, '#c9411f'); q.addColorStop(1, '#f5a637'); g.fillStyle = q; g.fillRect(0, 0, cw, ch); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(760, 330, 150, 0, 7); g.fill(); g.fillStyle = q; for (let i = 0; i < 6; i++) g.fillRect(600, 300 + i * 34, 330, 6 + i * 3); T('SUNBURN', 50, 220, 190, '#fff4dc', BLOCK, 'left', 620); T('99.9 FM  ALL NIGHT', 54, 320, 84, '#ffd36a', BLOCK, 'left', 560); });
  cell(2, () => { g.fillStyle = '#0d1013'; g.fillRect(0, 0, cw, ch); T('THE LAST', 60, 210, 170, '#d9d4c5'); T('EXIT', 60, 400, 210, '#c4161c'); g.fillStyle = '#c4161c'; g.fillRect(560, 0, 8, ch); for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(255,${120 + i * 20},40,${.2 + i * .12})`; g.beginPath(); g.arc(780, 270, 210 - i * 38, 0, 7); g.fill(); } g.fillStyle = '#0d1013'; g.fillRect(560, 330, 470, 190); T('ONLY IN THEATERS', 600, 440, 60, '#d9d4c5', COND); });
  cell(3, () => { g.fillStyle = '#b4141a'; g.fillRect(0, 0, cw, ch); g.strokeStyle = '#f5e8cf'; g.lineWidth = 14; g.beginPath(); g.moveTo(0, 400); g.bezierCurveTo(300, 250, 600, 560, 1024, 330); g.stroke(); T('Angelena', 60, 270, 230, '#f8edd5', TAG, 'left', 700); T('COLA', 720, 270, 150, '#f8edd5'); T('COLD SINCE FOREVER', 60, 470, 62, '#f5c85a', BLOCK); });
  cell(4, () => { g.fillStyle = '#12303c'; g.fillRect(0, 0, cw, ch); T('SLEEP IS', 60, 190, 150, '#eae3d0'); T('FOR MIAMI.', 60, 350, 170, '#eae3d0'); T('MIDNIGHT OIL COFFEE', 60, 450, 66, '#ff9330', BLOCK); g.fillStyle = '#eae3d0'; g.fillRect(800, 150, 140, 220); g.fillStyle = '#ff9330'; g.fillRect(800, 220, 140, 70); });
  cell(5, () => { g.fillStyle = '#ded8c8'; g.fillRect(0, 0, cw, ch); T('405?', 60, 260, 240, '#191a1c'); T('NAH.', 560, 260, 240, '#c4161c', BLOCK, 'left', 420); T('TAKE SURFACE STREETS  /  ROUTEY APP', 60, 400, 70, '#191a1c', COND, 'left', 900); });
  cell(6, () => { g.fillStyle = '#1b2a1e'; g.fillRect(0, 0, cw, ch); T('MIDNIGHT TOW', 60, 230, 180, '#ffc83d'); T('WE ALREADY KNOW WHERE YOU ARE', 60, 350, 70, '#e7e2d2', BLOCK); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#111' : '#ffc83d'; g.beginPath(); g.moveTo(i * 90, 512); g.lineTo(i * 90 + 60, 430); g.lineTo(i * 90 + 150, 430); g.lineTo(i * 90 + 90, 512); g.fill(); } });
  cell(7, () => { g.fillStyle = '#0a0a0c'; g.fillRect(0, 0, cw, ch); g.shadowColor = '#39c0ff'; g.shadowBlur = 40; T('DRIVE', 70, 250, 220, '#8fdcff', NEON, 'left', 860); g.shadowColor = '#ff6a1c'; T('LIKE NOBODY\u2019S MERGING', 70, 390, 90, '#ffa24a', BLOCK, 'left', 860); g.shadowBlur = 0; });
  const r = rng(4); g.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 900; i++) g.fillRect(r() * W, r() * H, 2 + r() * 4, 10 + r() * 60);
  return tex(c, { clamp: true });
}

// ---------------------------------------------------------------- freeway signs: 2 x 5 atlas
export const FWY_ROWS = 5;
export function freewayTexture() {
  const W = 2048, H = 1920, cw = 1024, ch = 384, [c, g] = canvas(W, H);
  const shield = (x, y, n, s = 1) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#f4f3ee'; g.beginPath(); g.moveTo(0, -62); g.bezierCurveTo(30, -48, 52, -54, 60, -58); g.bezierCurveTo(86, 10, 50, 50, 0, 72); g.bezierCurveTo(-50, 50, -86, 10, -60, -58); g.bezierCurveTo(-52, -54, -30, -48, 0, -62); g.fill();
    g.fillStyle = '#1b3d7a'; g.beginPath(); g.moveTo(0, -20); g.lineTo(62, -20); g.bezierCurveTo(66, 16, 40, 44, 0, 62); g.bezierCurveTo(-40, 44, -66, 16, -62, -20); g.fill(); g.fillStyle = '#a3161b'; g.fillRect(-58, -48, 116, 24);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${n.length > 2 ? 48 : 62}px ${COND}`; g.fillText(n, 0, 10); g.restore();
  };
  const list = [
    [['Los Angeles', 'Civic Center'], '5', ''], [['Santa Monica'], '10', 'WEST'], [['Soto St', '1/2 MILE'], '', 'EXIT 135B'], [['Hollywood', 'Ventura'], '101', 'NORTH'],
    [['Alameda St'], '', 'EXIT ONLY'], [['Long Beach'], '710', 'SOUTH'], [['Cesar E Chavez Ave', '1 MILE'], '', 'EXIT 2A'], [['Pasadena'], '110', 'NORTH'],
    [['4th St', 'Whittier Blvd'], '', 'EXIT 134C'], [['Sunset Blvd'], '', '3/4 MILE'],
  ];
  list.forEach(([lines, n, extra], i) => {
    const x = (i % 2) * cw, y = Math.floor(i / 2) * ch;
    g.save(); g.translate(x, y); g.fillStyle = '#14492f'; g.fillRect(0, 0, cw, ch); g.strokeStyle = '#e9ebe4'; g.lineWidth = 9; g.beginPath(); g.roundRect(14, 14, cw - 28, ch - 28, 26); g.stroke();
    const left = n ? 250 : 60; if (n) shield(140, ch / 2, n, 1.45);
    g.fillStyle = '#f0f1ea'; g.textAlign = 'left'; g.textBaseline = 'middle';
    const only = extra === 'EXIT ONLY', top = extra && !only ? 78 : 0;
    if (top) { g.font = `600 62px ${COND}`; g.fillText(extra, left, 72); }
    const hh = (ch - top - (only ? 100 : 0)) / (lines.length + .35);
    lines.forEach((t, k) => { fit(g, t, `600 $px ${COND}`, lines.length > 1 ? 112 : 136, cw - left - 50); g.fillText(t, left, top + hh * (k + .66)); });
    if (only) { g.fillStyle = '#e2b21f'; g.fillRect(22, ch - 116, cw - 44, 94); g.fillStyle = '#16150f'; g.font = `700 82px ${COND}`; g.textAlign = 'center'; g.fillText('EXIT      ONLY', cw / 2, ch - 66); }
    g.restore();
  });
  const r = rng(9); for (let i = 0; i < 5; i++) { g.save(); g.translate(200 + r() * 1500, 200 + r() * 1500); g.rotate(-.1); g.font = `${90 + r() * 60}px ${TAG}`; g.fillStyle = 'rgba(10,10,10,.8)'; g.fillText(r.pick(['smog', 'oso', 'redeye', 'halo']), 0, 0); g.restore(); }
  return tex(c, { clamp: true });
}

// ---------------------------------------------------------------- skyline strip (wraps around the horizon)
export function skylineTexture() {
  const W = 4096, H = 512, [c, g] = canvas(W, H), r = rng(77);
  const tower = (x, w, h, o = {}) => {
    const y = H - h, q = g.createLinearGradient(0, y, 0, H); q.addColorStop(0, o.col || '#0d0f14'); q.addColorStop(1, '#2a1c12'); g.fillStyle = q;
    if (o.shape === 'round') { g.fillRect(x, y + 26, w, h); g.fillRect(x + w * .1, y + 12, w * .8, 20); g.fillRect(x + w * .2, y, w * .6, 20); }
    else if (o.shape === 'sail') { g.beginPath(); g.moveTo(x, H); g.lineTo(x, y + 50); g.quadraticCurveTo(x + w * .7, y + 30, x + w, y); g.lineTo(x + w, H); g.fill(); g.fillRect(x + w - 3, y - 70, 3, 80); }
    else if (o.shape === 'hall') { g.fillRect(x - w * .6, H - h * .35, w * 2.2, h); g.fillRect(x, y + 30, w, h); g.beginPath(); g.moveTo(x, y + 30); g.lineTo(x + w / 2, y - 8); g.lineTo(x + w, y + 30); g.fill(); }
    else g.fillRect(x, y, w, h);
    const step = 5, warm = r() > .45;
    for (let yy = y + (o.shape ? 40 : 8); yy < H; yy += step + 1) { const floor = r() < .2; for (let xx = x + 3; xx < x + w - 3; xx += step) if (r() < (floor ? .8 : .2)) { g.fillStyle = warm ? `rgba(255,${170 + r() * 50},${80 + r() * 70},${.3 + r() * .6})` : `rgba(${170 + r() * 50},215,255,${.25 + r() * .5})`; g.fillRect(xx, yy, 2.4, 2.4); } }
    if (o.crown) { g.fillStyle = o.crown; g.shadowColor = o.crown; g.shadowBlur = 16; g.fillRect(x + w * .18, y + 8, w * .64, 4); g.shadowBlur = 0; }
    if (h > 250) { g.fillStyle = '#ff2a1a'; g.shadowColor = '#ff2a1a'; g.shadowBlur = 12; g.beginPath(); g.arc(x + w / 2, y - 2, 2.6, 0, 7); g.fill(); g.shadowBlur = 0; }
  };
  for (const base of [0, 2048]) {
    for (let i = 0; i < 70; i++) tower(base + r() * 2000, 18 + r() * 44, 22 + r() * 60); // low sprawl
    const m = base + 760;
    for (let i = 0; i < 22; i++) tower(m - 240 + r() * 820, 30 + r() * 34, 100 + r() * 130);
    tower(m + 40, 58, 372, { shape: 'round', crown: '#fff0cf' }); tower(m + 150, 66, 400, { shape: 'sail', crown: '#58c7ff' }); tower(m - 40, 54, 300, { crown: '#ff9a3c' }); tower(m + 250, 60, 318); tower(m + 330, 50, 280, { crown: '#d5e6ff' });
    tower(m - 110, 52, 262); tower(m + 420, 56, 236, { crown: '#ff3a26' }); tower(m - 210, 34, 206, { shape: 'hall' }); tower(m + 100, 44, 288); tower(m + 500, 46, 190);
  }
  const t = tex(c, { aniso: 4 }); t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

/** Round soft glow. */
export function glowTexture(pow = 2) {
  const S = 128, [c, g] = canvas(S, S), im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const d = Math.hypot(x - 63.5, y - 63.5) / 63.5, v = Math.pow(clamp(1 - d), pow) * 255, i = (y * S + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); return tex(c, { clamp: true, linear: true });
}

export function plateTexture() {
  const [c, g] = canvas(256, 128); g.fillStyle = '#f2f0e8'; g.fillRect(0, 0, 256, 128);
  g.textAlign = 'center'; g.fillStyle = '#b4232a'; g.font = `34px ${TAG}`; g.fillText('California', 128, 34); g.fillStyle = '#1c2a55'; g.font = `700 78px ${COND}`; g.fillText('CUT N UP', 128, 104); return tex(c, { clamp: true });
}

export function garageFloorTexture() {
  const S = 1024, [c, g] = canvas(S, S), r = rng(12); g.fillStyle = '#2b2a29'; g.fillRect(0, 0, S, S); grain(g, S, S, .6, r, 2);
  for (let i = 0; i < 24; i++) { const x = r() * S, y = r() * S, R = 20 + r() * 90, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(0,0,0,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
  g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, S); g.moveTo(0, i * 256); g.lineTo(S, i * 256); g.stroke(); }
  g.strokeStyle = '#a8761f'; g.lineWidth = 9; g.strokeRect(330, 190, 364, 644); return tex(c);
}

/** Lit shop interiors: 4 x 2 atlas of shelves, posters, shutters and people. */
export function storeTexture() {
  const cw = 256, ch = 192, [c, g] = canvas(cw * 4, ch * 2), r = rng(31), C = ['#c43b22', '#e0a52c', '#3f7fa0', '#5d7f4a', '#d9d2bf', '#7b3f6a', '#d9702a'];
  for (let i = 0; i < 8; i++) {
    g.save(); g.translate((i % 4) * cw, Math.floor(i / 4) * ch); g.beginPath(); g.rect(0, 0, cw, ch); g.clip();
    const q = g.createLinearGradient(0, 0, 0, ch); q.addColorStop(0, '#fff0cc'); q.addColorStop(.25, '#c99a5c'); q.addColorStop(1, '#4a3018'); g.fillStyle = q; g.fillRect(0, 0, cw, ch);
    if (i % 4 !== 3) for (let s = 0; s < 4; s++) { const y = 44 + s * 38; g.fillStyle = 'rgba(30,18,10,.75)'; g.fillRect(0, y + 26, cw, 5); let x = 4; while (x < cw - 8) { const w = 5 + r() * 12, h = 10 + r() * 15; g.fillStyle = r.pick(C); g.globalAlpha = .8; g.fillRect(x, y + 26 - h, w, h); g.globalAlpha = 1; x += w + 2; } }
    if (i % 4 === 3) { g.fillStyle = '#3a2413'; g.fillRect(0, 120, cw, 20); for (let k = 0; k < 4; k++) { g.fillStyle = '#ffe6a8'; g.beginPath(); g.arc(34 + k * 62, 44, 9, 0, 7); g.fill(); g.fillStyle = '#2a1a10'; g.fillRect(33 + k * 62, 0, 2, 36); } }
    for (let k = 0; k < 1 + i % 3; k++) { const x = 30 + r() * 190; g.fillStyle = '#160e09'; g.beginPath(); g.arc(x, 86, 11, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - 17, 98, 34, 100, 12); g.fill(); }
    for (let k = 0; k < 3; k++) { const x = r() * 220, y = 20 + r() * 80; g.fillStyle = r.pick(C); g.fillRect(x, y, 34, 44); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x + 5, y + 7, 24, 6); g.fillRect(x + 5, y + 18, 16, 4); }
    if (i % 3 === 1) { g.strokeStyle = 'rgba(15,10,8,.9)'; g.lineWidth = 3; for (let x = 0; x < cw; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, ch); g.stroke(); } }
    g.fillStyle = '#17110d'; g.fillRect(0, 0, cw, 7); g.fillRect(0, 0, 7, ch); g.fillRect(cw - 7, 0, 7, ch); g.fillRect(cw / 2 - 3, 0, 6, ch); g.fillRect(0, ch - 22, cw, 22); g.restore();
  }
  return tex(c, { clamp: true });
}

// ---------------------------------------------------------------- liveries (side graphics) and stickers. All original artwork.
import { LIVERIES, STICKERS } from './cosmetics.js';
const flameShape = (g, x0, y0, len, h, n, r) => { g.beginPath(); g.moveTo(x0, y0 - h / 2); for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = y0 - h / 2 + h * t, l = len * (.55 + .45 * Math.sin(t * Math.PI)) * (.8 + r() * .35); g.quadraticCurveTo(x0 - l * .5, y - h / n * .9, x0 - l, y - h / n * .2); g.quadraticCurveTo(x0 - l * .55, y + h / n * .2, x0 - l * .35, y + h / n * .5); } g.lineTo(x0, y0 + h / 2); g.closePath(); };
function paisley(g, x, y, s, a) { // a teardrop paisley with a curled tail and dot border
  g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, s); g.bezierCurveTo(-s * 1.2, s * .9, -s * 1.1, -s * .6, 0, -s * .7); g.bezierCurveTo(s * .9, -s * .8, s * 1.1, -s * 1.6, s * .4, -s * 1.9); g.bezierCurveTo(s * 1.6, -s * 1.3, s * 1.3, s * .9, 0, s); g.lineWidth = Math.max(1.5, s * .12); g.stroke();
  g.beginPath(); g.arc(-s * .15, s * .15, s * .35, 0, 7); g.fill(); for (let i = 0; i < 7; i++) { const t = i / 6; g.beginPath(); g.arc(-s * .75 + t * s * 1.1, -s * .2 + Math.sin(t * 3) * s * .5, s * .08, 0, 7); g.fill(); } g.restore();
}
function palm(g, x, y, h) { g.save(); g.lineCap = 'round'; g.strokeStyle = g.fillStyle; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - h / 2, x + 2, y - h); g.stroke(); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .45; g.beginPath(); g.moveTo(x + 2, y - h); g.quadraticCurveTo(x + 2 + Math.cos(a) * 14, y - h + Math.sin(a) * 14 - 6, x + 2 + Math.cos(a) * 24, y - h + Math.sin(a) * 18 + 6); g.lineWidth = 2.5; g.stroke(); } g.restore(); }
export function liveryTexture() {
  const cw = 512, ch = 128, [c, g] = canvas(cw * 4, ch * 8);
  const draw = {
    stripes() { for (const y of [38, 76]) { g.fillStyle = '#0c0c0c'; g.fillRect(0, y - 3, cw, 20); g.fillStyle = '#f1efe8'; g.fillRect(0, y, cw, 14); } },
    checker() { for (let x = 0; x < 13; x++) for (let y = 0; y < 5; y++) { g.globalAlpha = Math.min(1, (x + 1) / 6); if ((x + y) % 2) { g.fillStyle = '#0d0d0d'; } else g.fillStyle = '#f2f0ea'; g.fillRect(cw - (x + 1) * 24, 24 + y * 16, 24, 16); } g.globalAlpha = 1; },
    number() { g.fillStyle = '#f2efe6'; g.beginPath(); g.arc(cw / 2, 64, 56, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#0c0c0c'; g.stroke(); g.fillStyle = '#101010'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `78px ${BLOCK}`; g.fillText('213', cw / 2, 68); g.fillStyle = '#c4161c'; g.fillRect(0, 58, cw / 2 - 66, 12); g.fillRect(cw / 2 + 66, 58, cw, 12); },
    fade() { const q = g.createLinearGradient(0, 0, cw, 0); q.addColorStop(0, '#ffb52e00'); q.addColorStop(.35, '#ffb52e'); q.addColorStop(.7, '#ff4a6a'); q.addColorStop(1, '#8a3cff'); for (let i = 0; i < 6; i++) { g.fillStyle = q; g.fillRect(0, 26 + i * 14, cw, 12 - i * 1.6); } g.fillStyle = '#16080f'; for (const x of [150, 330, 360]) { g.fillRect(x, 30, 4, 80); for (let k = 0; k < 7; k++) { g.save(); g.translate(x + 2, 30); g.rotate(-1.3 + k * .43); g.beginPath(); g.ellipse(20, 0, 22, 4, 0, 0, 7); g.fill(); g.restore(); } } },
    splatter() { const r = rng(5); for (let i = 0; i < 60; i++) { g.fillStyle = r.pick(['#ff2a8a', '#22d3ff', '#ffe02a', '#111']); const x = 40 + r() * 440, y = 20 + r() * 90, s = 4 + r() * 22; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + (r() - .5) * s * 3, y + (r() - .5) * s * 2, s * .2, 0, 7); g.fill(); } if (r() < .3) g.fillRect(x - 1.5, y, 3, 20 + r() * 20); } },
    bolt() { g.beginPath(); g.moveTo(0, 60); g.lineTo(200, 50); g.lineTo(180, 80); g.lineTo(380, 40); g.lineTo(350, 74); g.lineTo(cw, 58); g.lineTo(350, 92); g.lineTo(372, 62); g.lineTo(170, 102); g.lineTo(192, 74); g.lineTo(0, 76); g.closePath(); g.lineWidth = 8; g.strokeStyle = '#0b0b0b'; g.stroke(); g.fillStyle = '#ffd21e'; g.fill(); },
    pinstripe() { g.lineCap = 'round'; for (const [col, w] of [['#d9b44a', 5], ['#f4ead2', 2]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(20, 64); g.bezierCurveTo(140, 10, 200, 120, 256, 64); g.bezierCurveTo(312, 10, 372, 120, 492, 64); g.stroke(); for (const s of [1, -1]) { g.beginPath(); g.ellipse(256, 64 + s * 26, 34, 14, 0, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(20, 64); g.lineTo(0, 64); g.stroke(); } },
    tiger() { const r = rng(8); g.fillStyle = '#0d0b0a'; for (let i = 0; i < 9; i++) { const x = 30 + i * 52 + r() * 14, top = r() < .5; g.beginPath(); g.moveTo(x - 12, top ? 0 : 128); g.quadraticCurveTo(x + 20, 64, x + 4 + r() * 14, top ? 90 : 38); g.quadraticCurveTo(x + 6, 64, x + 16, top ? 0 : 128); g.fill(); } },
    flames() { const r = rng(3); for (const [col, k] of [['#a8140c', 1], ['#ff6a12', .78], ['#ffd34a', .52]]) { g.fillStyle = col; flameShape(g, cw, 64, cw * .95 * k, 104 * k + 10, 7, r); g.fill(); } g.lineWidth = 3; g.strokeStyle = '#2a0503'; flameShape(g, cw, 64, cw * .95, 114, 7, rng(3)); g.stroke(); },
    piece() { g.save(); g.translate(20, 104); g.rotate(-.03); g.font = `112px ${TAG}`; g.lineJoin = 'round'; g.strokeStyle = '#0c0b0b'; g.lineWidth = 22; g.strokeText('EASTSIDE', 6, 6); g.strokeStyle = '#9fe0f2'; g.lineWidth = 11; g.strokeText('EASTSIDE', 0, 0); const q = g.createLinearGradient(0, -90, 0, 0); q.addColorStop(0, '#ffe08a'); q.addColorStop(.5, '#ff5a1e'); q.addColorStop(1, '#7a0a2a'); g.fillStyle = q; g.fillText('EASTSIDE', 0, 0); g.restore(); },
    circuit() { const r = rng(9); g.shadowColor = '#3fe8ff'; g.shadowBlur = 10; g.strokeStyle = '#7ff0ff'; g.lineWidth = 3; for (let i = 0; i < 14; i++) { let x = r() * cw, y = 14 + r() * 100; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { if (k % 2) y = Math.max(10, Math.min(118, y + (r() - .5) * 60)); else x += (r() - .3) * 120; g.lineTo(x, y); } g.stroke(); g.fillStyle = '#d8fbff'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } g.shadowBlur = 0; },
    goldleaf() { const q = g.createLinearGradient(0, 0, cw, 128); q.addColorStop(0, '#6a4a10'); q.addColorStop(.3, '#ffe9a0'); q.addColorStop(.5, '#c9961e'); q.addColorStop(.7, '#fff2c0'); q.addColorStop(1, '#8a6214'); g.strokeStyle = q; g.fillStyle = q; g.lineCap = 'round'; g.lineWidth = 7; for (let k = 0; k < 4; k++) { const x0 = 40 + k * 112; g.beginPath(); g.moveTo(x0, 64); g.bezierCurveTo(x0 + 30, 10, x0 + 80, 20, x0 + 70, 56); g.bezierCurveTo(x0 + 62, 80, x0 + 36, 70, x0 + 44, 54); g.stroke(); g.beginPath(); g.moveTo(x0, 64); g.bezierCurveTo(x0 + 30, 118, x0 + 80, 108, x0 + 70, 72); g.stroke(); } g.fillRect(0, 60, cw, 8); },

    // ---- v1.5 street pack
    tags() { const r = rng(41), words = ['CUT', 'LA', 'STINC', '213', 'KR3W', 'OSO', 'EVR', 'TBK', 'WSD', 'GUAP', 'LOCO', '323', 'MSK']; g.lineJoin = 'round';
      for (let i = 0; i < 26; i++) { const x = r() * cw, y = 24 + r() * 86, w = words[Math.floor(r() * words.length)], f = r() < .5 ? TAG : MARK; g.save(); g.translate(x, y); g.rotate((r() - .5) * .5); g.font = `${22 + r() * 30}px ${f}`; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#0d0c0b'; g.strokeText(w, 0, 0); g.fillStyle = r.pick(['#f2ede0', '#e8c11e', '#d6304a', '#3fb6ff', '#7ae05a', '#c08aff']); g.fillText(w, 0, 0); g.restore(); } },
    dripline() { const r = rng(7); g.fillStyle = '#c4161c'; g.fillRect(0, 18, cw, 18); for (let x = 4; x < cw; x += 7 + r() * 14) { const L = 8 + r() * r() * 84, w = 3 + r() * 6; g.beginPath(); g.roundRect(x, 26, w, L, w / 2); g.fill(); g.beginPath(); g.arc(x + w / 2, 26 + L, w * .85, 0, 7); g.fill(); } g.fillStyle = '#ffffff33'; g.fillRect(0, 20, cw, 4); },
    camo() { const r = rng(12); for (const col of ['#5c5b57', '#8b8a84', '#2f2f2e', '#b4b1a8', '#46453f']) { g.fillStyle = col; for (let i = 0; i < 16; i++) { g.beginPath(); const x = r() * cw, y = r() * ch, n = 5 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { const a = k / n * 6.28, d = 10 + r() * 26; g.lineTo(x + Math.cos(a) * d * 1.6, y + Math.sin(a) * d); } g.closePath(); g.fill(); } } },
    throwie() { g.save(); g.translate(cw / 2, 68); g.rotate(-.04); g.font = `104px ${TAG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#0d0c0b'; g.lineWidth = 30; g.strokeText('CUTUP', 4, 5); g.strokeStyle = '#d63b9a'; g.lineWidth = 18; g.strokeText('CUTUP', 0, 0);
      const q = g.createLinearGradient(0, -40, 0, 40); q.addColorStop(0, '#ffffff'); q.addColorStop(.5, '#b9bec6'); q.addColorStop(1, '#6e737b'); g.fillStyle = q; g.fillText('CUTUP', 0, 0); g.fillStyle = '#ffffffcc'; for (const [x, y] of [[-150, -22], [-40, -26], [70, -24], [160, -20]]) { g.beginPath(); g.ellipse(x, y, 9, 4, -.4, 0, 7); g.fill(); } g.restore(); },
    barbedl() { g.strokeStyle = '#1a1a1a'; g.lineWidth = 6; g.lineCap = 'round'; for (const o of [0, 1]) { g.beginPath(); for (let x = 0; x <= cw; x += 8) g.lineTo(x, 64 + Math.sin(x / 26 + o * Math.PI) * 6); g.stroke(); } g.strokeStyle = '#d8d8d2'; g.lineWidth = 2.4; for (const o of [0, 1]) { g.beginPath(); for (let x = 0; x <= cw; x += 8) g.lineTo(x, 63 + Math.sin(x / 26 + o * Math.PI) * 6); g.stroke(); }
      for (let x = 30; x < cw; x += 64) { g.lineWidth = 6; g.strokeStyle = '#1a1a1a'; g.beginPath(); g.moveTo(x - 16, 46); g.lineTo(x + 16, 82); g.moveTo(x + 16, 46); g.lineTo(x - 16, 82); g.stroke(); g.lineWidth = 2.4; g.strokeStyle = '#d8d8d2'; g.stroke(); } },
    bandana() { g.fillStyle = '#101012'; g.fillRect(0, 14, cw, 100); g.strokeStyle = '#f2ede0'; g.fillStyle = '#f2ede0'; for (let x = 20; x < cw; x += 62) for (const [y, f] of [[40, 1], [88, -1]]) paisley(g, x + (f < 0 ? 31 : 0), y, 15, f * .5); g.lineWidth = 2; for (const y of [20, 108]) { g.beginPath(); for (let x = 0; x < cw; x += 10) { g.moveTo(x, y); g.arc(x + 5, y, 2.4, 0, 7); } g.fill(); } },
    murals() { const q = g.createLinearGradient(0, 0, 0, ch); q.addColorStop(0, '#2a1a5a'); q.addColorStop(.45, '#ff5a6a'); q.addColorStop(.75, '#ffb23a'); q.addColorStop(1, '#ffd98a'); g.fillStyle = q; g.fillRect(0, 10, cw, 108); g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(300, 86, 40, Math.PI, 0); g.fill(); g.fillStyle = q; for (let i = 0; i < 4; i++) g.fillRect(250, 66 + i * 6, 100, 2 + i * .6);
      g.fillStyle = '#1a0e1e'; const r = rng(4); g.beginPath(); g.moveTo(0, 118); for (let x = 0; x <= cw; x += 16) g.lineTo(x, 104 - (r() < .3 ? r() * 26 : r() * 8)); g.lineTo(cw, 118); g.fill(); for (const [x, h] of [[60, 74], [110, 92], [420, 84], [470, 62]]) palm(g, x, 118, h); },
    money() { g.fillStyle = '#d9e2c4'; g.fillRect(0, 10, cw, 108); g.strokeStyle = '#2e5a36'; g.lineWidth = 1; for (let i = 0; i < 60; i++) { g.beginPath(); for (let x = 0; x <= cw; x += 6) g.lineTo(x, 20 + i * 1.6 + Math.sin(x / 18 + i * .4) * 5); g.globalAlpha = .25; g.stroke(); } g.globalAlpha = 1;
      g.strokeStyle = '#2e5a36'; g.lineWidth = 4; g.strokeRect(10, 18, cw - 20, 92); g.fillStyle = '#2e5a36'; g.font = `64px ${BLOCK}`; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('100', 64, 64); g.fillText('100', cw - 64, 64); g.beginPath(); g.ellipse(cw / 2, 64, 54, 40, 0, 0, 7); g.lineWidth = 3; g.stroke(); g.font = `44px ${OE}`; g.fillText('Guap', cw / 2, 66); g.font = `600 14px ${COND}`; g.fillText('THE UNITED HUSTLE OF LOS ANGELES', cw / 2, 102); },
    oldeng() { g.save(); g.font = `86px ${OE}`; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#00000080'; g.fillText('Los Angeles', cw / 2 + 5, 72); g.lineWidth = 5; g.strokeStyle = '#f2ede0'; g.strokeText('Los Angeles', cw / 2, 66); g.fillStyle = '#0d0c0b'; g.fillText('Los Angeles', cw / 2, 66); g.restore(); },
    scallops() { const sp = (y, dir, col) => { g.beginPath(); g.moveTo(dir > 0 ? 10 : cw - 10, y); g.bezierCurveTo(cw * .3, y - 16, cw * .7, y - 10, dir > 0 ? cw - 20 : 20, y + 2); g.bezierCurveTo(cw * .7, y + 6, cw * .3, y + 14, dir > 0 ? 10 : cw - 10, y); g.fillStyle = col; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#f2d36a'; g.stroke(); };
      sp(40, 1, '#0fa3a0'); sp(66, -1, '#5a1aa0'); sp(92, 1, '#0fa3a0'); g.strokeStyle = '#f2d36a'; g.lineWidth = 2; for (const x of [40, cw - 40]) { g.beginPath(); g.ellipse(x, 66, 12, 30, 0, 0, 7); g.stroke(); } },
    patterns() { const q = g.createLinearGradient(0, 0, cw, 0); q.addColorStop(0, '#2ad0ff'); q.addColorStop(.5, '#b23cff'); q.addColorStop(1, '#ff3c8a'); for (let i = 0; i < 7; i++) { const x = i * 76 + 8; g.beginPath(); g.moveTo(x, 22); g.lineTo(x + 56, 22); g.lineTo(x + 70, 64); g.lineTo(x + 56, 106); g.lineTo(x, 106); g.lineTo(x + 14, 64); g.closePath(); g.fillStyle = q; g.fill(); g.strokeStyle = '#f4efe2'; g.lineWidth = 2; g.stroke();
      g.save(); g.clip(); g.fillStyle = '#ffffff40'; for (let a = 0; a < 12; a++) for (let b = 0; b < 6; b++) { g.beginPath(); g.arc(x + a * 6, 26 + b * 16 + (a % 2) * 8, 2.6, 0, 7); g.fill(); } g.restore(); } },
    cholo() { const q = g.createLinearGradient(0, 30, 0, 100); q.addColorStop(0, '#fff2b0'); q.addColorStop(.5, '#d6a21e'); q.addColorStop(1, '#7a5208'); g.font = `80px ${OE}`; g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#1a0f04'; g.strokeText('Westside', cw / 2, 62); g.fillStyle = q; g.fillText('Westside', cw / 2, 62);
      g.strokeStyle = q; g.lineWidth = 3; g.lineCap = 'round'; for (const s of [1, -1]) { g.beginPath(); g.moveTo(cw / 2 + s * 170, 40); g.bezierCurveTo(cw / 2 + s * 230, 10, cw / 2 + s * 250, 110, cw / 2 + s * 200, 90); g.bezierCurveTo(cw / 2 + s * 180, 80, cw / 2 + s * 200, 60, cw / 2 + s * 215, 70); g.stroke(); } },
  };
  for (const L of LIVERIES) { g.save(); g.translate((L.i % 4) * cw, Math.floor(L.i / 4) * ch); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); draw[L.id](); g.restore(); }
  const t = tex(c, { clamp: true }); return t;
}
const OE = 'UnifrakturMaguntia,"Old English Text MT",serif', MARK = '"Permanent Marker","Comic Sans MS",cursive';
export function stickerTexture() {
  const S = 256, [c, g] = canvas(S * 4, S * 10), C = S / 2;
  const slab = (x, y, w, h, fill, r = 10, edge = '#f4efe2') => { g.fillStyle = edge; g.beginPath(); g.roundRect(x - 6, y - 6, w + 12, h + 12, r + 4); g.fill(); g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const T = (t, size, col, font, y = C + 6, mw = 210, stroke) => { g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, t, /^\d{3} /.test(font) ? font.replace(/^(\d{3}) /, '$1 $$px ') : `$px ${font}`, size, mw); if (stroke) { g.lineWidth = stroke[1]; g.strokeStyle = stroke[0]; g.lineJoin = 'round'; g.strokeText(t, C, y); } g.fillStyle = col; g.fillText(t, C, y); };
  const star = (x, y, R, r, n = 5) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
  const draw = {
    s213() { slab(18, 62, 220, 132, '#f2ede0', 6, '#111'); T('213', 110, '#111', OE, C + 4); },
    star() { slab(14, 70, 228, 116, '#111', 8, '#e9e2cf'); T('Eastside', 62, '#f2ede0', OE, C - 12); T('323', 40, '#e8c766', BLOCK, C + 36); },
    heart() { slab(14, 52, 228, 152, '#c4161c', 14); g.fillStyle = '#fff'; g.fillRect(14, 96, 228, 92); T('HELLO', 34, '#fff', BLOCK, 72); g.save(); g.translate(C, 146); g.rotate(-.08); g.font = `52px ${MARK}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#111'; g.fillText('Grimey', 0, 0); g.restore(); g.font = `600 15px ${COND}`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('my name is', C, 92); },
    eightball() { slab(20, 40, 216, 176, '#e8c11e', 10, '#111'); T('SMOG CHECK', 34, '#111', BLOCK, 76); g.fillStyle = '#c4161c'; g.save(); g.translate(C, 150); g.rotate(-.18); g.strokeStyle = '#c4161c'; g.lineWidth = 7; g.strokeRect(-92, -34, 184, 68); g.font = `56px ${BLOCK}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FAILED', 0, 4); g.restore(); },
    smile() { g.save(); g.translate(C, C); g.rotate(-.05); g.fillStyle = '#9a9a96'; g.fillRect(-120, -46, 240, 92); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .12})`; g.fillRect(-120 + i * 8, -46, 4, 92); } g.restore(); T('NO SLEEP', 54, '#111', MARK, C + 4); },
    cherry() { slab(18, 58, 220, 140, '#f2ede0', 16, '#2f7a2a'); g.fillStyle = '#2f7a2a'; g.fillRect(18, 58, 220, 34); T('TACOS', 32, '#fff', BLOCK, 76); T('El Guapo', 50, '#c4161c', MARK, 138); T('ASADA  PASTOR  BUCHE', 16, '#2a2a2a', COND, 182); },
    stayup() { g.fillStyle = '#0c0c0c'; g.fillRect(8, 70, 240, 116); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 30px ${COND}`; g.fillText('PARENTAL ADVISORY', C, 92); g.font = `84px ${BLOCK}`; g.fillText('STAY UP', C, 146); },
    palm() { g.fillStyle = '#efe4c8'; g.beginPath(); g.arc(C, C, 118, 0, 7); g.fill(); const q = g.createLinearGradient(0, 30, 0, 230); q.addColorStop(0, '#e2735a'); q.addColorStop(1, '#e8b85a'); g.fillStyle = q; g.beginPath(); g.arc(C, C, 106, 0, 7); g.fill(); g.fillStyle = '#efe4c8'; for (let i = 0; i < 5; i++) g.fillRect(20, 150 + i * 14, 216, 5 + i); g.fillStyle = '#2a1a1a'; for (const [x, h] of [[100, 140], [160, 110]]) { g.fillRect(x, 220 - h, 7, h); for (let k = 0; k < 7; k++) { g.save(); g.translate(x + 3, 220 - h); g.rotate(-2.5 + k * .55); g.beginPath(); g.ellipse(30, 0, 32, 6, 0, 0, 7); g.fill(); g.restore(); } } },
    rose() { g.lineWidth = 8; g.strokeStyle = '#111'; g.fillStyle = '#2f6a2a'; g.beginPath(); g.moveTo(C, 140); g.lineTo(C - 6, 246); g.stroke(); g.beginPath(); g.ellipse(C + 38, 196, 32, 13, -.6, 0, 7); g.fill(); g.stroke(); for (const [r, col] of [[80, '#7a0a14'], [60, '#c4142a'], [40, '#8a0a1a'], [20, '#e0303e']]) { g.fillStyle = col; g.beginPath(); g.arc(C, 108, r, 0, 7); g.fill(); g.stroke(); } g.fillStyle = '#fff'; g.font = `24px ${MARK}`; g.textAlign = 'center'; g.fillText('Mi Vida Loca', C, 30); },
    dice() { for (const [x, y, a, n] of [[92, 124, -.3, 5], [168, 142, .25, 3]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#f4efe2'; g.beginPath(); g.roundRect(-60, -60, 120, 120, 22); g.fill(); for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(-58 + Math.random() * 116, -58 + Math.random() * 116, 2, 5); } g.fillStyle = '#c4161c'; const P = { 3: [[-26, -26], [0, 0], [26, 26]], 5: [[-26, -26], [26, -26], [0, 0], [-26, 26], [26, 26]] }[n]; for (const [px, py] of P) { g.beginPath(); g.arc(px, py, 10, 0, 7); g.fill(); } g.restore(); } g.strokeStyle = '#ddd'; g.lineWidth = 3; g.beginPath(); g.moveTo(92, 64); g.quadraticCurveTo(130, 0, 168, 82); g.stroke(); },
    zap() { slab(12, 64, 232, 128, '#0f2a52', 6); T('BAIL BONDS', 40, '#f2ede0', BLOCK, 100); T('24/7', 62, '#e8c11e', BLOCK, 156); },
    skull() { g.fillStyle = '#f4efe2'; g.beginPath(); g.arc(C, 106, 84, 0, 7); g.fill(); g.fillRect(C - 50, 140, 100, 76); g.lineWidth = 8; g.strokeStyle = '#111'; g.beginPath(); g.arc(C, 106, 84, Math.PI * .8, Math.PI * 2.2); g.stroke(); g.strokeRect(C - 50, 160, 100, 56); g.fillStyle = '#111'; g.beginPath(); g.arc(C - 32, 112, 22, 0, 7); g.arc(C + 32, 112, 22, 0, 7); g.fill(); g.beginPath(); g.moveTo(C, 140); g.lineTo(C - 12, 162); g.lineTo(C + 12, 162); g.fill(); for (let i = -2; i <= 2; i++) g.fillRect(C + i * 18 - 3, 178, 6, 34); g.fillStyle = '#c4161c'; star(C + 70, 40, 24, 10); g.fill(); },
    logo() { g.fillStyle = '#ff8420'; g.beginPath(); g.arc(C, C, 120, 0, 7); g.fill(); g.fillStyle = '#14100c'; g.beginPath(); g.arc(C, C, 108, 0, 7); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `64px ${BLOCK}`; const q = g.createLinearGradient(0, 70, 0, 160); q.addColorStop(0, '#ffd78a'); q.addColorStop(1, '#d63b16'); g.fillStyle = q; g.fillText('CUTTING', C, 104); g.fillText('UP', C, 160); g.font = `30px ${TAG}`; g.fillStyle = '#f3e7cc'; g.fillText('Los Angeles', C, 206); },
    fireball() { slab(10, 80, 236, 100, '#111', 50, '#d9b44a'); g.fillStyle = '#d9b44a'; g.fillRect(40, 132, 176, 14); g.beginPath(); g.moveTo(70, 132); g.lineTo(96, 108); g.lineTo(156, 108); g.lineTo(180, 132); g.fill(); for (const x of [78, 178]) { g.fillStyle = '#d9b44a'; g.beginPath(); g.arc(x, 150, 14, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(x, 150, 6, 0, 7); g.fill(); } T('low and slow', 26, '#d9b44a', MARK, 98); },
    crown() { const q = g.createLinearGradient(0, 50, 256, 210); q.addColorStop(0, '#fff2b0'); q.addColorStop(.5, '#d6a21e'); q.addColorStop(1, '#7a5208'); g.beginPath(); g.moveTo(30, 200); g.lineTo(30, 80); g.lineTo(80, 130); g.lineTo(C, 50); g.lineTo(176, 130); g.lineTo(226, 80); g.lineTo(226, 200); g.closePath(); g.lineWidth = 14; g.strokeStyle = '#111'; g.lineJoin = 'round'; g.stroke(); g.fillStyle = q; g.fill(); for (const [x, col] of [[80, '#e0103a'], [C, '#2a9cff'], [176, '#18b85a']]) { g.fillStyle = col; g.beginPath(); g.arc(x, 176, 13, 0, 7); g.fill(); } },
    holo() { const q = g.createLinearGradient(20, 20, 236, 236); for (const [t, col] of [[0, '#ff7ad9'], [.25, '#7af0ff'], [.5, '#fff38a'], [.75, '#a88aff'], [1, '#7affb0']]) q.addColorStop(t, col); g.fillStyle = '#fff'; g.beginPath(); g.arc(C, C, 120, 0, 7); g.fill(); g.fillStyle = q; g.beginPath(); g.arc(C, C, 108, 0, 7); g.fill(); g.fillStyle = '#ffffffdd'; for (const s of [1, -1]) { g.beginPath(); g.moveTo(C, 120); g.quadraticCurveTo(C + s * 90, 60, C + s * 100, 130); g.quadraticCurveTo(C + s * 60, 120, C + s * 20, 150); g.fill(); } g.beginPath(); g.arc(C, 100, 20, 0, 7); g.fill(); g.beginPath(); g.moveTo(C - 20, 200); g.lineTo(C, 130); g.lineTo(C + 20, 200); g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.beginPath(); g.ellipse(C, 68, 26, 8, 0, 0, 7); g.stroke(); },
    stinc() {
      slab(10, 34, 236, 188, '#0d0d0b', 22, '#8bdc3a');
      g.strokeStyle = '#8bdc3a'; g.lineWidth = 5; g.lineCap = 'round'; for (const x of [70, 128, 186]) { g.beginPath(); g.moveTo(x, 66); g.bezierCurveTo(x - 14, 54, x + 14, 46, x, 32); g.stroke(); }
      T('Stinc', 96, '#f2ede0', OE, 118, 214, ['#8bdc3a', 10]); g.fillStyle = '#8bdc3a'; g.fillRect(52, 160, 152, 40); T('TEAM', 38, '#0d0d0b', BLOCK, 182);
      g.fillStyle = '#8bdc3a'; for (const [x, l] of [[40, 30], [218, 22], [120, 16]]) { g.beginPath(); g.roundRect(x - 5, 214, 10, l, 5); g.fill(); g.beginPath(); g.arc(x, 214 + l, 7, 0, 7); g.fill(); }
    },
    la() { g.fillStyle = '#f2ede0'; g.beginPath(); g.moveTo(8, 96); g.lineTo(40, 80); g.lineTo(216, 80); g.lineTo(248, 96); g.lineTo(248, 168); g.lineTo(216, 184); g.lineTo(40, 184); g.lineTo(8, 168); g.closePath(); g.fill(); g.fillStyle = '#111'; g.fillRect(28, 92, 200, 80); T('Los Angeles', 46, '#f2ede0', OE, 134, 190); },
    eastla() { T('East', 84, '#111', OE, 92, 230, ['#f4efe2', 14]); T('LA', 96, '#c4161c', OE, 176, 230, ['#f4efe2', 14]); },
    slauson() { g.fillStyle = '#e9e9e2'; g.beginPath(); g.roundRect(6, 82, 244, 92, 10); g.fill(); g.fillStyle = '#146b3a'; g.beginPath(); g.roundRect(12, 88, 232, 80, 7); g.fill(); g.strokeStyle = '#e9e9e2'; g.lineWidth = 3; g.strokeRect(18, 94, 220, 68); T('Slauson Av', 50, '#f2f2ea', '600 ' + COND, 128, 200); g.font = `600 18px ${COND}`; g.fillStyle = '#e9e9e2'; g.textAlign = 'left'; g.fillText('5800', 26, 152); },
    survivor() { slab(14, 70, 228, 116, '#e8c11e', 8, '#111'); T('I SURVIVED', 32, '#111', BLOCK, 100); T('THE 405', 58, '#111', BLOCK, 150); },
    swap() { g.fillStyle = '#f2b81e'; star(C, C, 122, 96, 16); g.fill(); g.lineWidth = 6; g.strokeStyle = '#111'; g.stroke(); T('SWAP MEET', 30, '#111', BLOCK, 100); T('$5', 86, '#c4161c', BLOCK, 160); },
    pump() { slab(16, 46, 224, 164, '#1a1a1c', 12, '#c8ccd2'); for (let i = 0; i < 3; i++) { g.fillStyle = ['#c4161c', '#e8c11e', '#2aa84a'][i]; g.beginPath(); g.arc(70 + i * 58, 92, 18, 0, 7); g.fill(); g.fillStyle = '#c8ccd2'; g.fillRect(66 + i * 58, 112, 8, 30); } T('3 WHEEL MOTION', 28, '#c8ccd2', BLOCK, 176); },
    oso() { g.save(); g.translate(C, C); g.rotate(-.1); g.fillStyle = '#f4efe2'; g.fillRect(-120, -70, 240, 140); g.restore(); g.save(); g.translate(C, C + 10); g.rotate(-.1); g.font = `120px ${TAG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#111'; g.fillStyle = '#2a5cff'; g.fillText('OSO', 0, 0); g.strokeText('OSO', 0, 0); g.restore(); },

    // ---- v1.5 street pack
    rollcall() { slab(24, 20, 208, 216, '#f4efe2', 6, '#111'); T('ROLL CALL', 30, '#111', BLOCK, 46); g.save(); g.font = `30px ${MARK}`; g.textAlign = 'left'; g.textBaseline = 'middle'; const names = ['Lil Smokey', 'Big Tone', 'Shy Girl', 'Spider', 'Chino', 'Peanut']; names.forEach((n, i) => { g.fillStyle = i % 2 ? '#c4161c' : '#111'; g.fillText(n, 40, 82 + i * 26); }); g.restore(); },
    westside() { g.save(); g.translate(C, C); g.rotate(-.06); g.translate(-C, -C); T('Westside', 80, '#111', OE, C - 6, 236, ['#f4efe2', 16]); g.fillStyle = '#111'; g.fillRect(44, 170, 168, 7); g.fillStyle = '#c4161c'; g.fillRect(64, 182, 128, 5); g.restore(); },
    a818() { slab(14, 40, 228, 176, '#14100c', 10, '#e8c11e'); T('818', 112, '#e8c11e', BLOCK, 120); T('SAN FERNANDO VALLEY', 21, '#f2ede0', '600 ' + COND, 192); },
    a310() { g.fillStyle = '#f4efe2'; g.beginPath(); g.arc(C, C, 120, 0, 7); g.fill(); const q = g.createLinearGradient(0, 20, 0, 236); q.addColorStop(0, '#ff7a3a'); q.addColorStop(.55, '#ffcf5a'); q.addColorStop(.56, '#1f6f9a'); q.addColorStop(1, '#0d3a5a'); g.fillStyle = q; g.beginPath(); g.arc(C, C, 108, 0, 7); g.fill();
      g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(C, 140, 34, Math.PI, 0); g.fill(); T('310', 74, '#111', BLOCK, 92, 200, ['#f4efe2', 10]); g.strokeStyle = '#ffffff99'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(60 + i * 10, 170 + i * 12); g.lineTo(196 - i * 10, 170 + i * 12); g.stroke(); } },
    barbwire() { g.save(); g.translate(C, C); for (let k = 0; k < 2; k++) { g.lineWidth = k ? 3 : 8; g.strokeStyle = k ? '#d8d8d2' : '#111'; g.beginPath(); for (let a = 0; a <= 6.3; a += .05) { const r = 96 + Math.sin(a * 14) * 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, x = Math.cos(a) * 96, y = Math.sin(a) * 96; g.beginPath(); g.moveTo(x - 14, y - 14); g.lineTo(x + 14, y + 14); g.moveTo(x + 14, y - 14); g.lineTo(x - 14, y + 14); g.stroke(); } } g.restore(); T('NO TRESPASSING', 22, '#111', '600 ' + COND, C, 150, ['#f4efe2', 6]); },
    chainlink() { const q = g.createLinearGradient(0, 0, 256, 256); q.addColorStop(0, '#fff2b0'); q.addColorStop(.5, '#d6a21e'); q.addColorStop(1, '#7a5208'); g.save(); g.translate(C, C); g.rotate(-.7); for (let i = -3; i <= 3; i++) { g.save(); g.translate(i * 40, 0); g.rotate(i % 2 ? Math.PI / 2 : 0); g.lineWidth = 16; g.strokeStyle = '#111'; g.beginPath(); g.ellipse(0, 0, 30, 16, 0, 0, 7); g.stroke(); g.lineWidth = 10; g.strokeStyle = q; g.stroke(); g.restore(); } g.restore(); },
    moneybag() { g.fillStyle = '#111'; g.beginPath(); g.moveTo(96, 70); g.quadraticCurveTo(C, 92, 160, 70); g.lineTo(172, 48); g.lineTo(84, 48); g.closePath(); g.fill(); g.beginPath(); g.ellipse(C, 160, 92, 80, 0, 0, 7); g.fill(); g.fillStyle = '#c9b48a'; g.beginPath(); g.moveTo(102, 72); g.quadraticCurveTo(C, 90, 154, 72); g.lineTo(164, 54); g.lineTo(92, 54); g.closePath(); g.fill(); g.beginPath(); g.ellipse(C, 160, 84, 72, 0, 0, 7); g.fill(); g.fillStyle = '#7a1a10'; g.fillRect(96, 76, 64, 12); T('$', 112, '#2a6a32', BLOCK, 168, 120, ['#111', 6]); },
    lowkey() { slab(14, 74, 228, 108, '#f4efe2', 54, '#111'); g.strokeStyle = '#111'; g.lineWidth = 8; g.beginPath(); g.arc(62, 128, 22, 0, 7); g.stroke(); g.fillStyle = '#111'; g.fillRect(84, 124, 40, 8); g.fillRect(110, 124, 6, 18); g.save(); g.translate(26, 0); T('LOW KEY', 50, '#111', BLOCK, 130, 140); g.restore(); },
    tagwall() { g.save(); g.translate(C, C); g.rotate(-.08); g.font = `96px ${TAG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#111'; g.lineWidth = 26; g.strokeText('GUAP', 3, 5); g.strokeStyle = '#ffd34a'; g.lineWidth = 15; g.strokeText('GUAP', 0, 0); const q = g.createLinearGradient(0, -40, 0, 40); q.addColorStop(0, '#7af0ff'); q.addColorStop(1, '#2a6bd8'); g.fillStyle = q; g.fillText('GUAP', 0, 0); g.fillStyle = '#fff'; for (const [x, y] of [[-70, -20], [10, -24], [80, -18]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } g.restore(); },
    dollar() { for (let i = 0; i < 6; i++) { g.save(); g.translate(C, 168 - i * 16); g.rotate((i % 2 ? 1 : -1) * .03); g.fillStyle = '#e2e8cf'; g.fillRect(-96, -22, 192, 44); g.strokeStyle = '#2e5a36'; g.lineWidth = 3; g.strokeRect(-90, -17, 180, 34); g.fillStyle = '#2e5a36'; g.font = `24px ${BLOCK}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('100', -60, 0); g.fillText('100', 60, 0); g.restore(); } g.fillStyle = '#c4161c'; g.fillRect(C - 18, 70, 36, 120); T('GUAP', 30, '#f4efe2', BLOCK, 52, 200, ['#111', 7]); },
    paisley() { g.fillStyle = '#f4efe2'; g.beginPath(); g.roundRect(14, 14, 228, 228, 8); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.roundRect(22, 22, 212, 212, 4); g.fill(); g.fillStyle = '#f4efe2'; g.strokeStyle = '#f4efe2'; paisley(g, C, C, 40, .4); for (const [x, y, a] of [[60, 60, -.6], [196, 60, 2.4], [60, 196, .9], [196, 196, 3.6]]) paisley(g, x, y, 18, a); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.28; g.beginPath(); g.arc(C + Math.cos(a) * 100, C + Math.sin(a) * 100, 3, 0, 7); g.fill(); } },
    spraycan() { g.save(); g.translate(C, C); g.rotate(.25); g.fillStyle = '#111'; g.beginPath(); g.roundRect(-46, -70, 92, 170, 16); g.fill(); g.fillStyle = '#e8c11e'; g.beginPath(); g.roundRect(-40, -64, 80, 158, 12); g.fill(); g.fillStyle = '#111'; g.fillRect(-40, -10, 80, 40); g.fillStyle = '#c4161c'; g.font = `30px ${TAG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KRYL', 0, 10); g.fillStyle = '#d8d8d2'; g.beginPath(); g.roundRect(-26, -96, 52, 30, 8); g.fill(); g.fillStyle = '#111'; g.fillRect(-8, -108, 16, 14); g.restore();
      g.fillStyle = '#c4161c'; for (const [x, l] of [[44, 40], [60, 64], [78, 30]]) { g.beginPath(); g.roundRect(x - 4, 22, 8, l, 4); g.fill(); g.beginPath(); g.arc(x, 22 + l, 6, 0, 7); g.fill(); } },
    carclub() { const q = g.createLinearGradient(0, 30, 0, 226); q.addColorStop(0, '#ffffff'); q.addColorStop(.5, '#9aa0a8'); q.addColorStop(1, '#4a4e56'); g.fillStyle = '#111'; g.beginPath(); g.moveTo(C, 16); g.lineTo(238, 70); g.lineTo(214, 226); g.lineTo(42, 226); g.lineTo(18, 70); g.closePath(); g.fill(); g.fillStyle = q; g.beginPath(); g.moveTo(C, 28); g.lineTo(226, 76); g.lineTo(204, 214); g.lineTo(52, 214); g.lineTo(30, 76); g.closePath(); g.fill();
      g.fillStyle = '#111'; g.beginPath(); g.roundRect(48, 92, 160, 70, 6); g.fill(); T('Lowlife', 50, '#e8eaee', OE, 124, 150); T('CAR CLUB', 26, '#111', BLOCK, 190, 150); T('LOS ANGELES', 15, '#111', '600 ' + COND, 62, 120); },
    smilecry() { const mask = (x, y, a, happy, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#111'; g.beginPath(); g.ellipse(0, 0, 62, 76, 0, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, 54, 68, 0, 0, 7); g.fill(); g.fillStyle = '#111'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 22, -16, 12, happy ? 8 : 10, s * (happy ? -.3 : .3), 0, 7); g.fill(); } g.lineWidth = 8; g.strokeStyle = '#111'; g.beginPath(); if (happy) g.arc(0, 18, 26, .2, Math.PI - .2); else g.arc(0, 44, 24, Math.PI + .3, -.3); g.stroke(); if (!happy) { g.fillStyle = '#3fb6ff'; g.beginPath(); g.ellipse(22, 10, 5, 9, 0, 0, 7); g.fill(); } g.restore(); };
      mask(96, 124, -.25, true, '#f4efe2'); mask(162, 136, .25, false, '#c4161c'); },
    drip() { g.save(); g.font = `112px ${BLOCK}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#111'; g.lineWidth = 14; g.strokeText('DRIP', C, 104); g.fillStyle = '#7ae05a'; g.fillText('DRIP', C, 104); g.restore(); g.fillStyle = '#7ae05a'; g.strokeStyle = '#111'; g.lineWidth = 5; for (const [x, l] of [[58, 60], [104, 34], [146, 84], [200, 48]]) { g.beginPath(); g.roundRect(x - 7, 140, 14, l, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(x, 140 + l, 10, 0, 7); g.fill(); g.stroke(); } },
    crownla() { const q = g.createLinearGradient(0, 20, 256, 200); q.addColorStop(0, '#fff2b0'); q.addColorStop(.5, '#d6a21e'); q.addColorStop(1, '#7a5208'); g.beginPath(); g.moveTo(52, 120); g.lineTo(52, 40); g.lineTo(90, 78); g.lineTo(C, 22); g.lineTo(166, 78); g.lineTo(204, 40); g.lineTo(204, 120); g.closePath(); g.lineWidth = 10; g.strokeStyle = '#111'; g.lineJoin = 'round'; g.stroke(); g.fillStyle = q; g.fill();
      for (const [x, col] of [[90, '#c4161c'], [C, '#2a6bd8'], [166, '#2aa84a']]) { g.fillStyle = col; g.beginPath(); g.arc(x, 100, 10, 0, 7); g.fill(); } T('King of', 34, '#f4efe2', OE, 158, 220, ['#111', 8]); T('LA', 60, '#f4efe2', BLOCK, 208, 220, ['#111', 10]); },
  };
  for (const s of STICKERS) {
    g.save(); g.translate((s.i % 4) * S, Math.floor(s.i / 4) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); draw[s.id]();
    // street wear: scuffs, scratches, sun fade and grime. Rarer stickers are kept cleaner.
    const r = rng(s.i * 7 + 3), wear = { common: 1, rare: .8, epic: .5, legendary: .25, mythic: .15 }[s.rarity];
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 260 * wear; i++) { g.globalAlpha = .4 + r() * .6; g.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3); }
    g.lineWidth = 1.4; for (let i = 0; i < 9 * wear; i++) { g.globalAlpha = .7; g.beginPath(); const x = r() * S, y = r() * S; g.moveTo(x, y); g.lineTo(x + (r() - .5) * 120, y + (r() - .5) * 40); g.stroke(); }
    for (let i = 0; i < 4 * wear; i++) { g.globalAlpha = 1; const a = r() * 6.28, d = 100 + r() * 40; g.beginPath(); g.arc(C + Math.cos(a) * d, C + Math.sin(a) * d, 6 + r() * 16, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .1 * wear; g.fillStyle = '#e8d6a8'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 40 * wear; i++) { g.globalAlpha = .1 + r() * .15; g.fillStyle = r() < .5 ? '#3a2a18' : '#000'; g.beginPath(); g.arc(r() * S, r() * S, 4 + r() * 20, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.restore();
  }
  return tex(c, { clamp: true });
}

/** Furai light art: orange tail-light strands across the open rear, blue LED lines on the nose. */
export function furaiLights() {
  const make = (w, h, col, core, paths, blur) => {
    const [c, g] = canvas(w, h); g.lineCap = g.lineJoin = 'round';
    for (const s of [1, -1]) for (const [lw, p] of paths) {
      const X = u => w / 2 + s * u * (w / 2 - 14), Y = v => 10 + v * (h - 20);
      for (const [stroke, width, sb] of [[col, lw * 2.2, blur], [col, lw, blur * .4], [core, lw * .45, 0]]) {
        g.strokeStyle = stroke; g.lineWidth = width; g.shadowColor = col; g.shadowBlur = sb; g.globalAlpha = stroke === core ? .9 : .85;
        g.beginPath(); g.moveTo(X(p[0]), Y(p[1])); for (let i = 2; i < p.length; i += 6) g.bezierCurveTo(X(p[i]), Y(p[i + 1]), X(p[i + 2]), Y(p[i + 3]), X(p[i + 4]), Y(p[i + 5])); g.stroke();
      }
    }
    g.globalAlpha = 1; g.shadowBlur = 0; return tex(c, { clamp: true });
  };
  const tail = make(1024, 360, '#ff7a1c', '#ffe2b0', [
    [7, [.1, .1, .4, -.02, .9, .02, .96, .5, .98, .7, .96, .92, .94, .98]],     // outer arch over the fender
    [6, [.14, .38, .4, .22, .8, .3, .86, .72, .87, .8, .86, .9, .85, .96]],      // inner arch
    [5, [.28, .06, .46, .3, .62, .4, .9, .42]],                                   // crossing strands
    [5, [.44, .02, .52, .22, .48, .48, .3, .66]],
    [4, [.2, .52, .44, .44, .66, .54, .78, .96]],
    [4, [.62, .1, .7, .2, .84, .18, .92, .3]],
  ], 26);
  const nose = make(1024, 256, '#39b8ff', '#e2f6ff', [
    [6, [.98, .05, .9, .3, .7, .62, .22, .82, .14, .86, .07, .9, .02, .92]],   // edge line down and round to the chin
    [4, [.9, .1, .78, .32, .6, .52, .3, .62]],
    [4, [.86, .02, .94, .2, .96, .5, .9, .9]],
  ], 22);
  return { tail, nose };
}
