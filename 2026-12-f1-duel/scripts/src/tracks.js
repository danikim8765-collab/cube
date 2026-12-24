// 서킷 데이터와 중심선 만들기. 차는 중심선을 따라 저절로 달리므로 위치는 거리 s 하나로 정해진다.
const HW = 40;          // 트랙 반폭
const RUNOFF = 80;      // 트랙 끝에서 벽까지 (탈선하면 여기로 튕겨 나간다)

const TRACK_DEFS = [
  {
    id: 'haneul', name: '하늬벌 스피드웨이', kind: '고속형',
    note: '직선이 길어 DRS와 슬립스트림이 강해요. 큰 코너를 얼마나 덜 떼고 도는지가 승부예요.',
    wear: 0.95, laps: { 3: 8, 4: 11, 5: 13 },
    // [x, y, 모서리 반지름], 달리는 순서대로
    pts: [[280,260,190],[2480,260,240],[2540,1000,210],[1960,1080,190],[1830,1560,210],[1200,1580,190],[1060,960,200],[660,900,150],[560,1500,170],[230,1420,150]],
    start: [1150,260], pitSide: 1,
  },
  {
    id: 'solgogae', name: '솔고개 링', kind: '코너형',
    note: '급커브가 많아 탈선하기 쉽고 타이어도 빨리 닳아요. 침착한 사람이 유리해요.',
    wear: 1.05, laps: { 3: 6, 4: 8, 5: 10 },
    pts: [[420,250,120],[2450,250,140],[2450,640,130],[1850,640,130],[1650,1000,140],[2320,1120,150],[2380,1560,150],[1250,1560,140],[1250,640,125],[860,640,120],[860,1300,140],[480,1560,150],[200,1400,125],[200,900,130],[480,760,120]],
    start: [1250,250], pitSide: 1,
  },
  {
    id: 'noeul', name: '노을만 서킷', kind: '균형형',
    note: '시계 반대 방향으로 돌아요. 긴 직선 끝에 급커브가 기다려요.',
    wear: 1.0, laps: { 3: 7, 4: 10, 5: 12 },
    pts: [[2500,260,200],[260,260,150],[260,820,170],[780,900,140],[700,1540,190],[1350,1600,170],[1450,980,150],[1820,900,130],[1900,1540,170],[2480,1560,200]],
    start: [1650,260], pitSide: -1,
  },
];

const STEP = 4;

function buildTrack(def) {
  const P = def.pts, n = P.length, raw = [];
  for (let i = 0; i < n; i++) {
    const [x, y, r] = P[i], a = P[(i + n - 1) % n], b = P[(i + 1) % n];
    let ax = x - a[0], ay = y - a[1], bx = b[0] - x, by = b[1] - y;
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    ax /= la; ay /= la; bx /= lb; by /= lb;
    const cross = ax * by - ay * bx, turn = Math.atan2(cross, ax * bx + ay * by), sg = Math.sign(turn);
    const t = r * Math.tan(Math.abs(turn) / 2);
    const sx = x - ax * t, sy = y - ay * t;
    const cx = sx - ay * r * sg, cy = sy + ax * r * sg;     // 회전 중심
    const m = Math.max(4, Math.ceil(Math.abs(turn) * r / 2));
    const a0 = Math.atan2(sy - cy, sx - cx);
    for (let k = 0; k <= m; k++) {
      const q = a0 + turn * k / m;
      raw.push([cx + Math.cos(q) * r, cy + Math.sin(q) * r]);
    }
  }
  // 같은 간격으로 다시 찍기
  const cum = [0];
  for (let i = 1; i <= raw.length; i++) {
    const p = raw[i - 1], q = raw[i % raw.length];
    cum.push(cum[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]));
  }
  const L = cum[raw.length], N = Math.round(L / STEP), h = L / N;
  let pts = [], j = 0;
  for (let i = 0; i < N; i++) {
    const s = i * h;
    while (cum[j + 1] < s) j++;
    const p = raw[j], q = raw[(j + 1) % raw.length], f = (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]);
    pts.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]);
  }
  const nearestOf = (x, y, arr) => {
    let bi = 0, bd = 1e9;
    arr.forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; bi = i; } });
    return bi;
  };
  const si = nearestOf(def.start[0], def.start[1], pts);
  pts = pts.slice(si).concat(pts.slice(0, si));

  const X = new Float64Array(N), Y = new Float64Array(N), TX = new Float64Array(N), TY = new Float64Array(N), K = new Float64Array(N);
  for (let i = 0; i < N; i++) { X[i] = pts[i][0]; Y[i] = pts[i][1]; }
  for (let i = 0; i < N; i++) {
    const a = (i + N - 1) % N, b = (i + 1) % N;
    const dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy);
    TX[i] = dx / l; TY[i] = dy / l;
  }
  const kr = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const a = (i + N - 1) % N, b = (i + 1) % N;
    kr[i] = Math.atan2(TX[a] * TY[b] - TY[a] * TX[b], TX[a] * TX[b] + TY[a] * TY[b]) / (2 * h);
  }
  for (let i = 0; i < N; i++) { let q = 0; for (let k = -7; k <= 7; k++) q += kr[(i + k + N) % N]; K[i] = q / 15; }

  const tr = { def, id: def.id, name: def.name, kind: def.kind, N, L, h, X, Y, TX, TY, K };
  tr.sOf = (x, y) => nearestOf(x, y, pts) * h;
  // s 위치, 옆으로 d(오른쪽이 +)만큼 떨어진 점
  tr.at = (s, d = 0) => {
    s = ((s % L) + L) % L;
    const i = Math.floor(s / h) % N, f = s / h - Math.floor(s / h), k = (i + 1) % N;
    const tx = TX[i] + (TX[k] - TX[i]) * f, ty = TY[i] + (TY[k] - TY[i]) * f, l = Math.hypot(tx, ty);
    const ux = tx / l, uy = ty / l;
    return { x: X[i] + (X[k] - X[i]) * f - uy * d, y: Y[i] + (Y[k] - Y[i]) * f + ux * d, tx: ux, ty: uy, a: Math.atan2(uy, ux) };
  };
  tr.kAt = s => K[Math.floor((((s % L) + L) % L) / h) % N];

  // 코너 목록: 시작, 끝, 방향(+1 우회전), 가장 급한 곡률
  tr.corners = [];
  for (let i = 0, c = null; i <= N; i++) {
    const k = K[i % N], on = Math.abs(k) > 1 / 420 && i < N;
    if (c && (!on || Math.sign(k) !== c.dir)) { c.to = i * h; tr.corners.push(c); c = null; }
    if (on) { c ||= { from: i * h, dir: Math.sign(k), k: 0 }; c.k = Math.max(c.k, Math.abs(k)); }
  }
  // 레이싱 라인: 바깥에서 들어가 안쪽을 찍고 바깥으로 나간다
  const sg = Float64Array.from(K, k => Math.sign(k) * Math.min(1, Math.abs(k) * 150)), blur = (a, r) => { const o = new Float64Array(N); let q = 0; for (let k = -r; k <= r; k++) q += a[(k + N) % N]; for (let i = 0; i < N; i++) { o[i] = q / (2 * r + 1); q += a[(i + r + 1) % N] - a[(i - r + N) % N]; } return o; };
  const near = blur(blur(sg, 14), 14), wide = blur(blur(sg, 48), 34);
  tr.line = Float64Array.from(near, (v, i) => Math.max(-22, Math.min(22, 40 * v - 32 * wide[i])));
  tr.lineAt = s => tr.line[Math.floor((((s % L) + L) % L) / h) % N];

  // 직선 구간 찾기 (출발 직선 앞뒤, DRS 존)
  const straight = i => Math.abs(K[(i + N) % N]) < 1 / 900;
  let e = 0; while (straight(e)) e++;
  let b = 0; while (straight(b - 1)) b--;
  tr.mainFrom = b * h; tr.mainTo = e * h;               // 출발선 기준. mainFrom은 음수
  const zones = [];
  zones.push([b * h + 26, e * h - 30]);
  let runs = [], st = null;
  for (let i = e; i <= N + b; i++) {
    if (straight(i)) { if (st === null) st = i; }
    else if (st !== null) { runs.push([st * h, i * h]); st = null; }
  }
  runs.sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]));
  if (runs[0] && runs[0][1] - runs[0][0] > 300) zones.push([runs[0][0] + 14, runs[0][1] - 16]);
  // 판정 지점은 존 시작 230 앞
  tr.drs = zones.map(([f, t]) => ({ from: ((f % L) + L) % L, len: t - f, det: (((f - 330) % L) + L) % L }));

  // 피트: 출발 직선 안쪽을 나란히 지난다
  const side = def.pitSide, len = Math.min(900, tr.mainTo - tr.mainFrom - 300);
  const from = -len * 0.5;
  tr.pit = { side, from: from + L, len, lane: side * 94, bay: side * 27, box: [len * 0.68, len * 0.54], limA: 128, limB: len - 138 };
  tr.pitOffset = (u, d0, box) => {
    const p = tr.pit, sm = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
    let d = d0 + (p.lane - d0) * sm(u / 135);
    d += (side * 18 - p.lane) * sm((u - (len - 150)) / 150);
    if (box >= 0) d += p.bay * sm((u - (p.box[box] - 78)) / 62) * sm(((p.box[box] + 82) - u) / 62);
    return d;
  };
  return tr;
}
