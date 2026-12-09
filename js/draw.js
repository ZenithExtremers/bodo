import { THEMES, SHOPS, BLOCK, WEAPONS } from './data.js';
export const INK = '#140e26';
const R = Math.PI / 180;
// [胴, 前腕1, 前腕2, 後腕1, 後腕2, 前脚1, 前脚2, 後脚1, 後脚2, 腰の上下] 角度は真下が0、前がプラス。胴だけ真上が0
export const POSES = {
  idle: [10, 48, 128, 18, 118, 34, -6, -26, -42, -5], tired: [26, 20, 40, 5, 25, 26, -4, -24, -40, -6],
  jabW: [2, 10, 110, 30, 120, 30, -8, -30, -44, -6], jab: [18, 88, 90, 0, 112, 44, 0, -36, -44, -7],
  crossW: [6, 70, 130, -50, 70, 30, -8, -30, -44, -6], cross: [28, 20, 120, 90, 92, 48, 0, -42, -46, -9],
  kickW: [-6, 30, 110, 0, 100, 70, -20, -10, -20, -3], kick: [-24, 20, 80, -40, 20, 92, 92, -12, -16, 0],
  roundW: [24, -40, 30, -60, 10, 10, -50, -20, -50, -10], round: [-42, 40, 90, -70, -40, 112, 104, -14, -10, 1],
  upperW: [34, 10, 60, 10, 110, 50, -20, -30, -70, -14], upper: [-12, 168, 178, -20, 60, 24, 0, -20, -20, 4],
  flyW: [20, -30, 40, -40, 30, 60, -40, -10, -70, 0], fly: [-34, 60, 110, -80, -60, 94, 90, 40, -70, 4],
  kneeW: [14, 92, 96, 84, 92, 10, -40, -20, -30, -3], knee: [-6, 86, 92, 80, 88, 104, -10, -14, -14, 1],
  swingW: [-18, 178, 205, 165, 195, 24, -10, -30, -40, -3], swing: [34, 74, 66, 62, 62, 52, 0, -42, -50, -10],
  hold: [10, 84, 94, 76, 90, 30, -6, -26, -40, -4], carry: [12, 44, 104, 10, 70, 32, -6, -26, -42, -4], lift: [0, 160, 182, 200, 178, 28, -8, -28, -40, -6],
  throwW: [-24, 170, 200, 160, 190, 20, -10, -30, -40, -4], throw: [38, 80, 84, 70, 78, 54, 4, -40, -50, -8],
  crouch: [44, 30, 50, 10, 40, 80, -30, 30, -70, -20], help: [58, 50, 40, 60, 46, 84, -20, 10, -90, -20],
  hurt: [-26, -20, 30, -50, -10, 22, 0, -20, -36, -3], hurt2: [30, 20, 60, 10, 40, 20, -10, -24, -50, -7],
  bridge: [-84, 176, 186, 168, 182, 46, -14, 6, -40, -8], pile: [8, 60, 110, 50, 104, 80, -30, 66, -50, 0],
  guard: [6, 120, 205, 110, 200, 34, -6, -26, -42, -8], dodge: [-22, -30, 20, -50, 10, 50, -20, -40, -50, -10],
  slide: [-58, -50, -20, -70, -40, 98, 94, 50, -50, -16], jump: [10, 60, 140, -20, 80, 100, 10, 80, -10, 0], jkick: [-30, 40, 100, -60, -20, 116, 120, 30, -60, 0],
  elbow: [64, 110, 176, 90, 130, 60, 0, -10, -50, 0], otgW: [-4, 30, 100, 10, 100, 104, 16, -20, -30, -3], otg: [14, 20, 90, 0, 90, 30, 8, -24, -40, -7],
  head: [44, 84, 94, 76, 90, 44, -6, -28, -42, -6],
  air: [-30, 120, 150, 160, 130, 60, 20, 30, -20, 0], down: [0, 100, 140, 150, 170, 14, -4, -8, -14, 0], held: [26, 10, 30, 0, 14, 10, -20, -10, -40, -4],
  block: [6, 80, 100, 10, 110, 34, -6, -26, -42, -6], ride: [24, 66, 70, 60, 68, 74, 0, 70, -6, 8], stomp: [-18, 150, 130, 170, 150, 96, 10, -10, -10, 2], win: [-8, 170, 178, 10, 60, 16, 0, -16, -8, 1],
};
const L = { tor: 27, arm: 13, leg: 19, head: 9.5 };
const pt = (x, y, a, l) => [x + Math.sin(a * R) * l, y + Math.cos(a * R) * l];
export function skeleton(p) {
  const hip = [0, -L.leg * 2 + 1 - p[9]], neck = [Math.sin(p[0] * R) * L.tor, hip[1] - Math.cos(p[0] * R) * L.tor];
  const head = [neck[0] + Math.sin(p[0] * .7 * R) * 12, neck[1] - Math.cos(p[0] * .7 * R) * 12];
  const sh = [neck[0] * .93, hip[1] + (neck[1] - hip[1]) * .93];
  const e1 = pt(...sh, p[1], L.arm), h1 = pt(...e1, p[2], L.arm), e2 = pt(...sh, p[3], L.arm), h2 = pt(...e2, p[4], L.arm);
  const k1 = pt(...hip, p[5], L.leg), f1 = pt(...k1, p[6], L.leg), k2 = pt(...hip, p[7], L.leg), f2 = pt(...k2, p[8], L.leg);
  // 足が地面より下に出ないようにする
  const low = Math.max(f1[1], f2[1]); const d = low > 0 ? -low : 0;
  for (const q of [hip, neck, head, sh, e1, h1, e2, h2, k1, f1, k2, f2]) q[1] += d;
  return { hip, neck, head, sh, e1, h1, e2, h2, k1, f1, k2, f2 };
}
const line = (c, ...p) => { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.stroke(); };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

// o:{pose,dir,scale,w,color,hat,scarf,rot,flash,item,t,vx}
export function stickman(c, o) {
  const s = skeleton(o.pose), w = o.w || 6;
  c.save(); c.scale(o.dir * (o.scale || 1), o.scale || 1);
  if (o.rot) { c.translate(0, -30); c.rotate(o.rot); c.translate(0, 30); }
  c.lineCap = c.lineJoin = 'round';
  const body = (col, ex) => {
    c.strokeStyle = c.fillStyle = col;
    const lw = Math.min(w, 8);
    c.lineWidth = lw + ex; line(c, s.sh, s.e2, s.h2); line(c, s.hip, s.k2, s.f2);
    c.lineWidth = w + ex; line(c, s.neck, s.hip);
    if (w > 9) { c.beginPath(); c.ellipse((s.hip[0] + s.neck[0]) / 2, (s.hip[1] + s.neck[1]) / 2 + 3, w * .95 + ex / 2, 16 + ex / 2, 0, 0, 7); c.fill(); }
    c.lineWidth = lw + ex; line(c, s.head, s.neck); line(c, s.hip, s.k1, s.f1);
    c.beginPath(); c.arc(s.head[0], s.head[1], L.head + ex / 2, 0, 7); c.fill();
  };
  const arm = (col, ex) => { c.strokeStyle = col; c.lineWidth = Math.min(w, 8) + ex; line(c, s.sh, s.e1, s.h1); };
  const col = o.flash ? '#fff' : o.color;
  if (o.scarf) scarf(c, s, o, true);
  if (o.item && WEAPONS[o.item].heavy) { c.save(); c.translate((s.h1[0] + s.h2[0]) / 2, (s.h1[1] + s.h2[1]) / 2 - 2); c.rotate((180 - o.pose[2]) * R * .9); weapon(c, o.item, 'up'); c.restore(); }
  body(INK, 4); body(col, 0);
  if (o.coat) { c.fillStyle = o.coat; c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(s.neck[0] - 6, s.neck[1]); c.lineTo(s.neck[0] + 6, s.neck[1] + 2); c.lineTo(s.hip[0] + 3, s.hip[1]); c.lineTo(s.hip[0] - 16 - Math.sin(o.t * 6) * 3, s.hip[1] + 15); c.closePath(); c.fill(); c.stroke(); }
  if (o.scarf) scarf(c, s, o, false);
  if (o.item && !WEAPONS[o.item].heavy) { c.save(); c.translate(s.h1[0], s.h1[1]); c.rotate(-(o.pose[2] - 90) * R); weapon(c, o.item, 'hand'); c.restore(); }
  arm(INK, 4); arm(col, 0);
  hat(c, s, o); c.restore(); return s;
}
function scarf(c, s, o, tail) {
  const [x, y] = s.neck; c.fillStyle = o.scarf; c.strokeStyle = INK; c.lineWidth = 1.5;
  if (tail) {
    const f = Math.min(1, Math.abs(o.vx || 0) / 160), w = Math.sin(o.t * 9) * 4, len = 24 + f * 12, dy = 18 - f * 17;
    c.beginPath(); c.moveTo(x - 2, y - 5); c.quadraticCurveTo(x - len * .5, y - 8 + w + dy * .2, x - len, y + dy + w); c.lineTo(x - len + 5, y + dy + 7 - w * .5); c.quadraticCurveTo(x - len * .4, y + 4 + w, x, y + 3); c.closePath(); c.fill(); c.stroke();
  } else { c.save(); c.translate(x, y - 1); c.rotate(o.pose[0] * R); rr(c, -6.5, -4, 13, 7.5, 3); c.fill(); c.stroke(); c.restore(); }
}
function hat(c, s, o) {
  const k = o.hat; if (!k) return; const [x, y] = s.head; c.save(); c.translate(x, y); c.rotate(o.pose[0] * .7 * R);
  c.strokeStyle = INK; c.lineWidth = 1.6; c.lineJoin = 'round';
  const P = (f, ...a) => { c.fillStyle = f; c.beginPath(); a.forEach((v, i) => i % 2 || c[i ? 'lineTo' : 'moveTo'](v, a[i + 1])); c.closePath(); c.fill(); c.stroke(); };
  if (k === 'goro') P('#3b2a66', -10, -2, 10, -4, 10, -8, -10, -6);
  if (k === 'chin') P('#ff5f8a', -10, -3, -12, -14, -5, -9, -2, -18, 3, -10, 9, -17, 10, -4);
  if (k === 'bottle') { P('#1f6e58', -10, -3, -8, -11, 5, -12, 10, -5, 18, -3, 10, -2); }
  if (k === 'pipe') { P('#f4f0ff', -10, -1, -8, -10, 0, -13, 8, -10, 10, -1); }
  if (k === 'lid') P('#e9f5ff', -9, 1, 10, 1, 8, 9, -6, 9);
  if (k === 'fat') { P('#5c1f3a', -3, -8, -5, -15, 5, -15, 3, -8); }
  if (k === 'bike') P('#2a1040', -9, -4, -10, -13, 4, -17, 19, -13, 20, -7, 9, -5);
  if (k === 'oyakata') { P('#fff', -11, -2, 11, -4, 11, -9, -11, -7); P('#fff', -11, -5, -19, -10, -17, -1); }
  if (k === 'twinA' || k === 'twinB') P(INK, -1, -3, 11, -4, 10, 1, 5, 1, 4, -1, 0, 0);
  if (k === 'bancho') P('#4a1038', -9, 3, -11, -8, 0, -13, 10, -7, 4, -6, -3, -3, -8, 22, -18, 24, -13, 10);
  c.restore();
}

// 武器の絵。mode: ground 地面に置いた姿（足元が0）／hand 手に持つ（前へ伸びる）／up 頭の上／fly 飛んでいる（中心）
export function weapon(c, id, mode) {
  c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 2;
  const box = (x, y, w, h, r, f) => { c.fillStyle = f; rr(c, x, y, w, h, r); c.fill(); c.stroke(); };
  const H = { cone: 26, sign: 40, bin: 32, pipe: 52, crate: 20, bike: 38, vend: 74 }[id];
  if (id === 'ladder') { c.translate(mode === 'hand' ? -6 : -32, mode === 'ground' ? -5 : 0); c.fillStyle = '#d9a441'; for (const y of [-7, 4]) { rr(c, 0, y, 64, 3.5, 1.5); c.fill(); c.stroke(); } for (let i = 4; i < 64; i += 10) { rr(c, i, -5, 3, 10, 1); c.fill(); c.stroke(); } c.restore(); return; }
  if (id === 'manhole') { if (mode === 'ground') { c.translate(0, -3); box(-15, -3, 30, 6, 3, '#3a3f4a'); c.fillStyle = '#5b6271'; c.fillRect(-10, -2, 20, 2); } else if (mode === 'hand') { c.translate(8, 0); c.fillStyle = '#3a3f4a'; c.beginPath(); c.ellipse(0, 0, 5, 15, 0, 0, 7); c.fill(); c.stroke(); } else { c.fillStyle = '#3a3f4a'; c.beginPath(); c.ellipse(0, 0, 15, 6, 0, 0, 7); c.fill(); c.stroke(); c.strokeStyle = '#7d8596'; c.beginPath(); c.ellipse(0, 0, 8, 3, 0, 0, 7); c.stroke(); } c.restore(); return; }
  if (id === 'tire') { if (mode === 'ground') c.translate(0, -12); if (mode === 'hand') c.translate(13, 0); c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 12.5, 0, 7); c.fill(); c.fillStyle = '#6d7480'; c.beginPath(); c.arc(0, 0, 5.5, 0, 7); c.fill(); c.strokeStyle = '#3b3f48'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = i * 1.05; c.beginPath(); c.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); c.lineTo(Math.cos(a) * 11.5, Math.sin(a) * 11.5); c.stroke(); } c.restore(); return; }
  if (id === 'drum') { if (mode === 'ground') c.translate(0, -15); if (mode === 'hand') { c.translate(17, 0); c.rotate(Math.PI / 2); } if (mode === 'up') c.translate(0, -11); box(-12, -15, 24, 30, 3, '#7d8a96'); c.fillStyle = '#5c6874'; c.fillRect(-12, -6, 24, 3); c.fillRect(-12, 5, 24, 3); c.fillStyle = '#ffd23b'; c.fillRect(-5, -2, 10, 5); c.restore(); return; }
  if (id === 'moto') { if (mode === 'fly') c.translate(0, 14); motorbike(c, 0); c.restore(); return; }
  if (id === 'bottle') { if (mode === 'ground') c.translate(0, -9); if (mode === 'hand') { c.translate(8, 0); c.rotate(Math.PI / 2); } bottle(c); c.restore(); return; }
  if (id === 'pipe') {
    if (mode === 'ground') { c.translate(-26, -3); } else if (mode === 'hand') c.translate(-10, 0); else c.translate(-26, 0);
    box(0, -3, 52, 6, 3, '#c9d3e0'); box(44, -4.5, 8, 9, 2, '#8f9bad'); c.restore(); return;
  }
  // 中心を (0,0) にそろえる
  if (mode === 'ground') c.translate(0, -H / 2); if (mode === 'up') c.translate(0, -H / 2 + (id === 'vend' ? 14 : 4)); if (mode === 'hand') { c.translate(H / 2 + 2, 0); c.rotate(Math.PI / 2); }
  if (id === 'cone') { c.fillStyle = '#ff6a2b'; c.beginPath(); c.moveTo(-3, -13); c.lineTo(3, -13); c.lineTo(9, 9); c.lineTo(-9, 9); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-5, -4); c.lineTo(5, -4); c.lineTo(7, 2); c.lineTo(-7, 2); c.fill(); box(-12, 9, 24, 4, 1, '#e0531a'); }
  if (id === 'sign') { c.lineWidth = 3; line(c, [-9, 8], [-12, 20]); line(c, [9, 8], [12, 20]); c.lineWidth = 2; box(-14, -20, 28, 33, 3, '#ffe9a8'); c.fillStyle = '#d8232f'; c.font = '900 11px sans-serif'; c.textAlign = 'center'; c.fillText('営', 0, -6); c.fillText('業', 0, 7); }
  if (id === 'bin') { box(-11, -9, 22, 25, 3, '#4d8fb8'); c.lineWidth = 1.5; line(c, [-5, -4], [-5, 12]); line(c, [0, -4], [0, 12]); line(c, [5, -4], [5, 12]); c.lineWidth = 2; box(-14, -14, 28, 6, 3, '#77b5d8'); box(-4, -17, 8, 3, 1, '#77b5d8'); }
  if (id === 'crate') { box(-15, -10, 30, 20, 2, '#f2b51f'); c.fillStyle = INK; for (let i = -1; i < 2; i++) c.fillRect(i * 9 - 3, -5, 6, 4); c.fillRect(-8, 3, 16, 3); }
  if (id === 'bike') {
    const ring = (x, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, 7, 11, 0, 7); c.stroke(); };
    ring(-18, INK, 6); ring(18, INK, 6); ring(-18, '#d7deea', 2.5); ring(18, '#d7deea', 2.5);
    for (const [col, w] of [[INK, 6], ['#35c98a', 3]]) { c.strokeStyle = col; c.lineWidth = w; line(c, [-18, 7], [-7, -9], [11, -9], [0, 7], [-18, 7]); line(c, [0, 7], [-8, -14]); line(c, [18, 7], [10, -15], [16, -18]); line(c, [-13, -14], [-4, -14]); }
  }
  if (id === 'vend') { box(-20, -37, 40, 74, 4, '#e02f3c'); box(-15, -31, 30, 34, 2, '#e9fbff'); const k = ['#2f7de0', '#28a65a', '#f08b1d', '#8a45c9']; for (let r = 0; r < 2; r++)for (let i = 0; i < 4; i++) { c.fillStyle = k[(i + r) % 4]; c.fillRect(-12 + i * 6.6, -28 + r * 16, 4.5, 11); } box(-15, 9, 14, 8, 1, INK); box(-14, 23, 28, 8, 2, INK); c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(9, 13, 3, 0, 7); c.fill(); }
  c.restore();
}
export function bun(c) { c.strokeStyle = INK; c.lineWidth = 2; c.fillStyle = '#fff6e4'; c.beginPath(); c.moveTo(-11, 0); c.quadraticCurveTo(-13, -13, 0, -16); c.quadraticCurveTo(13, -13, 11, 0); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 1.5; line(c, [0, -15], [-3, -9]); line(c, [0, -15], [3, -9]); line(c, [0, -15], [0, -8]); }
export function bottle(c) { c.fillStyle = '#6fe0a0'; c.strokeStyle = INK; c.lineWidth = 1.8; rr(c, -4, -5, 8, 14, 2); c.fill(); c.stroke(); rr(c, -2, -12, 4, 8, 1); c.fill(); c.stroke(); }
export function motorbike(c, t) {
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK;
  for (const x of [-28, 30]) { c.fillStyle = INK; c.beginPath(); c.arc(x, -14, 14, 0, 7); c.fill(); c.fillStyle = '#c9d3e0'; c.beginPath(); c.arc(x, -14, 6, 0, 7); c.fill(); c.lineWidth = 2; line(c, [x + Math.cos(t * 30) * 6, -14 + Math.sin(t * 30) * 6], [x - Math.cos(t * 30) * 6, -14 - Math.sin(t * 30) * 6]); }
  c.lineWidth = 2.5; c.fillStyle = '#7a1fa0'; c.beginPath(); c.moveTo(-40, -36); c.lineTo(-12, -32); c.lineTo(4, -42); c.lineTo(20, -38); c.lineTo(30, -16); c.lineTo(10, -14); c.lineTo(-20, -14); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ffd23b'; c.beginPath(); c.arc(27, -37, 6, 0, 7); c.fill(); c.stroke(); c.lineWidth = 4; line(c, [20, -38], [12, -54]); line(c, [-38, -36], [-48, -64]); c.lineWidth = 3; c.strokeStyle = '#c9d3e0'; line(c, [0, -13], [-44, -10]);
}
export function burst(c, x, y, r, rot, a = '#ffd23b', b = '#fff') {
  for (const [q, f] of [[r, a], [r * .58, b]]) { c.fillStyle = f; c.beginPath(); for (let i = 0; i < 18; i++) { const an = rot + i * Math.PI / 9, d = i % 2 ? q * .45 : q * (i % 4 ? .85 : 1.15); c.lineTo(x + Math.cos(an) * d, y + Math.sin(an) * d); } c.fill(); }
}

// ---------- 背景 ----------
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const WALL_Y = 212;
const cache = new Map();
export function wallImage(b, q) {
  const key = b.seed + ':' + q; if (cache.has(key)) return cache.get(key);
  if (cache.size > 3) cache.delete(cache.keys().next().value);
  const cv = document.createElement('canvas'); cv.width = BLOCK * q; cv.height = 360 * q; const c = cv.getContext('2d'); c.scale(q, q);
  const T = THEMES[b.theme], r = rng(b.seed), pick = a => a[r() * a.length | 0];
  // 地面
  c.fillStyle = T.ground; c.fillRect(0, WALL_Y, BLOCK, 148); c.fillStyle = T.ground2; c.fillRect(0, WALL_Y, BLOCK, 12);
  c.strokeStyle = T.ground2; c.lineWidth = 2; for (let x = -100; x < BLOCK + 100; x += 92) { c.beginPath(); c.moveTo(x + 40, WALL_Y + 12); c.lineTo(x, 360); c.stroke(); } c.beginPath(); c.moveTo(0, 276); c.lineTo(BLOCK, 276); c.stroke();
  for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(255,255,255,.06)'; c.beginPath(); c.ellipse(r() * BLOCK, 240 + r() * 100, 30 + r() * 50, 5 + r() * 6, 0, 0, 7); c.fill(); }
  { const x = 100 + r() * 900; c.fillStyle = T.ground2; c.beginPath(); c.ellipse(x, 300, 26, 9, 0, 0, 7); c.fill(); c.strokeStyle = T.wall; c.stroke(); }
  // 建物
  for (let x = 0; x < BLOCK;) {
    let w = 120 + (r() * 5 | 0) * 18; if (BLOCK - x - w < 110) w = BLOCK - x; const top = T.id === 'gado' ? 0 : 6 + r() * 70, col = r() < .5 ? T.wall : T.wall2;
    if (T.id !== 'gado' && r() < .18 && x > 0 && x + w < BLOCK) { fence(c, x, w, T); x += w; continue; }
    c.fillStyle = col; c.fillRect(x, top, w, WALL_Y - top); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x + w - 5, top, 5, WALL_Y - top); c.fillRect(x, top, w, 5);
    // 上の窓
    for (let i = 0; i < (w / 44 | 0); i++)if (r() < .75) { const wx = x + 14 + i * 44, lit = r() < .4; c.fillStyle = lit ? '#ffdf8f' : 'rgba(0,0,0,.28)'; c.fillRect(wx, top + 20, 24, 28); c.fillStyle = col; c.fillRect(wx + 11, top + 20, 2, 28); }
    if (T.id === 'gado') { c.fillStyle = T.wall; c.fillRect(x, 0, w, 34); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, 34, w, 6); c.fillStyle = T.wall2; c.fillRect(x + w / 2 - 20, 34, 40, WALL_Y - 34); graffiti(c, x + 18, 120 + r() * 40, r, T); }
    else if (T.id === 'koji' && r() < .6) { for (let i = 0; i < w; i += 24) { c.fillStyle = (i / 24) % 2 ? '#ece4dc' : '#f7f2ec'; c.fillRect(x + i, 128, Math.min(24, w - i), 84); } c.save(); c.beginPath(); c.rect(x, 140, w, 14); c.clip(); for (let i = -20; i < w; i += 20) { c.fillStyle = '#ffd23b'; c.fillRect(x + i, 140, 20, 14); c.fillStyle = INK; c.beginPath(); c.moveTo(x + i, 154); c.lineTo(x + i + 10, 140); c.lineTo(x + i + 20, 140); c.lineTo(x + i + 10, 154); c.fill(); } c.restore(); }
    else shop(c, x, w, r, T, pick);
    x += w;
  }
  // 電線と街灯
  c.strokeStyle = INK; c.lineWidth = 1.6; for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(0, 22 + i * 10); for (let x = 0; x < BLOCK; x += BLOCK / 4) c.quadraticCurveTo(x + BLOCK / 8, 46 + i * 12, x + BLOCK / 4, 22 + i * 10); c.stroke(); }
  for (let i = 0; i < 3; i++) { const x = 190 + i * 380; c.fillStyle = INK; c.fillRect(x - 3, 40, 6, WALL_Y - 34); c.fillRect(x - 3, 40, 34, 5); c.fillStyle = '#fff3c0'; c.fillRect(x + 16, 45, 18, 5); const g = c.createLinearGradient(0, 50, 0, 330); g.addColorStop(0, 'rgba(255,240,180,.34)'); g.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x + 14, 50); c.lineTo(x + 36, 50); c.lineTo(x + 104, 330); c.lineTo(x - 56, 330); c.fill(); }
  cache.set(key, cv); return cv;
}
function fence(c, x, w, T) { c.strokeStyle = T.wall2; c.lineWidth = 1.2; c.save(); c.beginPath(); c.rect(x, 110, w, WALL_Y - 110); c.clip(); for (let i = -120; i < w + 120; i += 11) { c.beginPath(); c.moveTo(x + i, 110); c.lineTo(x + i + 102, WALL_Y); c.moveTo(x + i, 110); c.lineTo(x + i - 102, WALL_Y); c.stroke(); } c.restore(); c.fillStyle = INK; c.fillRect(x, 106, w, 5); for (let i = 0; i <= w; i += w / 2) c.fillRect(x + i - 3, 100, 6, WALL_Y - 100); }
function graffiti(c, x, y, r, T) { c.save(); c.translate(x, y); c.rotate(-.1); c.font = '900 26px "Dela",sans-serif'; c.lineWidth = 5; c.strokeStyle = INK; c.fillStyle = T.neon[r() * 3 | 0]; const t = ['棒', '上等', '線上', '暴'][r() * 4 | 0]; c.strokeText(t, 0, 0); c.fillText(t, 0, 0); c.restore(); }
function shop(c, x, w, r, T, pick) {
  const m = 12, iw = w - m * 2, n = pick(T.neon), kind = T.id === 'shut' ? (r() < .75 ? 0 : 1) : (r() < .3 ? 0 : 1), name = pick(SHOPS);
  if (kind === 0) { c.fillStyle = '#8fa0ae'; c.fillRect(x + m, 126, iw, WALL_Y - 126); c.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 130; y < WALL_Y; y += 8) c.fillRect(x + m, y, iw, 2.5); if (r() < .6) graffiti(c, x + m + 10, 184, r, T); }
  else { c.fillStyle = '#ffd98a'; c.fillRect(x + m, 130, iw, WALL_Y - 130); c.fillStyle = 'rgba(70,30,20,.75)'; for (let i = 0; i <= iw; i += iw / 4) c.fillRect(x + m + i - 2, 130, 4, WALL_Y - 130); c.fillRect(x + m, 168, iw, 3); c.fillStyle = n; const k = Math.max(3, iw / 26 | 0); for (let i = 0; i < k; i++) c.fillRect(x + m + i * iw / k + 1, 128, iw / k - 2, 22); }
  // 横看板
  c.fillStyle = INK; rr(c, x + m - 4, 98, iw + 8, 28, 4); c.fill(); c.strokeStyle = n; c.lineWidth = 2; rr(c, x + m - 1, 101, iw + 2, 22, 3); c.stroke(); c.fillStyle = n; c.font = '900 15px "Dela",sans-serif'; c.textAlign = 'center'; c.fillText(name, x + w / 2, 118, iw - 8); c.textAlign = 'left';
  if (r() < .5) { const lx = x + w - 20; c.fillStyle = '#e8352f'; c.strokeStyle = INK; c.lineWidth = 2; for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(lx - i * 22, 142, 8, 11, 0, 0, 7); c.fill(); c.stroke(); } }
}
export function sky(c, W, T, cam, seed) {
  const g = c.createLinearGradient(0, 0, 0, 220); g.addColorStop(0, T.sky[0]); g.addColorStop(1, T.sky[1]); c.fillStyle = g; c.fillRect(0, 0, W, 220);
  c.fillStyle = 'rgba(255,240,200,.85)'; c.beginPath(); c.arc(W * .74, 46, 18, 0, 7); c.fill();
  c.fillStyle = 'rgba(20,14,38,.42)'; const off = cam * .25, s0 = Math.floor(off / 64); for (let i = s0 - 1; i < s0 + W / 64 + 2; i++) { const h = 60 + rng(i * 77)() * 100; c.fillRect(i * 64 - off, 212 - h, 58, h); }
}
