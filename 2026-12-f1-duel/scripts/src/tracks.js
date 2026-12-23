// 서킷 데이터와 중심선 만들기.
// 화면 좌표는 1600×900. 왼쪽 아래와 오른쪽 아래(440×308)는 계기판과 피트 3D 창 자리라 비워 둔다.
const HW = 37;          // 트랙 반폭
const RUNOFF = 27;      // 트랙 끝에서 벽까지

const TRACK_DEFS = [
  {
    id: 'haneul', name: '하늬벌 스피드웨이', kind: '고속형',
    note: '직선이 길어 DRS와 슬립스트림이 강해요. 타이어는 천천히 닳아요.',
    wear: 0.92, stagger: 26, laps: { 3: 11, 4: 14, 5: 18 },
    // [x, y, 모서리 반지름], 달리는 순서대로
    pts: [[92,122,125],[1508,122,150],[1472,508,110],[1094,500,90],[1040,822,110],[562,822,92],[536,392,82],[92,516,80]],
    start: [640,122], pitSide: 1,
  },
  {
    id: 'solgogae', name: '솔고개 링', kind: '코너형',
    note: '급커브가 많아 타이어가 빨리 닳아요. 추월은 어렵고 피트가 승부처예요.',
    wear: 1.1, stagger: 26, laps: { 3: 8, 4: 10, 5: 12 },
    pts: [[262,122,62],[1508,122,72],[1508,332,72],[1196,332,64],[1062,560,80],[1062,822,72],[540,822,72],[540,640,62],[846,590,54],[846,410,58],[440,410,70],[330,516,70],[92,516,72],[92,310,62],[262,310,56]],
    start: [640,122], pitSide: 1,
  },
  {
    id: 'noeul', name: '노을만 서킷', kind: '균형형',
    note: '시계 반대 방향으로 돌아요. 긴 직선과 연속 코너가 반반이에요.',
    wear: 1.0, stagger: 26, laps: { 3: 8, 4: 11, 5: 14 },
    pts: [[1508,122,96],[92,122,104],[92,516,84],[362,516,78],[452,352,74],[664,352,78],[560,822,88],[1052,822,96],[988,380,86],[1250,380,74],[1300,516,60],[1508,516,80]],
    start: [980,122], pitSide: -1,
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
  for (let i = 0; i < N; i++) { let q = 0; for (let k = -4; k <= 4; k++) q += kr[(i + k + N) % N]; K[i] = q / 9; }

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

  let ft = 0; while (Math.abs(K[ft]) < 1 / 300) ft++;
  tr.firstTurn = Math.sign(K[ft]);                      // 첫 코너 방향 (+1 우회전)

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
  if (runs[0] && runs[0][1] - runs[0][0] > 235) zones.push([runs[0][0] + 14, runs[0][1] - 16]);
  // 판정 지점은 존 시작 230 앞
  tr.drs = zones.map(([f, t]) => ({ from: ((f % L) + L) % L, len: t - f, det: (((f - 230) % L) + L) % L }));

  // 피트: 출발 직선 안쪽을 나란히 지난다
  const side = def.pitSide, len = Math.min(800, tr.mainTo - tr.mainFrom - 215);
  const from = tr.mainFrom + 18;
  tr.pit = { side, from: from + L, len, lane: side * 84, bay: side * 25, box: [len * 0.66, len * 0.53], limA: 118, limB: len - 128 };
  tr.pitOffset = (u, d0, box) => {
    const p = tr.pit, sm = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
    let d = d0 + (p.lane - d0) * sm(u / 135);
    d += (side * 18 - p.lane) * sm((u - (len - 150)) / 150);
    if (box >= 0) d += p.bay * sm((u - (p.box[box] - 78)) / 62) * sm(((p.box[box] + 82) - u) / 62);
    return d;
  };
  return tr;
}
