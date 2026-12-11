// 音は全部その場で合成する
let ac, out, musicG, nb, on = true, timer, step = 0, next = 0, mode = null;
try { on = localStorage.getItem('bodo-mute') !== '1'; } catch { }
export const soundOn = () => on;
export function toggleSound() { on = !on; try { localStorage.setItem('bodo-mute', on ? '0' : '1'); } catch { } if (out) out.gain.value = on ? .8 : 0; return on; }
export function unlock() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); const cp = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = on ? .8 : 0; out.connect(cp).connect(ac.destination);
    musicG = ac.createGain(); musicG.gain.value = .34; musicG.connect(out); nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = Math.random() * 2 - 1;
    timer = setInterval(sched, 60);
  }
  if (ac.state !== 'running') ac.resume().catch(() => { });
}
export const suspend = () => ac && ac.suspend().catch(() => { });
function tone(f, f2, t, d, type, v, to = out) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(to); o.start(t); o.stop(t + d + .02); }
function noise(t, d, v, f, type = 'lowpass', to = out) { const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = nb; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q).connect(g).connect(to); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
export function sfx(k) {
  if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime, r = .92 + Math.random() * .16;
  ({
    swish: () => noise(t, .09, .14, 2400, 'bandpass'),
    hit: () => { noise(t, .08, .6, 1500); tone(190 * r, 60, t, .1, 'triangle', .6); },
    big: () => { noise(t, .22, .8, 1100); tone(150 * r, 34, t, .26, 'sine', 1); tone(420, 90, t, .07, 'square', .15); },
    metal: () => { noise(t, .12, .5, 2500); [523, 811, 1370].forEach((f, i) => tone(f * r, f * r * .98, t, .25 - i * .05, 'square', .09)); tone(130, 40, t, .16, 'sine', .7); },
    crash: () => { noise(t, .5, .9, 1600); noise(t, .3, .4, 5000, 'highpass'); tone(90, 28, t, .4, 'sine', 1); },
    glass: () => { noise(t, .22, .4, 5200, 'highpass'); [2100, 2900, 3700].forEach(f => tone(f * r, f * .9, t, .16, 'triangle', .09)); },
    block: () => { tone(760 * r, 700, t, .12, 'square', .13); noise(t, .06, .3, 3000); },
    hurt: () => { noise(t, .1, .5, 900); tone(240, 80, t, .15, 'sawtooth', .22); },
    down: () => { noise(t, .18, .6, 420); tone(80, 36, t, .18, 'sine', .7); },
    grab: () => tone(260, 380, t, .07, 'square', .12), pick: () => { tone(420, 640, t, .08, 'square', .12); },
    warn: () => tone(880, 880, t, .07, 'square', .07),
    heal: () => [523, 659, 784].forEach((f, i) => tone(f, f, t + i * .07, .16, 'triangle', .28)),
    rage: () => { tone(90, 420, t, .4, 'sawtooth', .3); noise(t, .5, .5, 1400); },
    go: () => [659, 880].forEach((f, i) => tone(f, f, t + i * .1, .14, 'square', .13)),
    boss: () => { tone(110, 55, t, .9, 'sawtooth', .35); tone(116, 58, t, .9, 'sawtooth', .35); noise(t, .6, .5, 500); },
    clear: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, t + i * .09, .3, 'square', .13)),
    over: () => [392, 349, 311, 196].forEach((f, i) => tone(f, f * .98, t + i * .2, .4, 'triangle', .34)),
    engine: () => { tone(70, 170, t, .7, 'sawtooth', .34); noise(t, .6, .25, 700); }, ui: () => tone(700, 900, t, .05, 'square', .09),
  })[k]?.();
}
// 走るベースと手拍子。ボスでは速く、高い刻みが増える
const hz = n => 440 * 2 ** ((n - 69) / 12);
const BASS = [[40, 0, 52, 40, 0, 43, 45, 46], [40, 0, 52, 40, 0, 47, 45, 43], [45, 0, 57, 45, 0, 48, 50, 51], [47, 0, 59, 47, 50, 47, 45, 43]];
const LEAD = [[64, 0, 0, 67, 0, 69, 0, 0], [70, 69, 67, 0, 64, 0, 0, 0], [69, 0, 0, 72, 0, 74, 0, 0], [71, 0, 74, 0, 76, 0, 75, 0]];
export function music(m) { if (m === mode) return; mode = m; step = 0; if (ac) next = ac.currentTime + .05; }
function sched() {
  if (!ac || ac.state !== 'running' || !mode) return; if (next < ac.currentTime) next = ac.currentTime + .05;
  const e = 60 / (mode === 'boss' ? 168 : mode === 'title' ? 104 : 140) / 2;
  while (next < ac.currentTime + .2) {
    const i = step % 8, bar = (step >> 3) % 4, ph = (step >> 5) % 4, t = next, up = mode === 'boss' ? 1 : 0, b = BASS[bar][i];
    if (b) { tone(hz(b + up), hz(b + up), t, e * 1.1, 'sawtooth', .34, musicG); tone(hz(b - 12 + up), hz(b - 12 + up), t, e, 'sine', .5, musicG); }
    if (i % 4 === 0 || (up && i % 2 === 0)) tone(130, 40, t, .13, 'sine', .9, musicG);
    if (i % 4 === 2) noise(t, .12, .5, 1900, 'bandpass', musicG); if (mode !== 'title') noise(t, .03, up || i % 2 ? .22 : .12, 7000, 'highpass', musicG);
    if (mode !== 'title' && (ph === 1 || ph === 3 || up)) { const l = LEAD[bar][i]; if (l) tone(hz(l + up), hz(l + up), t, e * 1.6, 'square', .13, musicG); }
    if (i === 3 || i === 6) for (const n of [55, 58, 62]) tone(hz(n + (bar > 1 ? 5 : 0) + up), hz(n + (bar > 1 ? 5 : 0) + up), t, .09, 'sawtooth', .07, musicG);
    next += e; step++;
  }
}
// さわらなくても鳴らす：開いたらすぐ音を用意する（ホーム画面に追加したAndroidなど、許される端末ではそのまま鳴る）。
// 鳴らせない端末では、画面のどこを最初にさわっても鳴りはじめる（スマホは「指を離したとき」しか音を許さないので pointerup・touchend も見る）
{ const EV = ['pointerdown', 'pointerup', 'touchend', 'mousedown', 'keydown', 'click'], go = () => { if (document.hidden) return; try { unlock(); } catch { } if (ac && ac.state === 'running') EV.forEach(e => removeEventListener(e, go, true)); }; EV.forEach(e => addEventListener(e, go, { capture: true, passive: true })); go(); }
