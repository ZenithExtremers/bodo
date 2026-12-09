// 難しさを見るための自動プレイ。?debug を付けて開いたページの中で使う（遊ぶ人が読み込むファイルではない）
// skill: 0〜1。敵の予告をよける割合
window.runBot = (opt, sk = .5, maxMin = 30) => {
  const { G, update, start, D } = BODO, log = { bosses: {}, err: null }; const all = [...D.BOSS_LIST]; if (opt.only) D.BOSS_LIST.splice(0, 9, opt.only); start(opt); D.BOSS_LIST.splice(0, 9, ...all);
  const R = G.on, keep = { ...R }; let over = false; R.over = () => over = true; R.skill = () => { for (const p of G.players) { const s = D.SKILLS.filter(s => (p.skills[s.id] || 0) < s.max), k = s[Math.random() * s.length | 0]; p.skills[k.id] = (p.skills[k.id] || 0) + 1; if (k.id === 'hp') { p.max += 30; p.hp += 30; } } G.phase = 'play'; };
  const brain = G.players.map(() => ({ t: 0, dodge: 0 })); let n = 0, lastFar = 0, still = 0;
  while (!over && n < maxMin * 3600 && !(opt.only && G.bosses > (opt.save?.bosses || 0))) {
    n++; G.players.forEach((p, i) => {
      const b = brain[i], I = p.inp; if (p.hp <= 0) { I.x = I.y = 0; I.a = I.g = false; return; } if (--b.t > 0) return; b.t = 5; I.a = I.g = false;
      const mate = G.players.find(q => q !== p && q.state === 'out'); if (mate) { const dx = mate.x - p.x, dy = mate.y - p.y; if (Math.hypot(dx, dy) < 36) { I.x = I.y = 0; I.g = true; } else { I.x = Math.sign(dx); I.y = Math.sign(dy) * .6; } return; }
      const th = G.foes.find(f => (f.state === 'wind' && Math.abs(f.x - p.x) < 130 && Math.abs(f.y - p.y) < 30) || (f.state === 'mount' && f.aim > .55 && Math.abs(f.y - p.y) < 34)); if (th && th !== b.seen) { b.seen = th; if (Math.random() < sk) b.dodge = 5; } if (!th) b.seen = null;
      if (b.dodge > 0 && th) { b.dodge--; I.x = th.atk === 'stomp' ? Math.sign(p.x - th.x) : 0; I.y = p.y > 44 ? -1 : 1; return; }
      if (p.rage >= 100 && G.foes.filter(f => Math.abs(f.x - p.x) < 90).length > 1) { I.a = I.g = true; return; }
      const f = G.foes.filter(f => f.hp > 0 && f.state !== 'down' && f.state !== 'ride' && f.state !== 'mount').sort((a, c) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(c.x - p.x, c.y - p.y))[0]; if (p.state === 'hold') { I.a = Math.random() < .5; I.g = !I.a && Math.random() < .4; if (I.g) { const k = Math.random() * 5 | 0; I.x = [0, 1, -1, 0, 0][k]; I.y = [0, 0, 0, -1, 1][k]; } return; }
      const ly = G.foes.find(f => f.boss && f.state === 'down' && !f.ko && !f.gripped); if (ly && !p.item) { const dx = ly.x - p.x, dy = ly.y - p.y; I.x = Math.abs(dx) > 24 ? Math.sign(dx) : 0; I.y = Math.abs(dy) > 8 ? Math.sign(dy) : 0; if (Math.hypot(dx, dy * 1.6) < 46) I.g = true; return; }
      const w = !p.item && G.items.find(w => Math.abs(w.x - p.x) < 130 && w.x > G.cam + 20 && w.x < G.cam + G.W - 20 && (w.food ? p.hp < p.max * .7 : G.foes.length)); if (w && (!f || Math.abs(f.x - p.x) > 70)) { const dx = w.x - p.x, dy = w.y - p.y; I.x = Math.abs(dx) > 8 ? Math.sign(dx) : 0; I.y = Math.abs(dy) > 8 ? Math.sign(dy) : 0; if (!w.food && Math.hypot(dx, dy) < 30) { I.g = true; I.x = I.y = 0; } return; }
      if (f) { const dx = f.x - p.x, dy = f.y - p.y; I.x = Math.abs(dx) > 40 ? Math.sign(dx) : Math.sign(dx) * .2; I.y = Math.abs(dy) > 8 ? Math.sign(dy) : 0; if (Math.abs(dx) < 54 && Math.abs(dy) < 16) { b.up = !b.up; I.a = b.up; if (Math.random() < .06) { I.g = true; I.a = false; } } else if (p.item && Math.abs(dy) < 14 && Math.random() < .1) I.g = true; b.t = 6; } else { I.x = 1; I.y = p.y > 60 ? -.5 : p.y < 20 ? .5 : 0; }
    });
    try { update(1 / 60); if (n % 4999 === 0) BODO.draw(); } catch (e) { log.err = e.stack; break; }
    if (G.far > lastFar + 5 || G.kos !== log.k) { lastFar = G.far; log.k = G.kos; still = 0; } else if (++still > 3600 * 3) { log.stuck = { st: G.foes.map(f => [f.id, f.state, f.hp | 0, f.x - G.cam | 0]), p: G.players.map(p => [p.state, p.x - G.cam | 0]), lock: !!G.lock }; break; }
    for (const p of G.players) if (!isFinite(p.x + p.y + p.z + p.hp)) { log.err = 'NaN'; return log; }
  }
  Object.assign(R, keep); return { far: Math.floor((G.far - 120) / 10), block: Math.ceil(G.far / 1150), bosses: G.bosses, kos: G.kos, combo: G.maxCombo, min: +(n / 3600).toFixed(1), err: log.err, stuck: log.stuck, boss: G.foes.find(f => f.boss)?.id };
};
