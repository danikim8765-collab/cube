// 서킷 화면. 서킷 전체를 큰 그림 한 장으로 미리 그려 두고, 두 카메라가 각자 자기 차를 따라가며 비춘다.
// 카메라는 차가 늘 위쪽을 보고 달리도록 함께 돈다.
const THEMES = {
  haneul: { ground: '#78b04c', ground2: '#6fa845', run: '#93c364', gravel: '#dcc89a', asphalt: '#565863', tree: ['#3f7f3b', '#4d9145', '#5da150'], barrier: '#f3f3ee', trees: 330,
    lake: [[1330, 570], [1600, 530], [1900, 545], [2080, 640], [2060, 800], [1800, 870], [1560, 890], [1390, 780]], water: ['#3f93c9', '#7cc4e6'], shore: '#5c9a3e' },
  solgogae: { ground: '#4f8f56', ground2: '#48864f', run: '#6aa869', gravel: '#c9b48a', asphalt: '#4f525e', tree: ['#1f5a3d', '#286a48', '#347a54'], barrier: '#eef0ea', trees: 760, pine: true },
  noeul: { ground: '#e6c58f', ground2: '#e0bd85', run: '#f2d8a8', gravel: '#fbe7c4', asphalt: '#5b5360', tree: ['#5b8a4a', '#6f9c52', '#86ac5c'], barrier: '#fff1e0', trees: 330, palm: true,
    lake: [[1000, 560], [1400, 490], [1900, 490], [2330, 540], [2370, 900], [2350, 1290], [2200, 1390], [2070, 1300], [2050, 860], [1900, 740], [1450, 760], [1060, 730]], water: ['#2f8fa8', '#6bbdb8'], shore: '#f6dfb4', boats: [[1300, 620, .3], [1700, 610, 2.7], [2210, 760, -.6], [2200, 1130, 1.2]] },
};
const ADS = ['바삭치킨', '쌩쌩타이어', '두둑은행', '참새통신', '호호라면', '번쩍전자', '달달커피'];
const CAR = 1.27;                                     // 차를 실제 비율보다 조금 크게 그린다
const KMH = 0.75;                                    // 화면 속도를 시속으로 바꾸는 값
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

class View {
  constructor(canvas) { this.cv = canvas; this.g = canvas.getContext('2d'); this.base = document.createElement('canvas'); this.skid = document.createElement('canvas'); this.parts = []; this.cam = [null, null]; }
  resize() {
    const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio || 1, 2);
    this.w = w; this.h = h; this.r = r; this.k = Math.min(w / 1600, h / 900); this.ox = (w - 1600 * this.k) / 2; this.oy = (h - 900 * this.k) / 2;
    this.cv.width = Math.round(w * r); this.cv.height = Math.round(h * r);
  }
  setRace(track, teams) {
    this.track = track; this.teams = teams; this.parts = []; this.cam = [null, null];
    const M = 330, xs = [...track.X], ys = [...track.Y]; this.x0 = Math.min(...xs) - M; this.y0 = Math.min(...ys) - M; this.W = Math.max(...xs) + M - this.x0; this.H = Math.max(...ys) + M - this.y0;
    const q = this.q = this.k * this.r > 1.05 ? 2 : 1.5; this.base.width = Math.round(this.W * q); this.base.height = Math.round(this.H * q); this.skid.width = Math.round(this.W); this.skid.height = Math.round(this.H);
    const g = this.base.getContext('2d'); g.setTransform(q, 0, 0, q, -this.x0 * q, -this.y0 * q); this.paint(g);
    this.sg = this.skid.getContext('2d'); this.sg.setTransform(1, 0, 0, 1, -this.x0, -this.y0);
    // 잔디(모래) 바닥은 끝없이 이어지는 무늬
    const th = THEMES[track.id], t = document.createElement('canvas'); t.width = t.height = 256; const c = t.getContext('2d'); c.fillStyle = th.ground; c.fillRect(0, 0, 256, 256); c.fillStyle = th.ground2; c.fillRect(0, 0, 128, 256);
    let z = 11; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 420; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(0,30,0,.1)'; c.fillRect(rnd() * 250, rnd() * 252, 2 + rnd() * 4, 2); }
    this.ground = this.g.createPattern(t, 'repeat');
  }

  paint(g) {
    const tr = this.track, th = THEMES[tr.id]; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const main = new Path2D(); for (let i = 0; i < tr.N; i++) main.lineTo(tr.X[i], tr.Y[i]); main.closePath();
    const blocks = this.scenery(g, tr, th);
    g.lineJoin = 'round'; const stroke = (w, c) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(main); }, E = (HW + RUNOFF) * 2;
    g.save(); g.translate(5, 8); stroke(E + 14, 'rgba(20,30,20,.25)'); g.restore();
    stroke(E + 14, '#8e929c'); stroke(E + 9, th.barrier); stroke(E, th.run);
    const prev = c => tr.corners[tr.corners.indexOf(c) - 1];
    // 코너 바깥 자갈밭
    for (const c of tr.corners) {
      const { to: b, dir: d } = c, v = prev(c), a = v && v.dir === d && c.from - v.to < 200 ? v.to + 50 : c.from;
      this.poly(g, a - 20, b + 70, -d * (HW + 12), -d * (HW + RUNOFF - 1)); g.fillStyle = th.gravel; g.fill();
      for (let i = 0; i < (b - a) * 1.6; i++) { const p = tr.at(a - 16 + rnd() * (b - a + 80), -d * (HW + 15 + rnd() * (RUNOFF - 19))); g.fillStyle = i % 2 ? 'rgba(90,70,40,.22)' : 'rgba(255,255,255,.4)'; g.fillRect(p.x, p.y, 2.6, 2.6); }
    }
    this.pitLane(g, tr);
    stroke(HW * 2 + 4, '#fbfbf7'); stroke(HW * 2 - 3, th.asphalt);
    for (let i = 0; i < 9000; i++) { const p = tr.at(rnd() * tr.L, (rnd() - .5) * (HW * 2 - 6)); g.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.1)'; g.fillRect(p.x, p.y, 2, 2); }
    // 고무가 쌓인 레이싱 라인
    g.strokeStyle = 'rgba(18,16,26,.13)'; for (const w of [34, 20]) { g.lineWidth = w; g.beginPath(); for (let s = 0; s < tr.L; s += 6) { const p = tr.at(s, tr.lineAt(s)); g.lineTo(p.x, p.y); } g.closePath(); g.stroke(); }
    this.kerbs(g, tr); this.markings(g, tr); this.pitMouth(g, tr); this.stands(g, tr, rnd, blocks); this.woods(g, tr, th, rnd, blocks);
  }

  poly(g, s0, s1, d0, d1, step = 5) {
    const tr = this.track; g.beginPath();
    const n = Math.max(1, Math.ceil((s1 - s0) / step - .01));
    for (let i = 0; i <= n; i++) { const p = tr.at(s0 + (s1 - s0) * i / n, d0); g.lineTo(p.x, p.y); }
    for (let i = n; i >= 0; i--) { const p = tr.at(s0 + (s1 - s0) * i / n, d1); g.lineTo(p.x, p.y); }
    g.closePath();
  }
  // 달리는 사람 눈에 바로 읽히도록 진행 방향을 위로 두고 쓴다
  text(g, t, s, d, size, color, turn = Math.PI / 2, font = '"Black Han Sans"') {
    const p = this.track.at(s, d); g.save(); g.translate(p.x, p.y); g.rotate(p.a + turn); g.fillStyle = color; g.font = `${size}px ${font},sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore();
  }
  kerbs(g, tr) {
    const strip = (a, b, side) => { let i = 0; for (let s = a; s < b; s += 12, i++) { this.poly(g, s, Math.min(b, s + 12), side * (HW - 2), side * (HW + 10), 4); g.fillStyle = i % 2 ? '#fdfdf8' : '#e2374a'; g.fill(); } };
    for (const c of tr.corners) { strip(c.from + 8, c.to - 6, c.dir); strip(c.to - 40, c.to + 70, -c.dir); }
  }
  markings(g, tr) {
    for (let r = 0; r < 3; r++) for (let q = -6; q < 6; q++) { this.poly(g, r * 6.4, r * 6.4 + 6.4, q * 6.4, q * 6.4 + 6.4, 6); g.fillStyle = (r + q) & 1 ? '#fff' : '#1a1a22'; g.fill(); }
    g.strokeStyle = '#fff'; g.lineWidth = 2.6; for (const d of [-19, 19]) { g.beginPath(); for (const [s, e] of [[-24, d - 14], [-4, d - 14], [-4, d + 14], [-24, d + 14]]) { const p = tr.at(s, e); g.lineTo(p.x, p.y); } g.stroke(); }
    // DRS 구간과 1초 판정선
    tr.drs.forEach(z => {
      for (let s = 0; s < z.len; s += 30) for (const d of [-1, 1]) { this.poly(g, z.from + s, z.from + s + 17, d * (HW - 5), d * (HW - 9.5), 6); g.fillStyle = '#4be384'; g.fill(); }
      this.text(g, 'DRS', z.from + 40, 0, 30, 'rgba(75,227,132,.85)');
      for (let d = -HW + 4; d < HW - 4; d += 11) { this.poly(g, z.det, z.det + 5, d, d + 6, 5); g.fillStyle = '#4be384'; g.fill(); } this.text(g, '1초 판정', z.det + 26, 0, 15, 'rgba(75,227,132,.9)');
    });
    // 코너까지 남은 거리 표지판
    for (const c of tr.corners) for (const [m, w] of [[240, '3'], [160, '2'], [80, '1']]) {
      const v = tr.corners[tr.corners.indexOf(c) - 1]; if (v && c.from - m < v.to + 80) continue; const p = tr.at(c.from - m, -c.dir * (HW + 27)); g.save(); g.translate(p.x, p.y); g.rotate(p.a + Math.PI / 2); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-9, -9, 25, 25); g.fillStyle = '#fff'; g.fillRect(-13, -13, 26, 26); g.fillStyle = '#1b1838'; g.font = '700 21px "Plex KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w, 0, 1); g.restore();
    }
  }
  pitLane(g, tr) {
    const p = tr.pit, sd = p.side, f = p.from, a = f + 120, b = f + p.len - 130, fill = (s0, s1, d0, d1, c, st = 20) => { this.poly(g, s0, s1, sd * d0, sd * d1, st); g.fillStyle = c; g.fill(); };
    fill(a - 26, b + 26, 76, 142, '#7d808c');
    g.save(); g.translate(7, 11); fill(a, b, 140, 206, 'rgba(15,20,30,.3)'); g.restore();
    fill(a, b, 140, 206, '#e9e7ef'); fill(a, b, 186, 206, '#c9c5d6');
    const n = 9, w = (b - a) / n, own = u => [0, 1].find(i => Math.abs(u - p.box[i]) < w / 2);
    for (let i = 0; i < n; i++) { const t = own(a + (i + .5) * w - f); fill(a + i * w + 4, a + (i + 1) * w - 4, 140, 148, t === undefined ? '#4c4a60' : this.teams[t].c, 12); fill(a + i * w - 1, a + i * w + 1, 140, 206, 'rgba(40,35,80,.18)', 2); }
    [0, 1].forEach(i => { fill(f + p.box[i] - 26, f + p.box[i] + 26, 151, 183, this.teams[i].c, 12); this.text(g, `${i + 1}P`, f + p.box[i], sd * 167, 23, this.teams[i].ink); });
    g.lineCap = 'butt'; const line = (w, c) => { g.beginPath(); for (let u = 0; u <= p.len; u += 5) { const q = tr.at(f + u, tr.pitOffset(u, sd * 20, -1)); g.lineTo(q.x, q.y); } g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
    line(38, '#fbfbf7'); line(34, '#6a6d79');
    fill(f + 160, f + p.len - 180, HW + 22, HW + 29, '#fbfbf7'); for (let u = 166; u < p.len - 190; u += 22) fill(f + u, f + u + 11, HW + 22, HW + 29, '#e2374a', 11);
    for (const u of [p.limA + 8, p.limB]) fill(f + u, f + u + 5, 78, 110, '#ffd21f', 5);
    [0, 1].forEach(i => { const u = p.box[i], y = p.lane + p.bay; this.poly(g, f + u - 36, f + u + 36, y - 17, y + 17, 10); g.fillStyle = 'rgba(255,255,255,.14)'; g.fill(); g.strokeStyle = this.teams[i].c; g.lineWidth = 3.4; g.stroke(); });
  }
  pitMouth(g, tr) {
    const p = tr.pit, sd = p.side, f = p.from; g.save(); g.setLineDash([12, 9]); g.strokeStyle = '#ffd21f'; g.lineWidth = 4;
    for (const [u0, u1] of [[2, 66], [p.len - 66, p.len + 4]]) { g.beginPath(); for (let u = u0; u <= u1; u += 4) { const q = tr.at(f + u, sd * (HW - 2)); g.lineTo(q.x, q.y); } g.stroke(); } g.restore();
    this.text(g, 'PIT', f - 22, sd * 20, 22, '#ffd21f');
  }

  // ---------- 풍경 ----------
  scenery(g, tr, th) {
    if (th.lake) { this.lake(g, th.lake, th.water[0], th.water[1], th.shore); (th.boats || []).forEach(b => { g.save(); g.translate(b[0], b[1]); g.scale(1.7, 1.7); this.boat(g, 0, 0, b[2]); g.restore(); }); }
    return [];
  }
  clear(x, y, m) { const tr = this.track, r2 = (HW + RUNOFF + m) ** 2; for (let i = 0; i < tr.N; i += 6) if ((tr.X[i] - x) ** 2 + (tr.Y[i] - y) ** 2 < r2) return false; return true; }
  inLake(x, y, m) { const L = THEMES[this.track.id].lake; if (!L) return false; let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const [a, b] = L[i], [p, q] = L[j]; if (b > y !== q > y && x < (p - a) * (y - b) / (q - b) + a) c = !c; const t = Math.max(0, Math.min(1, ((x - p) * (a - p) + (y - q) * (b - q)) / ((a - p) ** 2 + (b - q) ** 2))); if (Math.hypot(x - p - t * (a - p), y - q - t * (b - q)) < m) return true; } return c; }
  // 관중석과 광고판은 트랙을 바라보게 세운다
  stands(g, tr, rnd, blocks) {
    const put = (s, side, w, h) => { const p = tr.at(s, side * (HW + RUNOFF + 18 + h / 2)); for (const q of [-w / 2, -w / 4, 0, w / 4, w / 2]) { const e = tr.at(s + q, side * (HW + RUNOFF + 18 + h)); if (!this.clear(e.x, e.y, h * .5) || this.inLake(e.x, e.y, 20) || Math.abs(tr.kAt(s + q)) > 1 / 900) return false; } g.save(); g.translate(p.x, p.y); g.rotate(p.a + (side > 0 ? Math.PI : 0)); this.stand(g, -w / 2, -h / 2, w, h, rnd); g.restore(); blocks.push([p.x, p.y, w / 2 + 14, p.a, h / 2 + 14]); return true; };
    const sd = tr.pit.side; put(-190, -sd, 330, 92); put(190, -sd, 330, 92); put(560, -sd, 260, 78); put(-520, -sd, 200, 78);
    let n = 0; for (let s = 1100; s < tr.L - 900 && n < 7; s += 130) for (const side of [1, -1]) if (put(s, side, 210, 74)) { n++; s += 620; break; }
    let ai = 0; for (const c of tr.corners) for (const f of [.3, .7]) {
      const s = c.from + (c.to - c.from) * f, side = -c.dir, q = tr.at(s, side * (HW + RUNOFF + 24)); if (!this.clear(q.x, q.y, 6)) continue;
      const i = ai++, w = ADS[i % ADS.length]; g.save(); g.translate(q.x, q.y); g.rotate(q.a + (side > 0 ? Math.PI : 0)); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-52, -11, 112, 30); g.fillStyle = ['#2a2552', '#e2374a', '#fff', '#ffc21a'][i % 4]; g.fillRect(-56, -15, 112, 30); g.fillStyle = i % 4 > 1 ? '#2a2552' : '#fff'; g.font = '22px "Black Han Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w, 0, 1); g.restore(); blocks.push([q.x, q.y, 62, q.a, 22]);
    }
  }
  woods(g, tr, th, rnd, blocks) {
    const p = tr.pit, P = [.12, .3, .5, .7, .88].map(f => tr.at(p.from + p.len * f, p.side * 170)), list = [];
    for (let i = 0; i < th.trees * 9 && list.length < th.trees; i++) {
      const x = this.x0 + 34 + rnd() * (this.W - 68), y = this.y0 + 34 + rnd() * (this.H - 68), r = 15 + rnd() * 17;
      if (!th.pine && Math.sin(x * .006) + Math.cos(y * .009 + x * .002) < -.2 + rnd() * .8) continue;
      if (!this.clear(x, y, r + 12) || this.inLake(x, y, r + 16) || P.some(q => Math.hypot(q.x - x, q.y - y) < 120 + r)) continue;
      if (blocks.some(([bx, by, hw, a, hh]) => { const u = (x - bx) * Math.cos(a) + (y - by) * Math.sin(a), v = -(x - bx) * Math.sin(a) + (y - by) * Math.cos(a); return Math.abs(u) < hw + r && Math.abs(v) < hh + r; })) continue;
      list.push([x, y, r, rnd()]);
    }
    for (const [x, y, r] of list) { g.fillStyle = 'rgba(15,35,25,.26)'; g.beginPath(); g.ellipse(x + r * .5, y + r * .55, r * 1.02, r * .86, .5, 0, 7); g.fill(); }
    for (const [x, y, r, q] of list) this.tree(g, x, y, r, th, q);
  }
  tree(g, x, y, r, th, q) {
    const c = th.tree[Math.floor(q * 3)];
    if (th.pine) {
      for (let l = 0; l < 3; l++) { const R = r * (1 - l * .3); g.fillStyle = l === 2 ? '#5c9c6f' : th.tree[Math.min(2, l + (q > .5 ? 1 : 0))]; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + q * 3, m = i % 2 ? R * .72 : R; g.lineTo(x + Math.cos(a) * m - l * .8, y + Math.sin(a) * m - l * 1.1); } g.closePath(); g.fill(); }
    } else if (th.palm && q > .55) {
      g.strokeStyle = c; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + q * 9; g.lineWidth = r * .32; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7, x + Math.cos(a + .3) * r * 1.15, y + Math.sin(a + .3) * r * 1.15); g.stroke(); } g.fillStyle = '#a8733c'; g.beginPath(); g.arc(x, y, r * .2, 0, 7); g.fill();
    } else {
      g.fillStyle = c; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + q * 5; g.moveTo(x + Math.cos(a) * r * .5 + r * .55, y + Math.sin(a) * r * .5); g.arc(x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, r * .55, 0, 7); } g.fill();
      g.fillStyle = 'rgba(255,255,190,.2)'; g.beginPath(); g.arc(x - r * .28, y - r * .3, r * .46, 0, 7); g.fill();
    }
  }
  lake(g, pts, c1, c2, shore) {
    const p = new Path2D(), n = pts.length; for (let i = 0; i <= n; i++) { const a = pts[i % n], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; i ? p.quadraticCurveTo(a[0], a[1], mx, my) : p.moveTo(mx, my); }
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c2); gr.addColorStop(1, c1);
    g.lineJoin = 'round'; g.strokeStyle = shore; g.lineWidth = 34; g.stroke(p); g.fillStyle = gr; g.fill(p); g.save(); g.clip(p); g.strokeStyle = 'rgba(0,30,60,.16)'; g.lineWidth = 16; g.stroke(p); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 3; g.lineCap = 'round';
    let q = 3; const N = (x1 - x0) * (y1 - y0) / 3600; for (let i = 0; i < N; i++) { q = (q * 16807) % 2147483647; const x = x0 + q % 9973 / 9973 * (x1 - x0), y = y0 + q % 7919 / 7919 * (y1 - y0), l = 10 + q % 12; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l, y - 5, x + l * 2, y); g.stroke(); } g.restore();
  }
  boat(g, x, y, a) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(0,40,60,.25)'; g.beginPath(); g.ellipse(2, 6, 20, 7, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(20, 0); g.quadraticCurveTo(8, -8, -17, -6); g.lineTo(-17, 6); g.quadraticCurveTo(8, 8, 20, 0); g.fill(); g.fillStyle = '#c98b4b'; g.fillRect(-13, -4, 17, 8); g.fillStyle = '#e2374a'; g.beginPath(); g.moveTo(8, 0); g.lineTo(-12, -13); g.lineTo(-8, 0); g.fill(); g.restore(); }
  stand(g, x, y, w, h, rnd) {
    g.fillStyle = 'rgba(15,20,30,.28)'; g.fillRect(x + 8, y + 10, w, h); g.fillStyle = '#b9b6c9'; g.fillRect(x, y, w, h);
    const rows = Math.floor((h - 18) / 11), cols = Math.floor((w - 10) / 10), cs = ['#e2374a', '#2b5cf0', '#ffc21a', '#fff', '#10b39d', '#2a2552', '#ff8a5c'];
    for (let r = 0; r < rows; r++) { g.fillStyle = r % 2 ? '#a5a1ba' : '#b0adc3'; g.fillRect(x + 4, y + 15 + r * 11, w - 8, 11); for (let c = 0; c < cols; c++) if (rnd() > .16) { g.fillStyle = cs[Math.floor(rnd() * cs.length)]; g.fillRect(x + 7 + c * 10, y + 18 + r * 11, 6.5, 5.5); g.fillStyle = '#e8b990'; g.beginPath(); g.arc(x + 10.2 + c * 10, y + 17.4 + r * 11, 2.5, 0, 7); g.fill(); } }
    g.fillStyle = '#fdfdfb'; g.fillRect(x - 5, y - 5, w + 10, 17); g.fillStyle = '#e2374a'; for (let i = 0; i < w + 10; i += 34) g.fillRect(x - 5 + i, y - 5, Math.min(17, w + 10 - i), 17); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x - 5, y + 8, w + 10, 4);
  }

  // ---------- 움직이는 것 ----------
  puff(o) { if (this.parts.length < 260) this.parts.push(Object.assign({ t: 0, life: .6, r: 4, gr: 14, vx: 0, vy: 0, a: .5, c: '#fff' }, o)); }
  sparks(x, y, n = 10) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 60 + Math.random() * 160; this.puff({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.8, gr: -3, life: .35, a: 1, c: Math.random() < .5 ? '#ffd66b' : '#ff8f3d' }); } }

  fx(race, dt) {
    const g = this.sg;
    if ((this.fade = (this.fade || 0) + dt) > 3) { this.fade = 0; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 0, this.skid.width, this.skid.height); g.restore(); }
    for (const c of race.cars) {
      const cs = Math.cos(c.a), sn = Math.sin(c.a), W = (x, y) => [c.x + cs * x - sn * y, c.y + sn * x + cs * y], vx = cs * c.v, vy = sn * c.v;
      const L = W(-14.6 * CAR, -7.9 * CAR), R = W(-14.6 * CAR, 7.9 * CAR), was = c.skid, off = c.mode === 'off'; c.skid = null;
      const hot = off ? 0 : Math.max(Math.min(1, c.slide * 1.3), c.brk && c.v > 170 && c.mode === 'race' ? .32 : 0, c.thr && c.v < 90 && c.v > 6 && race.time < 4 ? .8 : 0);
      if (hot > .1) {
        if (was && Math.hypot(L[0] - was[0][0], L[1] - was[0][1]) < 30) { g.strokeStyle = `rgba(18,16,24,${.04 + hot * .16})`; g.lineWidth = 4; g.lineCap = 'butt'; g.beginPath(); g.moveTo(...was[0]); g.lineTo(...L); g.moveTo(...was[1]); g.lineTo(...R); g.stroke(); }
        c.skid = [L, R]; if (Math.random() < hot * dt * 46) { const p = Math.random() < .5 ? L : R; this.puff({ x: p[0], y: p[1], vx: vx * .15, vy: vy * .15, r: 5, gr: 34, life: .75, a: .4 * hot + .1, c: '#f2f0f4' }); }
      }
      if (off && c.v > 25 && Math.random() < dt * 90) { const p = Math.random() < .5 ? L : R; this.puff({ x: p[0], y: p[1], vx: (Math.random() - .5) * 70, vy: (Math.random() - .5) * 70, r: 6, gr: 30, life: .8, a: .7, c: '#c9b083' }); }
      if (c.ersOn && c.thr) { const p = W(-25 * CAR, 0); this.puff({ x: p[0], y: p[1], r: 5, gr: -9, life: .32, a: .8, c: '#5ff2ff', vx: vx * .3, vy: vy * .3 }); }
      if (c.drs === 'open' && Math.random() < dt * 34) { const p = W(-23, Math.random() < .5 ? -9 : 9); this.puff({ x: p[0], y: p[1], r: 1.8, gr: 0, life: .26, a: .8, c: '#a5ffc6', vx: vx * .3, vy: vy * .3 }); }
    }
  }

  // ahead: 마지막 물리 계산 뒤로 흐른 시간. 그만큼 앞당겨 그려야 화면이 떨리지 않는다
  draw(race, dt, now, ahead = 0) {
    this.parts = this.parts.filter(p => (p.t += dt) < p.life); for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; p.vy *= .97; }
    const pos = race.cars.map(c => { const o = c.off, a = c.mode === 'pit' ? c.a : this.track.at(c.s).a; return o ? (o.t < STUN ? { x: c.x + o.vx * ahead, y: c.y + o.vy * ahead } : { x: c.x, y: c.y }) : { x: c.x + Math.cos(a) * c.v * ahead, y: c.y + Math.sin(a) * c.v * ahead }; });
    for (const i of [0, 1]) this.half(race, i, pos, dt, now);
    const g = this.g; g.setTransform(this.r, 0, 0, this.r, 0, 0); g.fillStyle = '#1c1840'; g.fillRect(this.w / 2 - 3 * this.k, 0, 6 * this.k, this.h);
  }
  half(race, i, pos, dt, now) {
    const g = this.g, tr = this.track, c = race.cars[i], P = pos[i], r = this.r, k = this.k, X0 = i * this.w / 2, cx = X0 + this.w / 4, cy = this.oy + 600 * k;
    const ta = tr.at(c.s + (c.mode === 'off' ? 0 : 30 + c.v * .2)).a, tz = c.mode === 'pit' ? 1.35 : 1.5 - .44 * Math.min(1, c.v / 430);
    let q = this.cam[i]; if (!q) q = this.cam[i] = { x: P.x, y: P.y, a: ta, z: tz, shake: 0 };
    const f = 1 - Math.exp(-dt * 16); q.x += (P.x - q.x) * f; q.y += (P.y - q.y) * f; q.a += Math.atan2(Math.sin(ta - q.a), Math.cos(ta - q.a)) * (1 - Math.exp(-dt * 5)); q.z += (tz - q.z) * (1 - Math.exp(-dt * 1.8)); q.shake = Math.max(0, q.shake - dt * 2.4);
    const sh = calm ? 0 : (q.shake * q.shake * 16 + (c.slide > .3 && c.mode === 'race' ? c.slide * 2.2 : 0)) * k, S = k * q.z, sx = Math.sin(now * 61) * sh, sy = Math.cos(now * 53) * sh, rot = -Math.PI / 2 - q.a, cs = Math.cos(rot) * S, sn = Math.sin(rot) * S;
    const scr = (x, y) => [cx + sx + (x - q.x) * cs - (y - q.y) * sn, cy + sy + (x - q.x) * sn + (y - q.y) * cs];
    g.save(); g.setTransform(r, 0, 0, r, 0, 0); g.beginPath(); g.rect(X0, 0, this.w / 2, this.h); g.clip();
    g.transform(cs, sn, -sn, cs, cx + sx, cy + sy); g.translate(-q.x, -q.y);
    const R = Math.hypot(this.w / 2, this.h) / S; g.fillStyle = this.ground; g.fillRect(q.x - R, q.y - R, R * 2, R * 2);
    g.drawImage(this.base, this.x0, this.y0, this.W, this.H); g.drawImage(this.skid, this.x0, this.y0, this.W, this.H);
    // 피트에서 기다리는 크루
    race.cars.forEach((e, j) => {
      const z = e.pit; if (!z && !e.box) return; const p = tr.pit, B = tr.at(p.from + p.box[j], p.lane + p.bay), t = this.teams[j], busy = z && z.stage === 'stop'; g.save(); g.translate(B.x, B.y); g.rotate(B.a);
      for (const x of [-18, 18]) for (const y of [-1, 1]) for (const d of [-1, 1]) { const X = x + d * 5, Y = y * (busy ? 16 : 20) + (busy ? Math.sin(now * 22 + x + y * 2 + d) * 1.5 : 0); g.fillStyle = t.c3; g.beginPath(); g.ellipse(X, Y, 3.6, 2.9, 0, 0, 7); g.fill(); g.fillStyle = t.c; g.beginPath(); g.arc(X, Y, 2.4, 0, 7); g.fill(); } g.restore();
    });
    for (const p of this.parts) { g.globalAlpha = p.a * (1 - p.t / p.life); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, Math.max(.4, p.r + p.gr * p.t), 0, 7); g.fill(); } g.globalAlpha = 1;
    for (const j of [1 - i, i]) { const e = race.cars[j], Z = pos[j]; g.save(); g.translate(Z.x + 3, Z.y + 5); g.rotate(e.a); g.scale(CAR, CAR); g.fillStyle = 'rgba(8,8,24,.32)'; g.beginPath(); g.roundRect(-23, -9.5, 45, 19, 4); g.fill(); g.restore(); }
    for (const j of [1 - i, i]) { const e = race.cars[j], Z = pos[j]; g.save(); g.translate(Z.x, Z.y); g.rotate(e.a); g.scale(CAR, CAR); drawCar(g, { team: this.teams[j], comp: e.tyre.comp, wear: e.tyre.wear, steer: e.steer || 0, drs: e.drs === 'open', ers: e.ersOn && Math.sin(now * 40) > -.3, brk: e.brk, num: j + 1 }); g.restore(); }
    // ---- 여기부터는 화면 좌표: 항상 똑바로 보이는 표시 ----
    g.setTransform(r, 0, 0, r, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle';
    const go = Math.min(1, Math.max(0, (c.v - 330) / 170)); if (go > 0 && !calm && c.mode === 'race') { g.strokeStyle = c.ersOn ? '#8ff6ff' : '#fff'; g.lineWidth = 2 * k; g.globalAlpha = go * .42; g.beginPath(); for (let n = 0; n < 14; n++) { const h = (n * 137.5) % 100 / 100, x = X0 + (n % 2 ? h * .24 : 1 - h * .24) * this.w / 2, y = ((now * (1.5 + h) + h * 7) % 1) * this.h * 1.2 - this.h * .1; g.moveTo(x, y); g.lineTo(x, y + (50 + 80 * go) * k); } g.stroke(); g.globalAlpha = 1; }
    const own = scr(P.x, P.y);
    if (race.phase === 'race' && c.mode === 'race') this.sign(g, race, c, scr, k);
    // 미끄러지는 정도: 고리가 다 차면 탈선
    if (c.slide > .04 && c.mode === 'race') { const s = Math.min(1, c.slide), rr = 56 * k; g.lineWidth = 8 * k; g.strokeStyle = 'rgba(28,24,64,.55)'; g.beginPath(); g.arc(own[0], own[1], rr, 0, 7); g.stroke(); g.strokeStyle = s > .55 ? '#ff3b4e' : '#ffd21f'; g.beginPath(); g.arc(own[0], own[1], rr, -Math.PI / 2, -Math.PI / 2 + s * 6.283); g.stroke(); }
    for (const j of [0, 1]) { const o = race.cars[j].off; if (!o) continue; const p = scr(pos[j].x, pos[j].y); for (let n = 0; n < 5; n++) { const a = now * 4.5 + n * 1.2566, x = p[0] + Math.cos(a) * 46 * k, y = p[1] - 14 * k + Math.sin(a) * 15 * k; this.star(g, x, y, (9 + 2 * Math.sin(a)) * k); } }
    const oc = race.cars[1 - i], T = this.teams[1 - i], p = scr(pos[1 - i].x, pos[1 - i].y), y = p[1] - 60 * k;
    if (p[0] > X0 - 30 && p[0] < X0 + this.w / 2 + 30 && y > -20 && y < this.h) { g.fillStyle = T.c; g.strokeStyle = '#fff'; g.lineWidth = 2.4 * k; g.beginPath(); g.roundRect(p[0] - 23 * k, y - 13 * k, 46 * k, 26 * k, 6 * k); g.fill(); g.stroke(); g.fillStyle = T.ink; g.font = `700 ${19 * k}px "Plex KR",sans-serif`; g.fillText(`${2 - i}P`, p[0], y + 1 * k); }
    g.restore();
  }
  star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * .6283 - 1.571, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = '#ffd21f'; g.strokeStyle = '#1c1840'; g.lineWidth = r * .22; g.stroke(); g.fill(); }
  // 다음 코너 입구에 뜨는 속도 표지. 지금 타이어로 버틸 수 있는 속도라서 닳을수록 숫자가 내려간다
  sign(g, race, c, scr, k) {
    const tr = this.track, n = nextCorner(tr, c.s); if (!n || n.dist > 620) return; const p = tr.at(n.c.from + 6, -n.c.dir * (HW + 6)), [x, y0] = scr(p.x, p.y), lo = this.oy + 92 * k, y = Math.max(lo, y0), w = 104 * k, h = 42 * k, X0 = c.i * this.w / 2, X = Math.max(X0 + w / 2 + 12 * k, Math.min(X0 + this.w / 2 - w / 2 - 12 * k, x));
    if (y > this.oy + 545 * k) return; const v = Math.round(Math.sqrt(LAT * race.grip(c) / n.c.k) * KMH);
    g.fillStyle = 'rgba(12,10,40,.3)'; g.beginPath(); g.roundRect(X - w / 2, y - h / 2 + 4 * k, w, h, 8 * k); g.fill(); g.fillStyle = '#fff'; g.strokeStyle = '#e2374a'; g.lineWidth = 4 * k; g.beginPath(); g.roundRect(X - w / 2, y - h / 2, w, h, 8 * k); g.fill(); g.stroke();
    g.fillStyle = '#1c1840'; g.font = `700 ${27 * k}px "Plex KR",sans-serif`; g.fillText(v, X + (n.c.dir > 0 ? -14 : 14) * k, y + 1.5 * k);
    const ax = X + n.c.dir * 32 * k, d = n.c.dir; g.strokeStyle = '#e2374a'; g.lineWidth = 5.5 * k; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(ax - d * 5 * k, y - 10 * k); g.lineTo(ax + d * 5 * k, y); g.lineTo(ax - d * 5 * k, y + 10 * k); g.stroke();
  }
}
// s 앞의 첫 코너(지금 도는 중이면 그 코너)
function nextCorner(tr, s) { let b = null; for (const c of tr.corners) { let d = c.from - s; if (s > c.from && s < c.to - 30) d = 0; else if (d < 0) d += tr.L; if (!b || d < b.dist) b = { c, dist: d }; } return b; }

// ---------- 미니맵 ----------
class MiniMap {
  constructor(cv) { this.cv = cv; this.bg = document.createElement('canvas'); }
  set(tr, teams, r) {
    this.tr = tr; this.teams = teams; const W = 292, H = 176, xs = [...tr.X], ys = [...tr.Y], x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, z = this.z = Math.min((W - 44) / w, (H - 40) / h); this.r = r;
    this.ox = W / 2 - (x0 + w / 2) * z; this.oy = H / 2 - (y0 + h / 2) * z; for (const c of [this.cv, this.bg]) { c.width = W * r; c.height = H * r; }
    const g = this.bg.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.lineJoin = 'round'; const line = (f, a, b, w, c) => { g.beginPath(); for (let s = a; s <= b; s += 10) { const p = f(s); g.lineTo(p.x * z + this.ox, p.y * z + this.oy); } g.lineWidth = w; g.strokeStyle = c; g.stroke(); }, on = s => tr.at(s);
    const P = tr.pit; line(u => tr.at(P.from + u, tr.pitOffset(u, 0, -1) * 1.5), 0, P.len, 2.5, '#ffd21f'); line(on, 0, tr.L + 10, 13, '#fff'); line(on, 0, tr.L + 10, 8.5, '#4a4672'); for (const d of tr.drs) line(on, d.from, d.from + d.len, 3, '#4be384');
    const a = tr.at(0, -150), b = tr.at(0, 150); g.beginPath(); g.moveTo(a.x * z + this.ox, a.y * z + this.oy); g.lineTo(b.x * z + this.ox, b.y * z + this.oy); g.lineWidth = 4; g.strokeStyle = '#e2374a'; g.stroke();
  }
  draw(race, now) {
    const g = this.cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cv.width, this.cv.height); g.drawImage(this.bg, 0, 0); g.setTransform(this.r, 0, 0, this.r, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 13px "Plex KR",sans-serif';
    for (const i of [1 - race.leader, race.leader]) { const c = race.cars[i], t = this.teams[i], p = c.mode === 'pit' ? this.tr.at(c.s, c.d * 1.5) : c, x = p.x * this.z + this.ox, y = p.y * this.z + this.oy; if (c.off && Math.sin(now * 18) < -.2) continue; g.beginPath(); g.arc(x, y, 9.5, 0, 7); g.fillStyle = t.c; g.fill(); g.lineWidth = 2.2; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = t.ink; g.fillText(i + 1, x, y + .8); }
  }
}
