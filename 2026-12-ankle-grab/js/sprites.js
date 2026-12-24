// 그림. 전부 코드로 그린 색종이 스티커. 만질 수 있는 것(사람·물건)만 흰 테두리를 두른다.
(function (G) {
  'use strict';
  const K = 4; // 스프라이트 해상도 배율
  const INK = '#2a1830';
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  // 원점은 (ox, oy). draw(ctx)로 그린 것에 흰 테두리를 두른 스티커를 만든다.
  function sticker(w, h, ox, oy, draw, line) {
    line = line === undefined ? 2.4 : line; const a = mk(w * K, h * K), c = a.getContext('2d'); c.scale(K, K); c.translate(ox, oy); c.lineCap = c.lineJoin = 'round'; draw(c);
    const o = mk(w * K, h * K), d = o.getContext('2d');
    if (line) {
      const m = mk(w * K, h * K), n = m.getContext('2d'); n.drawImage(a, 0, 0); n.globalCompositeOperation = 'source-in'; n.fillStyle = '#fff'; n.fillRect(0, 0, m.width, m.height);
      for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2; d.drawImage(m, Math.cos(t) * line * K, Math.sin(t) * line * K); }
    }
    d.drawImage(a, 0, 0); return { c: o, w, h, ox, oy };
  }
  function put(ctx, s, x, y, sx, sy, rot) {
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (sx !== undefined) ctx.scale(sx, sy === undefined ? sx : sy);
    ctx.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); ctx.restore();
  }
  const E = (c, x, y, rx, ry, f, r) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry === undefined ? rx : ry, r || 0, 0, 7); c.fill(); };
  const P = (c, f, pts) => { c.fillStyle = f; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
  const R = (c, f, x, y, w, h, r) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r || 0); c.fill(); };
  const S = (c, f, w, pts) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); };

  // ── 캐릭터 ── 원점: 발바닥 가운데, 오른쪽을 봄
  const BODY = {
    base: { col: '#ffc62b', dk: '#e39a0c', w: 30, band: -24, eye: [3, -18, 6.2],
      f(c) { S(c, '#e39a0c', 4, [[-3, -30], [-7, -38]]); S(c, '#e39a0c', 4, [[1, -30], [2, -39]]); c.fillStyle = this.col; c.beginPath(); c.moveTo(-15, -14); c.bezierCurveTo(-16, -34, 16, -34, 15, -14); c.bezierCurveTo(16, 0, -16, 0, -15, -14); c.fill(); E(c, -1, -6, 9, 4.5, '#ffe28a'); } },
    jangsa: { col: '#c9743a', dk: '#8d4719', w: 40, band: -30, eye: [4, -23, 5],
      f(c) { E(c, 0, -38, 5, 5.5, '#3a2018'); R(c, '#3a2018', -9, -37, 18, 7, 4); c.fillStyle = this.col; c.beginPath(); c.moveTo(-20, -14); c.bezierCurveTo(-20, -40, 20, -40, 20, -14); c.bezierCurveTo(20, 1, -20, 1, -20, -14); c.fill(); E(c, 2, -10, 12, 8, '#e59a5c'); } , belt: -8, brow: 1 },
    rabbit: { col: '#ff9dbd', dk: '#e2668f', w: 28, band: -23, eye: [4, -17, 5.6],
      f(c) { for (const [x, r] of [[-6, -0.18], [4, 0.1]]) { E(c, x, -37, 5, 13, this.col, r); E(c, x, -36, 2.2, 9, '#ffd6e3', r); } c.fillStyle = this.col; c.beginPath(); c.moveTo(-14, -13); c.bezierCurveTo(-15, -32, 15, -32, 14, -13); c.bezierCurveTo(14, 0, -14, 0, -14, -13); c.fill(); E(c, -15, -7, 5, 5, '#fff0f5'); E(c, 2, -6, 7, 4, '#ffd6e3'); }, teeth: 1 },
    ghost: { col: '#b9a6ff', dk: '#7f69d6', w: 30, band: -26, eye: [3, -19, 6], nofeet: 1,
      f(c) { c.fillStyle = this.col; c.beginPath(); c.moveTo(-15, 1); c.lineTo(-15, -18); c.bezierCurveTo(-15, -40, 15, -40, 15, -18); c.lineTo(15, 1); c.quadraticCurveTo(11, -7, 7.5, 0); c.quadraticCurveTo(3.7, 6, 0, 0); c.quadraticCurveTo(-3.7, -7, -7.5, 0); c.quadraticCurveTo(-11, 6, -15, 1); c.fill(); E(c, -8, -29, 3.4, 5, '#ddd3ff', 0.5); } },
    magnet: { col: '#6b46c9', dk: '#452a91', w: 32, band: -17, eye: [3, -11, 5.4],
      f(c) { c.lineCap = 'butt'; c.strokeStyle = this.col; c.lineWidth = 12; c.beginPath(); c.moveTo(-10, -26); c.lineTo(-10, -14); c.moveTo(10, -26); c.lineTo(10, -14); c.stroke(); c.lineCap = 'round'; R(c, '#dfe5ee', -16, -37, 12, 12, 2); R(c, '#dfe5ee', 4, -37, 12, 12, 2); c.fillStyle = this.col; c.beginPath(); c.moveTo(-16, -20); c.lineTo(-4, -20); c.quadraticCurveTo(0, -15, 4, -20); c.lineTo(16, -20); c.bezierCurveTo(17, 6, -17, 6, -16, -20); c.fill(); } },
    lizard: { col: '#43bf67', dk: '#1f8541', w: 30, band: -23, eye: [6, -21, 6.6], tail: 1,
      f(c) { c.fillStyle = this.col; c.beginPath(); c.moveTo(-8, -10); c.quadraticCurveTo(-20, -2, -26, -12); c.quadraticCurveTo(-24, 4, -6, -1); c.fill(); P(c, '#ffcf3d', [[-13, -20], [-19, -25], [-12, -26]]); P(c, '#ffcf3d', [[-11, -26], [-14, -34], [-5, -30]]); c.fillStyle = this.col; c.beginPath(); c.moveTo(-13, -12); c.bezierCurveTo(-15, -33, 8, -33, 14, -24); c.bezierCurveTo(22, -20, 20, -10, 12, -9); c.bezierCurveTo(12, 1, -13, 1, -13, -12); c.fill(); E(c, 2, -5, 7, 4, '#b8ecb0'); E(c, -7, -14, 2.4, 2.4, '#1f8541'); E(c, -3, -9, 1.8, 1.8, '#1f8541'); } },
    bomber: { col: '#40384f', dk: '#1f1a2b', w: 32, band: -23, eye: [4, -16, 6], angry: 1,
      f(c) { S(c, '#d9b88a', 3.4, [[2, -30], [5, -36], [11, -38]]); R(c, '#6d6480', -4, -34, 11, 6, 2); E(c, 0, -15, 16, 15.5, this.col); E(c, -8, -21, 3.2, 4.6, '#7a6f92', 0.6); } }
  };
  function face(c, b, ex) {
    const [x, y, r] = b.eye, gap = r * 1.05;
    for (const s of [-1, 1]) {
      const X = x + s * gap;
      if (ex === 'held') { S(c, INK, 2.2, s < 0 ? [[X - 3, y - 3], [X + 2.5, y], [X - 3, y + 3]] : [[X + 3, y - 3], [X - 2.5, y], [X + 3, y + 3]]); continue; }
      if (ex === 'dead') { S(c, INK, 2.2, [[X - 3, y - 3], [X + 3, y + 3]]); S(c, INK, 2.2, [[X + 3, y - 3], [X - 3, y + 3]]); continue; }
      if (ex === 'win') { c.strokeStyle = b.angry ? '#fff' : INK; c.lineWidth = 2.4; c.beginPath(); c.arc(X, y + 2, 3.4, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); continue; }
      E(c, X, y, r * 0.86, r, '#fff'); E(c, X + r * 0.28, y + (ex === 'grin' ? 0.6 : 0.3), r * 0.46, r * 0.6, INK); E(c, X + r * 0.42, y - r * 0.25, r * 0.16, r * 0.16, '#fff');
      if (b.brow || b.angry || ex === 'grin') S(c, b.angry ? '#ff9a3d' : INK, 2.2, s < 0 ? [[X - r * 0.8, y - r * 1.25], [X + r * 0.7, y - r * 0.75]] : [[X - r * 0.6, y - r * 0.75], [X + r * 0.8, y - r * 1.25]]);
    }
    const my = y + r * 1.35;
    if (ex === 'held' || ex === 'dead') E(c, x, my + 1.4, 3.4, 3, '#7c1330');
    else if (ex === 'win' || ex === 'grin') { c.fillStyle = '#7c1330'; c.beginPath(); c.arc(x, my - 1, 4.4, 0, Math.PI); c.fill(); }
    else { c.strokeStyle = b.angry ? '#fff' : INK; c.lineWidth = 1.7; c.beginPath(); c.arc(x, my - 2, 2.6, 0.3, Math.PI - 0.3); c.stroke(); }
    if (b.teeth) R(c, '#fff', x - 2, my - 0.4, 4, 3.6, 0.8);
    E(c, x - gap * 2.1, y + r * 0.9, 2.6, 1.7, 'rgba(255,80,90,.45)'); E(c, x + gap * 2.05, y + r * 0.9, 2.2, 1.7, 'rgba(255,80,90,.45)');
  }
  const cache = {};
  function charSprite(id, team, ex) {
    const k = id + team + ex; if (cache[k]) return cache[k]; const b = BODY[id], T = G.TEAM[team];
    return cache[k] = sticker(68, 66, 34, 56, c => {
      b.f(c); c.save(); c.globalCompositeOperation = 'source-atop'; R(c, T.col, -34, b.band - 4, 68, 6.5); R(c, 'rgba(255,255,255,.35)', -34, b.band - 4, 68, 1.6);
      if (b.belt) { R(c, T.col, -34, b.belt - 3, 68, 7); R(c, '#fff', -34, b.belt + 0.2, 68, 1); } c.restore(); face(c, b, ex);
    });
  }
  const foot = {}; const footSprite = id => foot[id] || (foot[id] = sticker(20, 14, 10, 8, c => E(c, 0.5, 0, 5.4, 3.6, BODY[id].dk), 1.8));

  // 화면에 캐릭터 하나 그리기. v: {x,y(발바닥),face,sx,sy,rot,ex,run,air,arms,alpha,flip,t}
  G.drawChar = function (ctx, ci, team, v) {
    const id = G.CHARS[ci].id, b = BODY[id], T = G.TEAM[team], t = v.t || 0;
    ctx.save(); ctx.translate(v.x, v.y); if (v.alpha !== undefined) ctx.globalAlpha *= v.alpha; if (v.flip) ctx.scale(1, -1);
    if (v.rot) { ctx.translate(0, -15); ctx.rotate(v.rot); ctx.translate(0, 15); } ctx.scale((v.face || 1) * (v.scale || 1), v.scale || 1);
    const bob = v.run ? Math.abs(Math.sin(v.run)) * 2.2 : Math.sin(t * 3) * 0.5;
    // 머리띠 꼬리
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const k of [0, 1]) { const y0 = b.band - bob, w = Math.sin(t * 9 + k * 1.4) * 3, bx = -b.w / 2 + 2, by = y0 + k * 3, L = 13 + k * 2; for (const [col, lw] of [['#fff', 7], [T.col, 3.4]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(bx, y0); ctx.quadraticCurveTo(bx - L * 0.5, by - 3 + w * 0.5, bx - L, by + (v.air ? -5 : 2) + w); ctx.stroke(); } }
    if (!b.nofeet) { const f = footSprite(id), a = v.run || 0, q = v.air; put(ctx, f, -6 + (q ? -2 : Math.cos(a) * 6 * (v.run ? 1 : 0)), -2 - (v.run && !q ? Math.max(0, Math.sin(a)) * 5 : q ? -1 : 0)); put(ctx, f, 6 + (q ? 2 : -Math.cos(a) * 6 * (v.run ? 1 : 0)), -2 - (v.run && !q ? Math.max(0, -Math.sin(a)) * 5 : q ? -3 : 0)); }
    ctx.save(); ctx.scale(v.sx || 1, v.sy || 1); put(ctx, charSprite(id, team, v.ex || 'n'), 0, -bob - (b.nofeet ? 2 + Math.sin(t * 4) * 1.5 : 0)); ctx.restore();
    if (v.arms) for (const s of [-1, 1]) for (const [col, lw] of [['#fff', 8.6], [b.col, 5]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); if (v.arms === 'up') { ctx.moveTo(s * b.w * 0.42, -14); ctx.lineTo(s * b.w * 0.5, -30); } else { ctx.moveTo(6, -11 + s * 2); ctx.lineTo(20, -13 + s * 3); } ctx.stroke(); }
    ctx.restore();
  };
  G.charThumb = (ci, team, ex) => charSprite(G.CHARS[ci].id, team, ex || 'n');

  // ── 물건 ──
  const lazy = (o, k, f) => Object.defineProperty(o, k, { get() { const v = f(); Object.defineProperty(o, k, { value: v }); return v; }, configurable: true });
  const A = G.ART = {};
  lazy(A, 'bomb', () => sticker(40, 44, 20, 28, c => { S(c, '#d9b88a', 3, [[3, -10], [6, -16], [11, -17]]); R(c, '#777', -3, -13, 8, 5, 1.5); E(c, 0, 0, 11, 11, '#2c2638'); E(c, -4, -4, 2.6, 3.6, '#756a8c', 0.7); }));
  lazy(A, 'box', () => sticker(44, 44, 22, 22, c => { R(c, '#ff5fa2', -13, -13, 26, 26, 5); R(c, '#ffd23f', -4, -13, 8, 26); R(c, '#ffd23f', -13, -4, 26, 8); E(c, 0, 0, 8.5, 8.5, '#fff'); c.fillStyle = '#d92c78'; c.font = '900 14px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 1); E(c, -5, -15, 5, 3, '#ffd23f', 0.5); E(c, 5, -15, 5, 3, '#ffd23f', -0.5); }));
  lazy(A, 'fake', () => sticker(44, 44, 22, 22, c => { R(c, '#ff5fa2', -13, -13, 26, 26, 5); R(c, '#ffd23f', -4, -13, 8, 26); R(c, '#ffd23f', -13, -4, 26, 8); E(c, 0, 0, 8.5, 8.5, '#fff'); c.save(); c.rotate(Math.PI); c.fillStyle = '#d92c78'; c.font = '900 14px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 1); c.restore(); E(c, -5, -15, 5, 3, '#ffd23f', 0.5); E(c, 5, -15, 5, 3, '#ffd23f', -0.5); }));
  lazy(A, 'mon', () => sticker(48, 44, 24, 34, c => { for (const s of [-1, 1]) { P(c, '#ffe9c9', [[s * 8, -20], [s * 14, -29], [s * 13, -15]]); E(c, s * 6, -1.5, 5, 3, '#8c1d4e'); } c.fillStyle = '#d13a7a'; c.beginPath(); c.moveTo(-14, -3); c.bezierCurveTo(-18, -28, 18, -28, 14, -3); c.closePath(); c.fill(); for (const s of [-1, 1]) { E(c, 2 + s * 5, -14, 4.2, 4.8, '#fff'); E(c, 3.4 + s * 5, -13.4, 2.1, 2.7, INK); } S(c, INK, 2, [[-6, -21], [-1, -18]]); S(c, INK, 2, [[11, -21], [6, -18]]); R(c, '#5c1233', -6, -8, 16, 5, 2); for (const x of [-4, 1, 6]) P(c, '#fff', [[x - 1.6, -8], [x + 1.6, -8], [x, -4.6]]); }));
  lazy(A, 'rock', () => sticker(64, 64, 32, 32, c => { P(c, '#8a7f8f', [[-22, -8], [-12, -22], [8, -24], [22, -11], [24, 8], [11, 23], [-10, 22], [-24, 9]]); P(c, '#a89db0', [[-22, -8], [-12, -22], [8, -24], [4, -8], [-10, 0]]); P(c, '#6b6072', [[24, 8], [11, 23], [-10, 22], [2, 10]]); S(c, INK, 2.4, [[-9, -5], [-2, -2]]); S(c, INK, 2.4, [[12, -5], [5, -2]]); E(c, -5, 2, 2.4, 3, INK); E(c, 8, 2, 2.4, 3, INK); S(c, INK, 2.4, [[-4, 11], [1, 8], [6, 11]]); }));
  lazy(A, 'cannon', () => sticker(80, 70, 38, 52, c => { c.save(); c.translate(0, -18); c.rotate(-0.72); R(c, '#2f6fb3', -17, -14, 40, 28, 10); R(c, '#ffd23f', 17, -16, 8, 32, 3); R(c, '#1f4d80', -6, -14, 5, 28); E(c, 25, 0, 3, 11, '#12263d'); c.restore(); E(c, -2, -6, 11, 11, '#7a3b2e'); E(c, -2, -6, 6, 6, '#c98a55'); E(c, -2, -6, 2, 2, '#4a2018'); }));
  lazy(A, 'lever', () => sticker(44, 48, 22, 40, c => { S(c, '#f0f2f7', 4.5, [[0, -6], [-9, -26]]); E(c, -9.5, -28, 5.4, 5.4, '#ffcf26'); R(c, '#55496b', -13, -9, 26, 9, 3); R(c, '#7c6e98', -13, -9, 26, 3, 2); }));
  lazy(A, 'station', () => sticker(56, 76, 28, 66, c => { S(c, '#6d6480', 3, [[7, -42], [13, -55]]); E(c, 14, -57, 3.4, 3.4, '#ffcf26'); R(c, '#55496b', -4, -12, 8, 12); R(c, '#3b3350', -12, -3, 24, 4, 2); R(c, '#ffcf26', -16, -44, 32, 33, 6); R(c, '#e0a800', -16, -15, 32, 4, 2); E(c, 0, -28, 11, 11, '#a81f18'); E(c, 0, -30, 11, 10.5, '#f0412f'); E(c, -3, -34, 4, 2.4, '#ff9a86'); }));
  for (const [k, c1, c2, s1] of [['on', '#ff8a1c', '#c25a00', 'ON'], ['off', '#7a45f0', '#4a1fb0', 'OFF']]) lazy(A, 'sw_' + k, () => sticker(56, 56, 28, 28, c => { R(c, c2, -16, -16, 32, 32, 6); R(c, c1, -16, -16, 32, 27, 6); R(c, 'rgba(255,255,255,.35)', -12, -13.5, 24, 3, 1.5); c.font = `${s1 === 'ON' ? 17 : 14}px 'Bagel Fat One','Jua',sans-serif`; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(s1, 0, 5); }));
  lazy(A, 'gsw', () => sticker(48, 52, 24, 42, c => { R(c, '#4b2f7f', -12, -5, 24, 5, 2); R(c, '#7f56d9', -12, -33, 24, 29, 7); P(c, '#fff', [[0, -31], [7, -22], [-7, -22]]); P(c, '#ffd447', [[0, -6], [7, -15], [-7, -15]]); }));
  lazy(A, 'spring', () => sticker(48, 34, 24, 26, c => { S(c, '#8f98ab', 3.4, [[-9, -1], [9, -5], [-9, -9], [9, -13]]); R(c, '#ff4f6d', -14, -18, 28, 6, 3); }));
  // 아이템 아이콘 (원점 가운데, 약 30px)
  const icon = f => sticker(48, 48, 24, 24, f);
  const I = A.item = {};
  lazy(I, 'hook', () => icon(c => { S(c, '#c79a5b', 4, [[-14, 12], [-2, 0]]); c.strokeStyle = '#8b97ad'; c.lineWidth = 5; c.beginPath(); c.arc(5, -4, 9, 2.4, 5.6 + 1.2); c.stroke(); P(c, '#8b97ad', [[12, 4], [16, -8], [6, -2]]); }));
  lazy(I, 'swap', () => icon(c => { for (const s of [1, -1]) { const q = s > 0 ? '#e5392b' : '#1f5be0'; c.save(); c.scale(s, s); S(c, q, 5.5, [[-11, -7], [4, -7]]); P(c, q, [[4, -15], [15, -7], [4, 1]]); c.restore(); } }));
  lazy(I, 'ice', () => icon(c => { R(c, '#5b7aa6', -4, 0, 8, 13, 2); R(c, '#8fdcff', -13, -9, 24, 11, 4); R(c, '#3aa6e8', 9, -7, 7, 7, 2); R(c, '#e8faff', -10, -7, 12, 3, 1.5); P(c, '#e8faff', [[-8, -9], [-5, -16], [-2, -9]]); P(c, '#c4efff', [[-2, -9], [2, -14], [5, -9]]); }));
  lazy(I, 'giant', () => icon(c => { E(c, 0, 4, 12, 9, '#f0412f'); R(c, '#ffe9c9', -5, 6, 10, 9, 3); c.fillStyle = '#f0412f'; c.beginPath(); c.arc(0, 2, 14, Math.PI, 0); c.fill(); E(c, -5, -4, 3.4, 3.4, '#fff'); E(c, 6, -2, 2.8, 2.8, '#fff'); E(c, 0, -10, 2, 1.6, '#fff'); }));
  lazy(I, 'shield', () => icon(c => { c.fillStyle = '#1fa88c'; c.beginPath(); c.moveTo(0, -15); c.lineTo(13, -10); c.quadraticCurveTo(13, 8, 0, 15); c.quadraticCurveTo(-13, 8, -13, -10); c.fill(); c.fillStyle = '#7ee3c6'; c.beginPath(); c.moveTo(0, -10); c.lineTo(8, -7); c.quadraticCurveTo(8, 5, 0, 10); c.fill(); }));
  lazy(I, 'fake', () => icon(c => { R(c, '#ff5fa2', -11, -6, 22, 18, 4); R(c, '#ffd23f', -3, -6, 6, 18); P(c, '#d92c78', [[-14, -10], [12, -16], [14, -9], [-12, -4]]); E(c, 0, 4, 5, 5, '#2c2638'); S(c, '#ff9a3d', 2.4, [[3, 0], [7, -4]]); }));
  lazy(I, 'rev', () => icon(c => { c.strokeStyle = '#8a3ffc'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 10, 0.5, 5.2); c.stroke(); P(c, '#8a3ffc', [[1, -17], [14, -9], [2, -2]]); E(c, -3, 1, 2, 2.6, INK); E(c, 4, 1, 2, 2.6, INK); }));
  const SK = A.skill = {};
  lazy(SK, 'dash', () => icon(c => { P(c, '#ff9a1f', [[-14, -8], [0, -8], [0, -14], [15, 0], [0, 14], [0, 8], [-14, 8]]); }));
  lazy(SK, 'phase', () => icon(c => { c.globalAlpha = 0.9; E(c, 0, -3, 11, 11, '#b9a6ff'); R(c, '#b9a6ff', -11, -3, 22, 15, 3); E(c, -4, -4, 2.4, 3.2, INK); E(c, 5, -4, 2.4, 3.2, INK); }));
  lazy(SK, 'pull', () => icon(c => { c.strokeStyle = '#6b46c9'; c.lineWidth = 9; c.beginPath(); c.arc(0, 2, 9, 0, Math.PI); c.stroke(); R(c, '#6b46c9', -13.5, -6, 9, 9); R(c, '#6b46c9', 4.5, -6, 9, 9); R(c, '#aeb8c9', -13.5, -13, 9, 7); R(c, '#aeb8c9', 4.5, -13, 9, 7); }));
  G.gfx = { put, sticker, E, P, R, S, INK, mk };
})(globalThis.Game = globalThis.Game || {});
