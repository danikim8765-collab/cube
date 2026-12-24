// 화면: 카메라(가까우면 한 화면, 멀어지면 분할), 맵, 효과, 게임 중 표시
(function (G) {
  'use strict';
  const T = 32, { SOLID, ONEWAY, SPU, SPD, LAVA, ONB } = G.TILE, { put, E, P, R, S, INK, mk } = G.gfx, A = G.ART;
  const VH = 640; // 세로로 보이는 월드 크기
  const FONT = "'Bagel Fat One','Jua',sans-serif", BODY = "'Gowun Dodum','Malgun Gothic','Apple SD Gothic Neo',sans-serif";
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const hash = (a, b) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

  const THEMES = {
    tower: { sky: '#ffcf3f', far: '#ffbb2b', mid: '#fba420', near: '#ee8a17', g: '#2c6a55', top: '#8edb62', fleck: '#3a7f67', plank: '#e8703a', shape: 'flags' },
    hell: { sky: '#8c1b2c', far: '#74142a', mid: '#5b0f24', near: '#430a1c', g: '#260b18', top: '#ff7b2e', fleck: '#3d1526', plank: '#c9402e', shape: 'spire' },
    betray: { sky: '#ff9fbb', far: '#fb85a8', mid: '#ea6892', near: '#cf4c7a', g: '#5b2453', top: '#ffe0ea', fleck: '#733168', plank: '#ffd447', shape: 'heart' },
    lava: { sky: '#5a2f8f', far: '#4c267c', mid: '#3e1e68', near: '#311653', g: '#1f0e38', top: '#c79bff', fleck: '#33195a', plank: '#ff9a3d', shape: 'spire' },
    ice: { sky: '#6cc0ee', far: '#8bd0f5', mid: '#aadff9', near: '#c8ecfb', g: '#245a8e', top: '#ffffff', fleck: '#3270a8', plank: '#ff8a5c', shape: 'hill' },
    dark: { sky: '#2f3b5c', far: '#28324f', mid: '#212a43', near: '#1a2136', g: '#56648a', top: '#c3cfec', fleck: '#64739c', plank: '#d99a4a', shape: 'hill' },
    flip: { sky: '#17a497', far: '#1cb5a7', mid: '#128c81', near: '#0e766d', g: '#123c4c', top: '#ffd447', fleck: '#1b5265', plank: '#ff8a5c', shape: 'dots' },
    onoff: { sky: '#bfe05a', far: '#acd145', mid: '#93bd35', near: '#76a02a', g: '#2f3a4f', top: '#fff0b8', fleck: '#3f4c66', plank: '#ff5f8f', shape: 'dots' }
  };
  G.THEMES = THEMES;

  class Renderer {
    constructor(cv) {
      this.cv = cv; this.ctx = cv.getContext('2d'); this.parts = []; this.texts = []; this.shake = [0, 0]; this.split = 0; this.isSplit = false; this.time = 0;
      this.anim = [{}, {}]; this.cams = [{ x: 0, y: 0 }, { x: 0, y: 0 }]; this.chunks = new Map(); this.resize();
      const g = mk(160, 160), c = g.getContext('2d'); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.06})`; c.fillRect(Math.random() * 160, Math.random() * 160, 1 + Math.random() * 2.5, 1); } this.grain = g;
    }
    resize() {
      const w = window.innerWidth, h = window.innerHeight, asp = clamp(w / h, 1.25, 2.4), dpr = Math.min(window.devicePixelRatio || 1, 2);
      let W = w, H = Math.round(w / asp); if (H > h) { H = h; W = Math.round(h * asp); }
      this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px';
      const q = Math.min(dpr, 1600 / H); this.cv.width = Math.round(W * q); this.cv.height = Math.round(H * q);
      this.z = this.cv.height / VH; this.VW = this.cv.width / this.z; this.chunks.clear(); this.fog = null;
    }
    setWorld(w) {
      this.w = w; this.th = THEMES[w.lvl.theme]; this.chunks.clear(); this.parts = []; this.texts = []; this.shake = [0, 0]; this.isSplit = false; this.split = 0;
      this.anim = w.players.map(() => ({ sx: 1, sy: 1, run: 0, rot: 0 })); const p = w.players[0]; this.single = { x: p.x, y: p.y }; this.cams = [{ x: p.x, y: p.y }, { x: p.x, y: p.y }]; this.look = [0, 0];
    }
    // ── 카메라 ──
    limit(cx, cy, vw) {
      const l = this.w.lvl, W = l.w * T, H = l.h * T, hw = vw / 2, hh = VH / 2;
      return { x: W < vw ? W / 2 : clamp(cx, hw, W - hw), y: H < VH ? H / 2 : clamp(cy, hh, H - hh + (l.rise ? 120 : 0)) };
    }
    camera(dt, snap) {
      const w = this.w, VW = this.VW, pos = w.players.map((p, i) => { const a = this.anim[i], x = p.x + p.w / 2, y = p.y + p.h / 2; if (p.dead > 0) { return a.last || { x, y }; } return a.last = { x, y }; });
      w.players.forEach((p, i) => { this.look[i] = lerp(this.look[i], p.dead > 0 ? 0 : p.face * 46, 1 - Math.exp(-dt * 2.2)); });
      const [a, b] = pos, dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y), k = this.isSplit ? 0.86 : 1;
      this.isSplit = dx > (VW - 200) * k || dy > (VH - 210) * k;
      this.split = snap ? +this.isSplit : clamp(this.split + (this.isSplit ? dt : -dt) / 0.3, 0, 1);
      const f = snap ? 1 : 1 - Math.exp(-dt * 7), mid = this.limit((a.x + b.x) / 2, (a.y + b.y) / 2 - 20, VW);
      this.single.x = lerp(this.single.x, mid.x, f); this.single.y = lerp(this.single.y, mid.y, f);
      pos.forEach((p, i) => { const far = Math.hypot(p.x - this.cams[i].x, p.y - this.cams[i].y) > 900 || this.split === 0, t = this.limit(p.x + this.look[i], p.y - 20, VW / 2), g = far ? 1 : 1 - Math.exp(-dt * 9); this.cams[i].x = lerp(this.cams[i].x, t.x, g); this.cams[i].y = lerp(this.cams[i].y, t.y, g); });
    }
    views() {
      const VW = this.VW; if (this.split === 0) return [{ x: 0, w: VW, cx: this.single.x, cy: this.single.y, who: -1 }];
      const e = this.split * this.split * (3 - 2 * this.split);
      return [0, 1].map(i => ({ x: i * VW / 2, w: VW / 2, cx: lerp(this.single.x + (i ? 1 : -1) * VW / 4, this.cams[i].x, e), cy: lerp(this.single.y, this.cams[i].y, e), who: i }));
    }

    // ── 맵(미리 그려 두는 조각) ──
    chunk(cx, cy) {
      const k = cx + ',' + cy; let q = this.chunks.get(k); if (q) return q;
      const N = 12, z = this.z, c = mk(N * T * z, N * T * z), g = c.getContext('2d'), l = this.w.lvl, th = this.th;
      g.scale(c.width / (N * T), c.height / (N * T)); g.translate(-cx * N * T, -cy * N * T);
      const at = (x, y) => x < 0 || x >= l.w ? SOLID : y < 0 || y >= l.h ? 0 : l.grid[y * l.w + x], sol = (x, y) => at(x, y) === SOLID;
      const x0 = cx * N - 1, y0 = cy * N - 1, x1 = x0 + N + 1, y1 = y0 + N + 1, each = f => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) f(x, y, at(x, y)); };
      g.fillStyle = 'rgba(20,5,30,.22)'; each((x, y, t) => { if (t === SOLID) g.fillRect(x * T + 6, y * T + 8, T, T); else if (t === ONEWAY) g.fillRect(x * T + 4, y * T + 8, T, 9); });
      each((x, y, t) => { if (t === SPU || t === SPD) for (let i = 0; i < 2; i++) { const X = x * T + i * 16, b = t === SPU ? y * T + T : y * T, d = t === SPU ? -1 : 1; P(g, INK, [[X - 0.5, b], [X + 8, b + d * 25], [X + 16.5, b]]); P(g, '#f7f3ff', [[X + 2, b], [X + 8, b + d * 20], [X + 14, b]]); P(g, '#ff3b4e', [[X + 5.4, b + d * 9], [X + 8, b + d * 20], [X + 10.6, b + d * 9]]); } });
      g.fillStyle = th.g; each((x, y, t) => { if (t === SOLID) g.fillRect(x * T - 0.3, y * T - 0.3, T + 0.6, T + 0.6); });
      each((x, y, t) => {
        if (t === SOLID) {
          const h = hash(x, y), X = x * T, Y = y * T;
          if (h > 0.62) { g.save(); g.translate(X + 8 + h * 14, Y + 12 + hash(y, x) * 12); g.rotate(h * 9); g.fillStyle = th.fleck; if (h > 0.86) g.fillRect(-7, -2, 14, 4); else { g.beginPath(); g.moveTo(-5, 4); g.lineTo(0, -5); g.lineTo(6, 3); g.fill(); } g.restore(); }
          if (!sol(x, y - 1)) { g.fillStyle = th.top; g.beginPath(); g.moveTo(X - 0.3, Y); g.lineTo(X + T + 0.3, Y); for (let i = 4; i >= 0; i--) g.lineTo(X + i * 8 + (i === 4 ? 0.3 : i === 0 ? -0.3 : 0), Y + 7 + (hash(x * 4 + i, y) * 5)); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(X, Y, T, 2); }
          if (l.gravity && !sol(x, y + 1)) { g.fillStyle = th.top; g.beginPath(); g.moveTo(X, Y + T); g.lineTo(X + T, Y + T); for (let i = 4; i >= 0; i--) g.lineTo(X + i * 8, Y + T - 7 - hash(x * 4 + i, y) * 5); g.fill(); }
          g.fillStyle = 'rgba(0,0,0,.18)'; if (!sol(x + 1, y)) g.fillRect(X + T - 4, Y, 4, T); if (!sol(x, y + 1) && !l.gravity) g.fillRect(X, Y + T - 4, T, 4);
          g.fillStyle = 'rgba(255,255,255,.1)'; if (!sol(x - 1, y)) g.fillRect(X, Y, 3, T);
        } else if (t === ONEWAY) { const a = at(x - 1, y) !== ONEWAY, b = at(x + 1, y) !== ONEWAY; g.fillStyle = th.plank; g.beginPath(); g.roundRect(x * T - (a ? 0 : 0.4), y * T, T + (b ? 0 : 0.8), 10, [a ? 5 : 0, b ? 5 : 0, b ? 5 : 0, a ? 5 : 0]); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x * T + (a ? 4 : 0), y * T + 1.5, T - (a ? 4 : 0) - (b ? 4 : 0), 2); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x * T + 14, y * T + 3, 3, 6); }
      });
      this.chunks.set(k, c); return c;
    }
    bg(g, v) {
      const th = this.th, t = this.time, w = v.w, L = v.cx - w / 2, Y = v.cy - VH / 2, l = this.w.lvl;
      g.fillStyle = th.sky; g.fillRect(0, 0, w, VH);
      const cols = [th.far, th.mid, th.near];
      for (let k = 0; k < 3; k++) {
        const p = 0.12 + k * 0.14, ox = L * p, oy = (Y - (l.h * T - VH)) * p * 0.6, step = 150 + k * 40, base = VH * (0.52 + k * 0.17);
        const pts = []; for (let i = Math.floor(ox / step) - 1; i * step - ox < w + step * 2; i++) { const h = hash(i, k * 7 + 3), x = i * step - ox; pts.push([x, base - oy * 0.5 - h * (170 - k * 30), h, i]); }
        for (const pass of [0, 1]) {
          g.fillStyle = pass ? cols[k] : 'rgba(30,5,40,.13)'; const o = pass ? 0 : 7; g.beginPath(); g.moveTo(-60, VH + 60);
          for (const [x, y, h] of pts) {
            if (th.shape === 'spire') { g.lineTo(x + o, y + 120 + o); g.lineTo(x + step * 0.3 + o, y - 40 + o); g.lineTo(x + step * 0.48 + o, y + 60 + o); g.lineTo(x + step * 0.66 + o, y + 10 + o); }
            else if (th.shape === 'dots' || th.shape === 'flags') { g.lineTo(x + o, y + o); g.lineTo(x + step * 0.62 + o, y + (h - 0.5) * 24 + o); g.lineTo(x + step * 0.62 + o, y + 70 + o); g.lineTo(x + step + o, y + 70 + o); }
            else g.quadraticCurveTo(x + step * 0.1 + o, y - 60 + o, x + step * 0.55 + o, y + 30 + o);
          }
          g.lineTo(w + 200, VH + 60); g.closePath(); g.fill();
        }
        if (k === 0) { // 테마 소품
          for (const [x, y, h, i] of pts) {
            const X = x + step * 0.4, Yy = 60 + h * 150 - oy * 0.3;
            if (th.shape === 'flags') { if (i % 2 === 0) { S(g, '#fff', 2, [[X - 90, Yy - 30], [X, Yy], [X + 90, Yy - 30]]); for (let q = -3; q <= 3; q++) { const fx = X + q * 26, fy = Yy - 0 - Math.abs(q) * 8.6, wv = Math.sin(t * 3 + q) * 2; P(g, ['#e5392b', '#fff', '#1f5be0', '#2fae62'][(q + 8) % 4], [[fx - 9, fy], [fx + 9, fy], [fx + wv, fy + 20]]); } } }
            else if (th.shape === 'heart') { g.save(); g.translate(X, Yy); g.rotate(h - 0.5 + Math.sin(t + i) * 0.06); g.scale(1 + h, 1 + h); for (const s of [-1, 1]) { g.fillStyle = s < 0 ? '#ffd3e0' : '#ffc0d2'; g.beginPath(); const gp = s * 3; g.moveTo(gp, 14); g.bezierCurveTo(gp + s * 24, -4, gp + s * 16, -22, gp, -8); g.lineTo(gp + 3, -2); g.lineTo(gp - 3, 4); g.lineTo(gp, 14); g.fill(); } g.restore(); }
            else if (th.shape === 'hill' && l.ice) { E(g, X, Yy, 46 + h * 20, 15, 'rgba(255,255,255,.75)'); E(g, X + 26, Yy - 12, 26, 15, 'rgba(255,255,255,.75)'); }
            else if (th.shape === 'dots') E(g, X, Yy, 16 + h * 14, 16 + h * 14, 'rgba(255,255,255,.14)');
          }
        }
      }
      if (l.wind) { const wd = this.w.wind; this.windA = lerp(this.windA || 0, wd, 0.03); this.windX = (this.windX || 0) + this.windA * 9; g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const sp = 0.5 + hash(i, 1), x = ((hash(i, 2) * 2000 + this.windX * sp - L * 0.6) % (w + 80) + w + 80) % (w + 80) - 40, y = ((hash(i, 3) * 2000 + t * 60 * sp - Y * 0.6) % VH + VH) % VH; S(g, 'rgba(255,255,255,.85)', 2 + sp * 2, [[x, y], [x - this.windA * 26 * sp, y - 2]]); } }
    }

    lavaSurf(g, x0, x1, y, h, deep) {
      const t = this.time; for (const [c, o, a] of [['#ffd23f', 0, 5], ['#ff7a1f', 7, 5], ['#e0341f', 20, 4]]) { if (o >= h) break; g.fillStyle = c; g.beginPath(); g.moveTo(x0, y + h); for (let x = x0; ; x += 16) { const X = Math.min(x, x1); g.lineTo(X, y + o + Math.sin(X * 0.045 + t * 2.4 + o) * a * (deep ? 1.3 : 0.7)); if (X >= x1) break; } g.lineTo(x1, y + h); g.closePath(); g.fill(); }
    }
    // ── 월드 한 장면 ──
    scene(g, v) {
      const w = this.w, l = w.lvl, t = this.time, th = this.th, L = v.cx - v.w / 2, Y = v.cy - VH / 2, Rr = L + v.w, B = Y + VH, vis = (x, y, m) => x > L - m && x < Rr + m && y > Y - m && y < B + m;
      g.save(); g.translate(-L, -Y);
      const N = 12 * T; for (let cy = Math.floor(Y / N); cy * N < B; cy++) for (let cx = Math.floor(L / N); cx * N < Rr; cx++) g.drawImage(this.chunk(cx, cy), cx * N, cy * N, N, N);
      // 용암 타일
      const c0 = Math.max(0, Math.floor(L / T)), c1 = Math.min(l.w - 1, Math.floor(Rr / T)), r0 = Math.max(0, Math.floor(Y / T)), r1 = Math.min(l.h - 1, Math.floor(B / T));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (l.grid[r * l.w + c] === LAVA) { let e = c; while (e <= c1 + 1 && l.grid[r * l.w + e] === LAVA) e++; this.lavaSurf(g, c * T, e * T, r * T + 8, 24); c = e; }
      // ON/OFF 블록: 켜진 쪽은 꽉 찬 블록, 꺼진 쪽은 점선
      if (l.sw.length) for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const q = l.grid[r * l.w + c]; if (q < ONB) continue; const a = q === ONB, on = a === w.on, X = c * T, Yy = r * T, blink = w.onT > 0 && Math.sin(w.onT * 60) > 0, c1_ = a ? '#ff8a1c' : '#7a45f0', c2_ = a ? '#c25a00' : '#4a1fb0';
        if (on !== blink) { R(g, 'rgba(20,5,30,.2)', X + 5, Yy + 7, T, T, 4); R(g, '#fff', X, Yy, T, T, 5); R(g, c2_, X + 1.5, Yy + 1.5, T - 3, T - 3, 4); R(g, c1_, X + 1.5, Yy + 1.5, T - 3, T - 8, 4); R(g, 'rgba(255,255,255,.4)', X + 5, Yy + 4, T - 10, 2.5, 1); if (a) E(g, X + 16, Yy + 15, 5, 5, '#fff'); else S(g, '#fff', 4, [[X + 11.5, Yy + 10.5], [X + 20.5, Yy + 19.5]]), S(g, '#fff', 4, [[X + 20.5, Yy + 10.5], [X + 11.5, Yy + 19.5]]); }
        else { g.globalAlpha = 0.75; g.setLineDash([6, 5]); g.strokeStyle = c2_; g.lineWidth = 2.5; g.strokeRect(X + 3, Yy + 3, T - 6, T - 6); g.setLineDash([]); g.globalAlpha = 1; }
      }
      // 시간제 함정
      for (const o of l.timed) {
        if (!vis(o.x, o.y, 200)) continue; const st = G.timed(o, w.t);
        if (o.fire) { R(g, '#4a3550', o.x + 5, o.y - 7, 22, 8, 3); R(g, st ? '#ffcf26' : '#7c6e98', o.x + 9, o.y - 9, 14, 4, 2); if (st === 2) { for (const [c, k] of [['#ff5a1f', 1], ['#ffb01f', 0.72], ['#fff3b0', 0.4]]) { g.fillStyle = c; g.beginPath(); g.moveTo(o.x + 16 - 13 * k, o.y - 6); for (let i = 1; i <= 4; i++) g.lineTo(o.x + 16 - 13 * k * (1 - i / 6) + Math.sin(t * 22 + i * 2) * 4 * k, o.y - 6 - (o.h - 4) * k * i / 4); for (let i = 3; i >= 0; i--) g.lineTo(o.x + 16 + 13 * k * (1 - i / 6) + Math.sin(t * 25 + i * 3) * 4 * k, o.y - 6 - (o.h - 4) * k * i / 4); g.fill(); } } else if (st === 1) E(g, o.x + 16, o.y - 13 - Math.sin(t * 40) * 2, 5, 7, '#ff9a1f'); }
        else this.spikes(g, o.x, o.y, o.w, o.g, st === 2 ? 1 : st === 1 ? 0.3 : 0.06, '#ff9a1f');
      }
      for (const s of l.springs) if (vis(s.x, s.y, 60)) put(g, A.spring, s.x, s.y);
      for (const s of l.signs) { g.font = `22px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(s.text, s.x, s.y - 60); }
      // 골
      const gx = l.goal.x, gy = l.goal.y; if (vis(gx, gy, 160)) { S(g, '#fff', 11, [[gx - 26, gy], [gx - 26, gy - 92]]); S(g, '#fff', 11, [[gx + 26, gy], [gx + 26, gy - 92]]); S(g, '#e5392b', 6, [[gx - 26, gy], [gx - 26, gy - 92]]); S(g, '#1f5be0', 6, [[gx + 26, gy], [gx + 26, gy - 92]]); R(g, '#fff', gx - 40, gy - 118, 80, 34, 6); for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) { g.fillStyle = INK; g.fillRect(gx - 36 + i * 7.2, gy - 114 + j * 8.6, 7.2, 8.6); } g.font = `20px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.strokeText('골', gx, gy - 92); g.fillStyle = '#e5392b'; g.fillText('골', gx, gy - 92); }
      const sx = l.start.x + 22, sy = l.start.y; if (vis(sx, sy, 160)) { g.globalAlpha = 0.9; R(g, '#fff', sx - 34, sy - 3, 68, 5, 2); g.globalAlpha = 1; }
      // 발판
      w.mv.forEach((m, i) => { if (!vis(m.x + m.w / 2, m.y, m.w)) return; const lf = l.movers[i].lift; R(g, 'rgba(20,5,30,.22)', m.x + 5, m.y + 7, m.w, 12, 6); R(g, '#fff', m.x - 2, m.y - 1, m.w + 4, 16, 7); R(g, lf ? '#ff5f8f' : '#ff8a2b', m.x + 1, m.y + 1, m.w - 2, 11, 5); for (let k = 8; k < m.w - 8; k += 16) R(g, 'rgba(255,255,255,.55)', m.x + k, m.y + 4, 7, 4, 2); if (lf && !w.latched[l.coop.gates.findIndex(q => q.mv === i)] && !w.betray) this.label(g, `${m.n || 0}/2`, m.x + m.w / 2, m.y - 60, '#fff', 20); });
      if (l.coop) this.coop(g, vis);
      for (const s of l.saws) { const q = G.sawPos(s, w.t, {}); if (s.dx || s.dy) S(g, 'rgba(30,10,40,.35)', 4, [[s.x - s.dx, s.y - s.dy], [s.x + s.dx, s.y + s.dy]]); if (!vis(q.x, q.y, 60)) continue; g.save(); g.translate(q.x, q.y); g.rotate(t * 9); g.fillStyle = INK; this.gear(g, s.r + 3); g.fillStyle = '#e9edf5'; this.gear(g, s.r); E(g, 0, 0, s.r * 0.5, s.r * 0.5, '#ff3b4e'); E(g, 0, 0, s.r * 0.18, s.r * 0.18, INK); g.restore(); }
      for (const e of w.ents) this.ent(g, e, vis);
      // 원격 조준 표시
      for (const p of w.players) { if (p.dead > 0) continue; const s = w.ents.find(e => e.k === 'station' && Math.abs(e.x + 14 - p.x - 11) < 90 && Math.abs(e.y - p.y) < 90); if (!s || w.players.length < 2 || w.left(s, p) <= 0) continue; const i = w.pickTrap(p), sk = i < 0 && w.skySpot(p); if (i >= 0 || sk) { const e = sk || w.ents[i], ex = e.x + (e.w || 0) / 2, ey = e.k === 'boulder' ? e.y + 24 : e.y; if (vis(ex, ey, 60)) { g.save(); g.translate(ex, ey); g.rotate(t * 1.6); const r = 30 + Math.sin(t * 6) * 3; for (const [c, lw] of [['#fff', 8], [G.TEAM[p.i].col, 4]]) { g.strokeStyle = c; g.lineWidth = lw; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(0, 0, r, k * 1.57, k * 1.57 + 0.9); g.stroke(); } } g.restore(); } } }
      const order = w.players.slice().sort((a, b) => (a.heldBy >= 0) - (b.heldBy >= 0)); for (const p of order) this.player(g, p);
      for (const b of w.proj) { const h = w.players[b.by]; if (b.k === 'hook') { S(g, '#fff', 7, [[h.x + 11, h.y + 14], [b.x, b.y]]); S(g, '#a9773b', 3, [[h.x + 11, h.y + 14], [b.x, b.y]]); put(g, A.item.hook, b.x, b.y, 0.8, 0.8, Math.atan2(b.vy, b.vx)); } else { E(g, b.x, b.y, 10, 10, '#fff'); E(g, b.x, b.y, 7, 7, '#54c8ff'); } }
      for (const p of w.players) if (p.hook > 0) { const h = w.players[p.hit]; if (h) { S(g, '#fff', 7, [[h.x + 11, h.y + 14], [p.x + 11, p.y + 14]]); S(g, '#a9773b', 3, [[h.x + 11, h.y + 14], [p.x + 11, p.y + 14]]); } }
      if (l.rise && w.lavaY < B + 40) this.lavaSurf(g, Math.max(L, T), Math.min(Rr, (l.w - 1) * T), w.lavaY, Math.max(60, l.h * T + 400 - w.lavaY), 1);
      if (l.chase && w.lavaX > l.chase.safe) { const x = w.lavaX; for (const [c, o] of [['#ffd23f', 0], ['#ff7a1f', 12], ['#e0341f', 34]]) { g.fillStyle = c; g.beginPath(); g.moveTo(Math.max(l.chase.safe, L - 40), Y - 20); for (let y = Y - 20; y < B + 40; y += 18) g.lineTo(Math.max(l.chase.safe, x - o + Math.sin(y * 0.03 + t * 3 + o) * 9), y); g.lineTo(Math.max(l.chase.safe, L - 40), B + 40); g.closePath(); g.fill(); } }
      // 효과
      for (const q of this.parts) { if (!vis(q.x, q.y, 40)) continue; const k = q.t / q.T; g.globalAlpha = Math.min(1, k * 2.2); if (q.k === 'ring') { g.strokeStyle = q.c; g.lineWidth = 7 * k; g.beginPath(); g.arc(q.x, q.y, q.r * (1 - k * k), 0, 7); g.stroke(); } else if (q.k === 'puff') E(g, q.x, q.y, q.r * (1.3 - k * 0.6), q.r * (1.3 - k * 0.6), q.c); else { g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.scale(1, Math.cos(q.t * 14 + q.a)); g.fillStyle = q.c; g.fillRect(-q.r, -q.r * 0.6, q.r * 2, q.r * 1.2); g.restore(); } g.globalAlpha = 1; }
      if (!w.lvl.dark) this.overlay(g);
      g.restore();
      if (l.dark) { this.dark(g, v, L, Y); g.save(); g.translate(-L, -Y); this.overlay(g); g.restore(); }
    }
    gear(g, r) { g.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, q = i % 2 ? r * 0.76 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); }
    spikes(g, x, y, w, d, k, tip) {
      R(g, 'rgba(30,10,40,.55)', x + 2, d > 0 ? y - 3 : y, w - 4, 4, 2); if (k <= 0) return; const h = 26 * k;
      for (let i = 0; i < w / 16; i++) { const X = x + i * 16, s = d > 0 ? -1 : 1; P(g, INK, [[X, y], [X + 8, y + s * h], [X + 16, y]]); if (h > 6) { P(g, '#f7f3ff', [[X + 2.6, y], [X + 8, y + s * (h - 4)], [X + 13.4, y]]); P(g, tip, [[X + 5.4, y + s * h * 0.4], [X + 8, y + s * (h - 4)], [X + 10.6, y + s * h * 0.4]]); } }
    }
    coop(g, vis) {
      const w = this.w, l = w.lvl; l.coop.gates.forEach((q, i) => {
        const e = q.ent >= 0 ? w.ents[q.ent] : null, open = w.latched[i] || w.betray;
        for (const [pl, on] of [[q.a, e && e.la], [q.b, e && e.lb]]) if (pl && vis(pl.x, pl.y, 60)) { const col = open ? '#7ee07a' : on ? '#ffd447' : '#ff5f8f', d = on ? 3 : 8; R(g, '#fff', pl.x - 27, pl.y - d - 2, 54, d + 2, 4); R(g, col, pl.x - 24, pl.y - d, 48, d, 3); if (!open && !on) { g.globalAlpha = 0.65 + Math.sin(this.time * 5) * 0.3; P(g, '#fff', [[pl.x - 9, pl.y - 40], [pl.x + 9, pl.y - 40], [pl.x, pl.y - 27]]); g.globalAlpha = 1; } }
        if (q.k === 'bond' && vis(e.x + e.w / 2, e.y, e.w)) { const on = e.on, n = Math.round(e.w / 32); for (let k = 0; k < n; k++) { g.globalAlpha = on ? (open || e.t > 0.2 ? 1 : 0.55) : 0.22; const X = e.x + k * 32; R(g, '#fff', X + 1, e.y, 30, 14, 6); R(g, k % 2 ? '#ff5f8f' : '#ffd447', X + 3, e.y + 2, 26, 9, 4); } g.globalAlpha = 1; if (!open) this.label(g, on ? '붙어 있어!' : '둘이 가까이', e.x + e.w / 2, e.y - 120, '#fff', 20); }
      });
    }
    ent(g, e, vis) {
      const x = e.x + (e.w || 0) / 2, y = e.y + (e.h || 0) / 2, t = this.time, w = this.w, fl = w.g < 0; if (!vis(x, y, 60 + (e.w || 0) / 2)) return;
      const foot = (s, k) => { g.save(); g.translate(x, e.y + e.h); if (e.k === 'gsw' ? e.g < 0 : fl && (e.k === 'mon' || e.k === 'bomb')) { if (e.k === 'gsw') g.translate(0, -e.h); g.scale(1, -1); } put(g, s, 0, 0, k || 1, Math.abs(k || 1)); g.restore(); };
      switch (e.k) {
        case 'bridge': { const n = e.w / 32, sh = e.st === 'warn' ? Math.sin(t * 70) * 3 : 0; if (e.st === 'off') { g.globalAlpha = 0.25; g.setLineDash([7, 6]); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(e.x + 2, e.y + 2, e.w - 4, 10); g.setLineDash([]); g.globalAlpha = 1; break; } for (let k = 0; k < n; k++) { const X = e.x + k * 32; R(g, 'rgba(20,5,30,.22)', X + 4, e.y + 7 + sh, 30, 13, 3); R(g, '#fff', X, e.y - 1 + sh, 32, 16, 4); R(g, e.st === 'warn' ? '#ff3b4e' : '#d98b3a', X + 2, e.y + 1 + sh, 28, 12, 3); R(g, 'rgba(255,255,255,.35)', X + 4, e.y + 2.5 + sh, 24, 2, 1); E(g, X + 7, e.y + 8 + sh, 1.6, 1.6, INK); E(g, X + 25, e.y + 8 + sh, 1.6, 1.6, INK); } break; }
        case 'crumble': { if (e.st === 'off') break; const s = e.st === 'warn' ? Math.sin(t * 60 + e.x) * 2 : 0; R(g, '#fff', e.x + s, e.y - 1, 32, 18, 5); R(g, '#e8b46a', e.x + 2 + s, e.y + 1, 28, 14, 4); S(g, '#8d5a24', 2, [[e.x + 9 + s, e.y + 2], [e.x + 13 + s, e.y + 8], [e.x + 10 + s, e.y + 14]]); S(g, '#8d5a24', 2, [[e.x + 22 + s, e.y + 2], [e.x + 19 + s, e.y + 9], [e.x + 24 + s, e.y + 13]]); break; }
        case 'pop': this.spikes(g, e.x, e.y, e.w, e.g, e.st === 'up' ? 1 : e.st === 'warn' ? 0.3 + Math.sin(t * 50) * 0.08 : 0, '#ff3b4e'); break;
        case 'boulder': if (e.st === 'gone') break; { const sh = e.st === 'warn' ? Math.sin(t * 70) * 3 : 0; if (e.st === 'idle' || e.st === 'warn') { S(g, '#fff', 8, [[x, e.y - 24], [x, e.y + 8]]); S(g, '#6b6072', 4, [[x, e.y - 24], [x, e.y + 8]]); } put(g, A.rock, x + sh, y, 1.02, 1.02, e.st === 'roll' ? e.x * 0.04 : 0); } break;
        case 'mon': if (e.st === 'gone') break; { const st = e.st === 'stun', b = e.st === 'walk' ? Math.sin(t * 12 + e.hx) : 0; g.save(); g.translate(x, e.y + (fl ? 0 : e.h)); if (fl) g.scale(1, -1); if (e.st === 'held' || e.st === 'fly' || st) { g.translate(0, -11); g.rotate(st ? Math.PI : e.st === 'fly' ? t * 12 : Math.PI + Math.sin(t * 20) * 0.2); g.translate(0, 11); } put(g, A.mon, 0, 0, e.dir * (1 + b * 0.05), 1 - b * 0.06); g.restore(); if (st) this.stars(g, x, e.y - 8); } break;
        case 'box': { if (e.t > 0) { g.globalAlpha = 0.25; g.setLineDash([5, 5]); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(e.x + 2, e.y + 2, 22, 22); g.setLineDash([]); g.globalAlpha = 1; break; } put(g, A.box, x, y - 3 + Math.sin(t * 3 + e.x) * 3, 1 + Math.sin(t * 5 + e.x) * 0.03); break; }
        case 'fake': if (e.st === 'gone') break; put(g, A.fake, x, y - (e.st === 'held' ? 0 : 3 - Math.sin(t * 3 + e.x) * 3), e.st === 'lit' ? 1.35 : 1); break;
        case 'lever': this.pips(g, e, x, e.y - 14); g.save(); g.translate(x, e.y + e.h); put(g, A.lever, 0, 0, e.cd > 0 ? -1 : 1, 1); g.restore(); break;
        case 'osw': { const k = w.onT > 0 && e.cd > -0.2 ? Math.sin(Math.min(1, (0.4 - w.onT) / 0.18) * Math.PI) * 9 : 0; put(g, w.on ? A.sw_on : A.sw_off, x, y - (e.cd > 0 ? k : 0)); this.pips(g, e, x, e.y - 12); break; }
        case 'station': { // 깃발: 여기 저장한 팀 색이 걸린다
          const fx = x - e.dir * 36, by = e.y + e.h, own = w.players.filter(p => p.ck >= 0 && w.ents[p.ck] === e); S(g, '#fff', 7, [[fx, by], [fx, by - 84]]); S(g, '#6d6480', 3, [[fx, by], [fx, by - 84]]);
          (own.length ? own : [null]).forEach((p, i) => { const fy = by - 83 + i * 20, wv = Math.sin(t * 5 + i) * 2, d = -e.dir; P(g, '#fff', [[fx, fy - 3], [fx + d * 29, fy + 8 + wv], [fx, fy + 20]]); P(g, p ? G.TEAM[p.i].col : '#b9b2c6', [[fx + d, fy + 1], [fx + d * 22, fy + 8 + wv], [fx + d, fy + 16]]); }); }
          this.pips(g, e, x, e.y - 24); foot(A.station); if (e.cd > 0) { E(g, x, e.y + 12, 13, 13, '#fff'); g.strokeStyle = '#ff7a1f'; g.lineWidth = 5; g.beginPath(); g.arc(x, e.y + 12, 9, -1.57, -1.57 + 6.283 * (1 - e.cd / 3.2)); g.stroke(); } break;
        case 'gsw': foot(A.gsw); break;
        case 'cannon': { const s = e.load >= 0 ? 1 + Math.sin(t * 50) * 0.06 : 1, f = e.load >= 0 && e.mode ? -e.dir : e.dir; g.save(); g.translate(x, e.y + e.h); put(g, A.cannon, 0, 0, f * s, s); g.restore(); break; }
        case 'express': { const on = !w.betray; g.save(); g.translate(x, e.y + e.h); g.globalAlpha = on ? 1 : 0.4; put(g, A.cannon, 0, 4, 1.35, 1.35); g.restore(); this.label(g, on ? '합류 대포' : '대포 꺼짐', x, e.y - 40, '#fff', 20); break; }
        case 'bspot': if (e.t <= 0) put(g, A.bomb, x, e.y + 13 + Math.sin(t * 4 + x)); else { g.globalAlpha = 0.35; E(g, x, e.y + 20, 8, 3, INK); g.globalAlpha = 1; } break;
        case 'bomb': if (e.st === 'gone') break; { const q = e.t < 1 ? Math.sin(t * 40) > 0 : Math.sin(t * 16) > 0.6; put(g, A.bomb, x, y, q ? 1.2 : 1, undefined, e.st === 'fly' ? t * 8 : 0); E(g, x + 10, y - 17, 4 + Math.random() * 3, 4 + Math.random() * 3, '#ffcf26'); E(g, x + 10, y - 17, 2.4, 2.4, '#fff'); } break;
        case 'door': { if (!e.on) { R(g, 'rgba(255,255,255,.35)', e.x, e.y - 4, e.w, 8, 3); break; } R(g, '#fff', e.x - 3, e.y, e.w + 6, e.h, 5); R(g, '#ff5f8f', e.x, e.y + 3, e.w, e.h - 6, 4); for (let k = 0; k < 4; k++) R(g, '#d93a6e', e.x + 4, e.y + 14 + k * 46, e.w - 8, 30, 3); E(g, x, y, 10, 10, '#ffd447'); E(g, x, y - 2, 3, 3, INK); R(g, INK, x - 1.5, y - 1, 3, 7, 1); break; }
      }
      if (e.st === 'warn') { const k = 1 + Math.sin(t * 24) * 0.15, yy = e.k === 'boulder' ? e.y + 70 : e.y - 44 * (e.g || 1); E(g, x, yy, 15 * k, 15 * k, '#fff'); E(g, x, yy, 12 * k, 12 * k, e.by >= 0 ? G.TEAM[e.by].col : '#ff3b4e'); R(g, '#fff', x - 2, yy - 8, 4, 9, 2); E(g, x, yy + 5, 2.4, 2.4, '#fff'); }
    }
    // 남은 횟수: 왼쪽 홍팀, 오른쪽 청팀
    pips(g, e, x, y) { if (e.n0 === undefined || this.w.players.length < 2 || this.showKeys === false) return; R(g, '#fff', x - 31, y - 7, 62, 14, 7); for (let i = 0; i < 2; i++) for (let k = 0; k < G.USES; k++) { const X = x + (i ? 6 : -24) + k * 9, on = (i ? e.n1 : e.n0) > k; E(g, X, y, 3.8, 3.8, on ? G.TEAM[i].col : '#d6d0de'); } }
    stars(g, x, y) { for (let i = 0; i < 3; i++) { const a = this.time * 6 + i * 2.1; E(g, x + Math.cos(a) * 15, y + Math.sin(a) * 5, 4, 4, '#fff'); E(g, x + Math.cos(a) * 15, y + Math.sin(a) * 5, 2.6, 2.6, '#ffcf26'); } }
    label(g, s, x, y, c, sz) { g.font = `${sz || 18}px ${FONT}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
    player(g, p) {
      if (p.dead > 0 || p.can >= 0) return; const a = this.anim[p.i], t = this.time, w = this.w, fl = w.g < 0, held = p.heldBy >= 0, sc = p.big ? 1.75 : 1;
      const x = p.x + p.w / 2, y = fl ? p.y : p.y + p.h; let rot = a.rot, ex = 'n';
      if (held) { rot = Math.PI / 2 * -w.players[p.heldBy].face + Math.sin(t * 26) * 0.12 * (1 + p.esc * 2); ex = 'held'; } else if (p.tumble > 0.05 || p.ex >= 0) { rot = t * 14 * (p.vx > 0 ? 1 : -1); ex = 'held'; } else if (p.stun > 0 || p.frozen > 0) ex = 'held'; else if (p.hk) ex = 'grin';
      const al = p.phase > 0 ? 0.45 : p.inv > 0 ? 0.6 + Math.sin(t * 30) * 0.3 : 1;
      if (p.dash > 0 || p.shot > 0) for (let i = 1; i < 4; i++) G.drawChar(g, p.ci, p.i, { x: x - p.vx * 0.012 * i, y: y - p.vy * 0.012 * i, face: p.face, alpha: 0.22, flip: fl, ex, scale: sc, rot, t });
      G.drawChar(g, p.ci, p.i, { x, y: held ? y + (fl ? 6 : -4) : y, face: p.face, sx: a.sx, sy: a.sy, rot: p.wl ? -p.wl * 0.5 * p.face * 0 : rot, ex, run: p.gr && Math.abs(p.vx) > 25 ? a.run : 0, air: !p.gr, arms: p.hk ? 'up' : a.reach > 0 ? 'fwd' : null, alpha: al, flip: fl, scale: sc, t });
      if (p.frozen > 0) { g.globalAlpha = 0.62; R(g, '#8fe0ff', p.x - 8, p.y - 8, p.w + 16, p.h + 14, 7); g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.roundRect(p.x - 8, p.y - 8, p.w + 16, p.h + 14, 7); g.stroke(); S(g, '#fff', 3, [[p.x - 2, p.y + 6], [p.x + 6, p.y - 2]]); }
      if (p.shield > 0) { const r = Math.max(p.w, p.h) * 0.95, bl = p.shield < 2 && Math.sin(t * 20) > 0; g.globalAlpha = bl ? 0.3 : 0.9; g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(x, p.y + p.h / 2, r, 0, 7); g.stroke(); g.strokeStyle = '#1fc9a0'; g.lineWidth = 3.5; g.beginPath(); g.arc(x, p.y + p.h / 2, r, 0, 7); g.stroke(); g.globalAlpha = 1; }
      if (p.stun > 0) this.stars(g, x, p.y - 12);
      if (w.swapBy >= 0) { g.strokeStyle = G.TEAM[1 - p.i].col; g.lineWidth = 5; g.beginPath(); g.arc(x, p.y + 14, 20 + 26 * (w.swapT / 0.8), t * 10, t * 10 + 4.4); g.stroke(); }
    }
    // 이름표, 키 안내, 탈출 게이지: 어둠 위에 그린다
    overlay(g) {
      const w = this.w, t = this.time;
      for (const p of w.players) {
        if (p.dead > 0) continue; const x = p.x + p.w / 2, T0 = G.TEAM[p.i], up = w.g > 0 ? p.y : p.y - 6; let y = up - (p.big ? 40 : 26);
        if (p.hk === 1) { const q = w.players[p.hi]; void q; continue; }
        if (p.heldBy >= 0) { const yy = up - 34; R(g, '#fff', x - 34, yy - 7, 68, 14, 7); R(g, T0.col, x - 31, yy - 4, 62 * Math.min(1, p.esc), 8, 4); this.label(g, '연타!', x + Math.sin(t * 40) * 2, yy - 13, '#ffd447', 22); continue; }
        P(g, '#fff', [[x - 11, y - 12], [x + 11, y - 12], [x, y + 3]]); P(g, T0.col, [[x - 7, y - 10], [x + 7, y - 10], [x, y - 1]]);
        if (p.rev > 0) this.label(g, '좌우 반대!', x, y - 16, '#e6c8ff', 17);
        const h = p.hk || p.can >= 0 || p.stun > 0 ? null : w.handTarget(p);
        if (h && !h.no && this.showKeys) { const k = G.keyLabel(G.KEYS[p.i].h); let ox = x, oy = y - 30; if (h.t !== 'p') { const e = w.ents[h.i]; ox = e.x + e.w / 2; oy = e.y - (h.k === 'station' ? 52 : e.n0 !== undefined ? 42 : 30); if (e.k === 'gsw' && e.g < 0) oy = e.y + 62; } else { const q = w.players[1 - p.i]; ox = q.x + 11; oy = q.y - 46; } this.key(g, k, ox, oy + Math.sin(t * 8) * 2, T0.col); }
        if (p.item) { const s = 1 + Math.sin(t * 5) * 0.06; put(g, A.item[p.item], x + 24, y - 14, 0.62 * s); }
      }
      for (const q of this.texts) { g.globalAlpha = Math.min(1, q.t * 3); this.label(g, q.s, q.x, q.y - (q.T - q.t) * 34, q.c, q.z); g.globalAlpha = 1; }
    }
    key(g, k, x, y, c) { g.font = `17px ${FONT}`; const w = Math.max(26, g.measureText(k).width + 14); R(g, INK, x - w / 2, y - 12, w, 28, 6); R(g, '#fff', x - w / 2, y - 14, w, 26, 6); g.fillStyle = c; g.textAlign = 'center'; g.fillText(k, x, y + 5); }
    dark(g, v, L, Y) {
      const q = 0.25, W = Math.ceil(v.w * q), H = Math.ceil(VH * q), id = v.who + 1; this.fog = this.fog || []; if (!this.fog[id] || this.fog[id].width !== W) this.fog[id] = mk(W, H);
      const fog = this.fog[id], c = fog.getContext('2d'), w = this.w, t = this.time, u = t % 9, fl = u < 0.55 ? Math.max(0, 1 - u / 0.55) * (Math.sin(u * 60) > -0.3 ? 1 : 0.4) : 0;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'copy'; c.fillStyle = `rgba(7,8,18,${0.975 - fl * 0.72})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'destination-out'; c.scale(q, q); c.translate(-L, -Y);
      if (!this.blob) { this.blob = mk(128, 128); const b = this.blob.getContext('2d'), G0 = b.createRadialGradient(64, 64, 22, 64, 64, 64); G0.addColorStop(0, '#000'); G0.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = G0; b.fillRect(0, 0, 128, 128); }
      const hole = (x, y, r, a) => { if (x + r < L || x - r > L + v.w || y + r < Y || y - r > Y + VH) return; c.globalAlpha = a; c.drawImage(this.blob, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
      for (const p of w.players) if (!(p.dead > 0)) hole(p.x + 11 + p.face * 18, p.y + 10, 178 + Math.sin(t * 7) * 4, 1);
      if (this.cardLight) hole(this.cardLight.x, this.cardLight.y, 300, 1);
      for (const e of w.ents) { const x = e.x + (e.w || 0) / 2; if (e.st === 'warn') hole(x, e.y, 90, 0.9); else if (e.k === 'bomb' && e.st !== 'gone') hole(x, e.y, 110, 0.95); else if (e.k === 'station') hole(x, e.y + 14, 40, 0.7); else if (e.k === 'boulder' && e.st === 'roll') hole(x, e.y + 24, 70, 0.8); }
      hole(w.lvl.goal.x, w.lvl.goal.y - 50, 130, 0.9); for (const o of w.lvl.timed) if (G.timed(o, w.t) > 0) hole(o.x + o.w / 2, o.y - 8, 46, 0.5);
      for (const b of this.parts) if (b.k === 'ring') hole(b.x, b.y, b.r * 2, b.t / b.T);
      g.drawImage(fog, 0, 0, W / q, H / q);
    }

    // ── 효과 ──
    burst(x, y, n, cols, sp, life) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = sp * (0.3 + Math.random()); this.parts.push({ k: 'bit', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - sp * 0.4, a, r: 3 + Math.random() * 4, c: cols[i % cols.length], t: life * (0.6 + Math.random() * 0.6), T: life, g: 700 }); } }
    ring(x, y, r, c, T0) { this.parts.push({ k: 'ring', x, y, vx: 0, vy: 0, r, c, t: T0 || 0.35, T: T0 || 0.35, g: 0, a: 0 }); }
    puff(x, y, n, c) { for (let i = 0; i < n; i++) this.parts.push({ k: 'puff', x: x + (Math.random() - 0.5) * 16, y, vx: (Math.random() - 0.5) * 110, vy: -Math.random() * 50, r: 4 + Math.random() * 5, c: c || 'rgba(255,255,255,.85)', t: 0.4, T: 0.4, g: 0, a: 0 }); }
    text(s, x, y, c, z) { this.texts.push({ s, x, y, c: c || '#fff', z: z || 22, t: 1.1, T: 1.1 }); }
    quake(i, k) { if (i < 0 || i === undefined) this.shake = [Math.max(this.shake[0], k), Math.max(this.shake[1], k)]; else this.shake[i] = Math.max(this.shake[i], k); }
    onEvent(e) {
      const { x, y } = e, a = this.anim[e.i] || {}, C = i => G.TEAM[i].col;
      switch (e.e) {
        case 'jump': a.sx = 0.76; a.sy = 1.26; this.puff(x, y, 3); break;
        case 'wjump': case 'djump': a.sx = 0.8; a.sy = 1.22; this.puff(x, y + 12, 5); if (e.e === 'djump') this.ring(x, y + 12, 26, '#fff', 0.25); break;
        case 'land': { const k = Math.min(1, (e.v || 300) / 700); a.sx = 1 + 0.34 * k; a.sy = 1 - 0.3 * k; if (k > 0.4) this.puff(x, y, 4); break; }
        case 'die': this.burst(x, y, 34, [C(e.i), '#fff', '#ffd23f', G.TEAM[e.i].light], 420, 0.9); this.ring(x, y, 70, '#fff'); this.quake(e.i, 9); if (this.split === 0) this.quake(-1, 9); break;
        case 'boom': for (let i = 0; i < 12; i++) this.parts.push({ k: 'puff', x: x + (Math.random() - 0.5) * e.r, y: y + (Math.random() - 0.5) * e.r, vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200, r: 14 + Math.random() * 18, c: ['#ffd23f', '#ff7a1f', '#fff', '#ff3b4e'][i % 4], t: 0.35 + Math.random() * 0.2, T: 0.5, g: 0, a: 0 }); this.ring(x, y, e.r * 1.1, '#fff', 0.4); this.quake(-1, 12); break;
        case 'throw': this.text(e.big ? '날아가라~!' : '휙!', x, y - 24, '#fff', e.big ? 28 : 20); this.puff(x, y, 5); this.quake(e.i, 4); break;
        case 'grab': a.reach = 0.2; this.text('잡았다!', x, y - 26, '#ffd447'); break;
        case 'whiff': a.reach = 0.16; break;
        case 'escape': this.text('탈출!', x, y - 20, '#7ee07a', 24); this.ring(x, y, 36, '#fff'); break;
        case 'stomp': this.text('콩!', x, y - 14, '#ffd447'); this.puff(x, y, 6); break;
        case 'bump': this.puff(x, y + 8, 6); this.quake(-1, 3); break;
        case 'slam': this.puff(x, y, 8); this.quake(e.i, 6); break;
        case 'boxed': case 'box': this.burst(x, y, 14, ['#ff5fa2', '#ffd23f', '#fff'], 260, 0.6); this.text(G.ITEMS[e.it].name, x, y - 26, '#fff', 22); break;
        case 'use': this.text(G.ITEMS[e.it].name + '!', x, y - 30, G.TEAM[e.i].light, 24); this.ring(x, y, 34, C(e.i)); break;
        case 'far': this.text('너무 멀다', x, y - 14, '#fff', 17); break;
        case 'nope': this.text('아직 안 됨', x, y - 14, '#fff', 17); break;
        case 'empty': this.text('다 썼다!', x, y - 34, '#fff', 20); break;
        case 'check': this.text('체크포인트!', x, y - 44, G.TEAM[e.i].light, 24); this.burst(x, y, 14, [C(e.i), '#fff'], 240, 0.6); break;
        case 'swhit': this.ring(x, y + 16, 46, e.on ? '#ff8a1c' : '#7a45f0', 0.35); break;
        case 'freeze': this.burst(x, y, 16, ['#8fe0ff', '#fff'], 240, 0.6); break;
        case 'thaw': this.burst(x, y, 10, ['#8fe0ff', '#fff'], 200, 0.5); break;
        case 'shieldpop': this.ring(x, y, 48, '#1fc9a0', 0.4); this.text('막았다!', x, y - 24, '#7ee3c6', 22); break;
        case 'cannon': this.puff(x, y, 14); this.ring(x, y, 60, '#ffd23f'); this.quake(-1, 8); this.text('뻥!', x, y - 40, '#ffd23f', 34); break;
        case 'quake': this.quake(-1, 7); this.puff(x, y + 24, 8); break;
        case 'puff': this.puff(x, y, e.big ? 14 : 6); break;
        case 'dash': a.sx = 1.35; a.sy = 0.75; this.puff(x, y + 8, 6); break;
        case 'pull': this.ring(x, y, 150, '#b79bff', 0.35); this.ring(x, y, 90, '#fff', 0.3); break;
        case 'phase': this.ring(x, y, 40, '#d6c9ff', 0.4); break;
        case 'flip': this.ring(x, y, 220, '#ffd447', 0.5); this.quake(-1, 6); break;
        case 'spawn': this.ring(x, y, 50, C(e.i), 0.4); break;
        case 'swapped': this.burst(x, y, 18, ['#e5392b', '#1f5be0', '#fff'], 300, 0.6); break;
        case 'trick': this.text('속았지?', x, y - 20, '#ffd447', 26); break;
        case 'spring': a.sx = 0.7; a.sy = 1.35; break;
        case 'bond': this.burst(x, y, 10, ['#ff5f8f', '#fff'], 200, 0.5); break;
        case 'gate': this.burst(x, y, 24, ['#ff5f8f', '#ffd447', '#fff'], 320, 0.8); this.quake(-1, 5); break;
        case 'win': for (let i = 0; i < 5; i++) this.burst(x + (i - 2) * 30, y - 60, 24, ['#e5392b', '#1f5be0', '#ffd23f', '#fff', '#2fae62'], 560, 1.8); break;
      }
    }
    update(dt) {
      this.time += dt; const w = this.w;
      w.players.forEach((p, i) => { const a = this.anim[i], k = 1 - Math.exp(-dt * 13); a.sx = lerp(a.sx, 1, k); a.sy = lerp(a.sy, 1, k); a.rot = lerp(a.rot, p.gr ? 0 : clamp(p.vx / 2600, -0.12, 0.12), k); a.run += Math.abs(p.vx) * dt * 0.062; if (a.reach > 0) a.reach -= dt; });
      for (let i = this.parts.length - 1; i >= 0; i--) { const q = this.parts[i]; q.t -= dt; if (q.t <= 0) { this.parts.splice(i, 1); continue; } q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += dt * 5; } if (this.parts.length > 500) this.parts.splice(0, this.parts.length - 500);
      for (let i = this.texts.length - 1; i >= 0; i--) if ((this.texts[i].t -= dt) <= 0) this.texts.splice(i, 1);
      this.shake = this.shake.map(s => Math.max(0, s - dt * 32));
    }
    draw(o) {
      const g = this.ctx, z = this.z, VW = this.VW; o = o || {}; this.showKeys = !o.bare; g.setTransform(z, 0, 0, z, 0, 0); g.globalAlpha = 1;
      const vs = this.views();
      vs.forEach((v, i) => {
        g.save(); g.beginPath(); g.rect(v.x, 0, v.w + 0.5, VH); g.clip(); g.translate(v.x, 0);
        const s = this.shake[v.who < 0 ? 0 : v.who], q = o.calm ? 0 : s, vv = { ...v, cx: v.cx + (Math.random() - 0.5) * q * 2, cy: v.cy + (Math.random() - 0.5) * q * 2 }; void i;
        this.bg(g, vv); this.scene(g, vv); g.restore();
      });
      if (!this.gp) this.gp = g.createPattern(this.grain, 'repeat'); g.fillStyle = this.gp; g.fillRect(0, 0, VW, VH);
      if (this.split > 0) { g.globalAlpha = this.split; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(VW / 2 - 4, 0); for (let y = 0; y <= VH; y += 16) g.lineTo(VW / 2 - 4 + ((y / 16) % 2 ? 2.5 : -1.5), y); for (let y = VH; y >= 0; y -= 16) g.lineTo(VW / 2 + 4 + ((y / 16) % 2 ? 2.5 : -1.5), y); g.fill(); g.globalAlpha = 1; }
      if (!o.bare) this.hud(g, o);
    }
    // ── 게임 중 표시 ──
    hud(g, o) {
      const w = this.w, VW = this.VW, l = w.lvl, BW = Math.min(430, VW * 0.42), X0 = VW / 2 - BW / 2, Yb = 34, t = this.time;
      R(g, '#fff', X0 - 16, Yb - 9, BW + 32, 18, 9); R(g, INK, X0 - 13, Yb - 6, BW + 26, 12, 6); const nz = X0 + BW * (1 - G.NEAR_GOAL); R(g, '#ff3b4e', nz, Yb - 6, BW * G.NEAR_GOAL + 13, 12, 6);
      for (const i of l.checks.slice(1)) { const q = X0 + BW * w.ents[i].s / l.len, own = w.players.filter(p => p.ck >= i); R(g, own.length ? own.length > 1 ? '#fff' : G.TEAM[own[0].i].light : '#7d6f8c', q - 2, Yb - 6, 4, 12, 1); } // 체크포인트 눈금
      const px = p => X0 + BW * clamp((p.dead > 0 ? 0 : p.s) / l.len, 0, 1); S(g, '#fff', 3, [[X0 + BW, Yb + 6], [X0 + BW, Yb - 24]]); P(g, '#ffd23f', [[X0 + BW, Yb - 24], [X0 + BW + 18, Yb - 18], [X0 + BW, Yb - 12]]);
      w.players.map(p => p).sort((a, b) => a.s - b.s).forEach(p => { this.mk = this.mk || [0, 0]; this.mk[p.i] = lerp(this.mk[p.i] || X0, px(p), 0.18); put(g, G.charThumb(p.ci, p.i, p.dead > 0 ? 'dead' : p.heldBy >= 0 ? 'held' : 'n'), this.mk[p.i], Yb + 14, 0.72); });
      w.players.forEach((p, i) => {
        const L = i === 0, x = L ? X0 - 40 : X0 + BW + 40, d = L ? -1 : 1; for (let k = 0; k < 2; k++) { const q = x + d * k * 26; E(g, q, Yb, 11, 11, '#fff'); E(g, q, Yb, 8, 8, o.wins && o.wins[i] > k ? G.TEAM[i].col : 'rgba(42,24,48,.25)'); }
        // 아이템/기술 칸
        const bx = L ? 46 : VW - 46, by = VH - 48, c = G.CHARS[p.ci], al = p.item || c.skill; E(g, bx + 2, by + 4, 33, 33, 'rgba(20,5,30,.3)'); E(g, bx, by, 33, 33, '#fff'); E(g, bx, by, 28, 28, p.item ? '#ffe28a' : '#efeaf5');
        if (p.item) put(g, A.item[p.item], bx, by, 1.05 + Math.sin(t * 6) * 0.05); else if (c.skill) { g.globalAlpha = p.cd > 0 ? 0.35 : 1; put(g, A.skill[c.skill], bx, by, 1); g.globalAlpha = 1; if (p.cd > 0) { g.strokeStyle = G.TEAM[i].col; g.lineWidth = 5; g.beginPath(); g.arc(bx, by, 28, -1.57, -1.57 + 6.283 * (1 - p.cd / c.cd)); g.stroke(); } } else put(g, G.charThumb(p.ci, i, 'n'), bx, by + 18, 0.85);
        this.key(g, G.keyLabel(G.KEYS[i].s), bx + (L ? 30 : -30), by - 24, al ? G.TEAM[i].col : '#aaa3b5');
        g.textAlign = L ? 'left' : 'right'; g.lineJoin = 'round'; const nm = p.item ? G.ITEMS[p.item].name : c.skillName, sub = p.item ? G.ITEMS[p.item].tip : ''; g.font = `21px ${FONT}`; g.lineWidth = 6; g.strokeStyle = INK; g.fillStyle = '#fff'; const tx = bx + (L ? 48 : -48); g.strokeText(nm, tx, by + (sub ? 2 : 10)); g.fillText(nm, tx, by + (sub ? 2 : 10)); if (sub) { g.font = `700 14px ${BODY}`; g.lineWidth = 5; g.strokeText(sub, tx, by + 22); g.fillText(sub, tx, by + 22); }
      });
      if (l.sw.length) this.label(g, w.on ? 'ON' : 'OFF', VW / 2, 82, w.on ? '#ffab4a' : '#b79bff', 30);
      if (l.wind) { const k = this.windA || 0, x = VW / 2, y = 74; this.label(g, w.wind === 0 ? '바람 멎음' : w.wind > 0 ? '바람  >>>' : '<<<  바람', x + k * 6, y, '#fff', 20); }
      if (l.rise || (l.chase && w.lavaX > l.chase.safe)) { const m = w.players.filter(p => !(p.dead > 0)).map(p => l.rise ? w.lavaY - p.y - p.h : p.x - w.lavaX), k = m.length ? Math.min(...m) : 999; if (k < 230) { g.globalAlpha = 0.6 + Math.sin(t * 14) * 0.4; this.label(g, '용암이 온다!', VW / 2, 78, '#ffb01f', 24); g.globalAlpha = 1; } }
      if (l.coop && !w.betray && w.players.some(p => p.dead > 0 || p.ex >= 0) && w.cp > 0) this.label(g, '짝을 기다려!', VW / 2, 108, '#ffd1dd', 24);
    }
    // 맵 카드용 정지 화면
    static card(lvl, W, H, at) {
      const r = Object.create(Renderer.prototype), cv = mk(W, H); Object.assign(r, { cv, ctx: cv.getContext('2d'), parts: [], texts: [], shake: [0, 0], split: 0, isSplit: false, time: 1, anim: [{}, {}], cams: [{}, {}], chunks: new Map(), grain: mk(4, 4) });
      r.z = H / VH; r.VW = W / r.z; const w = new G.World(lvl, [0, 0], 1); w.players[1].dead = 9; w.players[0].dead = 9; r.setWorld(w); let s = lvl.len * (at || 0.45), q = lvl.route[0]; for (const p of lvl.route) if (p.s <= s) q = p; r.single = { x: q.x, y: q.y + 60 }; r.cardLight = q; r.z = H / VH * 1.55; r.VW = W / r.z; r.zoomed = 1; r.draw({ bare: 1, calm: 1 }); return cv;
    }
  }
  G.Renderer = Renderer; G.VH = VH;
})(globalThis.Game = globalThis.Game || {});
