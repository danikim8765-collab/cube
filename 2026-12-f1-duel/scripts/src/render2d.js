// 서킷 화면. 고정 그림(배경), 타이어 자국, 움직이는 것을 세 장의 캔버스에 나눠 그린다.
const THEMES = {
  haneul: { ground: '#78b04c', ground2: '#6fa845', run: '#93c364', gravel: '#dcc89a', asphalt: '#565863', tree: ['#3f7f3b', '#4d9145', '#5da150'], barrier: '#f3f3ee', trees: 150, tint: null },
  solgogae: { ground: '#4f8f56', ground2: '#48864f', run: '#6aa869', gravel: '#c9b48a', asphalt: '#4f525e', tree: ['#1f5a3d', '#286a48', '#347a54'], barrier: '#eef0ea', trees: 420, pine: true, tint: null },
  noeul: { ground: '#e3c994', ground2: '#ddc18a', run: '#efdcae', gravel: '#fbeccb', asphalt: '#5b5663', tree: ['#5b8a4a', '#6f9c52', '#86ac5c'], barrier: '#fff4e4', trees: 170, palm: true, water: ['#2f8fa8', '#56b4bd'], tint: 'rgba(255,140,60,.1)' },
};
const ADS = ['바삭치킨', '쌩쌩타이어', '두둑은행', '참새통신', '호호라면', '번쩍전자', '달달커피'];

class View {
  constructor(base, skid, live) {
    this.c = [base, skid, live]; this.g = this.c.map(c => c.getContext('2d'));
    this.parts = []; this.flash = [];
  }
  resize() {
    const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio || 1, 2);
    this.w = w; this.h = h; this.r = r;
    this.k = Math.min(w / 1600, h / 900); this.ox = (w - 1600 * this.k) / 2; this.oy = (h - 900 * this.k) / 2;
    for (const c of this.c) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
    this.g.forEach(g => this.world(g));
  }
  world(g) { g.setTransform(this.k * this.r, 0, 0, this.k * this.r, this.ox * this.r, this.oy * this.r); }
  clear(i) { const g = this.g[i]; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c[i].width, this.c[i].height); this.world(g); }

  setRace(track, teams) { this.track = track; this.teams = teams; this.parts = []; this.clear(1); this.paint(); }

  paint() {
    const g = this.g[0], tr = this.track, th = THEMES[tr.id];
    this.clear(0);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const x0 = -this.ox / this.k, y0 = -this.oy / this.k, x1 = 1600 - x0, y1 = 900 - y0;
    // 땅과 깎은 줄무늬
    g.fillStyle = th.ground; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = th.ground2;
    for (let q = -1400; q < 2800; q += 92) { g.beginPath(); g.moveTo(q, y0); g.lineTo(q + 46, y0); g.lineTo(q + 46 - (y1 - y0) * .5, y1); g.lineTo(q - (y1 - y0) * .5, y1); g.fill(); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,30,0,.07)'; g.fillRect(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 2 + rnd() * 3, 1.5); }
    this.stands = [];
    const main = new Path2D(); for (let i = 0; i < tr.N; i++) main.lineTo(tr.X[i], tr.Y[i]); main.closePath();
    this.path = main;
    this.scenery(g, tr, th, rnd);
    g.lineJoin = 'round';
    const stroke = (w, c) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(main); };
    // 벽과 그림자, 안전지대
    g.save(); g.translate(3, 5); stroke((HW + RUNOFF) * 2 + 9, 'rgba(20,30,20,.25)'); g.restore();
    stroke((HW + RUNOFF) * 2 + 9, '#8e929c'); stroke((HW + RUNOFF) * 2 + 6, th.barrier); stroke((HW + RUNOFF) * 2, th.run);
    this.band(g, tr, th, rnd);
    this.pitLane(g, tr, th);
    // 아스팔트
    stroke(HW * 2 + 3, '#fbfbf7'); stroke(HW * 2 - 4, th.asphalt);
    g.save(); g.globalAlpha = .1; stroke(34, '#15151d'); g.globalAlpha = .1; stroke(18, '#15151d'); g.restore();
    for (let i = 0; i < 3200; i++) { const p = tr.at(rnd() * tr.L, (rnd() - .5) * (HW * 2 - 6)); g.fillStyle = i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.09)'; g.fillRect(p.x, p.y, 1.8, 1.8); }
    this.kerbs(g, tr); this.markings(g, tr);
    this.pitMouth(g, tr, th);
    if (th.tint) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; const q = g.createLinearGradient(0, 0, this.c[0].width, this.c[0].height); q.addColorStop(0, '#ffeeda'); q.addColorStop(1, '#ffd3bd'); g.fillStyle = q; g.fillRect(0, 0, this.c[0].width, this.c[0].height); g.restore(); }
  }

  poly(g, s0, s1, d0, d1, step = 5) {
    const tr = this.track; g.beginPath();
    const n = Math.max(1, Math.ceil((s1 - s0) / step - .01));
    for (let i = 0; i <= n; i++) { const p = tr.at(s0 + (s1 - s0) * i / n, d0); g.lineTo(p.x, p.y); }
    for (let i = n; i >= 0; i--) { const p = tr.at(s0 + (s1 - s0) * i / n, d1); g.lineTo(p.x, p.y); }
    g.closePath();
  }
  corners() {   // [시작 s, 끝 s, 방향(+1 우회전), 최대 곡률]
    const tr = this.track, out = []; let st = null;
    for (let i = 0; i <= tr.N; i++) {
      const k = tr.K[i % tr.N], on = Math.abs(k) > 1 / 240;
      if (on && st && Math.sign(k) !== st.d) { st.b = i; out.push(st); st = null; }
      if (on) { st ||= { a: i, d: Math.sign(k), k: 0 }; st.k = Math.max(st.k, Math.abs(k)); }
      else if (st) { st.b = i; out.push(st); st = null; }
    }
    return out.map(q => [q.a * tr.h, q.b * tr.h, q.d, q.k]);
  }
  band(g, tr, th, rnd) {     // 코너 바깥 자갈밭
    for (const [a, b, d] of this.corners()) {
      this.poly(g, a - 14, b + 46, -d * (HW + 9), -d * (HW + RUNOFF - 1)); g.fillStyle = th.gravel; g.fill();
      for (let i = 0; i < (b - a) * .9; i++) { const p = tr.at(a - 10 + rnd() * (b - a + 50), -d * (HW + 11 + rnd() * (RUNOFF - 13))); g.fillStyle = i % 2 ? 'rgba(90,70,40,.22)' : 'rgba(255,255,255,.35)'; g.fillRect(p.x, p.y, 2, 2); }
    }
  }
  kerbs(g, tr) {
    const strip = (a, b, side) => { let i = 0; for (let s = a; s < b; s += 9, i++) { this.poly(g, s, Math.min(b, s + 9), side * (HW - 2), side * (HW + 7), 3); g.fillStyle = i % 2 ? '#fdfdf8' : '#e2374a'; g.fill(); } };
    for (const [a, b, d, k] of this.corners()) {
      strip(a + 6, b - 4, d);
      if (k > 1 / 170) strip(b - 26, b + 52, -d);
    }
  }
  markings(g, tr) {
    // 출발선
    for (let r = 0; r < 3; r++) for (let q = -7; q < 7; q++) { this.poly(g, r * 5, r * 5 + 5, q * 5, q * 5 + 5, 5); g.fillStyle = (r + q) & 1 ? '#fff' : '#1a1a22'; g.fill(); }
    // 출발 그리드
    g.strokeStyle = '#fff'; g.lineWidth = 2.4;
    for (const d of [-17, 17]) { const o = d * tr.firstTurn < 0 ? 0 : -tr.def.stagger; g.beginPath(); for (const [s, e] of [[-20, d - 13], [-1, d - 13], [-1, d + 13], [-20, d + 13]]) { const p = tr.at(s + o, e); g.lineTo(p.x, p.y); } g.stroke(); }
    // DRS 존
    tr.drs.forEach(z => {
      for (let s = 0; s < z.len; s += 22) for (const d of [-1, 1]) { this.poly(g, z.from + s, z.from + s + 12, d * (HW - 4.5), d * (HW - 8), 4); g.fillStyle = '#4be384'; g.fill(); }
      this.text(g, 'DRS', z.from + (z === tr.drs[0] ? 128 : 60), 0, 25, 'rgba(75,227,132,.75)');
      const p = tr.at(z.det, 0); g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.setLineDash([5, 5]); g.strokeStyle = 'rgba(75,227,132,.8)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -HW + 3); g.lineTo(0, HW - 3); g.stroke(); g.restore();
    });
    // 제동 표지판
    for (const [a, , d, k] of this.corners()) if (k > 1 / 135) for (const [m, w] of [[150, '3'], [100, '2'], [50, '1']]) {
      if (Math.abs(tr.kAt(a - m)) > 1 / 500) continue;
      const p = tr.at(a - m, -d * (HW + 17)); g.save(); g.translate(p.x, p.y); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-6, -6, 16, 16); g.fillStyle = '#fff'; g.fillRect(-8, -8, 16, 16); g.fillStyle = '#1b1838'; g.font = '700 13px "Plex KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w, 0, .5); g.restore();
    }
  }
  text(g, t, s, d, size, color, font = '"Black Han Sans"') {
    const p = this.track.at(s, d); g.save(); g.translate(p.x, p.y);
    g.rotate(p.a + (Math.cos(p.a) < -0.2 ? Math.PI : 0)); g.fillStyle = color; g.font = `${size}px ${font},sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore();
  }

  pitLane(g, tr, th) {
    const p = tr.pit, sd = p.side, f = p.from;
    // 피트 앞마당과 건물
    const a = f + 122, b = f + p.len - 140;
    this.poly(g, a - 20, b + 20, sd * (HW + RUNOFF - 2), sd * 126); g.fillStyle = '#7d808c'; g.fill();
    g.save(); g.translate(5, 8); this.poly(g, a, b, sd * 124, sd * 172, 20); g.fillStyle = 'rgba(15,20,30,.3)'; g.fill(); g.restore();
    this.poly(g, a, b, sd * 124, sd * 172, 20); g.fillStyle = '#e9e7ef'; g.fill();
    this.poly(g, a, b, sd * 156, sd * 172, 20); g.fillStyle = '#c9c5d6'; g.fill();
    const n = 12, w = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const own = this.boxTeam(a + i * w + w / 2 - f);
      this.poly(g, a + i * w + 3, a + (i + 1) * w - 3, sd * 124, sd * 130, 10); g.fillStyle = own ? own.c : '#4c4a60'; g.fill();
      this.poly(g, a + i * w + 1, a + i * w + 2.5, sd * 124, sd * 172, 1); g.fillStyle = 'rgba(40,35,80,.18)'; g.fill();
    }
    [0, 1].forEach(i => { this.poly(g, f + p.box[i] - 36, f + p.box[i] + 36, sd * 131, sd * 155, 10); g.fillStyle = this.teams[i].c; g.fill(); this.text(g, `${i + 1}P 피트`, f + p.box[i], sd * 143, 17, this.teams[i].ink); });
    // 레인
    g.lineCap = 'butt';
    const line = (w, c, dd = 0, u0 = 0, u1 = p.len) => { g.beginPath(); for (let u = u0; u <= u1; u += 5) { const q = tr.at(f + u, tr.pitOffset(u, sd * 20, -1) + dd); g.lineTo(q.x, q.y); } g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
    line(33, '#fbfbf7'); line(29, '#6a6d79');
    // 피트 월
    this.poly(g, f + 150, f + p.len - 178, sd * (HW + 23), sd * (HW + 28), 10); g.fillStyle = '#fbfbf7'; g.fill();
    for (let u = 156; u < p.len - 190; u += 16) { this.poly(g, f + u, f + u + 8, sd * (HW + 23), sd * (HW + 28), 8); g.fillStyle = '#e2374a'; g.fill(); }
    // 속도 제한선
    for (const u of [p.limA + 8, p.limB]) { this.poly(g, f + u, f + u + 4, sd * 70, sd * 98, 4); g.fillStyle = '#ffd21f'; g.fill(); }
    [0, 1].forEach(i => {
      const t = this.teams[i], u = p.box[i], y = p.lane + p.bay;
      this.poly(g, f + u - 27, f + u + 27, y - 13, y + 13, 9); g.fillStyle = 'rgba(255,255,255,.14)'; g.fill(); g.strokeStyle = t.c; g.lineWidth = 3; g.stroke();
    });
  }
  boxTeam(u) { const p = this.track.pit; return Math.abs(u - p.box[0]) < 24 ? this.teams[0] : Math.abs(u - p.box[1]) < 24 ? this.teams[1] : null; }
  pitMouth(g, tr) {
    const p = tr.pit, sd = p.side, f = p.from;
    g.save(); g.setLineDash([9, 7]); g.strokeStyle = '#ffd21f'; g.lineWidth = 3;
    for (const [u0, u1] of [[2, 62], [p.len - 62, p.len + 4]]) { g.beginPath(); for (let u = u0; u <= u1; u += 4) { const q = tr.at(f + u, sd * (HW - 1.5)); g.lineTo(q.x, q.y); } g.stroke(); }
    g.restore();
    this.text(g, 'PIT', f + 32, sd * 18, 21, '#ffd21f');
  }

  // ---------- 풍경 ----------
  scenery(g, tr, th, rnd) {
    const p = tr.pit, sd = p.side;
    const clearOf = (x, y, m) => {
      for (let i = 0; i < tr.N; i += 5) if ((tr.X[i] - x) ** 2 + (tr.Y[i] - y) ** 2 < (HW + RUNOFF + m) ** 2) return false;
      return true;
    };
    const inPit = (x, y, m) => { const q0 = tr.at(p.from + 80, sd * 60), q1 = tr.at(p.from + p.len - 90, sd * 178); return x > Math.min(q0.x, q1.x) - m && x < Math.max(q0.x, q1.x) + m && y > Math.min(q0.y, q1.y) - m && y < Math.max(q0.y, q1.y) + m; };
    const blocks = [];
    if (tr.id === 'haneul') {
      // 밭 두렁과 연못
      this.lake(g, [[640, 420], [760, 372], [880, 402], [960, 470], [930, 610], [840, 700], [720, 690], [650, 560]], '#3f93c9', '#7cc4e6', '#5c9a3e');
      blocks.push([630, 360, 340, 350]);
      this.stand(g, 210, 330, 190, 58, 0, rnd); this.stand(g, 1210, 330, 190, 58, 0, rnd);
      this.stand(g, 1270, 408, 0, 0, 0, rnd);
      this.sign(g, 800, 322, tr.name); blocks.push([600, 300, 400, 46], [200, 320, 210, 80], [1200, 320, 210, 80]);
    } else if (tr.id === 'solgogae') {
      this.stand(g, 1262, 440, 200, 56, 0, rnd); this.stand(g, 1262, 512, 200, 44, 0, rnd); blocks.push([1250, 428, 224, 136]);
      this.stand(g, 640, 706, 330, 48, 0, rnd); blocks.push([630, 696, 350, 66]);
      this.sign(g, 640, 328, tr.name); blocks.push([440, 304, 400, 44]);
      this.stand(g, 70, 84, 120, 70, 0, rnd); blocks.push([60, 74, 140, 96]);
    } else {
      // 노을 지는 만
      const sea = [[668, 470], [730, 420], [830, 395], [905, 420], [925, 500], [948, 620], [962, 742], [880, 748], [760, 745], [668, 742], [655, 690], [690, 580]];
      this.lake(g, sea, th.water[0], th.water[1], '#f3deb0'); blocks.push([640, 385, 320, 380]);
      this.boat(g, 780, 560, .3); this.boat(g, 868, 660, -.5); this.boat(g, 846, 480, 2.6);
      this.stand(g, 200, 330, 150, 60, 0, rnd); blocks.push([190, 316, 180, 90]);
      this.stand(g, 1330, 300, 90, 110, 0, rnd); blocks.push([1320, 290, 120, 130]);
      this.sign(g, 800, 330, tr.name); blocks.push([600, 306, 400, 46]);
    }
    // 광고판
    let ai = 0;
    for (const [a, b, d, k] of this.corners()) if (k > 1 / 160 && b - a > 60) {
      const s = (a + b) / 2, q = tr.at(s, -d * (HW + RUNOFF + 13));
      if (!clearOf(q.x, q.y, 3) || q.y < 60 || (q.y > 545 && (q.x < 490 || q.x > 1110)) || inPit(q.x, q.y, 10)) continue;
      const w = ADS[ai++ % ADS.length]; g.save(); g.translate(q.x, q.y); let an = q.a; if (Math.cos(an) < 0) an += Math.PI; g.rotate(an);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-33, -5, 70, 17); g.fillStyle = ['#2a2552', '#e2374a', '#fff', '#ffc21a'][ai % 4]; g.fillRect(-36, -9, 72, 17);
      g.fillStyle = ai % 4 > 1 ? '#2a2552' : '#fff'; g.font = '13px "Black Han Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w, 0, .5); g.restore();
      blocks.push([q.x - 38, q.y - 38, 76, 76]);
    }
    // 나무
    const x0 = -this.ox / this.k, y0 = -this.oy / this.k, X = 1600 - x0, Y = 900 - y0, area = ((X - x0) * (Y - y0)) / 1.44e6;
    const list = [];
    const hud = (x, y) => y > 566 && y < 900 && ((x > 0 && x < 466) || (x > 1134 && x < 1600));
    for (let i = 0; i < th.trees * area * 6 && list.length < th.trees * area; i++) {
      const x = x0 + rnd() * (X - x0), y = y0 + rnd() * (Y - y0), r = 9 + rnd() * 11;
      if (!clearOf(x, y, r + 5) || inPit(x, y, r + 6) || hud(x, y) || blocks.some(b => x > b[0] - r && x < b[0] + b[2] + r && y > b[1] - r && y < b[1] + b[3] + r)) continue;
      if (!th.pine && Math.sin(x * .011) + Math.cos(y * .017 + x * .004) < -.1 + rnd() * .8) continue;
      list.push([x, y, r, rnd()]);
    }
    list.sort((a, b) => a[1] - b[1]);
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
    const p = new Path2D(), n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; i ? p.quadraticCurveTo(a[0], a[1], mx, my) : p.moveTo(mx, my); } p.quadraticCurveTo(pts[0][0], pts[0][1], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
    const ys = pts.map(q => q[1]), gr = g.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys)); gr.addColorStop(0, c2); gr.addColorStop(1, c1);
    g.lineJoin = 'round'; g.strokeStyle = shore; g.lineWidth = 16; g.stroke(p); g.fillStyle = gr; g.fill(p);
    g.save(); g.clip(p); g.strokeStyle = 'rgba(0,30,60,.16)'; g.lineWidth = 9; g.stroke(p); g.strokeStyle = 'rgba(255,255,255,.38)'; g.lineWidth = 2; g.lineCap = 'round';
    let q = 3; for (let y = Math.min(...ys) + 22; y < Math.max(...ys); y += 21) for (let i = 0; i < 5; i++) { q = (q * 73 + 41) % 337; const x = pts[0][0] + q * 1; g.beginPath(); g.moveTo(x, y + q % 9); g.quadraticCurveTo(x + 8, y - 3 + q % 9, x + 16 + q % 14, y + q % 9); g.stroke(); }
    g.restore();
  }
  boat(g, x, y, a) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(0,40,60,.25)'; g.beginPath(); g.ellipse(2, 6, 20, 7, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(20, 0); g.quadraticCurveTo(8, -8, -17, -6); g.lineTo(-17, 6); g.quadraticCurveTo(8, 8, 20, 0); g.fill(); g.fillStyle = '#c98b4b'; g.fillRect(-13, -4, 17, 8); g.fillStyle = '#e2374a'; g.beginPath(); g.moveTo(8, 0); g.lineTo(-12, -13); g.lineTo(-8, 0); g.fill(); g.restore(); }
  sign(g, x, y, t) { g.save(); g.font = '30px "Black Han Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.82)'; g.fillText(t, x, y); g.restore(); }
  stand(g, x, y, w, h, a, rnd) {
    if (!w) return;
    g.fillStyle = 'rgba(15,20,30,.28)'; g.fillRect(x + 6, y + 9, w, h); g.fillStyle = '#b9b6c9'; g.fillRect(x, y, w, h);
    const rows = Math.floor((h - 12) / 8), cols = Math.floor((w - 8) / 7), cs = ['#e2374a', '#2b5cf0', '#ffc21a', '#fff', '#10b39d', '#2a2552', '#ff8a5c'];
    for (let r = 0; r < rows; r++) { g.fillStyle = r % 2 ? '#a5a1ba' : '#b0adc3'; g.fillRect(x + 3, y + 10 + r * 8, w - 6, 8); for (let c = 0; c < cols; c++) if (rnd() > .16) { g.fillStyle = cs[Math.floor(rnd() * cs.length)]; g.fillRect(x + 5 + c * 7, y + 12 + r * 8, 4, 3.5); g.fillStyle = '#e8b990'; g.beginPath(); g.arc(x + 7 + c * 7, y + 11.5 + r * 8, 1.6, 0, 7); g.fill(); } }
    g.fillStyle = '#fdfdfb'; g.fillRect(x - 4, y - 5, w + 8, 12); g.fillStyle = '#e2374a'; for (let i = 0; i < w + 8; i += 24) g.fillRect(x - 4 + i, y - 5, 12, 12); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x - 4, y + 4, w + 8, 3);
    this.stands.push([x, y, w, h]);
  }

  // ---------- 움직이는 것 ----------
  puff(o) { if (this.parts.length < 260) this.parts.push(Object.assign({ t: 0, life: .6, r: 4, gr: 14, vx: 0, vy: 0, a: .5, c: '#fff' }, o)); }
  fx(race, dt) {
    const g = this.g[1];
    // 오래된 타이어 자국은 서서히 지운다
    if ((this.fade = (this.fade || 0) + dt) > 3) { this.fade = 0; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, 0, this.c[1].width, this.c[1].height); g.restore(); }
    race.cars.forEach((c, i) => {
      const cs = Math.cos(c.a), sn = Math.sin(c.a), W = (x, y) => [c.x + cs * x - sn * y, c.y + sn * x + cs * y];
      const L = W(-14.6, -7.9), R = W(-14.6, 7.9), was = c.skid; c.skid = null;
      const lock = c.brk && c.v > 150 && c.mode === 'race', hot = Math.max(c.slide, lock ? .45 : 0, c.thr && c.v < 70 && c.v > 6 && race.time < 4 ? .8 : 0);
      if (hot > .1 && !c.off) {
        if (was && Math.hypot(L[0] - was[0][0], L[1] - was[0][1]) < 30) { g.strokeStyle = `rgba(18,16,24,${.03 + hot * .085})`; g.lineWidth = 3.4; g.lineCap = 'butt'; g.beginPath(); g.moveTo(...was[0]); g.lineTo(...L); g.moveTo(...was[1]); g.lineTo(...R); g.stroke(); }
        c.skid = [L, R];
        if (Math.random() < hot * dt * 46) { const p = Math.random() < .5 ? L : R; this.puff({ x: p[0], y: p[1], vx: c.vx * .15, vy: c.vy * .15, r: 4, gr: 24, life: .7, a: .3 * hot + .12, c: '#f2f0f4' }); }
      }
      if (c.off && c.v > 40 && c.mode !== 'pit' && Math.random() < dt * 46) { const p = Math.random() < .5 ? L : R; this.puff({ x: p[0], y: p[1], vx: -c.vx * .1 + (Math.random() - .5) * 40, vy: -c.vy * .1 + (Math.random() - .5) * 40, r: 3.5, gr: 20, life: .6, a: .6, c: '#c9b083' }); }
      if (c.ersOn && c.thr) { const p = W(-25, 0); this.puff({ x: p[0], y: p[1], r: 5, gr: -9, life: .32, a: .8, c: '#5ff2ff', vx: c.vx * .3, vy: c.vy * .3 }); }
      if (c.drs === 'open' && Math.random() < dt * 34) { const p = W(-23, Math.random() < .5 ? -9 : 9); this.puff({ x: p[0], y: p[1], r: 1.6, gr: 0, life: .26, a: .8, c: '#a5ffc6', vx: c.vx * .3, vy: c.vy * .3 }); }
      if (c.tyre.wear > .82 && c.mode === 'race' && Math.abs(c.steer) > .6 && c.v > 130 && Math.random() < dt * 16) this.puff({ x: L[0], y: L[1], r: 3, gr: 12, life: .5, a: .25, c: '#ddd' });
    });
  }
  sparks(x, y, n = 10) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 60 + Math.random() * 160; this.puff({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.8, gr: -3, life: .35, a: 1, c: Math.random() < .5 ? '#ffd66b' : '#ff8f3d' }); } }

  draw(race, dt, now) {
    this.clear(2); const g = this.g[2], tr = this.track;
    // 관중석 카메라 플래시
    if (Math.random() < dt * 5 && this.stands.length) { const s = this.stands[Math.floor(Math.random() * this.stands.length)]; this.flash.push([s[0] + 6 + Math.random() * (s[2] - 12), s[1] + 12 + Math.random() * (s[3] - 18), .12]); }
    this.flash = this.flash.filter(f => (f[2] -= dt) > 0); g.fillStyle = '#fff'; for (const f of this.flash) { g.beginPath(); g.arc(f[0], f[1], 3.5, 0, 7); g.fill(); }
    // 피트 크루(작게)
    race.cars.forEach((c, i) => {
      const q = c.pit; if (!q && !c.box) return;
      const p = tr.pit, P = tr.at(p.from + p.box[i], p.lane + p.bay), t = this.teams[i];
      g.save(); g.translate(P.x, P.y); g.rotate(P.a);
      const busy = q && q.stage === 'stop';
      for (const x of [-14, 14]) for (const y of [-1, 1]) for (const e of [-1, 1]) {
        const w = busy ? Math.sin(now * 22 + x + y * 2 + e) * 1.5 : 0;
        const X = x + e * 5, Y = y * (busy ? 13.5 : 16) + w; g.fillStyle = t.c3; g.beginPath(); g.ellipse(X, Y, 3.4, 2.7, 0, 0, 7); g.fill(); g.fillStyle = t.c; g.beginPath(); g.arc(X, Y, 2.2, 0, 7); g.fill();
      }
      g.restore();
    });
    // 입자
    this.parts = this.parts.filter(p => (p.t += dt) < p.life);
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; p.vy *= .97; g.globalAlpha = p.a * (1 - p.t / p.life); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, Math.max(.4, p.r + p.gr * p.t), 0, 7); g.fill(); }
    g.globalAlpha = 1;
    const order = race.leader === 0 ? [1, 0] : [0, 1];
    for (const i of order) { const c = race.cars[i]; g.save(); g.translate(c.x + 2.5, c.y + 4); g.rotate(c.a); g.fillStyle = 'rgba(8,8,24,.32)'; g.beginPath(); g.roundRect(-23, -9.5, 45, 19, 4); g.fill(); g.restore(); }
    for (const i of order) {
      const c = race.cars[i]; g.save(); g.translate(c.x, c.y); g.rotate(c.a);
      drawCar(g, { team: this.teams[i], comp: c.tyre.comp, wear: c.tyre.wear, steer: c.steer, drs: c.drs === 'open', ers: c.ersOn && Math.sin(now * 40) > -.3, brk: c.brk, num: i + 1 });
      g.restore();
    }
    // 이름표
    for (const i of order) {
      const c = race.cars[i], t = this.teams[i], o = race.cars[1 - i];
      let dy = -29; if (Math.abs(c.x - o.x) < 40 && c.y > o.y && c.y - o.y < 44) dy = 29;
      g.save(); g.translate(c.x, c.y + dy); g.fillStyle = t.c; g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.beginPath(); g.roundRect(-15, -8.5, 30, 17, 4); g.fill(); g.stroke();
      g.beginPath(); if (dy < 0) { g.moveTo(-4, 8.8); g.lineTo(0, 13); g.lineTo(4, 8.8); } else { g.moveTo(-4, -8.8); g.lineTo(0, -13); g.lineTo(4, -8.8); } g.fill();
      g.fillStyle = t.ink; g.font = '700 13px "Plex KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${i + 1}P`, 0, .8); g.restore();
    }
  }
}
