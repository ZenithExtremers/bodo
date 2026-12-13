import * as D from './data.js';
import { G, start, update, render, distance, choices, grant, saveData, preview } from './game.js';
import { POSES, burst } from './draw.js';
import { unlock, suspend, sfx, music, toggleSound, soundOn } from './audio.js';
const $ = s => document.querySelector(s), app = $('#app'), cv = $('#cv'), c = cv.getContext('2d'), pad = $('#pad'), panel = $('#panel'), pauseB = $('#pause');
// ゼニス共和国（国家運営ゲーム）の「首都警察」として呼ばれたとき
const REP = parent !== window && /[?&]republic=1/.test(location.search), tell = o => parent.postMessage(Object.assign({ game: 'bodo' }, o), '*'), REP_T = 120;
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('bodo-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { if (REP) return; try { v === null ? localStorage.removeItem('bodo-' + k) : localStorage.setItem('bodo-' + k, JSON.stringify(v)); } catch { } } };
let aw = 800, ah = 360, port = false, Q = 1, paused = false, reloadReady = false, safe = {};

// ---------- 画面。縦に持っていても横向きに描く（画面の回転を止めていても遊べる） ----------
function resize() {
  const w = innerWidth, h = innerHeight; port = h > w; aw = port ? h : w; ah = port ? w : h; app.style.width = aw + 'px'; app.style.height = ah + 'px'; app.style.transform = port ? `translateX(${w}px) rotate(90deg)` : ''; app.classList.toggle('port', port);
  const s = getComputedStyle($('#safe')), n = k => parseFloat(s['padding' + k]) || 0; safe = port ? { l: n('Top'), r: n('Bottom'), b: n('Left') } : { l: n('Left'), r: n('Right'), b: n('Bottom') }; for (const k of ['l', 'r', 'b']) app.style.setProperty('--s' + k, safe[k] + 'px');
  const k = Math.min(ah / 360, aw / 620); G.W = aw / k; const dpr = Math.min(devicePixelRatio || 1, 2.5); Q = k * dpr; cv.width = Math.round(aw * dpr); cv.height = Math.round(360 * k * dpr); cv.style.width = aw + 'px'; cv.style.height = 360 * k + 'px'; cv.style.top = Math.max(0, (ah - 360 * k) * .3) + 'px';
  G.insetL = safe.l / k; G.insetR = safe.r / k; pauseB.style.cssText = `left:${G.two ? aw / 2 + 52 : aw - 52 - safe.r}px;top:4px`; layout(); draw();
}
const local = e => port ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];

// ---------- 操作 ----------
let pads = []; const touches = new Map(), keys = {};
function layout() {
  pad.innerHTML = ''; pads = []; touches.clear(); if (!G.players.length) return; const two = G.two, half = aw / 2, r = two ? Math.min(33, aw / 25) : 41, bot = ah - safe.b;
  G.players.forEach((p, i) => {
    const x0 = i ? half : safe.l, x1 = two && !i ? half : aw - safe.r, el = (cls, t = '') => { const d = document.createElement('div'); d.className = cls; d.textContent = t; d.style.setProperty('--c', p.H.color); pad.append(d); return d; };
    const sr = two ? 44 : 52, P = { p, r, sr, x0, x1, split: two ? x0 + (x1 - x0) * .52 : aw * .48, home: [x0 + sr + 22, bot - sr - 16], s: el('st'), k: el('kn'), A: { x: x1 - r * 1.35 - (two ? 6 : 10), y: bot - r * 2.05, el: el('bt a', '攻撃') }, B: { x: x1 - r * 3.2 - (two ? 6 : 10), y: bot - r * 1.4, el: el('bt g', 'つかむ') } };
    for (const b of [P.A, P.B]) Object.assign(b.el.style, { left: b.x + 'px', top: b.y + 'px', width: r * 2 + 'px', height: r * 2 + 'px', fontSize: (two ? 12 : 15) + 'px' }); Object.assign(P.s.style, { width: sr * 2 + 'px', height: sr * 2 + 'px' }); Object.assign(P.k.style, { width: sr * .9 + 'px', height: sr * .9 + 'px' }); stick(P, P.home, P.home); pads.push(P);
  });
}
function stick(P, o, k) { P.s.style.left = o[0] + 'px'; P.s.style.top = o[1] + 'px'; P.k.style.left = k[0] + 'px'; P.k.style.top = k[1] + 'px'; }
const buttons = (P, x, y) => { const a = Math.hypot(x - P.A.x, y - P.A.y), b = Math.hypot(x - P.B.x, y - P.B.y); if (P.p.rage >= 100 && a < P.r * 1.22 && b < P.r * 1.22) return [true, true]; return [a <= b, b < a]; };
pad.addEventListener('pointerdown', e => {
  e.preventDefault(); unlock(); const [x, y] = local(e), P = pads.find(P => x >= P.x0 - 60 && x < P.x1) || pads.at(-1); if (!P) return; try { pad.setPointerCapture(e.pointerId); } catch { }
  if (x < P.split) { for (const [id, t] of touches) if (t.P === P && t.o) touches.delete(id); const o = [Math.max(x, P.x0 + P.sr * .7), Math.min(y, ah - P.sr * .7)]; touches.set(e.pointerId, { P, o, x, y }); stick(P, o, [x, y]); } else touches.set(e.pointerId, { P, b: buttons(P, x, y) }); input();
});
pad.addEventListener('pointermove', e => { const t = touches.get(e.pointerId); if (!t) return; const [x, y] = local(e); if (t.o) { const dx = x - t.o[0], dy = y - t.o[1], d = Math.hypot(dx, dy), m = t.P.sr; if (d > m * 1.25) { t.o[0] += dx * (1 - m * 1.25 / d); t.o[1] += dy * (1 - m * 1.25 / d); } t.x = x; t.y = y; stick(t.P, t.o, [x, y]); } else { const n = buttons(t.P, x, y); t.b = n; } input(); });
for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(k, e => { const t = touches.get(e.pointerId); if (!t) return; touches.delete(e.pointerId); if (t.o) stick(t.P, t.P.home, t.P.home); input(); });
const KEY = [{ l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', a: 'KeyF', g: 'KeyG', j: 'Space' }, { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', a: 'KeyK', g: 'KeyL', j: 'Enter' }];
function input() {
  for (const P of pads) {
    let x = 0, y = 0, a = false, g = false, j = false, tx = 0, ty = 0; for (const t of touches.values()) if (t.P === P) { if (t.o) { x = tx = (t.x - t.o[0]) / P.sr; y = ty = (t.y - t.o[1]) / P.sr; } else { a ||= t.b[0]; g ||= t.b[1]; } }
    for (const K of G.two ? [KEY[P.p.i]] : KEY) { x += (keys[K.r] ? 1 : 0) - (keys[K.l] ? 1 : 0); y += (keys[K.d] ? 1 : 0) - (keys[K.u] ? 1 : 0); a ||= !!keys[K.a]; g ||= !!keys[K.g]; j ||= !!keys[K.j]; }
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } if (m < .18) x = y = 0; Object.assign(P.p.inp, { x, y, a, g, tx, ty, jump: j }); if (tapDodge[P.p.i]) { P.p.inp.dodge = tapDodge[P.p.i]; tapDodge[P.p.i] = null; } P.A.el.classList.toggle('on', a); P.B.el.classList.toggle('on', g);
  }
}
// キーボード：同じ向きを2回すばやく押すと回避
const tapDodge = [null, null], lastTap = {};
addEventListener('keydown', e => { if (e.repeat) return;
  KEY.forEach((K, i) => { const d = e.code === K.l ? [-1, 0] : e.code === K.r ? [1, 0] : e.code === K.d ? [0, 1] : null; if (!d) return; const now = performance.now(); if (now - (lastTap[e.code] || 0) < 260) tapDodge[G.two ? i : 0] = { x: d[0], y: d[1] }; lastTap[e.code] = now; });
  if (e.code === 'Space' || e.code === 'Enter') e.preventDefault(); if (e.code === 'Escape' && G.phase === 'play') return paused ? resume() : pause(); keys[e.code] = true; if (G.phase === 'play' && !paused) { if (e.code.startsWith('Arrow')) e.preventDefault(); unlock(); } input(); });
addEventListener('keyup', e => { keys[e.code] = false; input(); });
function labels() { for (const P of pads) { const p = P.p, s = p.ride ? '降りる' : p.item || p.state === 'hold' ? '投げる' : G.items.some(w => (w.id === 'bike' || w.id === 'moto') && Math.hypot(w.x - p.x, w.y - p.y) < 50) ? '乗る' : G.two && G.players.some(q => q !== p && q.state === 'out' && Math.hypot(q.x - p.x, q.y - p.y) < 46) ? '助ける' : 'つかむ', f = p.rage >= 100; if (P.lb !== s) P.B.el.textContent = P.lb = s; if (P.fl !== f) { P.fl = f; P.A.el.classList.toggle('full', f); P.B.el.classList.toggle('full', f); } } }

// ---------- 画面の切り替え ----------
function show(html, cls = 'dim') { panel.className = cls; panel.innerHTML = html; pauseB.hidden = pad.hidden = true; touches.clear(); for (const k in keys) keys[k] = false; input(); }
const on = (s, f) => panel.querySelectorAll(s).forEach((b, i) => b.addEventListener('click', () => { unlock(); sfx('ui'); f(b, i); }));
function play() { panel.innerHTML = ''; panel.className = ''; pauseB.hidden = pad.hidden = false; paused = false; resize(); last = performance.now(); acc = 0; }
function title() {
  if (REP) return repTitle();
  if (reloadReady) return location.reload(); G.phase = 'title'; paused = false; check(); start({ two: true }); G.blocks[1].theme = 0; G.blocks[1].rain = false; G.players.length = 0; G.items.length = 0; G.phase = 'title'; music('title'); const sv = store.get('save'), best = store.get('best', {});
  show(`<h1 aria-label="棒道"><b>棒</b>道</h1><p class="sub">路地裏のゴロツキを、なぎ倒して進め</p><div class="row">${sv ? '<button class="b y" data-k="cont">つづき</button>' : ''}<button class="b r" data-k="one">ひとりで</button><button class="b u" data-k="two">ふたりで</button></div><div class="row"><button class="b s" data-k="help">遊び方</button><button class="b s" data-k="snd">音：${soundOn() ? 'オン' : 'オフ'}</button></div><p class="sub">最高記録　ひとり ${best.one?.dist || 0}m　ふたり ${best.two?.dist || 0}m</p><span class="ver">v${D.VERSION}</span>`, 'title');
  on('button', b => ({ cont: () => { start({ two: sv.two, hero: sv.hero, save: sv }); play(); }, one: heroes, two: () => { start({ two: true }); play(); }, help: () => help(title), snd: () => { b.textContent = '音：' + (toggleSound() ? 'オン' : 'オフ'); } })[b.dataset.k]()); draw();
}
let repSent = false, repEl = null;
function repTitle() {
  G.phase = 'title'; start({ two: true }); G.blocks[1].theme = 0; G.blocks[1].rain = false; G.players.length = 0; G.items.length = 0; G.phase = 'title'; music('title');
  show(`<h1 aria-label="首都警察"><b>首都</b>警察</h1><p class="sub">路地裏で暴動が起きた。2分間でできるだけ多くのゴロツキを取り押さえろ</p><div class="cards">${D.HEROES.map(h => `<button class="card" style="--c:${h.color}"><canvas width="180" height="180"></canvas><b>${h.name}</b><span>${h.text}</span></button>`).join('')}</div><p class="sub">倒した数が得点。ボスは1体で15人分</p>`, 'title');
  panel.querySelectorAll('canvas').forEach((k, i) => { const x = k.getContext('2d'); x.translate(90, 172); x.scale(1.75, 1.75); preview(x, { pose: POSES[i ? 'kick' : 'cross'], scarf: D.HEROES[i].color, vx: 100 }); });
  on('.card', (b, i) => { start({ two: false, hero: i }); play(); }); draw(); tell({ type: 'zenith-ready' });
}
function repTick() {
  if (!REP || G.phase !== 'play') { if (repEl) repEl.hidden = true; return; }
  if (!repEl) { repEl = document.createElement('div'); repEl.style.cssText = 'position:absolute;left:50%;top:6px;transform:translateX(-50%);padding:2px 14px;border-radius:12px;background:rgba(20,14,38,.75);color:#fff;font:900 18px "Dela",sans-serif;z-index:5;pointer-events:none'; app.append(repEl); }
  const r = Math.max(0, REP_T - G.t); repEl.hidden = false; repEl.textContent = `のこり ${Math.ceil(r)}秒　確保 ${G.kos + G.bosses * 15}`; if (r <= 0) repEnd('時間です');
}
function repEnd(why) {
  if (G.phase === 'repdone') return; G.phase = 'repdone'; music(null); sfx('clear'); const sc = G.kos + G.bosses * 15;
  if (!repSent) { repSent = true; tell({ type: 'zenith-result', score: sc, text: `ゴロツキ${G.kos}人・ボス${G.bosses}体を確保` }); }
  show(`<h2>${why}</h2><p class="big">${sc}点</p><div class="stats"><span>倒した数<b>${G.kos}</b></span><span>ボス<b>${G.bosses}</b></span><span>最大連撃<b>${G.maxCombo}</b></span></div><div class="row"><button class="b r" id="rep-end">国へ報告する</button></div>`); on('#rep-end', () => tell({ type: 'zenith-close' }));
}
function heroes() {
  show(`<h2>どっちで行く？</h2><div class="cards">${D.HEROES.map(h => `<button class="card" style="--c:${h.color}"><canvas width="180" height="180"></canvas><b>${h.name}</b><span>${h.text}</span></button>`).join('')}</div><button class="b s" id="back">もどる</button>`);
  panel.querySelectorAll('canvas').forEach((k, i) => { const x = k.getContext('2d'); x.translate(90, 172); x.scale(1.75, 1.75); preview(x, { pose: POSES[i ? 'kick' : 'cross'], scarf: D.HEROES[i].color, vx: 100 }); });
  on('.card', (b, i) => { start({ two: false, hero: i }); play(); }); on('#back', title);
}
function help(back) {
  show(`<h2>遊び方</h2><div class="help"><dl><dt>カウンター</dt><dd>敵の頭に「!」が出ている間に、スティックを敵と反対へ倒してから「攻撃」。スローになって大ダメージを与え、そのままつかむ（ボスの体幹も大きく削れる）。瓶・突進・踏みつけは取れない</dd><dt>ガード</dt><dd>何もないところで「つかむ」を長押し。前からの攻撃を防ぐ。水色の線がなくなると崩れる</dd><dt>回避</dt><dd>スティックを同じ向きに2回すばやくはじく。ぎりぎりでよけるとスロー</dd><dt>ジャンプ</dt><dd>スティックを上にはじく。空中で「攻撃」は跳び蹴り（浮いた敵を追撃できる）、「つかむ」は空中投げ。倒れた敵の上で「攻撃」はエルボードロップ</dd><dt>連続技</dt><dd>「攻撃」を続けて押す。4発目で吹き飛ばす</dd><dt>ため蹴り</dt><dd>「攻撃」を長押しして離す。構えた敵も崩せる</dd><dt>飛び蹴り</dt><dd>横へ走り続けて「攻撃」。走りながら斜め下＋「攻撃」はスライディング</dd><dt>ダウン追撃</dt><dd>倒れた敵のそばで「攻撃」で踏みつけ。ボスにも効く</dd><dt>起き上がり蹴り</dt><dd>倒されたあと「攻撃」を押しておくと、起きながら周りを蹴る</dd><dt>つかむ</dt><dd>敵のそばで「つかむ」。倒れている敵もつかめる。「攻撃」で膝蹴り2回のあと頭突き。つかんだ敵は前からの攻撃の盾になる</dd><dt>投げ技</dt><dd>つかんだら、スティックの向き＋「つかむ」。前：ぶん投げ　後ろ：バックドロップ　上：脳天落とし　下：大回転　なし：叩きつけ</dd><dt>武器</dt><dd>落ちている物のそばで「つかむ」。「攻撃」で振り回し、長押しで大振り（2回分使う）。もう一度「つかむ」で投げる。飛んでくる瓶や物は「つかむ」で取れ、「攻撃」で打ち返せる</dd><dt>武器の専用技</dt><dd>武器を持って「攻撃」を長押しして離す。コーン・ゴミ箱は敵にかぶせる（ゴミ箱をかぶった敵を殴ると転がる）、看板は叩きつけ、鉄パイプは三段突き、ビールケースは粉砕、自転車は車輪回し、ドラム缶は転がす、ハシゴは大回転、マンホールの蓋はフリスビー（戻ってくる）、タイヤははずむ。持っている武器の技は左上に出る</dd><dt>新しい物</dt><dd>ドラム缶（重い）、ハシゴ（前後に届く）、マンホールの蓋（持っている間は前からの攻撃を防ぐ）、タイヤ（投げるとはずむ）</dd><dt>街の仕掛け</dt><dd>ガスボンベは叩くと少しして爆発（近いと自分も当たる）、壁の青い自販機は叩くと缶ジュース（体力+15、3本まで）、電柱は3回叩くと倒れて敵をなぎ倒す。投げた敵や物をぶつけてもいい</dd><dt>組み合わせ</dt><dd>投げた敵が落ちている物にぶつかると物も飛んでいく。自分の投げた物が跳ね返ってきたら殴ってもう一度飛ばせる。敵も武器を拾って使う（カウンターで奪える）</dd><dt>乗り物</dt><dd>自転車のそばで「つかむ」で乗る。「攻撃」で加速して体当たり、「つかむ」で降りて持ち上げる。乗れるのは1台につき15秒（降りても残り時間は減ったまま）。総長を倒すとバイクが残り、燃料が切れるまで乗れる（降りると乗り捨てて爆発）</dd><dt>壁・ボーリング</dt><dd>吹き飛ばした敵は画面の端で跳ね返る。投げた敵はほかの敵を巻き込んで飛んでいく</dd><dt>大暴れ</dt><dd>オレンジの怒りがたまったら、2つのボタンを同時に押す（間を押してもいい）</dd><dt>肉まん</dt><dd>ふれると体力が30戻る</dd><dt>ボス</dt><dd>${D.BOSS_EVERY}ブロックごとに出る。体力の下の黄色い線（体幹）がなくなると倒れ、その間だけつかめる。壁に激突してふらついたときもつかめる。倒すと体力が戻り、技を1つ選べる。そこから「つづき」で再開できる</dd><dt>ふたりで</dt><dd>画面の左半分がアカ、右半分がアオ。倒れた相棒のそばで「つかむ」を長押しすると助け起こせる。相棒へ投げた敵に「今だ！」が出たら「攻撃」で合体技</dd><dt>キーボード</dt><dd>アカ：WASD・F・G・スペースでジャンプ　アオ：矢印・K・L・Enterでジャンプ。同じ向きを2回押すと回避</dd></dl></div><button class="b s" id="back">もどる</button>`); on('#back', back);
}
function pause() { if (paused || G.phase !== 'play') return; paused = true; pauseMenu(); suspend(); }
function pauseMenu() { show(`<h2>ひと休み</h2><div class="row"><button class="b r" data-k="go">続ける</button><button class="b s" data-k="help">遊び方</button><button class="b s" data-k="snd">音：${soundOn() ? 'オン' : 'オフ'}</button><button class="b s" data-k="quit">やめる</button></div><p class="sub">やめると、最後にボスを倒したところからになります</p>`); on('button', b => ({ go: resume, help: () => help(pauseMenu), snd: () => { b.textContent = '音：' + (toggleSound() ? 'オン' : 'オフ'); }, quit: () => { if (REP) return repEnd('途中で引き上げた'); record(); title(); } })[b.dataset.k]()); }
function resume() { unlock(); play(); }
pauseB.addEventListener('click', pause);
G.on.skill = () => {
  const ask = i => {
    const p = G.players[i]; if (!p) { store.set('save', saveData()); record(); G.phase = 'play'; return play(); }
    const a = choices(p); if (!a.length) return ask(i + 1); show(`<h2>${G.two ? p.H.name + 'の' : ''}新しい技を選ぶ</h2><div class="cards">${a.map(s => `<button class="card" style="--c:${p.H.color}" disabled><b>${s.name}</b><span>${s.text}</span>${s.max > 1 ? `<small>${p.skills[s.id] || 0} / ${s.max}</small>` : ''}</button>`).join('')}</div>`);
    setTimeout(() => panel.querySelectorAll('.card').forEach(b => b.disabled = false), 450); on('.card', (b, k) => { grant(p, a[k].id); sfx('heal'); ask(i + 1); });  // 連打での押し間違いを防ぐ
  }; ask(0);
};
function record() { const k = G.two ? 'two' : 'one', b = store.get('best', {}), o = b[k] || {}, d = distance(), isNew = d > (o.dist || 0); b[k] = { dist: Math.max(d, o.dist || 0), kos: Math.max(G.kos, o.kos || 0), combo: Math.max(G.maxCombo, o.combo || 0) }; store.set('best', b); return isNew; }
G.on.over = () => {
  if (REP) return repEnd('力尽きた');
  const prev = store.get('best', {})[G.two ? 'two' : 'one']?.dist || 0, n = record(), two = G.two, hero = G.players[0].hero; store.set('save', null);
  show(`<h2>${n ? '新記録' : '路地に散る'}</h2><p class="big">${distance()}m</p><div class="stats"><span>倒した数<b>${G.kos}</b></span><span>ボス<b>${G.bosses}</b></span><span>最大連撃<b>${G.maxCombo}</b></span><span>これまでの最高<b>${prev}m</b></span></div><div class="row"><button class="b r" data-k="re" disabled>もう一回</button><button class="b s" data-k="t" disabled>タイトルへ</button></div>`); setTimeout(() => panel.querySelectorAll('button').forEach(b => b.disabled = false), 500);
  on('button', b => b.dataset.k === 're' && !reloadReady ? (start({ two, hero }), play()) : title());
};

// ---------- 描画と時間 ----------
let last = performance.now(), acc = 0; const STEP = 1 / 60;
function draw() {
  if (!G.blocks) return; const t = G.phase === 'title'; render(c, Q, t); if (!t) return;
  c.setTransform(Q, 0, 0, Q, 0, 0); const x = G.W * .64, g = c.createLinearGradient(0, 0, G.W * .6, 0); g.addColorStop(0, 'rgba(20,14,38,.72)'); g.addColorStop(1, 'rgba(20,14,38,0)'); c.fillStyle = g; c.fillRect(0, 0, G.W, 360); const b = performance.now() / 1000;
  burst(c, x + 132, 176, 74 + Math.sin(b * 5) * 3, Math.sin(b) * .06); c.save(); c.translate(x + 160, 262); preview(c, { pose: POSES.hurt, dir: -1, color: '#a48be0', scale: 1.9, hat: 'goro', rot: -.2 }); c.restore(); c.save(); c.translate(x, 250 + Math.sin(b * 2.4) * 4); preview(c, { pose: POSES.fly, scale: 2.2, scarf: '#ff3b3b', t: b, vx: 200 }); c.restore();
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000); last = now; if (REP && G.phase === 'play' && !paused) repTick(); if (G.phase === 'play' && !paused) { acc += dt; while (acc >= STEP) { update(STEP); acc -= STEP; if (G.phase !== 'play') { acc = 0; break; } } labels(); } if (G.phase === 'title' || (G.phase === 'play' && !paused)) draw();
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250)); document.addEventListener('contextmenu', e => e.preventDefault()); for (const k of ['gesturestart', 'dblclick']) document.addEventListener(k, e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest('.help')) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); suspend(); } else { check(); } });
document.addEventListener('pointerdown', () => { if (!paused) unlock(); });

// ---------- 更新が確実に届く仕組み ----------
let check = () => { };
if ('serviceWorker' in navigator && !REP && !/[?&]debug/.test(location.search)) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { check = () => r.update().catch(() => { }); check(); }).catch(() => { });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; reloadReady = true; if (G.phase === 'title') location.reload(); });  // 遊んでいる途中では読み込み直さない
}
if (/[?&]debug/.test(location.search)) window.BODO = { G, D, update, start, play, draw, repEnd };
title(); resize(); requestAnimationFrame(frame); document.fonts?.load('20px Dela', '棒道').then(() => { G.phase === 'title' && title(); }).catch(() => { });
