// Mini map: a glowing ribbon of road, soft dots for traffic, cyan for slushies, the player as a bright arrow.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const STEP = 4, AHEAD = 200, BEHIND = 50, AX = 1.25, AY = .78;
export function drawMap(cv, P, traffic, world, pickups, marks = []) {
  const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth || 190, H = cv.clientHeight || 190;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  g.save(); g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 1, 0, 7); g.clip();
  const bg = g.createRadialGradient(W / 2, H * .6, 10, W / 2, H / 2, W / 2); bg.addColorStop(0, '#1a1009e6'); bg.addColorStop(1, '#070504ee'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const fw = [], bk = [], cx = W / 2, cy = H * .7;
  for (const [arr, dir, len] of [[fw, 1, AHEAD], [bk, -1, BEHIND]]) { let x = cx, y = cy, h = 0; for (let d = 0; d <= len; d += STEP) { arr.push({ x, y, h }); const k = 2 * world.bendAt(P.s + d * dir)[0] * 3.2; h += k * STEP * dir; x += Math.sin(h) * STEP * AY * dir; y -= Math.cos(h) * STEP * AY * dir; } }
  const at = d => { const a = d >= 0 ? fw : bk, i = Math.min(a.length - 1, Math.abs(d) / STEP), j = Math.floor(i), t = i - j, p = a[j], q = a[Math.min(j + 1, a.length - 1)]; return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, h: p.h + (q.h - p.h) * t }; };
  const off = (p, L) => [p.x + Math.cos(p.h) * L * AX, p.y + Math.sin(p.h) * L * AX];
  const path = L => { g.beginPath(); for (let d = -BEHIND; d <= AHEAD; d += STEP) { const [x, y] = off(at(d), L); d === -BEHIND ? g.moveTo(x, y) : g.lineTo(x, y); } };
  g.lineJoin = g.lineCap = 'round';
  path(0); g.strokeStyle = '#ff842033'; g.lineWidth = 24 * AX + 14; g.stroke();
  g.shadowColor = '#ff8420'; g.shadowBlur = 14; path(0); g.strokeStyle = '#ff84208c'; g.lineWidth = 24 * AX; g.stroke();
  g.shadowBlur = 0; path(0); g.strokeStyle = '#1a120c'; g.lineWidth = 24 * AX - 4; g.stroke();
  const dot = (d, L, r, col, blur) => { if (d < -BEHIND || d > AHEAD) return; const [x, y] = off(at(d), L); g.shadowColor = col; g.shadowBlur = blur; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  for (const c of traffic.cars) dot(c.s - P.s, c.x, c.vip ? 4.4 : c.big ? 3.6 : 2.6, c.loose ? '#6a625a' : c.vip ? '#ffc13a' : c.ramp ? '#ffe24a' : c.acc < -1 ? '#ff4a32' : '#f3e6cc', c.vip ? 14 : 6);
  for (const m of marks) { const d = clamp(m.s - P.s, -BEHIND, AHEAD - 4); if (m.ring) { const [x, y] = off(at(d), m.x); g.shadowColor = m.col; g.shadowBlur = 12; g.strokeStyle = m.col; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, m.r, 0, 7); g.stroke(); } else dot(d, m.x, m.r, m.col, 10); }
  for (const it of pickups?.items || []) dot(it.s - P.s, it.x, 3.4, '#45d4ff', 12);
  const p = at(0), [x, y] = off(p, P.x); g.save(); g.translate(x, y); g.rotate(p.h - P.yaw); g.shadowColor = '#ffb35c'; g.shadowBlur = 16; g.fillStyle = '#fff3dc';
  g.beginPath(); g.moveTo(0, -8); g.lineTo(5.5, 6); g.lineTo(0, 3); g.lineTo(-5.5, 6); g.closePath(); g.fill(); g.restore();
  const fade = g.createRadialGradient(W / 2, H / 2, W * .3, W / 2, H / 2, W / 2); fade.addColorStop(0, '#0000'); fade.addColorStop(1, '#070504'); g.shadowBlur = 0; g.fillStyle = fade; g.fillRect(0, 0, W, H);
  g.restore(); g.strokeStyle = '#ff842066'; g.lineWidth = 1.5; g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 1, 0, 7); g.stroke();
}
