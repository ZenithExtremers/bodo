// 数値はここに集める。公開のたびに VERSION と sw.js の VER を上げる
export const VERSION = '1.3.1';
export const BLOCK = 1150, DEPTH = 88, BOSS_EVERY = 4;

export const HEROES = [
  { id: 'aka', name: 'アカ', color: '#ff3b3b', text: '拳が重い', punch: 1.15, kick: 1, speed: 1 },
  { id: 'ao', name: 'アオ', color: '#2fa8ff', text: '足が速く、蹴りが強い', punch: 1, kick: 1.15, speed: 1.07 },
];
export const PLAYER = { hp: 100, speed: 132, run: 205, rageHit: 3.2, rageHurt: 0.7, reviveTime: 2.2 };

// dur:全体 hit:当たる時刻 next:次の技を出せる時刻 kb:押す力 up:打ち上げ（0より大きいと倒れる）
export const MOVES = {
  p1: { dur: .26, hit: .07, next: .17, range: 46, dmg: 6, kb: 45, up: 0, wind: 'jabW', pose: 'jab', kind: 'punch', step: 60 },
  p2: { dur: .28, hit: .08, next: .19, range: 48, dmg: 7, kb: 50, up: 0, wind: 'crossW', pose: 'cross', kind: 'punch', step: 70 },
  p3: { dur: .34, hit: .1, next: .24, range: 54, dmg: 9, kb: 70, up: 0, wind: 'kickW', pose: 'kick', kind: 'kick', step: 80 },
  p4: { dur: .5, hit: .14, next: .42, range: 60, dmg: 15, kb: 250, up: 170, wind: 'roundW', pose: 'round', kind: 'kick', step: 110, big: 1 },
  upper: { dur: .5, hit: .12, next: .4, range: 52, dmg: 18, kb: 110, up: 310, wind: 'upperW', pose: 'upper', kind: 'punch', step: 100, big: 1 },
  charge: { dur: .5, hit: .08, next: .4, range: 70, dmg: 24, kb: 330, up: 150, wind: 'roundW', pose: 'round', kind: 'kick', step: 260, big: 1, wide: 1, breaks: 1 },
  fly: { dur: .62, hit: .08, next: .6, range: 46, dmg: 18, kb: 270, up: 170, wind: 'flyW', pose: 'fly', kind: 'kick', step: 0, big: 1, breaks: 1 },
  knee: { dur: .28, hit: .09, next: .2, range: 40, dmg: 9, kb: 0, up: 0, wind: 'kneeW', pose: 'knee', kind: 'kick', step: 0 },
  slide: { dur: .55, hit: .04, next: .5, act: .38, range: 40, dmg: 8, kb: 70, up: 120, wind: 'slide', pose: 'slide', kind: 'kick', step: 330, slide: 1, breaks: 1 },
  otg: { dur: .4, hit: .15, next: .32, range: 44, dmg: 9, kb: 0, up: 0, wind: 'otgW', pose: 'otg', kind: 'kick', step: 20, otg: 1 },
  wake: { dur: .42, hit: .1, next: .36, range: 46, dmg: 8, kb: 170, up: 130, wind: 'crouch', pose: 'round', kind: 'kick', step: 0, round: 1, breaks: 1 },
  head: { dur: .34, hit: .12, next: .3, range: 40, dmg: 12, kb: 0, up: 0, wind: 'kneeW', pose: 'head', kind: 'punch', step: 0 },
  jatk: { dur: 9, hit: 0, next: 9, range: 46, dmg: 10, kb: 110, up: 170, wind: 'jkick', pose: 'jkick', kind: 'kick', step: 0 },
  bigswing: { dur: .6, hit: .2, next: .5, range: 0, dmg: 0, kb: 300, up: 210, wind: 'swingW', pose: 'swing', kind: 'weapon', step: 140, big: 1, wide: 1, breaks: 1 },
  swing: { dur: .42, hit: .15, next: .33, range: 60, dmg: 12, kb: 170, up: 110, wind: 'swingW', pose: 'swing', kind: 'weapon', step: 70, big: 1, wide: 1, breaks: 1 },
};
// ボスの体幹：体力の max 割のダメージで崩れて倒れる。倒れている間（down 秒）だけつかめる。flinch を超えて殴るとひるまず反撃する
export const POISE = { max: .3, heavy: 1.6, flinch: 34, guard: 1.7, down: 1.7, mad: .4 };
// 投げ技：つかんでから、スティックの向き＋「つかむ」
export const THROWS = {
  slam: { name: '叩きつけ', dur: .62, dmg: 22, r: 50, splash: 7 },
  far: { name: 'ぶん投げ', dmg: 14 },
  back: { name: 'バックドロップ', dur: .78, dmg: 30, r: 46, splash: 12 },
  pile: { name: '脳天落とし', dmg: 36, r: 92, splash: 14 },
  air: { name: '空中投げ', dmg: 26, r: 60, splash: 10 },
  spin: { name: '大回転', dur: 1.25, dmg: 20, r: 74, splash: 10 },
};
// カウンター：敵の予告中に、スティックを敵と反対へ倒してから window 秒以内に「攻撃」
export const COUNTER = { mult: 3.2, poise: .5, slow: .5, window: .32 };
export const GUARD = { max: 40, regen: 14 };          // ガードの耐久と、1秒に戻る量
export const RIDE = { bike: 235, moto: 320, fuel: 20, bikeTime: 15, ram: { bike: 9, moto: 18 } };
export const WALL = { dmg: 8 };                       // 壁バウンドで足すダメージ
export const OTG = { elbow: 18 };                     // エルボードロップ
export const BIGSWING = 2.2, DUO = 30;                // 武器のため攻撃の倍率／合体技のダメージ
// 手ごたえ：shake 画面の揺れの強さ／stop 当たった瞬間に止まる秒数
export const IMPACT = { throw: { shake: 13, stop: .15 }, pile: { shake: 17, stop: .2 }, land: { shake: 10, stop: .1 }, counter: { shake: 13, stop: .16 }, big: { shake: 9, stop: .1 }, ram: { shake: 9, stop: .09 }, motoRam: { shake: 13, stop: .13 } };
// 武器の専用技：武器を持って「攻撃」を長押しして離す
export const SPECIAL = { cone: 'コーンかぶせ', sign: '看板落とし', bin: 'ゴミ箱かぶせ', pipe: '三段突き', crate: 'ケース粉砕', bike: '車輪回し', drum: 'ドラム転がし', ladder: 'ハシゴ大回転', manhole: 'フリスビー', tire: 'はずみ投げ' };
// 街の仕掛け：ガスボンベ（叩くと少しして爆発）、壁の自販機（叩くと缶ジュース、3本まで）、電柱（3回で倒れる）
export const PROPS = { per: [1, 2], gas: { dmg: 32, r: 95, self: 10, fuse: .55 }, vend: { cans: 3, heal: 15 }, pole: { hp: 3, dmg: 30, len: 150 } };
export const RAGE = { dur: 1.25, dmg: 11, hits: 4, range: 96 };

// 武器：uses 振れる回数／swing 振る強さ／thr 投げる強さ／heavy 重い（頭の上に持ち、歩みが遅い）
export const WEAPONS = {
  cone: { name: '三角コーン', uses: 6, swing: 11, thr: 14, range: 56, w: 12 },
  sign: { name: '看板', uses: 5, swing: 16, thr: 22, range: 66, w: 16 },
  bin: { name: 'ゴミ箱', uses: 4, swing: 18, thr: 26, range: 60, w: 14 },
  pipe: { name: '鉄パイプ', uses: 8, swing: 14, thr: 16, range: 74, w: 16 },
  crate: { name: 'ビールケース', uses: 3, swing: 19, thr: 30, range: 56, w: 15 },
  bike: { name: '自転車', uses: 3, swing: 26, thr: 36, range: 80, w: 28, heavy: .8 },
  drum: { name: 'ドラム缶', uses: 3, swing: 20, thr: 24, range: 58, w: 16, heavy: .75 },
  ladder: { name: 'ハシゴ', uses: 5, swing: 14, thr: 18, range: 84, w: 30, both: 1 },
  manhole: { name: 'マンホールの蓋', uses: 6, swing: 13, thr: 20, range: 54, w: 14, shield: 1 },
  tire: { name: 'タイヤ', uses: 4, swing: 12, thr: 18, range: 54, w: 13, bounce: 2 },
  bottle: { name: '空き瓶', uses: 1, swing: 9, thr: 16, range: 48, w: 7 },
  moto: { name: 'バイク', uses: 1, swing: 0, thr: 40, range: 0, w: 30, heavy: 1, throwOnly: 1 },
  vend: { name: '自販機', uses: 1, swing: 70, thr: 70, range: 80, w: 24, heavy: .55, throwOnly: 1 },
};

// reach:攻撃の届く距離 wind:予告の長さ cool:攻撃の間
export const ENEMIES = {
  goro: { name: 'ゴロツキ', hp: 30, speed: 62, dmg: 7, reach: 40, wind: .5, cool: 1.7, color: '#a48be0', scale: 1, w: 6, from: 1, weight: 10, pts: 1 },
  chin: { name: 'チンピラ', hp: 22, speed: 104, dmg: 6, reach: 38, wind: .36, cool: 1.3, color: '#f2c14e', scale: .92, w: 5, from: 2, weight: 7, pts: 1, lunge: 150 },
  bottle: { name: '瓶投げ', hp: 22, speed: 70, dmg: 8, reach: 230, wind: .65, cool: 2.6, color: '#5fd6a0', scale: .96, w: 5, from: 3, weight: 4, pts: 1, ranged: 1 },
  pipe: { name: 'パイプ持ち', hp: 36, speed: 66, dmg: 11, reach: 64, wind: .62, cool: 2, color: '#ff8f5a', scale: 1.02, w: 6, from: 4, weight: 5, pts: 1.5, weapon: 'pipe' },
  lid: { name: 'フタ構え', hp: 34, speed: 54, dmg: 8, reach: 42, wind: .55, cool: 2, color: '#7fb4d6', scale: 1.02, w: 6, from: 6, weight: 4, pts: 1.5, guard: 1 },
  fat: { name: 'デカブツ', hp: 78, speed: 44, dmg: 15, reach: 50, wind: .75, cool: 2.4, color: '#e0708f', scale: 1.2, w: 12, from: 5, weight: 3, pts: 2.5, armor: 1, noGrab: 1 },
};
export const BOSSES = {
  bike: { name: 'バイクの総長', hint: '突進をよけて壁にぶつけろ', hp: 370, speed: 98, dmg: 13, reach: 48, wind: .5, cool: 1.2, color: '#f4f0ff', scale: 1.12, w: 7, coat: '#7a1fa0' },
  oyakata: { name: '巨漢の親方', hint: '立っている間はつかめない。重い物をぶつけろ', hp: 520, speed: 54, dmg: 20, reach: 62, wind: .68, cool: 1.4, color: '#e8a25c', scale: 1.5, w: 15, armor: 1 },
  twinA: { name: '双子の用心棒', hint: '片方だけ残すと怒りだす', hp: 240, speed: 90, dmg: 11, reach: 46, wind: .45, cool: 1.35, color: '#4fe0d0', scale: 1.14, w: 7 },
  bancho: { name: '鉄パイプの女番長', hint: '振りかぶりに強い技を当てるとパイプを落とす', hp: 390, speed: 116, dmg: 12, reach: 72, wind: .4, cool: 1, color: '#ff6fb0', scale: 1.08, w: 6, weapon: 'pipe' },
};
BOSSES.twinB = { ...BOSSES.twinA, color: '#ffb347' };
export const BOSS_LIST = ['bike', 'oyakata', 'twin', 'bancho'];

export const hpScale = b => 1 + .075 * (b - 1), dmgScale = b => 1 + .045 * (b - 1);
export const bossEase = beaten => Math.min(1.2, .8 + .1 * beaten);  // 体力。最初のボスほど低い
export const bossPower = beaten => Math.min(1.15, .62 + .13 * beaten);  // 攻撃。最初のボスほど弱い
export const waveSize = (b, two) => Math.round(Math.min(3 + b * .45, 12) * (two ? 1.5 : 1));

export const SKILLS = [
  { id: 'punch', name: '鉄の拳', text: '殴りの強さ +25%', max: 4 },
  { id: 'kick', name: '丸太の脚', text: '蹴りの強さ +25%', max: 4 },
  { id: 'throw', name: '投げ師', text: '投げた敵と物の強さ +40%', max: 3 },
  { id: 'smith', name: '物持ち', text: '武器を使える回数 +2', max: 3 },
  { id: 'strong', name: '馬鹿力', text: '武器の強さ +30%。重い物を持っても遅くならない', max: 3 },
  { id: 'hp', name: '分厚い胸板', text: '体力の上限 +30、その分も回復', max: 5 },
  { id: 'drain', name: '勝ちの味', text: '敵を倒すたび体力 +2', max: 3 },
  { id: 'speed', name: '路地の風', text: '足の速さ +12%', max: 3 },
  { id: 'upper', name: '昇り拳', text: '連続技の5発目に打ち上げが出る', max: 1 },
  { id: 'wave', name: '地鳴り', text: '連続技のしめに、周りへ衝撃が走る', max: 2 },
  { id: 'rage', name: '短気', text: '怒りが40%早くたまる', max: 3 },
  { id: 'elbow', name: '返しの肘', text: '殴られたとき30%で殴り返す', max: 2 },
  { id: 'fly', name: '突き抜け', text: '飛び蹴りが遠くまで届き、強さ +40%', max: 2 },
  { id: 'guts', name: '土壇場', text: '一度だけ、倒れても体力半分で立つ', max: 1 },
];
export const THEMES = [
  { id: 'yoko', name: '飲み屋横丁', sky: ['#2a1c5c', '#a03a72'], wall: '#33234f', wall2: '#412b5f', ground: '#57426f', ground2: '#4a3762', neon: ['#ff3d6e', '#ffd23b', '#25d8e8'] },
  { id: 'shut', name: 'シャッター街', sky: ['#14325c', '#4f7f9c'], wall: '#23405a', wall2: '#2f5068', ground: '#4c6274', ground2: '#425667', neon: ['#ffd23b', '#ff7a4d', '#8af0c8'] },
  { id: 'gado', name: '高架下', sky: ['#2b2147', '#8a5070'], wall: '#4a4157', wall2: '#585066', ground: '#6a6076', ground2: '#5c5369', neon: ['#ff5fa8', '#7af06a', '#ffd23b'] },
  { id: 'koji', name: '工事現場', sky: ['#4a2350', '#e07a4a'], wall: '#5a3a3c', wall2: '#6c4844', ground: '#856055', ground2: '#75544b', neon: ['#ffd23b', '#ff5a3b', '#fff2c4'] },
  { id: 'ura', name: '駅裏', sky: ['#123c48', '#58a08a'], wall: '#21484c', wall2: '#2c585a', ground: '#4b716c', ground2: '#41645f', neon: ['#ff4f5f', '#4fe0ff', '#f7ff8a'] },
];
export const SHOPS = ['酒処 ぼう', '串カツ 一本', 'スナック線', '麺 細太', '質屋 丸', '金物 ネジ山', 'カラオケ喉', 'めし', '立ち呑み', '喫茶 点', '古本 角', '銭湯 湯気', 'ゲーム 連打', '鍵と靴', '中華 蓮華'];
