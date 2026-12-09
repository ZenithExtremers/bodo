import * as D from './data.js';
import { POSES, stickman, weapon, bun, bottle, motorbike, burst, wallImage, sky, rng, WALL_Y, INK } from './draw.js';
import { sfx, music } from './audio.js';
const { MOVES, WEAPONS, ENEMIES, BOSSES, BLOCK, DEPTH } = D;
const GY = 226, H = 360, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export const G = { phase: 'title', W: 780, t: 0, players: [], foes: [], items: [], shots: [], fx: [], cam: 0, insetL: 0, insetR: 0, on: {} };
export const distance = () => Math.max(0, Math.floor((G.far - 120) / 10));

// ---------- はじめ ----------
export function start({ two, hero = 0, save }) {
  Object.assign(G, { phase: 'play', two, t: 0, foes: [], items: [], shots: [], fx: [], stop: 0, shake: 0, slow: 0, lock: null, boss: null, bosses: 0, kos: 0, maxCombo: 0, combo: 0, comboT: 0, go: 0, banner: null, blocks: {}, lastBoss: null, over: 0, clearT: 0, dropT: 0, danger: null, props: [] });
  const b = save ? save.block : 1; G.cam = (b - 1) * BLOCK; G.far = G.cam + 120; if (save) { G.bosses = save.bosses; G.kos = save.kos; G.maxCombo = save.maxCombo; }
  G.players = (two ? [0, 1] : [hero]).map((h, i) => {
    const p = actor({ player: 1, i, hero: h, H: D.HEROES[h], x: G.cam + 120 + i * 40, y: 34 + i * 30, max: D.PLAYER.hp, gd: D.GUARD.max, leftT: -9, rightT: -9, w: 6.5, scale: 1.04, color: '#fff', skills: {}, rage: 0, step: 0, stepT: 0, runT: 0, holdT: 0, bufA: 0, bufG: 0, chain: 0, chainT: 0, inp: { x: 0, y: 0, a: false, g: false }, pa: false, pg: false });
    if (save?.ps[i]) { p.skills = save.ps[i].skills; p.max = save.ps[i].max; p.hp = save.ps[i].hp; p.usedGuts = save.ps[i].usedGuts; } return p;
  });
  block(b); say(theme(b).name, b > 1 ? b + 'ブロック目' : '右へ進め'); music('play');
}
export const saveData = () => ({ v: 1, two: G.two, hero: G.players[0].hero, block: curBlock() + 1, bosses: G.bosses, kos: G.kos, maxCombo: G.maxCombo, ps: G.players.map(p => ({ skills: p.skills, max: p.max, hp: Math.ceil(p.hp), usedGuts: !!p.usedGuts })) });
const actor = o => ({ x: 0, y: 40, z: 0, vx: 0, vy: 0, vz: 0, dir: 1, st: 0, state: 'free', pose: [...POSES.idle], ph: rnd(6), inv: 0, flash: 0, rot: 0, hp: o.max, scale: 1, w: 6, trail: [], ...o });
export const curBlock = () => Math.floor((G.cam + G.W * .5) / BLOCK) + 1;
const theme = n => D.THEMES[block(n).theme];

// ---------- 路地を作る ----------
function block(n) {
  if (G.blocks[n]) return G.blocks[n];
  const prev = G.blocks[n - 1], x0 = (n - 1) * BLOCK, boss = n % D.BOSS_EVERY === 0; let th; do th = Math.random() * D.THEMES.length | 0; while (prev && th === prev.theme);
  const b = G.blocks[n] = { n, x0, seed: Math.random() * 1e9 | 0, theme: th, rain: Math.random() < .22, waves: [] };
  if (boss) { let id; do id = pick(D.BOSS_LIST); while (id === G.lastBoss); G.lastBoss = id; b.waves.push({ x: x0 + 230, boss: id, list: n >= 8 ? mob(n, G.two ? 4 : 2) : [] }); }
  else { const k = D.waveSize(n, G.two); b.waves.push({ x: x0 + 90, list: mob(n, Math.max(2, k - 1)) }, { x: x0 + 660, list: mob(n, k) }); }
  const ids = ['cone', 'sign', 'bin', 'crate', 'bike', 'sign', 'bin', 'drum', 'ladder', 'manhole', 'tire', ...(n > 1 ? ['vend', 'pipe'] : [])];
  for (let i = 0, k = D.PROPS.per[0] + (Math.random() * (D.PROPS.per[1] - D.PROPS.per[0] + 1) | 0); i < k; i++) { const kind = pick(['gas', 'vend', 'pole']); G.props.push({ prop: 1, kind, x: x0 + 160 + (i + rnd(.15, .85)) * (BLOCK - 320) / k, y: rnd(2, 7), z: 0, hp: D.PROPS.pole.hp, n: 0 }); }
  for (let i = 0, k = boss ? 4 : 3 + (Math.random() * 2 | 0); i < k; i++) item(pick(ids), x0 + 200 + (i + rnd(.1, .8)) * (BLOCK - 260) / k, rnd(2, 26));
  if (n % 2 === 0 || boss) G.items.push({ food: 1, x: x0 + rnd(300, 900), y: rnd(10, 80), z: 0 });
  delete G.blocks[n - 3]; return b;
}
function mob(n, k) {
  const pool = Object.entries(ENEMIES).filter(([, e]) => e.from <= n), kinds = []; while (kinds.length < Math.min(3, pool.length)) { const e = weighted(pool); if (!kinds.includes(e)) kinds.push(e); } if (!kinds.some(e => e[0] === 'goro' || e[0] === 'chin')) kinds[0] = pool[0];
  const out = []; let pts = k; while (pts > 0) { const [id, e] = weighted(kinds); out.push(id); pts -= e.pts; } return out;
}
const weighted = a => { let r = Math.random() * a.reduce((s, e) => s + e[1].weight, 0); for (const e of a) if ((r -= e[1].weight) < 0) return e; return a[0]; };
const item = (id, x, y, uses) => { const o = { id, x, y, z: 0, vz: 0, uses: uses ?? WEAPONS[id].uses }; G.items.push(o); return o; };
function spawn(id, side, isBoss) {
  const e = (isBoss ? BOSSES : ENEMIES)[id], n = curBlock(), hp = e.hp * D.hpScale(n) * (isBoss && G.two ? 1.55 : 1) * (isBoss ? D.bossEase(G.bosses) : 1);
  const f = actor({ foe: 1, id, e, boss: isBoss, x: side < 0 ? G.cam - 40 : G.cam + G.W + 40, y: rnd(8, DEPTH - 8), dir: -side, max: hp, color: e.color, scale: e.scale, w: e.w, cool: rnd(.4, 1.4), orbit: rnd(80, 150), oy: rnd(-34, 34), poise: 0, blocks: 0, armed: e.weapon || null, taken: 0, superT: 0, timer: 4, pz: 0, pzMax: hp * D.POISE.max });
  G.foes.push(f); return f;
}

// ---------- 見た目の効果 ----------
const fx = o => G.fx.length < 160 && G.fx.push({ t: 0, life: .3, ...o });
const SFXT = ['ドカッ', 'バキッ', 'ゴッ', 'ズガッ', 'ドゴォ'];
function boom(x, y, z, big, word) {
  fx({ k: 'burst', x, y, z, r: big ? 34 : 16, rot: rnd(6), life: big ? .2 : .12 }); for (let i = 0; i < (big ? 9 : 4); i++) fx({ k: 'spark', x, y, z, vx: rnd(-220, 220), vz: rnd(-40, 240), life: rnd(.2, .4), c: pick(['#fff', '#ffd23b']) });
  if (big && word !== 0) fx({ k: 'word', x: x + rnd(-14, 14), y, z: z + 34, s: word || pick(SFXT), rot: rnd(-.25, .25), life: .55 });
}
const dust = (x, y, n = 5) => { for (let i = 0; i < n; i++) fx({ k: 'dust', x: x + rnd(-12, 12), y, z: 2, vx: rnd(-70, 70), vz: rnd(8, 40), r: rnd(3, 8), life: rnd(.25, .5) }); };
const debris = (id, x, y, z) => { const c = { moto: '#7a1fa0', cone: '#ff6a2b', sign: '#ffe9a8', bin: '#4d8fb8', pipe: '#c9d3e0', crate: '#f2b51f', bike: '#35c98a', vend: '#e02f3c', bottle: '#6fe0a0' }[id]; for (let i = 0; i < (id === 'vend' ? 22 : 10); i++) fx({ k: 'bit', x, y, z: z + rnd(0, 20), vx: rnd(-200, 200), vz: rnd(60, 280), r: rnd(3, 7), c: i % 4 ? c : '#fff', life: rnd(.5, .9), rot: rnd(6) }); };
const say = (s, sub) => G.banner = { s, sub, t: 0 };
const quake = (s, stop) => { G.shake = Math.max(G.shake, s); G.stop = Math.max(G.stop, stop); };
const jolt = (k, ms) => { const I = D.IMPACT[k]; quake(I.shake, I.stop); if (ms && navigator.vibrate) try { navigator.vibrate(ms); } catch { } };
const set = (a, s) => { a.state = s; a.st = 0; };
const lvl = (p, id) => p.skills[id] || 0;

// ---------- 当たりとダメージ ----------
const radius = a => 9 * a.scale + a.w * .5;
function strike(a, o) {
  const list = a.player ? G.foes : G.players; let n = 0;
  for (const t of list) {
    if (o.once?.has(t)) continue; const dx = (t.x - a.x) * a.dir, r = radius(t);
    if (o.round ? Math.hypot(t.x - a.x, (t.y - a.y) * 1.8) > o.range + r : dx < -14 || dx > o.range + r || Math.abs(t.y - a.y) > (o.wide ? 30 : 20)) continue;
    if (Math.abs(t.z - a.z) > 62) continue;
    if (!hittable(t)) { if (t.player && t.state === 'dodge') { o.once?.add(t); justDodge(t); } continue; } o.once?.add(t);
    if (hurt(t, { ...o, from: a, dir: o.round ? Math.sign(t.x - a.x) || 1 : a.dir })) n++;
  }
  if (a.player) for (const pr of G.props) { if (pr.gone || o.once?.has(pr)) continue; const dx = (pr.x - a.x) * a.dir; if (o.round ? Math.hypot(pr.x - a.x, (pr.y - a.y) * 1.8) > o.range + 14 : dx < -14 || dx > o.range + 14 || Math.abs(pr.y - a.y) > (o.wide ? 34 : 26)) continue; if (a.z > 70) continue; o.once?.add(pr); propHit(pr, a, o.round ? Math.sign(pr.x - a.x) || 1 : a.dir, !!(o.big && o.weapon)); }
  return n;
}
const hittable = t => t.inv <= 0 && !['down', 'out', 'dead', 'getup', 'rage'].includes(t.state) && !(t.state === 'held' && !t.hp);
function hurt(t, o) {
  const a = o.from; let dmg = o.dmg;
  if (t.foe) {
    if (t.id === 'lid' && !o.breaks && !o.thrown && t.state !== 'hurt' && t.state !== 'held' && t.state !== 'air' && t.state !== 'act' && o.dir === -t.dir && t.blocks < 4) { t.blocks++; t.x += o.dir * 6; t.flash = .05; sfx('block'); fx({ k: 'burst', x: t.x - o.dir * 14, y: t.y, z: 44, r: 10, rot: rnd(6), life: .1 }); return false; }
    if (t.state === 'ride' || t.state === 'mount') dmg *= .3; if (t.state === 'stun') dmg *= 1.35;
    t.hp -= dmg; t.flash = .07; G.combo++; G.comboT = 1.8; G.maxCombo = Math.max(G.maxCombo, G.combo);
    if (a?.player && a.state !== 'rage') a.rage = Math.min(100, a.rage + D.PLAYER.rageHit * (o.big ? 1.6 : 1) * (1 + .4 * lvl(a, 'rage')));
    const hz = t.z + 40 * t.scale; boom(t.x - o.dir * 6, t.y + 1, hz, o.big); sfx(o.snd || (o.big ? 'big' : 'hit')); if (o.ram) jolt(o.ram > 1 ? 'motoRam' : 'ram', 25); else if (o.big && a?.player && !o.thrown && !o.counter) jolt('big'); else quake(o.big ? 5 : 1.5, o.big ? .07 : .028);
    if (t.hp <= 0) { kill(t, o); return true; }
    if (o.counter) { if (t.boss) { t.pz = Math.min(t.pzMax * .95, t.pz + t.pzMax * D.COUNTER.poise); t.taken = 0; t.superT = 0; } return true; }
    if (t.state === 'ride' || t.state === 'mount') return true; if (t.state === 'held' && (!o.up || t.boss)) return true;
    if (o.force) { launch(t, o.dir, o.kb, o.up); t.dir = -o.dir; return true; }
    if (t.binned && a?.player) { unhood(t, true); launch(t, o.dir, 440, 110); t.tossed = a; t.tossDmg = 10; t.hit = new Set([t]); t.chain = 1; word(t, 'ゴロゴロ'); return true; }
    if (t.state === 'air' && a?.player && !o.thrown) { t.juggle = (t.juggle || 0) + 1; const k = Math.max(.35, 1 - .13 * t.juggle); t.vz = Math.max(t.vz, (o.up ? o.up * .8 : 190) * k); t.vx = o.dir * Math.min(o.kb || 60, 130); t.dir = -o.dir; return true; }
    if (t.id === 'bancho' && t.armed && t.state === 'wind' && o.breaks) { t.armed = null; t.rearm = 10; const w = item('pipe', t.x - o.dir * 10, t.y, 8); w.z = 50; w.vz = 180; w.vx = -o.dir * 40; say('パイプを落とした！', '拾え'); set(t, 'stun'); t.stunT = 1.4; sfx('metal'); return true; }
    const heavyHit = o.weapon || o.thrown;
    if (t.boss && t.state !== 'air') { t.pz += dmg * (heavyHit ? D.POISE.heavy : 1); if (t.pz >= t.pzMax) { t.pz = 0; t.poise = 0; t.taken = 0; t.superT = 0; t.gripped = false; launch(t, o.dir, 110, 190); t.dir = -o.dir; say('体幹を崩した！', '倒れている間はつかめる'); sfx('crash'); quake(9, .12); return true; } }
    if (t.id === 'oyakata') { if (heavyHit) { t.hp -= dmg * .35; t.poise = 0; set(t, 'stun'); t.stunT = 1; t.vx = o.dir * 60; if (t.hp <= 0) kill(t, o); } else if ((t.poise += dmg) > 90) { t.poise = 0; set(t, 'hurt'); t.hurtT = .4; } return true; }
    if (t.boss) { if (t.superT > 0 || ['wind', 'act', 'stun', 'air'].includes(t.state)) return true; t.taken += dmg; if (t.taken > D.POISE.flinch) { t.taken = 0; t.superT = D.POISE.guard; t.cool = 0; set(t, 'free'); return true; } set(t, 'hurt'); t.hurtT = .22; t.alt = !t.alt; t.vx = o.dir * Math.min(o.kb, 70); t.dir = -o.dir; return true; }
    if (t.e.armor && !o.big) { if ((t.poise += dmg) < 24) return true; t.poise = 0; }
    if (o.up) launch(t, o.dir, o.kb * (t.e.armor ? .55 : t.boss ? .7 : 1), o.up * (t.e.armor ? .6 : t.boss ? .75 : 1)); else { set(t, 'hurt'); t.hurtT = .36; t.alt = !t.alt; t.vx = o.dir * o.kb; t.cool = Math.max(t.cool, .5); }
    t.dir = -o.dir; return true;
  }
  // 主人公
  if (t.state === 'rage') return false;
  if (t.item && WEAPONS[t.item.id].shield && ['free', 'move', 'charge', 'throw'].includes(t.state) && o.dir === -t.dir && !o.unblock) { sfx('metal'); t.vx = o.dir * 80; word(t, 'カン！'); fx({ k: 'burst', x: t.x + t.dir * 16, y: t.y, z: 44, r: 12, rot: rnd(6), life: .1 }); if (--t.item.uses <= 0) { debris('manhole', t.x, t.y, 40); t.item = null; } return false; }
  if (t.grip && (t.state === 'hold' || (t.state === 'move' && (t.mid === 'knee' || t.mid === 'head'))) && o.dir === -t.dir && !o.unblock && o.from !== t.grip) {
    const g = t.grip; g.hp -= dmg; g.flash = .08; boom(g.x, g.y + 1, g.z + 40, o.big, 0); sfx('hit'); word(t, '盾！'); if (g.hp <= 0) { release(t); kill(g, { dir: o.dir, kb: 160, up: 160 }); } return false;
  }
  if (t.state === 'guard' && o.dir === -t.dir) {
    if (!o.unblock && (t.gd -= dmg * (o.big ? 1.5 : 1)) > 0) { sfx('block'); t.vx = o.dir * 70; fx({ k: 'burst', x: t.x - o.dir * 16, y: t.y, z: 50, r: 12, rot: rnd(6), life: .1 }); return false; }
    t.gd = 0; word(t, 'ガードブレイク'); sfx('crash'); quake(5, .06); if (!o.unblock) { set(t, 'hurt'); t.hurtT = .9; t.vx = o.dir * 120; return false; }
  }
  if (t.ride) dropRide(t);
  t.hp -= dmg; t.flash = .08; t.inv = .12; t.rage = Math.min(100, t.rage + dmg * D.PLAYER.rageHurt * (1 + .4 * lvl(t, 'rage'))); sfx('hurt'); boom(t.x, t.y + 1, t.z + 42, o.big, 0); quake(o.big ? 6 : 3, .05); G.combo = 0; release(t);
  if (navigator.vibrate) try { navigator.vibrate(o.big ? 40 : 18); } catch { }
  if (t.hp <= 0) { if (lvl(t, 'guts') && !t.usedGuts) { t.usedGuts = true; t.hp = t.max / 2; say('土壇場！', t.H.name + 'はまだ立つ'); t.inv = 2; sfx('rage'); return true; } t.hp = 0; drop(t); t.ko = true; launch(t, o.dir, 160, 190); return true; }
  if (a?.foe && !o.shot && lvl(t, 'elbow') && Math.random() < .3 * lvl(t, 'elbow') && a.hp > 0) { t.dir = Math.sign(a.x - t.x) || 1; t.inv = .4; move(t, 'p2'); return true; }
  t.chain = t.chainT > 0 ? t.chain + 1 : 1; t.chainT = 1.1;
  if (o.up || t.chain >= 3 || t.z > 4) { t.chain = 0; drop(t); launch(t, o.dir, o.kb || 150, o.up || 150); } else { set(t, 'hurt'); t.hurtT = .28; t.vx = o.dir * 70; t.alt = !t.alt; } t.dir = -o.dir; return true;
}
function launch(t, dir, kb, up) { t.otg = 0; if (t.cone || t.binned) unhood(t); set(t, 'air'); t.vx = dir * kb; t.vz = up; t.z = Math.max(t.z, 2); t.spin = -(kb / 60 + 2); t.rot = -.3; t.by = null; }
function kill(t, o) {
  t.hp = 0; G.kos++; t.ko = true; if (t.hold) t.hold = null; const a = o.from; if (a?.player) { const d = lvl(a, 'drain') * 2; if (d) a.hp = Math.min(a.max, a.hp + d); }
  for (const p of G.players) if (p.grip === t) release(p);
  if (t.id === 'bike') { const w = item('moto', t.x, t.y, 1); w.fuel = D.RIDE.fuel; say('バイクが残った！', 'そばで「つかむ」で乗れる'); }
  if (t.armed && !t.boss) item(t.armed, t.x, t.y, t.armUses ?? 4); if (!t.boss && Math.random() < .07) G.items.push({ food: 1, x: t.x, y: t.y, z: 30, vz: 120 });
  launch(t, o.dir, Math.max(190, o.kb || 0), Math.max(170, o.up || 0));
  if (t.boss) { const other = G.foes.find(f => f.boss && f !== t && f.hp > 0); if (other) { other.angry = true; other.superT = 1.5; say('相棒を倒された！', '怒りで速くなった'); sfx('boss'); } else { G.slow = 1.1; quake(10, .18); for (const f of G.foes) if (f !== t && f.hp > 0) { f.hp = 0; f.ko = true; launch(f, Math.sign(f.x - t.x) || 1, 200, 200); } } }
}
const drop = p => { if (p.item) { const w = item(p.item.id, p.x, p.y, p.item.uses); w.fuel = p.item.fuel; w.z = 30; w.vz = 60; p.item = null; } };
const release = p => { if (p.grip) { const t = p.grip; if (t.state === 'held') { set(t, 'free'); t.rot = 0; t.vz = 0; t.gripped = false; t.cool = .6; if (t.boss) { t.superT = 1.5; t.cool = 0; } } p.grip = null; } };

// ---------- 主人公 ----------
function move(p, id) {
  const m = MOVES[id]; set(p, 'move'); p.m = m; p.mid = id; p.done = false; p.once = new Set(); p.trail = []; if (m.step) p.vx = p.dir * m.step; sfx('swish');
  // 目の前の敵に少し吸い寄せる
  const t = nearest(p, G.foes, 100, true); if (t) p.vy = clamp((t.y - p.y) * 7, -110, 110); else p.vy = 0;
}
function nearest(p, list, r, front) { let b = null, bd = r; for (const t of list) { if (t.hp <= 0 || ['down', 'dead'].includes(t.state)) continue; const dx = t.x - p.x; if (front && dx * p.dir < -10) continue; const d = Math.hypot(dx, (t.y - p.y) * 1.6); if (d < bd) { bd = d; b = t; } } return b; }
function power(p, m) { return m.dmg * (m.kind === 'punch' ? p.H.punch * (1 + .25 * lvl(p, 'punch')) : m.kind === 'kick' ? p.H.kick * (1 + .25 * lvl(p, 'kick')) : 1); }
function shot(from, id, uses, x, y, z, vx, vz, more) {
  const W = WEAPONS[id], k = from?.player ? (1 + .4 * lvl(from, 'throw')) * (1 + .3 * lvl(from, 'strong')) : 1, s = { id, uses, x, y, z, vx, vy: 0, vz, dmg: W.thr * k, r: W.w, from, hit: new Set(), rot: 0, pierce: !!W.heavy, t0: G.t, bounce: W.bounce || 0, ...more }; G.shots.push(s); return s;
}
function throwItem(p) {
  const w = p.item, W = WEAPONS[w.id]; p.item = null; sfx('swish');
  shot(p, w.id, w.uses - 1, p.x + p.dir * 18, p.y, W.heavy ? 62 : 48, p.dir * (w.id === 'vend' ? 330 : 400), W.heavy ? 70 : 50, { fuel: w.fuel, vy: p.inp.y * 50 });
}
// ---------- 武器の専用技 ----------
function wspecial(p) { set(p, 'wsp'); p.sp = p.item.id; p.done = false; p.once = new Set(); p.spk = -1; p.trail = []; sfx('swish'); word(p, D.SPECIAL[p.sp]); }
function wsp(p, dt) {
  const id = p.sp, W = WEAPONS[id], s = p.st, m = 1 + .3 * lvl(p, 'strong'); p.vx *= Math.exp(-8 * dt); p.vy *= Math.exp(-8 * dt);
  const hit = o => strike(p, { breaks: 1, weapon: 1, big: 1, snd: 'metal', once: p.once, ...o });
  const use = n => { if (p.item && (p.item.uses -= n) <= 0) { debris(p.item.id, p.x + p.dir * 30, p.y, 40); sfx('crash'); p.item = null; } };
  const front = () => { let b = null, bd = 72; for (const f of G.foes) { if (!hittable(f) || f.hp <= 0) continue; const dx = (f.x - p.x) * p.dir, d = Math.hypot(dx, (f.y - p.y) * 1.6); if (dx > -10 && d < bd) { bd = d; b = f; } } return b; };
  if (!p.item && !p.done) { set(p, 'free'); return 'idle'; }
  if (id === 'bike') { p.dir = Math.floor(s / .1) % 2 ? 1 : -1; const k = Math.floor(s / .2); if (k !== p.spk) { p.spk = k; p.once = new Set(); sfx('swish'); } hit({ round: 1, range: 74, dmg: 10 * m, kb: 220, up: 150 }); if (s > 1) { use(2); set(p, 'free'); } return 'round'; }
  if (id === 'pipe') { const k = Math.floor((s - .1) / .13); if (s > .1 && k < 3 && k !== p.spk) { p.spk = k; p.once = new Set(); p.vx = p.dir * 90; hit({ range: 88, dmg: W.swing * .75 * m, kb: k === 2 ? 260 : 40, up: k === 2 ? 160 : 0, big: k === 2 }); } if (s > .56) { use(1); set(p, 'free'); } return s < .1 ? 'swingW' : Math.floor(s / .065) % 2 ? 'jab' : 'cross'; }
  if (!p.done && s >= .2) {
    p.done = true; const it = p.item;
    if (id === 'cone' || id === 'bin') { const t = front(); if (t && !(id === 'bin' && t.boss)) { set(t, 'stun'); t.stunT = id === 'cone' ? (t.boss ? 1.6 : 3.2) : 3; t[id === 'cone' ? 'cone' : 'binned'] = it.uses; t.cool = Math.max(t.cool, 1); t.vx = 0; p.item = null; word(t, id === 'cone' ? '前が見えない！' : 'ゴミ箱に！'); sfx('metal'); quake(4, .06); } else { hit({ range: W.range, dmg: W.swing * 1.3 * m, kb: 180, up: 130 }); use(1); } }
    if (id === 'sign') { hit({ round: 1, range: 76, dmg: W.swing * 1.6 * m, kb: 120, up: 240 }); for (const f of G.foes) if (f.state === 'down' && !f.ko && f.hp > 0 && Math.hypot(f.x - p.x, (f.y - p.y) * 1.8) < 76) hurtDown(f, { dmg: 16 * m, big: 1, from: p, dir: p.dir }); fx({ k: 'ring', x: p.x + p.dir * 20, y: p.y, r: 76, life: .35 }); dust(p.x + p.dir * 24, p.y, 12); jolt('big', 25); use(2); }
    if (id === 'crate') { hit({ round: 1, range: 86, dmg: W.swing * 1.5 * m, kb: 260, up: 200 }); debris('crate', p.x + p.dir * 20, p.y, 40); debris('crate', p.x + p.dir * 20, p.y, 40); fx({ k: 'ring', x: p.x, y: p.y, r: 86, life: .35 }); jolt('big', 25); word(p, 'バキャッ'); p.item = null; }
    if (id === 'ladder') { hit({ round: 1, range: 96, dmg: W.swing * 1.5 * m, kb: 250, up: 160 }); fx({ k: 'ring', x: p.x, y: p.y, r: 96, life: .3 }); use(2); }
    if (id === 'drum') { shot(p, 'drum', it.uses - 1, p.x + p.dir * 20, p.y, 12, p.dir * 380, 0, { roll: 1, pierce: 1, dmg: 24 * m }); p.item = null; }
    if (id === 'manhole') { shot(p, 'manhole', it.uses, p.x + p.dir * 20, p.y, 46, p.dir * 500, 0, { boom: 1, d0: p.dir, pierce: 1, dmg: 16 * m }); p.item = null; }
    if (id === 'tire') { shot(p, 'tire', it.uses - 1, p.x + p.dir * 20, p.y, 40, p.dir * 360, 200, { bounce: 4, pierce: 1, dmg: 16 * m }); p.item = null; }
  }
  if (s > .5) set(p, 'free'); return s < .2 ? 'swingW' : id === 'ladder' ? 'round' : 'swing';
}
// かぶせた物を外す。broke なら壊れる
function unhood(t, broke) { for (const k of ['cone', 'binned']) if (t[k]) { const id = k === 'cone' ? 'cone' : 'bin'; if (broke || t[k] <= 1) debris(id, t.x, t.y, 50); else { const w = item(id, t.x, t.y, t[k] - 1); w.z = 50; w.vz = 120; } t[k] = 0; } }
// ---------- 街の仕掛け ----------
function propHit(pr, from, dir, strong) {
  if (pr.gone) return;
  if (pr.kind === 'gas') { if (!pr.fuse) { pr.fuse = strong ? .05 : D.PROPS.gas.fuse; pr.by = from; word(pr, 'シューッ'); sfx('warn'); } else if (strong) pr.fuse = Math.min(pr.fuse, .05); }
  if (pr.kind === 'vend') { pr.shake = .2; sfx('metal'); if (pr.n < D.PROPS.vend.cans) { pr.n++; G.items.push({ food: 1, can: 1, heal: D.PROPS.vend.heal, x: pr.x + dir * 8, y: pr.y + 16, z: 30, vz: 160, vx: dir * 70 }); if (pr.n >= D.PROPS.vend.cans) word(pr, '売り切れ'); } }
  if (pr.kind === 'pole' && !pr.fall) { pr.hp -= strong ? 3 : 1; pr.shake = .2; sfx('metal'); quake(3, .02); if (pr.hp <= 0) { pr.fall = .001; pr.dir = dir || 1; pr.by = from; word(pr, 'メキメキ'); sfx('crash'); } }
}
function props(dt) {
  for (const pr of G.props) {
    pr.shake = Math.max(0, (pr.shake || 0) - dt); if (pr.x < G.cam - 160) pr.gone = 1; if (pr.gone) continue;
    if (pr.kind === 'gas' && pr.fuse && (pr.fuse -= dt) <= 0) {
      pr.gone = 1; const P = D.PROPS.gas; debris('vend', pr.x, pr.y, 40); fx({ k: 'ring', x: pr.x, y: pr.y, r: P.r, life: .45, c: '#ffb347' }); burstFire(pr); boom(pr.x, pr.y, 40, 1, 'ドカーン'); sfx('crash'); jolt('pile', 40);
      for (const f of G.foes) { const d = Math.hypot(f.x - pr.x, (f.y - pr.y) * 1.6); if (d > P.r) continue; if (f.state === 'down' && !f.ko && f.hp > 0) hurtDown(f, { dmg: P.dmg, big: 1, from: pr.by }); else if (hittable(f)) hurt(f, { dmg: P.dmg, kb: 300, up: 260, big: 1, breaks: 1, thrown: 1, from: pr.by, dir: Math.sign(f.x - pr.x) || 1 }); }
      for (const p of G.players) if (hittable(p) && Math.hypot(p.x - pr.x, (p.y - pr.y) * 1.6) < P.r * .7) hurt(p, { dmg: P.self, kb: 200, up: 180, big: 1, unblock: 1, dir: Math.sign(p.x - pr.x) || 1 });
      for (const o of G.props) if (o.kind === 'gas' && !o.gone && o !== pr && Math.abs(o.x - pr.x) < P.r * 1.4) { o.fuse = Math.min(o.fuse || 9, .18); o.by = pr.by; }
      for (const o of G.props) if (o.kind === 'pole' && !o.gone && !o.fall && Math.abs(o.x - pr.x) < P.r) propHit(o, pr.by, Math.sign(o.x - pr.x) || 1, true);
    }
    if (pr.fall) {
      const was = pr.fall; pr.fall += dt; const P = D.PROPS.pole;
      if (was < .5 && pr.fall >= .5) { quake(12, .12); sfx('crash'); dust(pr.x + pr.dir * P.len * .5, pr.y + 40, 18); word({ x: pr.x + pr.dir * P.len * .6, y: pr.y + 40 }, 'ズドーン');
        const ax = pr.x, ay = pr.y, bx = pr.x + pr.dir * P.len, by = DEPTH;
        for (const f of G.foes) { const t = clamp(((f.x - ax) * (bx - ax) + (f.y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1), d = Math.hypot(f.x - ax - t * (bx - ax), f.y - ay - t * (by - ay)); if (d > 26) continue; if (f.state === 'down' && !f.ko && f.hp > 0) hurtDown(f, { dmg: P.dmg, big: 1, from: pr.by }); else if (hittable(f)) hurt(f, { dmg: P.dmg, kb: 120, up: 220, big: 1, breaks: 1, thrown: 1, from: pr.by, dir: pr.dir }); } }
      if (pr.fall > 4) pr.gone = 1;
    }
  } G.props = G.props.filter(p => !p.gone);
}
function burstFire(pr) { for (let i = 0; i < 16; i++) fx({ k: 'spark', x: pr.x, y: pr.y, z: 30, vx: rnd(-320, 320), vz: rnd(60, 380), life: rnd(.3, .6), c: pick(['#ffd23b', '#ff7a2b', '#fff']) }); }
// 敵が落ちている武器を拾う
function pickup(f, dt, sp) {
  if (f.armed || f.boss || f.e.ranged || f.id === 'lid' || f.id === 'pipe') return false;
  if (!f.goItem && (f.pickT = (f.pickT ?? rnd(2, 5)) - dt) <= 0) { f.pickT = rnd(5, 9); f.goItem = G.items.find(w => !w.food && !w.gone && w.z <= 0 && !WEAPONS[w.id].heavy && !WEAPONS[w.id].throwOnly && w.id !== 'ladder' && Math.hypot(w.x - f.x, w.y - f.y) < 100) || null; }
  const w = f.goItem; if (!w) return false; if (w.gone) { f.goItem = null; return false; }
  const dx = w.x - f.x, dy = w.y - f.y, d = Math.hypot(dx, dy); if (d < 14) { w.gone = 1; f.armed = w.id; f.armUses = w.uses; f.goItem = null; word(f, '拾った'); sfx('pick'); return false; }
  f.dir = Math.sign(dx) || f.dir; f.vx = dx / d * sp; f.vy = dy / d * sp * .8; return true;
}
function player(p, dt) {
  const I = p.inp, S = D.PLAYER; if (I.a && !p.pa) p.bufA = .2; if (I.g && !p.pg) p.bufG = .2; p.holdT = I.a ? p.holdT + dt : 0; const relA = !I.a && p.pa; p.pa = I.a; p.pg = I.g;
  p.bufA -= dt; p.bufG -= dt; p.chainT -= dt; p.stepT -= dt; let tgt = 'idle', k = 20;
  if (I.x < -.4) p.leftT = G.t; if (I.x > .4) p.rightT = G.t; flicks(p); if (I.jump && !p.pj) p.jumpQ = G.t; p.pj = I.jump; if (I.dodge) { p.dodgeQ = { t: G.t, ...I.dodge }; I.dodge = null; }
  if (p.state !== 'guard') p.gd = Math.min(D.GUARD.max, p.gd + D.GUARD.regen * dt);
  const heavy = p.item && WEAPONS[p.item.id].heavy && !lvl(p, 'strong') ? WEAPONS[p.item.id].heavy : 1, sp = S.speed * p.H.speed * (1 + .12 * lvl(p, 'speed')) * heavy, rs = S.run * p.H.speed * (1 + .12 * lvl(p, 'speed')) * heavy;
  if (I.a && I.g && p.rage >= 100 && ['free', 'move', 'hold', 'hurt', 'charge', 'help', 'guard'].includes(p.state)) { release(p); if (p.ride) dropRide(p); set(p, 'rage'); p.rage = 0; p.tick = 0; p.bufA = p.bufG = 0; sfx('rage'); say('大暴れ', null); quake(6, .12); dust(p.x, p.y, 12); }
  const grabIn = p.bufG > 0 && !(I.a && I.g), atkIn = p.bufA > 0;
  switch (p.state) {
    case 'free': {
      if (p.ride) { tgt = ride(p, I, dt, sp, atkIn, grabIn); break; }
      if (mobility(p)) break;
      const mag = Math.hypot(I.x, I.y), run = Math.abs(I.x) > .75; p.runT = run && Math.sign(I.x) === p.dir ? p.runT + dt : 0; const running = p.runT > .42, s = running ? rs : sp;
      p.vx = I.x * s; p.vy = I.y * sp * .72; if (Math.abs(I.x) > .15) p.dir = Math.sign(I.x);
      tgt = mag > .12 ? (running ? 'run' : 'walk') : p.hp < p.max * .25 && !p.item ? 'tired' : 'idle'; if (p.item) tgt = [tgt, WEAPONS[p.item.id].heavy ? 'lift' : 'carry'];
      if (running && Math.random() < .2) dust(p.x - p.dir * 8, p.y, 1);
      if (atkIn) attack(p, I, running); else if (grabIn) { p.bufG = 0; grab(p); }
      break;
    }
    case 'guard': tgt = 'guard'; k = 30; p.vx = p.vy = 0; if (!I.g) { set(p, 'free'); break; } if (atkIn) { set(p, 'free'); attack(p, I, false); break; } mobility(p); break;
    case 'dodge': tgt = 'dodge'; k = 36; p.vx *= Math.exp(-5 * dt); p.vy *= Math.exp(-5 * dt); if (p.st > .32) set(p, 'free'); break;
    case 'counter': {
      const t = p.ct; k = 46; tgt = p.st < .1 ? 'block' : p.item ? 'swing' : 'cross'; p.vx = p.vy = 0;
      if (!p.done && p.st >= .1) {
        p.done = true; if (t && t.hp > 0 && !['down', 'dead', 'out', 'air'].includes(t.state)) {
          const w = p.item && WEAPONS[p.item.id]; hurt(t, { dmg: w ? w.swing * 1.6 : power(p, MOVES.p2) * D.COUNTER.mult, kb: 0, up: 0, big: 1, counter: 1, breaks: 1, weapon: !!w, from: p, dir: p.dir, snd: w ? 'metal' : 0 }); jolt('counter', 30);
          if (!w && t.hp > 0 && t.armed && !t.boss && !p.item) { p.item = { id: t.armed, uses: t.armUses ?? 4 }; t.armed = null; t.armUses = undefined; word(p, '奪った！'); }
          if (t.hp > 0) { if (w) { if (--p.item.uses <= 0) { debris(p.item.id, t.x, t.y, 40); p.item = null; } launch(t, p.dir, 240, 170); } else { set(t, 'held'); t.gripped = true; t.rot = 0; t.z = 0; t.vz = t.vx = t.vy = 0; p.grip = t; p.gripT = 2.4; p.knees = 0; set(p, 'hold'); sfx('grab'); } }
        }
      }
      if (p.state === 'counter' && p.st > .34) set(p, 'free'); break;
    }
    case 'jump': {
      tgt = 'jump'; k = 22; const s = p.jrun ? rs : sp; if (Math.abs(I.x) > .15) { p.vx = I.x * s; p.dir = Math.sign(I.x); } p.vy = I.y * sp * .45;
      if (atkIn) { p.bufA = 0; const d = downed(p, 42); if (d && p.vz < 140) { set(p, 'elbow'); p.vx = (d.x - p.x) * 2.5; p.vz = -220; } else { set(p, 'jatk'); p.m = MOVES.jatk; p.mid = 'jatk'; p.once = new Set(); p.trail = []; p.vx = p.dir * Math.max(Math.abs(p.vx), 190); sfx('swish'); } break; }
      if (grabIn) { p.bufG = 0; airGrab(p); break; }
      if (p.z <= 0 && p.st > .05) { dust(p.x, p.y, 5); set(p, 'land'); } break;
    }
    case 'jatk': { tgt = 'jkick'; k = 40; if (p.st > .05) { const n = strike(p, { ...MOVES.jatk, dmg: power(p, MOVES.jatk), once: p.once }); if (n && !p.pogo) { p.pogo = 1; p.vz = Math.max(p.vz, 170); } reflect(p); } if (p.z <= 0 && p.st > .05) { p.pogo = 0; dust(p.x, p.y, 6); p.vx = 0; set(p, 'land'); } break; }
    case 'elbow': { tgt = 'elbow'; k = 40; if (p.z <= 0 && p.st > .03) { for (const f of G.foes) if (f.state === 'down' && !f.ko && f.hp > 0 && Math.abs(f.x - p.x) < 46 && Math.abs(f.y - p.y) < 20) hurtDown(f, { dmg: D.OTG.elbow * p.H.punch * (1 + .25 * lvl(p, 'punch')), big: 1, from: p, dir: p.dir }); quake(7, .08); dust(p.x, p.y, 10); fx({ k: 'ring', x: p.x, y: p.y, r: 50, life: .3 }); sfx('crash'); p.vx = 0; set(p, 'land'); } break; }
    case 'move': {
      const m = p.m, fly = p.mid === 'fly'; tgt = p.st < m.hit * .8 ? m.wind : m.pose; k = p.st < m.hit * .8 ? 34 : 46; if (p.st > m.next && !fly) { tgt = 'idle'; k = 14; }
      if (!fly) { const dk = m.slide ? 2.2 : 9; p.vx *= Math.exp(-dk * dt); p.vy *= Math.exp(-dk * dt); if (m.slide && Math.random() < .5) dust(p.x, p.y, 1); }
      const active = p.st >= m.hit && p.st < m.hit + (fly ? .45 : m.act || .07);
      if (active) {
        const big2 = p.mid === 'bigswing', w = (p.mid === 'swing' || big2) && p.item ? WEAPONS[p.item.id] : null; let o = { ...m, dmg: w ? w.swing * (1 + .3 * lvl(p, 'strong')) * (big2 ? D.BIGSWING : 1) : power(p, m) * (fly ? 1 + .4 * lvl(p, 'fly') : 1), range: w ? w.range + (big2 ? 24 : 0) : m.range, once: p.once, weapon: !!w, snd: w ? 'metal' : 0 }; if (w?.both) { o.round = 1; o.range = w.range * .75; }
        if (p.mid === 'p4' && lvl(p, 'upper')) { o.kb = 30; o.up = 0; }
        if (p.mid === 'knee' || p.mid === 'head') { if (!p.done && p.grip) { p.done = true; const g = p.grip; if (p.mid === 'head') word(g, 'ゴツッ'); hurt(g, { ...o, from: p, dir: p.dir }); } }
        else if (m.otg) { if (!p.done) for (const f of G.foes) if (!p.done && f.state === 'down' && !f.ko && f.hp > 0 && Math.abs(f.x - p.x) < 48 && (f.x - p.x) * p.dir > -14 && Math.abs(f.y - p.y) < 18) { p.done = true; hurtDown(f, { dmg: power(p, m), big: 1, from: p, dir: p.dir }); } }
        else {
          reflect(p); const n = strike(p, o); if (n && !p.done) {
            p.done = true; if (w && (p.item.uses -= big2 ? 2 : 1) <= 0) { debris(p.item.id, p.x + p.dir * 40, p.y, 40); sfx('crash'); p.item = null; }
            if ((p.mid === 'p4' && !lvl(p, 'upper') || p.mid === 'upper') && lvl(p, 'wave')) { fx({ k: 'ring', x: p.x, y: p.y, r: 60 + 30 * lvl(p, 'wave'), life: .35 }); strike(p, { round: 1, range: 60 + 30 * lvl(p, 'wave'), dmg: 8 * lvl(p, 'wave'), kb: 200, up: 130, once: p.once, breaks: 1 }); }
            if (fly && !lvl(p, 'fly')) p.vx *= .45;
          }
        }
      }
      if (fly) { if (p.z <= 0 && p.st > .12) { dust(p.x, p.y, 6); p.vx = 0; p.runT = 0; set(p, 'land'); } break; }
      if (p.mid === 'knee' || p.mid === 'head') { if (p.st > m.next) { const t = p.grip; if (t && t.hp > 0 && t.state === 'held') { if (p.mid === 'head') { p.grip = null; set(t, 'free'); hurt(t, { dmg: 4, kb: 230, up: 160, big: 1, force: 1, from: p, dir: p.dir }); set(p, 'free'); } else { p.knees++; set(p, 'hold'); } } else { p.grip = null; set(p, 'free'); } } break; }
      if (p.st > m.next && mobility(p)) break;
      if (p.st > m.next && atkIn && !p.item) { p.bufA = 0; const th = threat(p); if (th && G.t - (th.x > p.x ? p.leftT : p.rightT) < D.COUNTER.window) { counter(p, th); break; } if (Math.abs(I.x) > .3) p.dir = Math.sign(I.x); else { const t = nearest(p, G.foes, 74); if (t) p.dir = Math.sign(t.x - p.x) || p.dir; } combo(p); break; }
      if (p.st > m.next && grabIn) { p.bufG = 0; set(p, 'free'); grab(p); break; }
      if (p.st > m.next && p.holdT > .3 && (!p.item || !WEAPONS[p.item.id].throwOnly) && !m.slide) { set(p, 'charge'); break; }
      if (p.st >= m.dur) { set(p, 'free'); p.stepT = .4; p.runT = 0; } break;
    }
    case 'wsp': tgt = wsp(p, dt); k = 40; break;
    // 武器：すぐ離すと振る、長押しでため（専用技）
    case 'wpre': tgt = ['idle', WEAPONS[p.item?.id]?.heavy ? 'lift' : 'carry']; p.vx = I.x * 40; p.vy = I.y * 30; if (!p.item) { set(p, 'free'); break; } if (!I.a) { move(p, 'swing'); break; } if (p.st > .22) set(p, 'charge'); break;
    case 'charge': tgt = p.item ? 'swingW' : 'roundW'; p.vx = I.x * 30; p.vy = I.y * 40; if (Math.abs(I.x) > .3) p.dir = Math.sign(I.x); if (Math.random() < .3) fx({ k: 'spark', x: p.x + rnd(-20, 20), y: p.y, z: rnd(0, 20), vx: 0, vz: 120, c: p.H.color, life: .3, float: 1 }); if (!I.a) { if (p.st > .12) { if (p.item && D.SPECIAL[p.item.id]) wspecial(p); else move(p, p.item ? 'bigswing' : 'charge'); p.step = 0; } else set(p, 'free'); } break;
    case 'land': tgt = 'crouch'; k = 30; p.vx = p.vy = 0; if (p.st > .12) set(p, 'free'); break;
    case 'throw': tgt = p.st < .14 ? 'throwW' : 'throw'; k = 34; p.vx *= .85; p.vy *= .85; if (p.st > .16 && !p.done) { p.done = true; if (p.grip) toss(p); else if (p.item) throwItem(p); } if (p.st > .4) { set(p, 'free'); p.runT = 0; } break;
    case 'hold': {
      tgt = 'hold'; const t = p.grip; p.vx = I.x * 46; p.vy = I.y * 34; if (!t || t.hp <= 0 || t.state !== 'held') { p.grip = null; set(p, 'free'); break; }
      p.gripT -= dt; if (p.gripT <= 0) { release(p); t.vx = p.dir * 120; set(p, 'free'); break; }
      if (atkIn) { p.bufA = 0; move(p, p.knees >= 2 ? 'head' : 'knee'); } else if (grabIn) { p.bufG = 0; startThrow(p, I); } break;
    }
    case 'slam': tgt = slam(p, dt); k = 30; break;
    case 'grabmiss': tgt = 'hold'; k = 34; p.vx *= .8; p.vy *= .8; if (p.st > .22) set(p, 'free'); break;
    case 'pick': tgt = p.ride ? 'ride' : 'crouch'; k = 30; p.vx = p.vy = 0; if (p.st > (p.item && WEAPONS[p.item.id].heavy ? .28 : .12)) set(p, 'free'); break;
    case 'help': { tgt = 'help'; p.vx = p.vy = 0; const q = p.mate; if (!I.g || !q || q.state !== 'out') { p.mate = null; set(p, 'free'); break; } q.revive = (q.revive || 0) + dt / S.reviveTime; if (q.revive >= 1) { q.hp = q.max * .4; q.revive = 0; q.ko = false; q.inv = 2; set(q, 'getup'); sfx('heal'); p.mate = null; set(p, 'free'); } break; }
    case 'rage': {
      p.inv = .2; p.vx = I.x * 150; p.vy = I.y * 90; p.dir = Math.floor(p.st / .09) % 2 ? 1 : -1; tgt = Math.floor(p.st / .18) % 2 ? 'round' : 'cross'; k = 50; p.trail.length = 0;
      if (p.st > p.tick * D.RAGE.dur / D.RAGE.hits + .05 && p.tick < D.RAGE.hits) { p.tick++; const last = p.tick === D.RAGE.hits; fx({ k: 'ring', x: p.x, y: p.y, r: D.RAGE.range, life: .25, c: p.H.color }); strike(p, { round: 1, range: D.RAGE.range, dmg: D.RAGE.dmg * (last ? 2 : 1) * (1 + .12 * (lvl(p, 'punch') + lvl(p, 'kick'))), kb: last ? 340 : 20, up: last ? 230 : 0, big: last, breaks: 1 }); }
      if (p.st > D.RAGE.dur) { set(p, 'free'); p.inv = .6; } break;
    }
    case 'hurt': tgt = p.alt ? 'hurt' : 'hurt2'; k = 34; p.vx *= Math.exp(-7 * dt); p.vy = 0; if (p.st > p.hurtT) set(p, 'free'); break;
    default:
      if (atkIn && !p.ko && ['air', 'down', 'getup'].includes(p.state)) { p.bufA = 0; p.wakeQ = 1; }
      if (p.state === 'getup' && p.wakeQ) { p.wakeQ = 0; p.rot = 0; move(p, 'wake'); p.inv = .5; word(p, '起き上がり蹴り'); break; }
      tgt = common(p, dt); k = 16;
  }
  if (p.state === 'free') p.wakeQ = 0;
  if (relA && p.state === 'free') p.holdT = 0;
  physics(p, dt); p.x = clamp(p.x, G.cam + 16 + G.insetL * .5, G.cam + G.W - 16 - G.insetR * .5); animate(p, tgt, k, dt);
  if (p.grip && p.grip.state === 'held') { const t = p.grip; const h = p.state === 'slam' && p.hp3; t.x = clamp(p.x + (h ? h[0] : p.dir * 24), G.cam + 14, G.cam + G.W - 14); t.y = clamp(p.y + (h ? h[1] : -.5), 0, DEPTH); t.z = p.z + (h ? h[2] : 0); t.rot = h ? h[3] : 0; t.vz = 0; if (!h) t.dir = -p.dir; }
  for (const w of G.items) if (w.food && w.z <= 0 && p.hp > 0 && p.hp < p.max && Math.abs(w.x - p.x) < 22 && Math.abs(w.y - p.y) < 16) { w.gone = 1; p.hp = Math.min(p.max, p.hp + (w.heal || 30)); sfx('heal'); fx({ k: 'num', x: p.x, y: p.y, z: 96, s: '+' + (w.heal || 30), c: '#8dffb0', life: .8 }); }
}
const word = (a, s) => fx({ k: 'word', x: a.x, y: a.y, z: (a.z || 0) + 100, s, rot: rnd(-.12, .12), life: .75 });
// スティックをはじく：上でジャンプ、同じ向きに2回で回避
function flicks(p) {
  const I = p.inp, x = I.tx || 0, y = I.ty || 0, m = Math.hypot(x, y);
  if (m < .3) { p.ntT = G.t; p.flk = false; return; }
  if (m < .8 || p.flk || G.t - (p.ntT ?? -9) > .13) return; p.flk = true;
  if (y < 0 && -y > Math.abs(x) * 1.6) { p.jumpQ = G.t; return; }
  const k = Math.abs(x) >= Math.abs(y) ? (x > 0 ? 'r' : 'l') : 'd';
  if (p.lastFl && p.lastFl.k === k && G.t - p.lastFl.t < .34) { p.dodgeQ = { t: G.t, x: k === 'r' ? 1 : k === 'l' ? -1 : 0, y: k === 'd' ? 1 : 0 }; p.lastFl = null; } else p.lastFl = { k, t: G.t };
}
function mobility(p) {
  if (p.dodgeQ && G.t - p.dodgeQ.t < .2) { const q = p.dodgeQ; p.dodgeQ = null; if (p.ride) return false; set(p, 'dodge'); p.jd = 0; p.vx = q.x * 360; p.vy = q.y * 230; p.inv = .3; sfx('swish'); dust(p.x, p.y, 4); return true; }
  if (p.jumpQ && G.t - p.jumpQ < .2) { p.jumpQ = 0; if (p.ride || (p.item && WEAPONS[p.item.id].heavy && !lvl(p, 'strong'))) return false; p.jrun = p.runT > .42; set(p, 'jump'); p.vz = 340; p.z = 1; sfx('swish'); dust(p.x, p.y, 5); return true; }
  return false;
}
function justDodge(p) { if (p.jd) return; p.jd = 1; G.slow = .6; p.rage = Math.min(100, p.rage + 15); word(p, 'みきった！'); sfx('ui'); }
const downed = (p, r) => G.foes.find(f => f.state === 'down' && !f.ko && f.hp > 0 && Math.abs(f.x - p.x) < r && Math.abs(f.y - p.y) < 18);
// 予告中で、素手か武器で殴りかかってくる敵（瓶・突進・踏みつけは取れない）
function threat(p) { let b = null, bd = 1e9; for (const f of G.foes) { if (f.atk !== 'hit' || f.e.ranged || !(f.state === 'wind' || (f.state === 'act' && f.st < .07))) continue; const r = (f.id === 'bancho' && !f.armed ? 44 : f.e.reach) + 46, d = Math.abs(f.x - p.x); if (d < r && Math.abs(f.y - p.y) < 24 && d < bd) { bd = d; b = f; } } return b; }
function counter(p, t) {
  set(p, 'counter'); p.ct = t; p.done = false; p.dir = Math.sign(t.x - p.x) || p.dir; p.vx = p.vy = 0; p.inv = .45; p.trail = [];
  set(t, 'stun'); t.stunT = .6; t.vx = 0; t.token = false; G.slow = D.COUNTER.slow; sfx('block'); word(p, 'カウンター！'); fx({ k: 'burst', x: p.x + p.dir * 22, y: p.y, z: 50, r: 22, rot: rnd(6), life: .15 });
}
function attack(p, I, running) {
  p.bufA = 0; const th = !(p.item && WEAPONS[p.item.id].throwOnly) && threat(p);
  if (th && G.t - (th.x > p.x ? p.leftT : p.rightT) < D.COUNTER.window) return counter(p, th);
  if (Math.abs(I.x) < .3) { const t = nearest(p, G.foes, 74); if (t) p.dir = Math.sign(t.x - p.x) || p.dir; }
  if (p.item) { if (WEAPONS[p.item.id].throwOnly) { set(p, 'throw'); p.done = false; } else set(p, 'wpre'); return; }
  if (running && I.y > .4) { move(p, 'slide'); p.vy = 0; return; }
  if (running) { move(p, 'fly'); p.vx = p.dir * 310 * (1 + .25 * lvl(p, 'fly')); p.vy = 0; p.vz = 165; p.z = 1; return; }
  const d = downed(p, 50); if (d && !nearest(p, G.foes, 58, true)) { p.dir = Math.sign(d.x - p.x) || p.dir; move(p, 'otg'); return; }
  if (p.stepT <= 0) p.step = 0; combo(p);
}
function hurtDown(t, o) {
  const a = o.from; t.hp -= o.dmg; t.flash = .07; G.combo++; G.comboT = 1.8; G.maxCombo = Math.max(G.maxCombo, G.combo); if (a?.player) a.rage = Math.min(100, a.rage + D.PLAYER.rageHit * 1.6 * (1 + .4 * lvl(a, 'rage')));
  boom(t.x, t.y + 1, 14, o.big); sfx(o.big ? 'big' : 'hit'); quake(o.big ? 5 : 2, .04);
  if (t.hp <= 0) { kill(t, { ...o, kb: 80, up: 120 }); return; } if ((t.otg = (t.otg || 0) + 1) <= 3) t.st = Math.max(0, t.st - .3);
}
// 打ち返し：攻撃の当たる所にある敵の瓶をはね返す
function reflect(p) {
  for (const s of G.shots) if (s.from?.player && !s.bottle && !s.roll && !s.boom && s.id !== 'moto' && !s.dead && (s.smash || 0) < 2 && G.t - (s.t0 || 0) > .15 && Math.abs(s.x - (p.x + p.dir * 22)) < 40 && Math.abs(s.y - p.y) < 24 && Math.abs(s.z - p.z - 40) < 50) { s.smash = (s.smash || 0) + 1; s.from = p; s.hit = new Set(); s.dmg *= 1.5; s.pierce = 1; s.vx = p.dir * Math.max(560, Math.abs(s.vx) * 1.4); s.vz = 90; s.vy = 0; s.t0 = G.t; sfx('metal'); word(s, 'ホームラン！'); jolt('big', 20); } for (const s of G.shots) if (s.bottle && !s.mine && !s.dead && Math.abs(s.x - (p.x + p.dir * 22)) < 36 && Math.abs(s.y - p.y) < 22 && Math.abs(s.z - p.z - 40) < 48) { s.mine = 1; s.from = p; s.hit = new Set(); s.dmg = 16; s.vx = p.dir * Math.max(400, Math.abs(s.vx) * 1.3); s.vz = 160; s.vy = 0; sfx('metal'); word(s, 'カキーン'); } }
function airGrab(p) {
  if (p.item) { throwItem(p); return; } let f = null, fd = 50;
  for (const t of G.foes) { if (t.state === 'held' || t.hp <= 0 || t.ko || (!hittable(t) && t.state !== 'air')) continue; if ((t.boss || t.e.noGrab) && t.state !== 'air') continue; const d = Math.hypot(t.x - p.x, (t.y - p.y) * 1.6, (t.z - p.z) * .5); if (d < fd) { fd = d; f = t; } }
  if (!f) return; f.tossed = null; p.grip = f; f.gripped = true; f.rot = 0; f.vz = f.vx = f.vy = 0; set(f, 'held'); p.dir = Math.sign(f.x - p.x) || p.dir;
  set(p, 'slam'); p.tk = 'air'; p.d0 = p.dir; p.done = false; p.hp3 = [p.dir * 16, .5, 18, -2.6]; p.vz = Math.max(p.vz, 120); sfx('grab'); word(p, D.THROWS.air.name);
}
// 乗り物
function ride(p, I, dt, sp, atkIn, grabIn) {
  const r = p.ride, moto = r.id === 'moto', s = D.RIDE[r.id] * (1 + .12 * lvl(p, 'speed')); p.boostT -= dt; const boost = p.boostT > 0;
  p.vx = boost ? p.dir * s * 1.5 : I.x * s; p.vy = I.y * sp * .6; if (!boost && Math.abs(I.x) > .15) p.dir = Math.sign(I.x);
  if (Math.abs(p.vx) > 120) { if ((p.ramT -= dt) <= 0) { p.ramT = .5; p.rideOnce = new Set(); } strike(p, { range: 26, ram: moto ? 2 : 1, dmg: D.RIDE.ram[r.id] * (boost ? 1.5 : 1), kb: (moto ? 380 : 300) * (boost ? 1.2 : 1), up: 200, big: 1, once: p.rideOnce, breaks: 1, wide: 1, thrown: 1 }); if (Math.random() < .4) dust(p.x - p.dir * 20, p.y, 1); }
  if ((r.fuel -= dt) <= 0) { if (moto) { word(p, 'ガス欠'); dismount(p, false); } else { p.ride = null; word(p, 'チェーンが外れた！'); debris('bike', p.x, p.y, 20); sfx('crash'); set(p, 'jump'); p.jrun = false; p.vz = 240; p.z = 1; } return 'jump'; }
  if (atkIn) { p.bufA = 0; p.boostT = .45; sfx(moto ? 'engine' : 'swish'); } else if (grabIn) { p.bufG = 0; dismount(p, true); }
  return 'ride';
}
function mount(p, w) { w.gone = 1; p.ride = { id: w.id, uses: w.uses, fuel: w.fuel ?? (w.id === 'moto' ? D.RIDE.fuel : D.RIDE.bikeTime) }; p.rideOnce = new Set(); p.ramT = .5; p.boostT = 0; set(p, 'pick'); word(p, w.id === 'moto' ? 'バイクに乗った！' : '自転車に乗った！'); sfx(w.id === 'moto' ? 'engine' : 'pick'); }
function dismount(p, lift) {
  const r = p.ride; p.ride = null; if (!r) return;
  if (r.id === 'bike') { if (lift) { p.item = { id: 'bike', uses: r.uses, fuel: r.fuel }; set(p, 'pick'); } else { const w = item('bike', p.x, p.y, r.uses); w.own = 1; w.fuel = r.fuel; } sfx('pick'); return; }
  G.shots.push({ id: 'moto', uses: 0, x: p.x + p.dir * 24, y: p.y, z: 14, vx: p.dir * Math.max(360, Math.abs(p.vx)), vy: 0, vz: 0, dmg: 40, r: 30, from: p, hit: new Set(), rot: 0, pierce: true });
  set(p, 'jump'); p.jrun = false; p.vz = 260; p.z = 1; p.vx = -p.dir * 60; word(p, '乗り捨て！'); sfx('engine');
}
function dropRide(p) { const r = p.ride; p.ride = null; if (r.id === 'bike') { if (r.uses > 1) { const w = item('bike', p.x, p.y, r.uses - 1); w.fuel = r.fuel; w.own = 1; w.z = 10; w.vz = 120; } else debris('bike', p.x, p.y, 20); } else { const w = item('moto', p.x, p.y, 1); w.fuel = r.fuel; w.z = 10; w.vz = 100; } }
function combo(p) { const seq = lvl(p, 'upper') ? ['p1', 'p2', 'p3', 'p4', 'upper'] : ['p1', 'p2', 'p3', 'p4']; move(p, seq[p.step % seq.length]); p.step = (p.step + 1) % seq.length; p.stepT = 9; }
function grab(p) {
  if (p.ride) return dismount(p, true);
  if (p.item) { set(p, 'throw'); p.done = false; return; }
  const q = G.players.find(q => q !== p && q.state === 'out' && Math.hypot(q.x - p.x, q.y - p.y) < 46); if (q) { p.mate = q; p.dir = Math.sign(q.x - p.x) || 1; set(p, 'help'); return; }
  // 飛んでくる物をつかみ取る
  for (const s of G.shots) { if (s.dead || s.id === 'moto' || s.mine || Math.abs(s.x - p.x) > 46 || Math.abs(s.y - p.y) > 24 || s.z > p.z + 100) continue; s.dead = 1; p.item = { id: s.bottle ? 'bottle' : s.id, uses: s.bottle ? 1 : Math.max(1, s.uses), fuel: s.fuel }; p.dir = Math.sign(s.x - p.x) || p.dir; set(p, 'pick'); word(p, 'キャッチ！'); sfx('pick'); return; }
  for (const w of G.items) { if (w.food || w.z <= 12 || w.id === 'moto' || Math.abs(w.x - p.x) > 46 || Math.abs(w.y - p.y) > 24) continue; w.gone = 1; p.item = { id: w.id, uses: w.uses, fuel: w.fuel }; set(p, 'pick'); word(p, 'キャッチ！'); sfx('pick'); return; }
  let f = null, fd = 50, w = null, wd = 46;
  for (const t of G.foes) { const lying = t.state === 'down' && !t.ko && !t.gripped && t.hp > 0; if (!lying) { if (!hittable(t) || !['free', 'wind', 'hurt', 'stun', 'act'].includes(t.state) || t.superT > 0) continue; if (t.id === 'oyakata' || (t.e.noGrab && t.hp > t.max * .45) || (t.boss && t.state !== 'stun')) continue; } const dx = (t.x - p.x) * p.dir, d = Math.hypot(dx, (t.y - p.y) * 1.6) + (dx < 0 ? 14 : 0) - (lying && t.boss ? 18 : 0); if (d < fd) { fd = d; f = t; } }
  for (const t of G.items) { if (t.food || t.z > 12) continue; const d = Math.hypot(t.x - p.x, (t.y - p.y) * 1.1); if (d < wd + WEAPONS[t.id].w * .4) { wd = d; w = t; } }
  if (f && (!w || f.boss || fd < wd + 8)) { p.dir = Math.sign(f.x - p.x) || p.dir; p.grip = f; p.gripT = f.boss ? 1.9 : 2.6; p.knees = 0; f.gripped = true; f.rot = 0; f.z = 0; f.vz = 0; set(f, 'held'); f.vx = f.vy = 0; set(p, 'hold'); sfx('grab'); }
  else if (w && (w.id === 'bike' || w.id === 'moto')) mount(p, w);
  else if (w) { w.gone = 1; p.item = { id: w.id, fuel: w.fuel, uses: w.uses + (w.own ? 0 : 2 * lvl(p, 'smith') * (WEAPONS[w.id].throwOnly ? 0 : 1)) }; w.own = 1; set(p, 'pick'); sfx('pick'); }
  else set(p, 'guard');
}
// つかんだ時の向きから見て、前・後ろ・上・下・入力なし で技が変わる
function startThrow(p, I) {
  const ax = Math.abs(I.x), ay = Math.abs(I.y); p.tk = Math.hypot(I.x, I.y) < .35 ? 'slam' : ay > ax ? (I.y < 0 ? 'pile' : 'spin') : I.x * p.dir > 0 ? 'far' : 'back'; p.done = false; p.vx = p.vy = 0; p.d0 = p.dir;
  fx({ k: 'word', x: p.x, y: p.y, z: 112, s: D.THROWS[p.tk].name, rot: 0, life: .8 }); if (p.tk === 'far') return set(p, 'throw'); set(p, 'slam'); p.jumped = false; p.hp3 = [p.dir * 24, -.5, 0, 0]; p.phi = 0; p.once = new Set(); sfx('grab');
}
function impact(p, dir) {
  const T = D.THROWS[p.tk], t = p.grip, m = 1 + .4 * lvl(p, 'throw'); p.grip = null; p.done = true; p.st = Math.max(p.st, 0); t.z = 0; t.rot = 0; set(t, 'free'); sfx('crash'); jolt(p.tk === 'pile' ? 'pile' : 'throw', 35); dust(t.x, t.y, 14); fx({ k: 'ring', x: t.x, y: t.y, r: T.r, life: .35 });
  hurt(t, { dmg: T.dmg * m, kb: 70, up: 120, big: 1, force: 1, thrown: 1, from: p, dir }); t.rot = -1.4;
  for (const f of G.foes) if (f !== t && hittable(f) && Math.hypot(f.x - t.x, (f.y - t.y) * 1.8) < T.r + radius(f)) hurt(f, { dmg: T.splash * m, kb: 180, up: 140, big: 1, breaks: 1, from: p, dir: Math.sign(f.x - t.x) || 1 });
}
function slam(p, dt) {
  const t = p.grip, T = D.THROWS[p.tk], d = p.d0, s = p.st, E = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }; p.inv = Math.max(p.inv, .1);
  if (!p.done && (!t || t.state !== 'held')) { p.grip = null; set(p, 'free'); return 'idle'; }
  if (p.tk === 'air') { if (!p.done) { p.hp3 = [d * 16, .5, 18, -Math.PI * .85]; if (p.z <= 0 && s > .06) { impact(p, d); p.landT = s; } } else if (s - p.landT > .32) set(p, 'free'); return p.done ? 'crouch' : 'pile'; }
  if (p.tk === 'slam') { if (!p.done) { const up = E(s / .22), dn = clamp((s - .32) / .1, 0, 1); p.hp3 = [d * (20 + 14 * dn), .5, 56 * up * (1 - dn * dn) - 20 * dn, -1.35 * E((s - .12) / .28)]; if (dn >= 1) impact(p, d); } if (s > T.dur) set(p, 'free'); return s < .32 ? 'lift' : 'swing'; }
  if (p.tk === 'back') { if (!p.done) { const a = Math.PI * Math.pow(clamp((s - .12) / .34, 0, 1), 1.5); p.hp3 = [d * Math.cos(a) * 30, .5, Math.sin(a) * 58 - 20 * a / Math.PI, -a * .9]; if (a >= Math.PI) impact(p, -d); } if (s > T.dur) set(p, 'free'); return s < .12 ? 'crouch' : 'bridge'; }
  if (p.tk === 'pile') {
    if (s >= .16 && !p.jumped) { p.jumped = true; p.vz = 350; p.z = 1; sfx('swish'); dust(p.x, p.y, 8); } if (p.jumped && p.vz < 0) p.vz -= 700 * dt; p.hp3 = [d * 15, .5, 4 + 10 * E(s / .2), -Math.PI * E((s - .1) / .25)];
    if (!p.done && p.jumped && s > .3 && p.z <= 0) { impact(p, d); p.st = 1.5; } if (p.done) { if (p.st > 1.8) { p.jumped = false; set(p, 'free'); } return 'crouch'; } return s < .16 ? 'crouch' : 'pile';
  }
  // 大回転
  if (!p.done) { const before = Math.floor(p.phi / (Math.PI * 2)); p.phi += dt * (7 + 11 * E(s / .9)); if (Math.floor(p.phi / (Math.PI * 2)) > before) { p.once = new Set(); sfx('swish'); dust(p.x, p.y, 4); } const c = Math.cos(p.phi); p.dir = c >= 0 ? d : -d; p.hp3 = [d * c * 48, Math.sin(p.phi) * 15, 8 + 14 * E(s / .3), -1.5]; t.dir = -p.dir; p.vx = p.inp.x * 55; p.vy = p.inp.y * 40;
    for (const f of G.foes) if (f !== t && !p.once.has(f) && hittable(f) && Math.hypot(f.x - p.x, (f.y - p.y) * 1.8) < T.r + radius(f)) { p.once.add(f); hurt(f, { dmg: T.splash * (1 + .4 * lvl(p, 'throw')), kb: 230, up: 140, big: 1, breaks: 1, thrown: 1, from: p, dir: Math.sign(f.x - p.x) || 1 }); }
    if (s > T.dur && c > .8) { p.dir = Math.abs(p.inp.x) > .3 ? Math.sign(p.inp.x) : d; p.done = true; p.vx = p.vy = 0; toss(p, 450, T.dmg); set(p, 'throw'); p.st = .2; return 'throw'; } } return 'hold';
}
function toss(p, v = 370, dmg = D.THROWS.far.dmg) { const t = p.grip; p.grip = null; if (!t || t.hp <= 0) return; t.x = p.x + p.dir * 26; launch(t, p.dir, v, 130); t.tossDmg = dmg; t.z = 44; t.vy = p.inp.y * 70; t.tossed = p; t.hit = new Set([t]); sfx('swish'); }

// ---------- 共通の動き ----------
function common(a, dt) {
  switch (a.state) {
    case 'air':
      a.rot = clamp(a.rot + a.spin * dt, -1.75, 0);
      if (a.tossed) for (const f of G.foes) if (!a.hit.has(f) && hittable(f) && Math.abs(f.x - a.x) < 28 && Math.abs(f.y - a.y) < 24) {
        a.hit.add(f); const ch = a.chain || 1; hurt(f, { dmg: 13 * (1 + .4 * lvl(a.tossed, 'throw')) * Math.pow(.85, ch - 1), kb: 190, up: 140, big: 1, from: a.tossed, dir: Math.sign(a.vx) || 1, thrown: 1, breaks: 1 });
        if (!f.boss && f.state === 'air' && f.hp > 0 && !f.tossed) { f.tossed = a.tossed; f.tossDmg = 8; f.hit = new Set([f, a]); f.chain = ch + 1; f.vx = (Math.sign(a.vx) || 1) * Math.max(280, Math.abs(a.vx) * .85); f.vz = Math.max(f.vz, 150); if (f.chain === 3) word(f, 'ストライク！'); }
      }
      if (a.tossed && a.hp > 0) {
        for (const w of G.items) if (!w.food && !w.gone && w.z <= 12 && w.id !== 'moto' && Math.abs(w.x - a.x) < 26 && Math.abs(w.y - a.y) < 20) { w.gone = 1; shot(a.tossed, w.id, w.uses - 1, w.x, w.y, 30, (Math.sign(a.vx) || 1) * 400, 130); a.hp -= 6; a.flash = .08; word(a, 'ガシャーン'); sfx('metal'); quake(4, .04); }
        for (const pr of G.props) if (!pr.gone && !(a.hitP ||= new Set()).has(pr) && Math.abs(pr.x - a.x) < 26 && Math.abs(pr.y - a.y) < 22) { a.hitP.add(pr); propHit(pr, a.tossed, Math.sign(a.vx) || 1, true); if (pr.kind !== 'gas') { a.hp -= 8; a.flash = .08; jolt('land', 15); word(a, pr.kind === 'pole' ? 'ゴンッ' : 'ガシャン'); } }
        if (a.hp <= 0 && !a.ko) { a.hp = 1; kill(a, { from: a.tossed, dir: Math.sign(a.vx) || 1, kb: 200, up: 160 }); }
      }
      if (a.tossed && G.two && !a.duo && a.hp > 0) { const q = G.players.find(q => q !== a.tossed && q.hp > 0 && Math.abs(q.x - a.x) < 44 && Math.abs(q.y - a.y) < 26 && (q.bufA > 0 || (q.state === 'move' && q.st < .25))); if (q) {
        a.duo = 1; q.bufA = 0; q.dir = Math.sign(a.x - q.x) || q.dir; move(q, 'p4'); a.hp -= D.DUO; a.flash = .1; G.slow = .5; quake(10, .12); boom(a.x, a.y, a.z + 30, 1, 0); word(a, '合体技！'); sfx('big');
        if (a.hp <= 0) kill(a, { from: q, dir: q.dir, kb: 460, up: 230 }); else { a.vx = q.dir * 460; a.vz = 230; a.tossed = q; a.hit = new Set([a]); a.chain = 1; }
      } }
      if (a.z <= 0 && a.vz <= 0) {
        dust(a.x, a.y, 8); sfx('down'); const by = a.tossed; a.tossed = null; a.hitP = null; a.bounced = 0; a.juggle = 0; a.chain = 0; a.duo = 0; set(a, 'down'); a.rot = -Math.PI / 2; a.vy = 0;
        if (by && a.hp > 0) { const d = (a.tossDmg || 14) * (1 + .4 * lvl(by, 'throw')); a.hp -= d; jolt('land', 20); if (a.hp <= 0) { a.hp = 0; a.ko = true; G.kos++; if (a.armed && !a.boss) item(a.armed, a.x, a.y, a.armUses ?? 4); const h = lvl(by, 'drain') * 2; by.hp = Math.min(by.max, by.hp + h); if (a.boss) { const o = { from: by, dir: -a.dir, kb: 100, up: 120 }; G.kos--; kill(a, o); } } }
      } return 'air';
    case 'down': a.vx *= Math.exp(-6 * dt); if (a.ko) { if (a.player) { if (a.st > .3) { set(a, 'out'); a.revive = 0; } } else if (a.st > .7) a.gone = 1; } else if (a.st > (a.player ? .35 : a.boss ? (a.gripped ? .6 : D.POISE.down) : .9)) { set(a, 'getup'); a.rot = 0; a.pose = [...POSES.crouch]; } return 'down';
    case 'getup': a.vx = a.vy = 0; a.rot = 0; if (a.st > .28) { set(a, 'free'); a.inv = a.player ? .9 : .25; a.runT = 0; a.gripped = false; if (a.foe) a.cool = a.boss ? .2 : Math.max(a.cool, .5); if (a.boss) a.superT = 1.4; } return 'crouch';
    case 'out': a.vx = a.vy = 0; a.rot = -Math.PI / 2; return 'down';
    case 'held': a.vx = a.vy = 0; return a.flash > 0 ? 'hurt2' : 'held';
    case 'stun': if (a.cone || a.binned) { a.vx = Math.sin(G.t * 3 + a.ph) * 40; a.vy = Math.cos(G.t * 2.3 + a.ph) * 20; if (Math.abs(a.vx) > 5) a.dir = Math.sign(a.vx); } else { a.vx *= Math.exp(-5 * dt); a.vy = 0; } if (a.st > a.stunT) { unhood(a); set(a, 'free'); a.cool = .5; } return a.cone || a.binned ? 'walk' : 'tired';
  } return 'idle';
}
function physics(a, dt) {
  a.x += a.vx * dt; a.y = clamp(a.y + a.vy * dt, 0, DEPTH); if (a.z > 0 || a.vz > 0) { a.z += a.vz * dt; a.vz -= (a.mid === 'fly' && a.state === 'move' ? 560 : 780) * dt; if (a.z <= 0) { a.z = 0; a.vz = Math.min(0, a.vz); if (a.state !== 'air') a.vz = 0; } }
  a.inv -= dt; a.flash -= dt; a.st += dt;
}
const tmp = [];
function animate(a, t, k, dt) {
  let carry = null; if (Array.isArray(t)) { carry = t[1]; t = t[0]; } let P = POSES[t]; a.ph += dt * (t === 'run' ? 15 : t === 'walk' ? 10.5 * Math.max(.5, Math.hypot(a.vx, a.vy) / 110) : 3.4);
  if (t === 'walk' || t === 'run') { const s = Math.sin(a.ph), c = Math.cos(a.ph), A = t === 'run' ? 50 : 34, q = t === 'run' ? 60 : 32, a1 = 10 + A * s, a2 = 10 - A * s; P = [t === 'run' ? 24 : 12, 20 - 40 * s, 95 - 30 * s, 20 + 40 * s, 95 + 30 * s, a1, a1 - 12 - q * Math.max(0, c), a2, a2 - 12 - q * Math.max(0, -c), -2 + Math.abs(s) * -3]; k = 26; }
  for (let i = 0; i < 10; i++)tmp[i] = P[i]; if (t === 'idle' || t === 'block' || t === 'tired') { const s = Math.sin(a.ph); tmp[9] += s * 1.6; tmp[1] += s * 6; tmp[3] -= s * 6; tmp[0] += s * 2; }
  if (carry) { const C = POSES[carry]; for (let i = 1; i < 5; i++)tmp[i] = C[i]; }
  const f = 1 - Math.exp(-k * dt); for (let i = 0; i < 10; i++)a.pose[i] += (tmp[i] - a.pose[i]) * f;
}

// ---------- 敵 ----------
const alive = () => G.players.filter(p => p.hp > 0);
function foe(f, dt) {
  const e = f.e, n = curBlock(), ang = f.angry ? 1 : f.boss && f.hp < f.max * D.POISE.mad ? .5 : 0, sp = e.speed * (1 + ang * .4), dmg = e.dmg * D.dmgScale(n) * (f.boss ? D.bossPower(G.bosses) : 1) * (1 + ang * .25) * (f.id === 'bancho' && !f.armed ? .7 : 1), reach = f.id === 'bancho' && !f.armed ? 44 : e.reach; let tgt = 'idle', k = 16;
  f.cool -= dt; f.superT -= dt; if (f.st > 1 && f.state === 'free') f.taken = Math.max(0, f.taken - 20 * dt); if (f.rearm && (f.rearm -= dt) <= 0) { f.rearm = 0; f.armed = 'pipe'; sfx('pick'); }
  const ps = alive(); let t = f.target; if (!t || t.hp <= 0 || Math.random() < .006) t = f.target = ps.sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
  switch (f.state) {
    case 'free': {
      if (!t) { f.vx = f.vy = 0; tgt = 'win'; break; } if (pickup(f, dt, sp)) { tgt = 'walk'; break; } const dx = t.x - f.x, dy = t.y - f.y, ad = Math.abs(dx); f.dir = Math.sign(dx) || 1;
      if (f.boss && special(f, t, dt)) break;
      const busy = G.foes.filter(o => o !== f && (o.state === 'wind' || o.state === 'act' || o.token)).length, max = (G.two ? 3 : 1) + (n > 5 ? 1 : 0) + (n > 13 ? 1 : 0); f.token = f.cool <= 0 && (f.boss || busy < max) && !(t.state === 'down' || t.state === 'getup');
      let gx, gy; if (e.ranged) { gx = t.x - f.dir * 170; gy = t.y; } else if (f.token) { gx = t.x - f.dir * (reach - 10); gy = t.y; } else { const side = f.id === 'twinA' ? -1 : f.id === 'twinB' ? 1 : -f.dir; gx = t.x + side * f.orbit; gy = clamp(t.y + f.oy + Math.sin(G.t * .9 + f.orbit) * 16, 4, DEPTH - 4); }
      gx = clamp(gx, G.cam + 24, G.cam + G.W - 24); const mx = gx - f.x, my = gy - f.y, d = Math.hypot(mx, my), s = f.token ? sp : sp * .7; if (d > 5) { f.vx = mx / d * s; f.vy = my / d * s * .8; tgt = 'walk'; } else { f.vx = f.vy = 0; tgt = f.id === 'lid' ? 'block' : 'idle'; }
      const onScreen = f.x > G.cam + 10 && f.x < G.cam + G.W - 10;
      if (f.token && onScreen && Math.abs(dy) < (e.ranged ? 12 : 11) && ad < reach + (e.lunge ? 34 : 4) && (!e.ranged || ad > 60)) { set(f, 'wind'); f.vx = f.vy = 0; f.atk = 'hit'; f.wait = e.wind * (1 - ang * .3); f.left = f.id === 'bancho' && f.armed ? 2 : f.id.startsWith('twin') ? 1 : 0; sfx('warn'); }
      if (f.armed) tgt = [tgt, 'carry']; break;
    }
    case 'wind': f.vx *= .8; f.vy = 0; tgt = f.atk === 'stomp' ? 'stomp' : f.atk === 'dash' ? 'crouch' : f.armed || e.ranged ? 'swingW' : e.armor ? 'throwW' : 'crossW'; k = 15; if (f.st > f.wait) { set(f, 'act'); f.done = false; f.trail = []; f.once = new Set(); if (f.atk === 'dash') { f.vx = f.dir * 420; sfx('swish'); } else f.vx = f.dir * (e.lunge || (f.boss ? 110 : 50)); } break;
    case 'act':
      if (f.atk === 'stomp') { tgt = 'crouch'; k = 40; f.vx = 0; if (!f.done && f.st > .07) { f.done = true; sfx('crash'); quake(9, .06); dust(f.x, f.y, 16); fx({ k: 'ring', x: f.x, y: f.y, r: 112, life: .4 }); for (const p of G.players) if (Math.hypot(p.x - f.x, (p.y - f.y) * 1.8) < 118 && p.z < 14) { if (hittable(p)) hurt(p, { dmg, kb: 190, up: 220, big: 1, unblock: 1, from: f, dir: Math.sign(p.x - f.x) || 1 }); else if (p.state === 'dodge') justDodge(p); } } if (f.st > .6) end(f); break; }
      if (f.atk === 'dash') { tgt = 'fly'; k = 40; strike(f, { range: 34, dmg, kb: 220, up: 160, once: f.once, big: 1, unblock: 1 }); if (f.st > .42) { f.vx = 0; end(f); } break; }
      tgt = f.armed || e.ranged ? 'swing' : e.armor ? 'throw' : f.left ? 'cross' : 'kick'; k = 40; f.vx *= Math.exp(-7 * dt);
      if (e.ranged) { if (!f.done && f.st > .08 && t) { f.done = true; const d = Math.abs(t.x - f.x), T = .62; G.shots.push({ bottle: 1, x: f.x + f.dir * 14, y: f.y, z: 58, vx: f.dir * d / T, vy: 0, vz: 780 * T / 2 - 34 / T, dmg, r: 12, from: f, hit: new Set(), rot: 0 }); sfx('swish'); } }
      else if (f.st > .05 && f.st < .16) { const n = strike(f, { range: reach, dmg: dmg * (f.armUses !== undefined ? 1.35 : 1), kb: e.armor || f.left === 0 && f.boss ? 230 : 90, up: e.armor || f.left === 0 && f.boss ? 160 : 0, big: e.armor || f.boss && f.left === 0, once: f.once, wide: f.boss }); if (n && f.armUses !== undefined && --f.armUses <= 0) { debris(f.armed, f.x + f.dir * 20, f.y, 40); f.armed = null; f.armUses = undefined; } }
      if (f.st > .34) { if (f.left > 0) { f.left--; set(f, 'wind'); f.wait = .24; if (t) f.dir = Math.sign(t.x - f.x) || f.dir; } else end(f); } break;
    case 'hurt': tgt = f.alt ? 'hurt' : 'hurt2'; k = 34; f.vx *= Math.exp(-8 * dt); f.vy = 0; if (f.st > f.hurtT) set(f, 'free'); break;
    case 'mount': { tgt = 'ride'; const edge = f.side < 0 ? G.cam + 44 : G.cam + G.W - 44; f.vy = 0; if (Math.abs(f.x - edge) > 8 && f.st < 3) { f.dir = Math.sign(edge - f.x); f.vx = f.dir * 260; f.aim = 0; } else { f.vx = 0; f.dir = -f.side; f.aim += dt; if (t && f.aim < .55) f.vy = clamp((t.y - f.y) * 5, -90, 90); if (f.aim >= 1) { set(f, 'ride'); f.once = new Set(); sfx('engine'); } } break; }
    case 'ride': tgt = 'ride'; f.vx = f.dir * (540 + 80 * ang); f.vy = 0; if (Math.random() < .6) dust(f.x - f.dir * 30, f.y, 1); strike(f, { range: 46, dmg: dmg * 1.25, kb: 260, up: 230, big: 1, once: f.once, wide: 0, unblock: 1 });
      if (f.dir > 0 ? f.x > G.cam + G.W - 46 : f.x < G.cam + 46) { f.vx = 0; if (!f.once.size) { sfx('crash'); quake(12, .1); boom(f.x + f.dir * 20, f.y, 40, 1, 'ガッシャーン'); debris('pipe', f.x, f.y, 20); f.vx = -f.dir * 130; set(f, 'stun'); f.stunT = 2.6; f.timer = 7; f.taken = 0; f.superT = 0; } else if (--f.runs > 0) { f.side = f.dir; set(f, 'mount'); f.aim = 0; } else { f.timer = 6; set(f, 'free'); f.cool = .8; } } break;
    default: tgt = common(f, dt);
  }
  if (f.state !== 'free') f.token = false;
  for (const o of G.foes) if (o !== f && o.state !== 'held' && f.state === 'free' && o.hp > 0) { const dx = f.x - o.x, dy = f.y - o.y; if (Math.abs(dx) < 26 && Math.abs(dy) < 14) { f.x += (Math.sign(dx) || 1) * 34 * dt; f.y += (Math.sign(dy) || 1) * 26 * dt; } }
  physics(f, dt); { const a = G.cam + 22, b = G.cam + G.W - 22, out = f.x < a || f.x > b;
    if (f.state === 'air' && out && !f.bounced && Math.abs(f.vx) > 160) { f.bounced = 1; f.x = clamp(f.x, a, b); f.vx *= -.62; f.vz = Math.max(f.vz, 170); f.spin = -f.spin; sfx('crash'); quake(6, .05); fx({ k: 'burst', x: f.x - Math.sign(f.vx) * 16, y: f.y, z: f.z + 30, r: 26, rot: rnd(6), life: .16 }); word(f, 'ガンッ'); if (f.tossed) f.hit = new Set([f]); if (f.hp > 0 && !f.ko) { f.hp -= D.WALL.dmg; f.flash = .08; if (f.hp <= 0) kill(f, { from: f.tossed, dir: Math.sign(f.vx) || 1, kb: Math.abs(f.vx), up: 170 }); } }
    else if (f.state === 'air' && out && Math.abs(f.vx) > 100) { f.vx *= -.4; quake(3, .02); sfx('down'); }
    if ((f.boss || f.state === 'air' || f.state === 'hurt') && G.lock) f.x = clamp(f.x, a, b); } animate(f, tgt, k, dt);
}
const end = f => { set(f, 'free'); f.cool = f.e.cool * rnd(.8, 1.3) * (f.angry ? .65 : 1) * Math.max(.6, 1 - curBlock() * .015); f.orbit = rnd(80, 150); f.oy = rnd(-34, 34); };
function special(f, t, dt) {
  f.timer -= dt; if (f.timer > 0) return false;
  if (f.id === 'bike') { f.side = t.x < G.cam + G.W / 2 ? 1 : -1; f.runs = 2; f.aim = 0; set(f, 'mount'); sfx('engine'); return true; }
  if (f.id === 'oyakata' && Math.hypot(t.x - f.x, (t.y - f.y) * 1.8) < 105) { f.timer = rnd(5, 7); set(f, 'wind'); f.atk = 'stomp'; f.wait = .95; sfx('warn'); return true; }
  if ((f.id === 'twinA' || f.id === 'twinB') && Math.abs(t.y - f.y) < 12 && Math.abs(t.x - f.x) < 200 && Math.abs(t.x - f.x) > 70) { f.timer = rnd(4, 6); set(f, 'wind'); f.atk = 'dash'; f.wait = .55; f.vx = f.vy = 0; sfx('warn'); return true; }
  return false;
}

// ---------- 飛んでいる物と、置いてある物 ----------
function shots(dt) {
  for (const s of G.shots) {
    s.x += s.vx * dt; s.y = clamp(s.y + s.vy * dt, 0, DEPTH); s.z += s.vz * dt; s.vz -= (s.bottle ? 780 : 330) * dt; s.rot += dt * (s.id === 'vend' ? 5 : s.id === 'moto' ? 0 : 13) * Math.sign(s.vx || 1);
    if (s.id === 'moto') { s.z = 14; s.vz = 0; s.rot = 0; s.vx *= Math.exp(-1.1 * dt); }
    if (s.roll) { s.z = 12; s.vz = 0; s.vx *= Math.exp(-.45 * dt); s.rot += s.vx * dt / 14; if (Math.abs(s.vx) < 70 || s.x < G.cam + 10 || s.x > G.cam + G.W - 10) { s.dead = 1; if (s.uses > 0) item(s.id, clamp(s.x, G.cam + 20, G.cam + G.W - 20), s.y, s.uses).own = 1; else debris(s.id, s.x, s.y, 10); } }
    if (s.boom) { s.z = 46; s.vz = 0; s.bt = (s.bt || 0) + dt; s.vx -= s.d0 * 820 * dt; if (!s.back && Math.sign(s.vx) !== s.d0) { s.back = 1; s.hit = new Set(); } const o = s.from; if (s.back && o && o.hp > 0 && Math.abs(o.x - s.x) < 28 && Math.abs(o.y - s.y) < 28) { s.dead = 1; if (!o.item && !o.ride && !o.grip) { o.item = { id: 'manhole', uses: s.uses }; word(o, 'キャッチ！'); sfx('pick'); } else item('manhole', s.x, s.y, s.uses).own = 1; } else if (s.bt > 2.4) { s.dead = 1; item('manhole', s.x, s.y, s.uses).own = 1; } }
    if (s.bounce > 0 && s.z <= 12 && s.vz < 0) { s.bounce--; s.vz = 230; s.z = 13; s.hit = new Set(); sfx('down'); dust(s.x, s.y, 3); }
    if (!s.dead && (s.from?.player || s.mine) && s.id !== 'moto') for (const pr of G.props) if (!pr.gone && !(s.hitP ||= new Set()).has(pr) && Math.abs(pr.x - s.x) < s.r + 14 && Math.abs(pr.y - s.y) < 22 && s.z < 90) { s.hitP.add(pr); propHit(pr, s.from, Math.sign(s.vx) || 1, true); }
    const foe = s.bottle && !s.mine, list = foe ? G.players : G.foes; for (const t of list) if (!s.dead && !s.hit.has(t) && hittable(t) && Math.abs(t.x - s.x) < s.r + radius(t) && Math.abs(t.y - s.y) < 22 && Math.abs(t.z + 36 - s.z) < 48) { s.hit.add(t); const d = Math.sign(s.vx) || 1; if (hurt(t, { dmg: s.dmg, kb: foe ? 80 : 250, up: foe ? 0 : 150, big: !foe, from: s.from, dir: d, thrown: !s.bottle, shot: 1, breaks: 1, snd: s.bottle ? 0 : 'metal' })) { if (s.bottle) { s.dead = 1; debris('bottle', s.x, s.y, s.z); sfx('glass'); } else if (!s.pierce) { s.vx *= -.25; s.vz = 110; } } }
    if (s.id === 'moto' && !s.dead && (Math.abs(s.vx) < 90 || s.x < G.cam + 10 || s.x > G.cam + G.W - 10)) { s.dead = 1; debris('moto', s.x, s.y, 20); sfx('crash'); quake(11, .1); fx({ k: 'ring', x: s.x, y: s.y, r: 90, life: .4 }); boom(s.x, s.y, 30, 1, 'ドカーン'); for (const f of G.foes) if (hittable(f) && Math.hypot(f.x - s.x, (f.y - s.y) * 1.8) < 90) hurt(f, { dmg: 20, kb: 260, up: 220, big: 1, breaks: 1, thrown: 1, from: s.from, dir: Math.sign(f.x - s.x) || 1 }); }
    if (!s.bottle && (s.x < G.cam + 8 || s.x > G.cam + G.W - 8)) { s.x = clamp(s.x, G.cam + 8, G.cam + G.W - 8); s.vx *= -.3; }
    if (s.z <= (s.bottle ? 0 : 12) && s.vz < 0 && !s.dead) { s.dead = 1; if (s.bottle) { debris('bottle', s.x, s.y, 4); sfx('glass'); } else if (s.uses <= 0) { debris(s.id, s.x, s.y, 10); sfx('crash'); quake(s.id === 'vend' ? 10 : 4, .03); } else { const w = item(s.id, s.x, s.y, s.uses); w.fuel = s.fuel; w.own = 1; w.z = 10; w.vz = 90; w.vx = s.vx * .2; sfx('down'); } }
  } G.shots = G.shots.filter(s => !s.dead);
  for (const w of G.items) { if (w.z > 0 || w.vz > 0) { w.z += (w.vz || 0) * dt; w.vz = (w.vz || 0) - 700 * dt; w.x += (w.vx || 0) * dt; if (w.z <= 0) { w.z = 0; w.vz = 0; w.vx = 0; dust(w.x, w.y, 4); if (w.fall) { w.fall = 0; sfx('down'); } } } if (w.x < G.cam - 120) w.gone = 1; } G.items = G.items.filter(w => !w.gone);
}

// ---------- 進行 ----------
export function update(dt) {
  if (G.phase !== 'play') return; G.t += dt; G.shake = Math.max(0, G.shake - 30 * dt); if (G.banner && (G.banner.t += dt) > 2) G.banner = null;
  for (const o of G.fx) { o.t += dt; if (o.vx) o.x += o.vx * dt; if (o.vz) { o.z += o.vz * dt; if (!o.float) o.vz -= (o.k === 'dust' ? 40 : 600) * dt; if (o.z < 0) { o.z = 0; o.vz *= -.3; o.vx *= .6; } } } G.fx = G.fx.filter(o => o.t < o.life);
  if (G.stop > 0) { G.stop -= dt; for (const p of G.players) { if (p.inp.a && !p.pa) { p.bufA = .24; p.pa = true; } if (p.inp.g && !p.pg) { p.bufG = .24; p.pg = true; } } return; } if (G.slow > 0) { G.slow -= dt; dt *= .3; }
  if ((G.comboT -= dt) < 0) G.combo = 0;
  for (const p of G.players) player(p, dt); for (const f of G.foes) foe(f, dt); G.foes = G.foes.filter(f => !f.gone); shots(dt); props(dt); waves(dt); camera(dt);
  if (!alive().length) { if (!G.over) { G.over = .01; music(null); sfx('over'); } G.over += dt; if (G.over > 2) { G.phase = 'over'; G.on.over?.(); } }
}
function waves(dt) {
  const b = block(curBlock()); if (!G.lock) {
    for (const n of [curBlock() - 1, curBlock(), curBlock() + 1]) { if (n < 1) continue; const w = block(n).waves.find(w => !w.done && G.cam >= w.x && G.cam < w.x + 420); if (w) { w.done = 1; G.lock = { ...w, side: 1, gap: 0 }; if (w.boss) boss(w.boss); break; } }
    G.go = G.lock ? 0 : G.go + dt; return;
  }
  const L = G.lock, cap = Math.min(4 + (b.n >> 2), 7) + (G.two ? 2 : 0) - (L.boss ? 2 : 0), n = G.foes.filter(f => f.hp > 0).length; L.gap -= dt;
  if (L.boss === 'oyakata' && (G.dropT -= dt) <= 0 && G.items.filter(i => !i.food && i.x > G.cam && i.x < G.cam + G.W).length < 4) { G.dropT = 6; const w = item(pick(['bin', 'sign', 'crate', 'bike', 'vend']), G.cam + rnd(120, G.W - 120), rnd(8, 88)); w.z = 320; w.fall = 1; }
  const bossDead = L.boss && !G.foes.some(f => f.boss && f.hp > 0); if (bossDead) L.list = [];
  if (L.list.length && n < cap && L.gap <= 0) { spawn(L.list.shift(), L.side); L.side = Math.random() < .6 ? 1 : -1; L.gap = rnd(.25, .8); }
  if (!L.list.length && !G.foes.length && alive().length) {
    if (L.boss) { if ((G.clearT += dt) > .7) { G.clearT = 0; G.lock = null; G.bosses++; G.go = 0; for (const p of G.players) { if (p.hp <= 0) { p.ko = false; p.revive = 0; set(p, 'getup'); p.hp = p.max * .3; } p.hp = Math.min(p.max, p.hp + p.max * .45); p.inv = 1; } sfx('clear'); music('play'); G.phase = 'skill'; G.on.skill?.(); } }
    else { G.lock = null; G.go = 0; sfx('go'); }
  }
}
function boss(id) {
  music('boss'); sfx('boss'); quake(6, 0); const B = BOSSES[id === 'twin' ? 'twinA' : id]; say(B.name, B.hint); G.boss = { name: B.name }; G.dropT = 2;
  if (id === 'twin') { spawn('twinA', -1, true); spawn('twinB', 1, true); } else spawn(id, 1, true);
}
function camera(dt) {
  const ps = alive(); if (!ps.length) return; G.far = Math.max(G.far, ...ps.map(p => p.x)); if (G.lock) { G.cam += (G.lock.x - G.cam) * 0; return; }
  const avg = ps.reduce((s, p) => s + p.x, 0) / ps.length, min = Math.min(...G.players.map(p => p.x)), want = Math.min(avg - G.W * .42, min - 30 - G.insetL * .5); if (want > G.cam) { let c = G.cam + Math.min((want - G.cam) * 6 * dt, 330 * dt); for (const n of [curBlock(), curBlock() + 1]) for (const w of block(n).waves) if (!w.done && G.cam < w.x && c > w.x) c = w.x; G.cam = c; }
  const n = curBlock(); block(n + 1); if (n !== G.shown) { if (G.shown && n > G.shown) say(theme(n).name, n % D.BOSS_EVERY === 0 ? '組のなわばり' : n + 'ブロック目'); G.shown = n; }
}
export function grant(p, id) { p.skills[id] = lvl(p, id) + 1; if (id === 'hp') { p.max += 30; p.hp += 30; } }
export const choices = p => { const a = D.SKILLS.filter(s => lvl(p, s.id) < s.max && !(s.id === 'guts' && p.usedGuts)); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, 3); };

// ---------- 描く ----------
const F = '"Dela","Hiragino Sans","Noto Sans JP",sans-serif';
const txt = (c, s, x, y, size, fill = '#fff', al = 'left', lw = 4) => { c.font = size < 13 ? `800 ${size}px "Hiragino Sans","Noto Sans JP",sans-serif` : `${size}px ${F}`; c.textAlign = al; c.lineJoin = 'round'; if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.strokeText(s, x, y); } c.fillStyle = fill; c.fillText(s, x, y); };
export function render(c, q, demo) {
  const W = G.W; c.setTransform(q, 0, 0, q, 0, 0); const n = curBlock(), T = theme(n), sh = G.shake; c.save(); if (sh > .3) c.translate(rnd(-sh, sh) * .6, rnd(-sh, sh) * .6);
  sky(c, W, T, G.cam); const iq = Math.min(q, 2); for (const m of [n - 1, n, n + 1]) { if (m < 1) continue; const b = block(m), x = b.x0 - G.cam; if (x < W && x + BLOCK > 0) c.drawImage(wallImage(b, iq), Math.round(x * q) / q, 0, BLOCK + .5, H); }
  if (G.cam < 10) { c.fillStyle = INK; c.fillRect(-20 - G.cam, 0, 24, H); }
  // 予告
  for (const f of G.foes) { if (f.state === 'mount' && f.aim > 0) { c.fillStyle = `rgba(255,50,60,${.25 + .2 * Math.sin(G.t * 26)})`; c.fillRect(0, GY + f.y - 9, W, 18); } if (f.state === 'wind' && f.atk === 'stomp') { const x = f.x - G.cam, y = GY + f.y; c.fillStyle = 'rgba(255,50,60,.3)'; c.beginPath(); c.ellipse(x, y, 116, 116 / 1.8, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,50,60,.4)'; c.beginPath(); c.ellipse(x, y, 116 * f.st / f.wait, 64 * f.st / f.wait, 0, 0, 7); c.fill(); } }
  if (G.lock?.boss === 'bike') for (const x of [0, W - 16]) { c.fillStyle = '#b9b2c9'; c.fillRect(x, GY - 50, 16, 150); c.fillStyle = '#ffd23b'; for (let y = 0; y < 150; y += 30) c.fillRect(x, GY - 50 + y, 16, 15); }
  const list = [...G.props, ...G.players, ...G.foes, ...G.items, ...G.shots].sort((a, b) => a.y - b.y);
  for (const o of list) { const r = (o.pose ? 17 * o.scale + (o.w > 9 ? 8 : 0) : o.prop ? (o.fall ? 0 : 15) : o.food || o.bottle ? 9 : WEAPONS[o.id].w + 3) * Math.max(.5, 1 - o.z / 300); c.fillStyle = 'rgba(15,8,30,.38)'; c.beginPath(); c.ellipse(o.x - G.cam, GY + o.y + 1, r * (['down', 'out'].includes(o.state) ? 1.9 : 1), r * .3, 0, 0, 7); c.fill(); if (o.player && G.two) { c.strokeStyle = o.H.color; c.lineWidth = 2; c.beginPath(); c.ellipse(o.x - G.cam, GY + o.y + 1, 19, 6.5, 0, 0, 7); c.stroke(); } }
  for (const o of list) { if (o.x < G.cam - 90 || o.x > G.cam + W + 90) continue; c.save(); c.translate(o.x - G.cam, GY + o.y - o.z); if (o.prop) drawProp(c, o); else if (o.pose) person(c, o); else if (o.can) { c.fillStyle = '#ff4a5a'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.roundRect(-5, -14, 10, 14, 2); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(-5, -9, 10, 3); } else if (o.food) bun(c); else if (o.bottle) { c.rotate(o.rot); bottle(c); } else if (o.from) { c.rotate(o.rot); if (o.vx < 0) c.scale(-1, 1); weapon(c, o.id, 'fly'); } else weapon(c, o.id, 'ground'); c.restore(); }
  effects(c); if (block(n).rain) { c.strokeStyle = 'rgba(210,225,255,.34)'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 70; i++) { const x = (i * 97.3 + G.t * -160 + 9e4) % (W + 40) - 20, y = (i * 53.7 + G.t * 620) % H; c.moveTo(x, y); c.lineTo(x - 4, y + 14); } c.stroke(); }
  c.restore(); if (!demo) hud(c);
}
function person(c, a) {
  if (a.ko && a.foe && a.state === 'down' && a.st > .25 && Math.floor(a.st * 18) % 2) return; if (a.player && a.inv > .15 && a.state !== 'rage' && Math.floor(G.t * 16) % 2) c.globalAlpha = .45;
  const lying = a.state === 'down' || a.state === 'out', riding = a.state === 'ride' || a.state === 'mount'; if (lying) { c.translate(0, 24 * a.scale); } if (riding) { c.save(); c.scale(a.dir * 1.15, 1.15); motorbike(c, G.t); c.restore(); c.translate(-a.dir * 6, -14); }
  if (a.player && a.ride) { const m = a.ride.id === 'moto'; c.save(); c.scale(a.dir, 1); if (m) { c.scale(1.15, 1.15); motorbike(c, G.t); } else { c.scale(1.3, 1.3); weapon(c, 'bike', 'ground'); } c.restore(); c.translate(-a.dir * (m ? 6 : 2), m ? -10 : -9); }
  if (a.state === 'guard') { c.strokeStyle = a.H.color; c.globalAlpha = .35 + .4 * a.gd / D.GUARD.max; c.lineWidth = 4; c.beginPath(); c.ellipse(a.dir * 16, -40, 12, 34, 0, -1.3, 1.3); c.stroke(); c.globalAlpha = 1; }
  if (a.player && G.two && G.foes.some(f => f.tossed && f.tossed !== a && f.state === 'air' && Math.sign(f.vx) === Math.sign(a.x - f.x) && Math.abs(a.x - f.x) < 150 && Math.abs(a.y - f.y) < 26)) txt(c, '今だ！攻撃', 0, -112, 15, '#ffd23b', 'center', 5);
  if (a.angry || a.superT > 0) { c.globalAlpha = .28 + .14 * Math.sin(G.t * 20); c.fillStyle = '#ff3b3b'; c.beginPath(); c.ellipse(0, -44 * a.scale, 25 * a.scale, 52 * a.scale, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
  if (a.state === 'rage') { c.globalAlpha = .4; c.fillStyle = a.H.color; c.beginPath(); c.ellipse(0, -40, 64, 34, Math.sin(G.t * 30) * .2, 0, 7); c.fill(); c.globalAlpha = 1; }
  const s = stickman(c, { pose: a.pose, dir: a.dir, scale: a.scale, w: a.w, color: a.state === 'wind' && Math.floor(a.st * 14) % 2 ? '#ff5a5a' : a.color, hat: a.foe && a.id, coat: a.e?.coat, scarf: a.H?.color, rot: a.rot, flash: a.flash > 0, item: a.player ? a.item?.id : a.armed, t: G.t + a.ph * .01, vx: a.vx });
  if (a.cone || a.binned) { c.save(); c.scale(a.dir * a.scale, a.scale); if (a.binned) { c.translate(s.hip[0], s.hip[1] + 14); c.scale(1.7, 1.5); weapon(c, 'bin', 'ground'); } else { c.translate(s.head[0], s.head[1] + 10); c.scale(1.1, 1.1); weapon(c, 'cone', 'ground'); } c.restore(); }
  if (a.id === 'lid' && a.hp > 0 && !lying && a.state !== 'air' && a.blocks < 4) { c.save(); c.scale(a.dir * a.scale, a.scale); c.fillStyle = '#77b5d8'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.ellipse(s.h1[0] + 3, s.h1[1], 6, 17, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.ellipse(s.h1[0] + 4, s.h1[1], 2, 5, 0, 0, 7); c.stroke(); c.restore(); }
  if (a.id === 'bottle' && a.state === 'wind') { c.save(); c.translate(s.h1[0] * a.dir, s.h1[1] - 4); bottle(c); c.restore(); }
  // 攻撃の軌跡
  if ((a.state === 'move' && a.st < a.m.hit + .14) || (a.state === 'wsp' && a.st > .15) || a.state === 'jatk' || (a.state === 'counter' && a.st > .08) || (a.state === 'act' && a.st < .2)) { const tip = a.item || a.armed ? [s.h1[0] + 34 * Math.sin(a.pose[2] * Math.PI / 180), s.h1[1] + 34 * Math.cos(a.pose[2] * Math.PI / 180)] : (a.m ? a.m.kind === 'kick' : !a.left) ? s.f1 : a.mid === 'p2' || a.foe ? s.h2 : s.h1; a.trail.push([a.x + tip[0] * a.dir * a.scale, tip[1] * a.scale - a.z]); if (a.trail.length > 7) a.trail.shift(); } else if (a.trail.length) a.trail.shift();
  if (a.trail.length > 1) { c.strokeStyle = a.H?.color || a.color; c.lineCap = 'round'; for (let i = 1; i < a.trail.length; i++) { c.globalAlpha = .65 * i / a.trail.length; c.lineWidth = 13 * i / a.trail.length; c.beginPath(); c.moveTo(a.trail[i - 1][0] - a.x, a.trail[i - 1][1] + a.z); c.lineTo(a.trail[i][0] - a.x, a.trail[i][1] + a.z); c.stroke(); } c.globalAlpha = 1; }
  const top = -96 * a.scale; if (a.state === 'wind') txt(c, '!', 0, top + 2, 20, '#ff4a4a', 'center'); if (a.state === 'stun') for (let i = 0; i < 3; i++) { const g = G.t * 5 + i * 2.1; c.fillStyle = '#ffd23b'; c.beginPath(); c.arc(Math.cos(g) * 17, top + 10 + Math.sin(g) * 5, 3.4, 0, 7); c.fill(); }
  if (a.boss && a.state === 'down' && !a.ko && !a.gripped && Math.floor(G.t * 7) % 3) txt(c, 'つかめ！', 0, -52 * a.scale, 16, '#ffd23b', 'center', 5);
  if (a.foe && !a.boss && a.hp > 0 && a.hp < a.max) { c.fillStyle = INK; c.fillRect(-16, top - 6, 32, 5); c.fillStyle = '#ffd23b'; c.fillRect(-15, top - 5, 30 * a.hp / a.max, 3); }
  if (a.state === 'out' && G.two) { c.fillStyle = INK; c.fillRect(-26, -74, 52, 8); c.fillStyle = '#8dffb0'; c.fillRect(-25, -73, 50 * (a.revive || 0), 6); txt(c, 'そばで「つかむ」長押し', 0, -80, 10, '#fff', 'center', 3); }
}
function drawProp(c, o) {
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 2; const sh = o.shake > 0 ? Math.sin(G.t * 90) * 2 : 0; c.translate(sh, 0);
  if (o.kind === 'gas') { const f = o.fuse && Math.floor(G.t * 16) % 2; c.fillStyle = f ? '#fff' : '#e8352f'; c.beginPath(); c.roundRect(-9, -44, 18, 44, 8); c.fill(); c.stroke(); c.fillStyle = '#c9d3e0'; c.fillRect(-4, -50, 8, 7); c.strokeRect(-4, -50, 8, 7); c.fillStyle = '#fff'; c.font = '800 8px sans-serif'; c.textAlign = 'center'; c.fillText('ガス', 0, -22); if (o.fuse) for (let i = 0; i < 2; i++) { c.fillStyle = '#ffd23b'; c.beginPath(); c.arc(rnd(-4, 4), -52 - rnd(8), 2.5, 0, 7); c.fill(); } }
  if (o.kind === 'vend') { c.fillStyle = '#2f6fd0'; c.beginPath(); c.roundRect(-21, -78, 42, 78, 4); c.fill(); c.stroke(); c.fillStyle = '#e9fbff'; c.fillRect(-16, -71, 32, 30); c.strokeRect(-16, -71, 32, 30); const k = ['#e02f3c', '#28a65a', '#f08b1d', '#8a45c9']; for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { c.fillStyle = o.n >= D.PROPS.vend.cans ? '#9aa3b5' : k[(i + r) % 4]; c.fillRect(-13 + i * 7, -68 + r * 14, 5, 10); } c.fillStyle = INK; c.fillRect(-15, -14, 30, 8); c.fillStyle = o.n >= D.PROPS.vend.cans ? '#ff4a4a' : '#8dffb0'; c.fillRect(8, -34, 6, 4); }
  if (o.kind === 'pole') { const L = 200, P = D.PROPS.pole, t = o.fall ? Math.min(1, o.fall / .5) : 0, e = t * t, a0 = -Math.PI / 2, a1 = Math.atan2(DEPTH - o.y, o.dir * P.len), a = a0 + (a1 - a0) * e, len = L + (Math.hypot(P.len, DEPTH - o.y) - L) * e; if (o.fall > 3) c.globalAlpha = Math.max(0, 4 - o.fall); const x = Math.cos(a) * len, y = Math.sin(a) * len; c.lineWidth = 13; c.beginPath(); c.moveTo(0, 0); c.lineTo(x, y); c.stroke(); c.strokeStyle = '#9a8a78'; c.lineWidth = 8; c.stroke(); const cx = Math.cos(a) * len * .88, cy = Math.sin(a) * len * .88, px = -Math.sin(a) * 16, py = Math.cos(a) * 16; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(cx - px, cy - py); c.lineTo(cx + px, cy + py); c.stroke(); if (!o.fall) { c.fillStyle = '#ffd23b'; c.fillRect(-9, -70, 18, 14); c.strokeRect(-9, -70, 18, 14); c.fillStyle = INK; c.font = '800 8px sans-serif'; c.textAlign = 'center'; c.fillText('注意', 0, -60); for (let i = 0; i < o.hp; i++) { c.fillStyle = '#ff4a4a'; c.fillRect(-9 + i * 7, -80, 5, 4); } } c.globalAlpha = 1; }
}
function effects(c) {
  for (const o of G.fx) {
    const x = o.x - G.cam, y = GY + (o.y || 0) - (o.z || 0), p = o.t / o.life; c.globalAlpha = 1;
    if (o.k === 'burst') burst(c, x, y, o.r * (.7 + p * .5), o.rot); else if (o.k === 'spark') { c.strokeStyle = o.c; c.lineWidth = 2.6 * (1 - p); c.beginPath(); c.moveTo(x, y); c.lineTo(x - (o.vx || 0) * .04, y + o.vz * .04); c.stroke(); }
    else if (o.k === 'dust') { c.globalAlpha = .5 * (1 - p); c.fillStyle = '#e6dcee'; c.beginPath(); c.arc(x, y, o.r * (1 + p), 0, 7); c.fill(); } else if (o.k === 'bit') { c.save(); c.translate(x, y); c.rotate(o.rot + o.t * 9); c.fillStyle = o.c; c.fillRect(-o.r / 2, -o.r / 2, o.r, o.r * .7); c.restore(); }
    else if (o.k === 'ring') { c.globalAlpha = 1 - p; c.strokeStyle = o.c || '#fff'; c.lineWidth = 7 * (1 - p) + 1; c.beginPath(); c.ellipse(x, GY + o.y, o.r * (.3 + .7 * p), o.r * (.3 + .7 * p) / 1.8, 0, 0, 7); c.stroke(); }
    else if (o.k === 'word') { c.save(); c.translate(x, y - p * 12); c.rotate(o.rot); const s = p < .15 ? 1.5 - p * 3.3 : 1; c.scale(s, s); c.globalAlpha = p > .7 ? (1 - p) / .3 : 1; txt(c, o.s, 0, 0, 23, '#ffd23b', 'center', 6); c.restore(); } else if (o.k === 'num') txt(c, o.s, x, y - p * 18, 15, o.c, 'center');
  } c.globalAlpha = 1;
}
function hud(c) {
  const W = G.W, bw = 170; G.players.forEach((p, i) => {
    const right = i === 1, x = right ? W - 14 - G.insetR - bw : 14 + G.insetL, y = 12, al = right ? 'right' : 'left', tx = right ? x + bw : x; txt(c, p.H.name, tx, y + 13, 14, p.H.color === '#ff3b3b' ? '#ff7a70' : '#6cc4ff', al);
    const bar = (yy, h, v, col) => { c.fillStyle = INK; c.beginPath(); c.roundRect(x - 2, yy - 2, bw + 4, h + 4, 4); c.fill(); const w = bw * clamp(v, 0, 1); c.fillStyle = col; c.fillRect(right ? x + bw - w : x, yy, w, h); };
    bar(y + 20, 10, p.hp / p.max, p.hp / p.max < .28 ? '#ff4a4a' : '#8ee85a'); const full = p.rage >= 100; bar(y + 35, 5, p.rage / 100, full && Math.floor(G.t * 8) % 2 ? '#fff' : '#ff9a2e');
    if (p.state === 'hold') { const f = p.dir > 0, N = D.THROWS; txt(c, `← ${f ? N.back.name : N.far.name}　→ ${f ? N.far.name : N.back.name}`, tx, y + 56, 11, '#fff', al, 3); txt(c, `↑ ${N.pile.name}　↓ ${N.spin.name}`, tx, y + 71, 11, '#fff', al, 3); return; }
    if (p.state === 'guard' || p.gd < D.GUARD.max) { c.fillStyle = INK; c.fillRect(x - 2, y + 42, bw * .5 + 4, 6); c.fillStyle = '#7fd0ff'; c.fillRect(right ? x + bw * .5 - bw * .5 * p.gd / D.GUARD.max : x, y + 43, bw * .5 * p.gd / D.GUARD.max, 4); }
    const s = p.ride ? (p.ride.id === 'moto' ? `バイク　燃料 ${Math.ceil(p.ride.fuel)}秒` : `自転車　あと ${Math.ceil(p.ride.fuel)}秒`) : p.item ? `${WEAPONS[p.item.id].name} ×${p.item.uses}${D.SPECIAL[p.item.id] ? '　長押し：' + D.SPECIAL[p.item.id] : ''}` : full ? '2つ同時押しで大暴れ' : ''; if (s) txt(c, s, tx, y + 56, 11, p.item ? '#fff' : '#ffd23b', al, 3);
  });
  txt(c, distance() + 'm', W / 2, 30, 21, '#fff', 'center'); if (!G.two && G.combo > 2) txt(c, G.combo + ' 連撃', W - 62 - G.insetR, 34, 18 + Math.min(8, G.combo / 5), '#ffd23b', 'right'); if (G.two && G.combo > 2) txt(c, G.combo + ' 連撃', W / 2, 52, 14, '#ffd23b', 'center');
  const bs = G.foes.filter(f => f.boss && f.hp > 0); if (bs.length) { const w = 250, x = W / 2 - w / 2, y = 44 + (G.two ? 14 : 0); bs.forEach((b, i) => { const ww = bs.length > 1 ? w / 2 - 4 : w, xx = x + i * (w / 2 + 4); c.fillStyle = INK; c.fillRect(xx - 2, y - 2, ww + 4, 12); c.fillStyle = b.color; c.fillRect(xx, y, ww * b.hp / b.max, 8); c.fillStyle = INK; c.fillRect(xx - 2, y + 9, ww + 4, 6); c.fillStyle = '#ffd23b'; c.fillRect(xx, y + 10, ww * (1 - b.pz / b.pzMax), 3); }); txt(c, bs[0].e.name, W / 2, y + 28, 11, '#fff', 'center', 3); }
  const B = G.banner; if (B) { const a = B.t < .15 ? B.t / .15 : B.t > 1.6 ? (2 - B.t) / .4 : 1; c.globalAlpha = clamp(a, 0, 1); c.save(); c.translate(W / 2 - (1 - clamp(B.t / .15, 0, 1)) * 60, 122); txt(c, B.s, 0, 0, 32, '#fff', 'center', 8); if (B.sub) txt(c, B.sub, 0, 23, 13, '#ffd23b', 'center', 4); c.restore(); c.globalAlpha = 1; }
  if (!G.lock && G.go > .4 && Math.floor(G.t * 2.6) % 3) { const x = W - 64 - G.insetR, y = 150; c.fillStyle = '#ffd23b'; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 24, y - 9); c.lineTo(x + 6, y - 9); c.lineTo(x + 6, y - 22); c.lineTo(x + 34, y); c.lineTo(x + 6, y + 22); c.lineTo(x + 6, y + 9); c.lineTo(x - 24, y + 9); c.closePath(); c.stroke(); c.fill(); }
}
export function preview(c, o) { stickman(c, { scale: 1, w: 6.5, color: '#fff', dir: 1, t: 0, vx: 0, ...o }); }
