/* 쿵짝 대시 엔진: 채보(박자) -> 지형 컴파일 + 물리. 시간 단위는 박(beat), 길이 단위는 블록.
   지형은 "박자대로 눌렀을 때의 궤적"과 "±W만큼 어긋났을 때의 궤적"이 모두 살아남도록 놓는다. */
(function (root) {
'use strict';
const SUB = 128, DT = 1 / SUB;           // 1박 = 128스텝
const JH = 2.2;                          // 점프 높이
const SPH = .55, SPW = .18, PW = .42;    // 가시 판정 높이/반폭, 플레이어 반폭
const CLR = SPW + PW;
const ORB = .75;                         // 구슬 반응 반폭
const BUF = .12;                         // 착지 전 입력을 기억하는 최소 시간(박)
const BALLH = 5;                         // 공 모드 통로 높이
const SHIP = { a: 13, v: 6 };
const SHIPH = 8, ZAP = .6;               // 로켓 통로 높이, 바닥/천장 가시 높이
const snap = .3;

function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function phys(sec) { const T = sec.air || .85, g = 8 * JH / (T * T), v = g * T / 2; return { T, g, v, orb: v * .8, pad: v * 1.4 }; }

function compile(def) {
  const R = rng(def.seed), W = def.win / 1000 * def.bpm / 60;
  const L = { def, bpm: def.bpm, W, secs: [], plats: [], spikes: [], orbs: [], pads: [], notes: [], inputs: [], hz: [], cps: [] };
  let t = 0, x = 0;
  for (const d of def.secs) {
    const s = Object.assign({}, d, { t0: t, t1: t + d.bars * 4, x0: x, s: d.s || 5, i: L.secs.length });
    x += (s.t1 - s.t0) * s.s; s.x1 = x; t = s.t1; s.ph = phys(s); L.secs.push(s);
  }
  L.end = t; L.xEnd = x; L.buf = Math.max(BUF, W * 1.7);
  L.secAt = tt => { let k = 0; while (k < L.secs.length - 1 && tt >= L.secs[k].t1) k++; return L.secs[k]; };
  L.X = tt => { const s = L.secAt(tt); return s.x0 + (tt - s.t0) * s.s; };

  const st = { y: 0, floor: 0, px: -30, prev: null };
  for (const s of L.secs) {
    const changed = !st.prev || st.prev.m !== s.m;
    const lead = changed ? (s.lead ?? 2) : (s.lead ?? 0);
    const taps = [];
    if (s.ch) for (let b = 0; b < s.bars; b++) {
      const p = s.ch[b % s.ch.length];
      for (let k = 0; k < 16; k++) if (p[k] === 'x' || p[k] === 'p') { const tt = s.t0 + b * 4 + k / 4; if (tt >= s.t0 + lead && tt < s.t1 - .5) taps.push({ t: tt, k: p[k] }); }
    }
    if (changed && st.prev && st.prev.m === 'cube') L.plats.push({ x0: st.px, x1: s.x0 + 1, y: st.floor });
    if (s.m === 'cube') cube(L, s, taps, st, R, changed);
    else if (s.m === 'ball') ball(L, s, taps, st);
    else if (s.m === 'ship') ship(L, s, st, R);
    else wave(L, s, st);
    st.prev = s;
  }
  if (st.prev.m === 'cube') L.plats.push({ x0: st.px, x1: x + 60, y: st.floor });
  L.inputs.sort((a, b) => a.t - b.t || a.d - b.d);
  // 칸별 색인
  const N = Math.ceil(L.xEnd) + 80; L.cell = { p: [], s: [], o: [], d: [], h: [] };
  const put = (arr, o, a, b) => { for (let c = Math.max(0, Math.floor(a) + 40); c <= Math.min(N, Math.floor(b) + 40); c++) (arr[c] = arr[c] || []).push(o); };
  L.plats.forEach(p => put(L.cell.p, p, p.x0 - 1, p.x1 + 1));
  L.spikes.forEach(p => put(L.cell.s, p, p.x - 1, p.x + 1));
  L.hz.forEach(p => put(L.cell.h, p, p.x - 2, p.x + 2));
  L.orbs.forEach((p, i) => { p.i = i; put(L.cell.o, p, p.x - 2, p.x + 2); });
  L.pads.forEach((p, i) => { p.i = i; put(L.cell.d, p, p.x - 1, p.x + 1); });
  L.at = (k, x) => L.cell[k][Math.floor(x) + 40] || [];
  trace(L);
  return L;
}

function tapIn(L, taps, i, end) {
  const t = taps[i].t, n = i + 1 < taps.length ? taps[i + 1].t : end;
  L.inputs.push({ t, d: 1 }, { t: t + Math.min(.22, (n - t) * .5), d: 0 });
}

/* ---------- 큐브 ---------- */
function cube(L, s, taps, st, R, changed) {
  const { T, g, v, orb, pad } = s.ph, W = L.W, X = tt => s.x0 + (tt - s.t0) * s.s;
  if (changed) { if (st.prev) { st.floor = Math.floor(st.y) - 2; st.px = s.x0 - 1; } st.base = st.floor; }
  const base = st.base, hi = s.hi ?? 4;
  const yAt = (q, tt) => q.y + q.v * (tt - q.t) - .5 * g * (tt - q.t) ** 2;
  const fallT = (q, h) => { const D = q.v * q.v + 2 * g * (q.y - h); return D < 0 ? NaN : q.t + (q.v + Math.sqrt(D)) / g; };
  let i = 0;
  while (i < taps.length) {
    const h = st.floor, a = taps[i], t = a.t, isPad = a.k === 'p';
    let ideal = { t, y: h, v: isPad ? pad : v };
    let vars = isPad ? [ideal] : [-W, 0, W].map(e => ({ t: t + e, y: h, v }));
    let Tc = isPad ? T * 1.4 : T, j = i + 1; const orbs = [];
    while (j < taps.length && taps[j].k === 'x' && taps[j].t - ideal.t < Tc * .8 && orbs.length < 5) {
      const n = taps[j].t, oy = yAt(ideal, n);
      const nv = []; for (const q of vars) for (const e of [-W, 0, W]) nv.push({ t: n + e, y: yAt(q, n + e), v: orb });
      orbs.push({ x: X(n), y: oy + .5, t: n, ry: Math.max(1.3, ...nv.map(q => Math.abs(q.y - oy) + .4)) });
      nv.sort((p, q) => fallT(p, h) - fallT(q, h)); // 너무 많아지면 양 끝과 중간만 남긴다
      vars = nv.length > 30 ? nv.filter((_, k) => k < 8 || k > nv.length - 9 || k % 5 === 0) : nv;
      ideal = { t: n, y: oy, v: orb }; Tc = T * .8; j++;
    }
    const limit = j < taps.length ? taps[j].t : s.t1, simple = !orbs.length && !isPad;
    const c = [];
    for (let d = 5; d >= -3; d--) {
      const top = h + d; if (top < base || top > base + hi) continue;
      if (simple && d > 1) continue;
      const tL = fallT(ideal, top), all = vars.map(q => fallT(q, top));
      if (isNaN(tL) || all.some(isNaN)) continue;
      const tE = Math.min(...all), tM = Math.max(...all);
      if (tL > limit - .05 || tM > limit + (j < taps.length ? W * .6 : 0)) continue;
      let x0 = X(tE) + .35;
      if (simple && d > 0) { x0 = X(t + W + (v - Math.sqrt(v * v - 2 * g * (d - .1))) / g) + .56; if (x0 > X(tE) + .35) continue; }
      else { const tx = tE - .15 / s.s; if (vars.some(q => tx < q.t || yAt(q, tx) < top - .22)) continue; }
      let w = d === 0 ? 1.4 : 1; if (d < 0) w = .6 + (h - base) * .35; if (d > 0) w = 1.5 - (h - base) * .25;
      if (!simple && d > 0) w += .8; if (d < -1) w *= .5; if (s.flat && d) w *= .15;
      c.push({ d, top, x0, tE, tL, w: Math.max(.05, w) });
    }
    if (!c.length) { // 섹션 끝에 걸리면 마지막 탭을 버리고 다시
      if (j > i + 1) { taps.splice(j - 1, 1); continue; }
      taps.splice(i, 1); continue;
    }
    let r = R() * c.reduce((p, q) => p + q.w, 0), k = 0; while ((r -= c[k].w) > 0 && k < c.length - 1) k++;
    const L1 = c[k], low = X(t + W + (v - Math.sqrt(v * v - 2 * g * SPH)) / g) + CLR;
    const close = x1 => L.plats.push({ x0: st.px, x1, y: h }), pit = (a, b) => { if (b > a + .02) L.plats.push({ x0: a, x1: b, y: Math.min(h, L1.top) - 2, kill: 1 }); };
    const spike = (x, y) => L.spikes.push({ x, y, d: 1, t: s.t0 + (x - s.x0) / s.s });
    if (simple && L1.d === 0) {
      const high = X(t - W + (v + Math.sqrt(v * v - 2 * g * SPH)) / g) - CLR, px1 = X(t + W) - .4;
      if (R() < (s.pit ?? .3) && L1.x0 - px1 > 1.2) { close(px1); pit(px1, L1.x0); st.px = L1.x0; }
      else {
        const span = Math.max(0, high - low), n = Math.min(s.sp || 9, Math.floor(span + 1e-6) + 1), mid = (low + high) / 2;
        const gap = n > 1 ? (n === (s.sp || 9) ? Math.min(1.25, span / (n - 1)) : span / (n - 1)) : 0;
        for (let q = 0; q < n; q++) spike(mid + (q - (n - 1) / 2) * gap, h);
      }
    } else if (simple && L1.d > 0) {
      close(L1.x0); st.px = L1.x0; if (L1.x0 - .5 > low) spike(L1.x0 - .5, h);
    } else if (simple) {
      spike(low, h); const x1 = low + .5; close(x1); if (L1.x0 > x1 + .3) { pit(x1, L1.x0); st.px = L1.x0; } else st.px = x1;
    } else {
      const x1 = isPad ? X(t) + .7 : X(t + W) - .4; close(x1); pit(x1, L1.x0); st.px = L1.x0;
      if (isPad) L.pads.push({ x: X(t), y: h, t });
      orbs.forEach(o => L.orbs.push(o));
    }
    for (let q = i; q < j; q++) { if (taps[q].k === 'x') tapIn(L, taps, q, s.t1); L.notes.push({ t: taps[q].t, k: taps[q].k === 'p' ? 'pad' : q > i ? 'orb' : 'tap', s: s.i, y: h, judge: taps[q].k === 'x' }); }
    st.floor = L1.top;
    // 여유가 길면 계단으로 내려간다
    if (limit - L1.tL > 1.6 && st.floor - base >= 2) { const x1 = X(L1.tL + .45), dn = Math.min(2, st.floor - base); L.plats.push({ x0: st.px, x1, y: st.floor }); st.px = x1; st.floor -= dn; }
    i = j;
  }
  st.y = st.floor;
}

/* ---------- 공 (중력 뒤집기) ---------- */
function ball(L, s, taps, st) {
  const X = tt => s.x0 + (tt - s.t0) * s.s, W = L.W, D = BALLH - 1, tf = s.fall || .42, g = 2 * D / (tf * tf);
  const F = Math.floor(st.y) - 1; s.F = F; s.g = g;
  const e = Math.sqrt(2 * SPH / g), back = Math.sqrt(2 * (D - SPH) / g);
  let side = 0; const last = [s.t0 + 1.4, s.t0 + .2]; // 각 면이 비어 있기 시작하는 때 [바닥, 천장]
  const fill = (sd, a, b) => {
    const xa = X(a) + CLR, xb = X(b) - CLR; if (xb < xa) return;
    const n = Math.floor(xb - xa) + 1, dense = s.dense || 0;
    for (let k = 0; k < n; k++) { if (!dense && k > 1 && k < n - 1 && k % 4 > 1) continue; const x = n > 1 ? xa + k * Math.min(1.2, (xb - xa) / (n - 1)) : (xa + xb) / 2; L.spikes.push({ x, y: sd ? F + BALLH : F, d: sd ? -1 : 1, t: s.t0 + (x - s.x0) / s.s }); }
  };
  taps.forEach((a, i) => {
    const o = 1 - side; fill(o, last[o], a.t - W + back); last[side] = a.t + W + e; side = o;
    tapIn(L, taps, i, s.t1); L.notes.push({ t: a.t, k: 'flip', s: s.i, judge: true });
  });
  fill(1 - side, last[1 - side], s.t1 - .15);
  st.y = side ? F + BALLH - 1 : F; st.floor = F;
}

/* ---------- 로켓 (누르면 상승) ----------
   평평한 통로. 바닥과 천장은 닿으면 미끄러지고, 가시가 깔린 구간(zap)에서만 죽는다.
   공중에는 톱날(saw)과 기둥(bar)을 박자마다 놓는다. gap은 길 한가운데에서 장애물까지의 거리다. */
function ship(L, s, st, R0) {
  R0(); const R = rng(L.def.seed * 31 + s.i); // 로켓 배치를 바꿔도 다른 구간은 그대로 있도록 난수를 따로 쓴다
  const X = tt => s.x0 + (tt - s.t0) * s.s, y0 = st.y, H = SHIPH, F = Math.round(y0 - 3.5), g = s.gap ?? 2, D = L.def.stars, ev = s.every || 2;
  s.F = F; s.acc = SHIP.a * Math.min(1, 125 / L.bpm);
  s.zap = (s.zaps || []).map(z => ({ t0: s.t0 + z[0] * 4, t1: s.t0 + z[1] * 4, x0: X(s.t0 + z[0] * 4), x1: X(s.t0 + z[1] * 4) }));
  const pad = t => s.zap.some(z => t > z.t0 - 1 && t < z.t1 + 1) ? ZAP : 0;
  const saw = (t, c, r) => L.hz.push({ k: 'saw', x: X(t), y: F + c, r }), bar = (t, a, b) => L.hz.push({ k: 'bar', x: X(t), a: F + a, b: F + b, up: a <= 0 });
  // way: 지나갈 높이(통로 바닥 기준). 장애물 앞에서는 수평이 되도록 부드럽게 잇는다
  const way = [{ t: s.t0, c: y0 + .5 - F }], kinds = D < 2 ? ['bar', 'saw', 'bar', 'bar'] : D < 3 ? ['bar', 'bar', 'saw', 'duo'] : ['bar', 'gate', 'saw', 'bar', 'duo', 'gate']; let up = R() < .5, k = 0;
  for (let t = s.t0 + (s.first || 4); t <= s.t1 - 1.5; t += ev, k++) {
    const q = pad(t), top = H - q - 2 * g, kind = kinds[k % kinds.length]; let c; // c는 위로 지나가는 경우의 높이, up이 아니면 뒤집는다
    const put = up ? v => v : v => H - v;
    if (kind === 'bar') { const h = Math.min(top, 2.4 + R() * 1.6); c = h + g; up ? bar(t, 0, h) : bar(t, H - h, H); }
    else if (kind === 'saw') { const r = .95, m = Math.max(r + .3, Math.min(top - r, 2.2 + R())); c = m + r + g; saw(t, put(m), r); }
    else { c = Math.max(q + g + .3, Math.min(H - q - g - .3, H / 2 + .4 + R() * 1.6)); const v = put(c); if (kind === 'gate') { bar(t, 0, v - g); bar(t, v + g, H); } else for (const d of [-1, 1]) { const r = .8; saw(t, v + d * (g + r), r); } }
    way.push({ t, c: put(c) }); up = !up;
  }
  way.push({ t: s.t1 + 1, c: H / 2 });
  const goal = t => { let i = 0; while (i < way.length - 2 && way[i + 1].t < t) i++; const a = way[i], b = way[i + 1], u = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))); return F - .5 + a.c + (b.c - a.c) * (1 - Math.cos(u * Math.PI)) / 2; };
  for (let i = 1; i < way.length - 2; i++) if (R() < [0, .35, .6, .8, 1][D - 1]) { // 장애물 사이에 떠 있는 작은 톱날
    const t = (way[i].t + way[i + 1].t) / 2, c = goal(t) + .5 - F, r = .5, d = g + .35 + r, q = pad(t) + .2, o = [c + d, c - d].filter(v => v > r + q && v < H - r - q); if (o.length) saw(t, o[Math.floor(R() * o.length)], r);
  }
  // 목표 곡선을 1/8박마다 판단하며 따라간 것이 정답 입력이 된다
  let y = y0, v = 0, was = 0;
  for (let k = 0; k < s.bars * 32; k++) {
    const t0 = s.t0 + k / 8, tt = t0 + .12, gv = (goal(tt + .1) - goal(tt - .1)) / .2, h = goal(tt) - y - v * .12 + .3 * (gv - v) > 0 ? 1 : 0;
    if (h !== was) { L.inputs.push({ t: t0, d: h }); was = h; }
    for (let q = 0; q < SUB / 8; q++) { v = Math.max(-SHIP.v, Math.min(SHIP.v, v + (h ? 1 : -1) * s.acc * DT)); y += v * DT; }
  }
  if (was) L.inputs.push({ t: s.t1, d: 0 });
  s.kn = [{ x: s.x0, a: F + H, b: F }, { x: s.x1, a: F + H, b: F }]; st.y = y; st.floor = Math.floor(y) - 2;
}

/* ---------- 화살 (누르면 대각선 위, 떼면 아래) ---------- */
function wave(L, s, st) {
  const sl = s.s * (s.slope || 1), m = .24 + 2 * sl * L.W * (s.loose || 1);
  s.sl = sl; const kn = []; let y = st.y, up = 0, t = s.t0, k = 0;
  const knot = (tt, y) => { const u = tt - s.t0, r = s.t1 - tt, w = m + Math.max(0, 1.5 - u) * 2.2 + Math.max(0, 1 - r) * 2; kn.push({ x: s.x0 + u * s.s, a: y + .5 + w, b: y + .5 - w }); };
  const go = d => { const e = Math.min(s.t1, t + d); // 열림 폭이 바뀌는 지점도 꼭짓점으로
    for (const c of [s.t0 + 1.5, s.t1 - 1]) if (c > t + .01 && c < e - .01) knot(c, y + (up ? 1 : -1) * sl * (c - t));
    y += (up ? 1 : -1) * sl * (e - t); t = e; knot(t, y); };
  knot(t, y); go(.5);
  while (t < s.t1 - .01) {
    up = 1 - up; L.inputs.push({ t, d: up }); L.notes.push({ t, k: up ? 'press' : 'release', s: s.i, judge: true });
    go(s.wv[k++ % s.wv.length] / 4);
  }
  if (up) L.inputs.push({ t: s.t1, d: 0 });
  s.kn = kn; st.y = y; st.floor = Math.floor(y) - 2;
}

/* ---------- 물리 ---------- */
function newState(L) { return { i: 0, t: 0, y: 0, vy: 0, g: 1, sec: 0, mode: L.secs[0].m, ground: true, held: false, press: false, pressT: -9, dead: false, won: false, orb: -1, pad: -1, ev: [] }; }
function press(st) { st.held = true; st.press = true; st.pressT = st.t; }
function release(st) { st.held = false; }
function wall(s, x) { const kn = s.kn; let lo = 0, hi = kn.length - 1; if (x <= kn[0].x) return kn[0]; if (x >= kn[hi].x) return kn[hi]; while (hi - lo > 1) { const m = lo + hi >> 1; if (kn[m].x <= x) lo = m; else hi = m; } const u = (x - kn[lo].x) / (kn[hi].x - kn[lo].x); return { a: kn[lo].a + (kn[hi].a - kn[lo].a) * u, b: kn[lo].b + (kn[hi].b - kn[lo].b) * u }; }

function step(L, st) {
  if (st.dead || st.won) return;
  st.i++; st.t = st.i * DT; const t = st.t;
  let s = L.secs[st.sec];
  if (t - DT >= s.t1 - 1e-9 && st.sec < L.secs.length - 1) { // 새 모드는 경계 다음 스텝부터(입력과 어긋나지 않게)
    const p = s; s = L.secs[++st.sec];
    if (p.m !== s.m) { st.mode = s.m; st.g = 1; st.ground = false; st.vy = 0; st.press = false; st.ev.push('portal'); } else st.ev.push('section');
  }
  if (t >= L.end) { st.won = true; st.ev.push('win'); return; }
  const x = s.x0 + (t - s.t0) * s.s, die = why => { if (!st.dead) { st.dead = true; st.why = why; st.ev.push('die'); } };
  if (st.press && !st.held && t - st.pressT > L.buf) st.press = false; // 떼고 나면 잠깐만 기억
  if (st.mode === 'cube') {
    const p = s.ph;
    if (st.press) {
      if (st.ground) { st.vy = p.v; st.ground = false; st.press = false; st.ev.push('jump'); }
      else for (const o of L.at('o', x)) if (o.i > st.orb && Math.abs(o.x - x) < ORB + .5 && Math.abs(o.y - st.y - .5) < o.ry) { st.vy = p.orb; st.orb = o.i; st.press = false; st.ev.push('orb'); break; }
    }
    if (st.ground) for (const o of L.at('d', x)) if (o.i > st.pad && x >= o.x - .02) { if (x < o.x + .5) { st.vy = p.pad; st.ground = false; st.pad = o.i; st.press = false; st.ev.push('pad'); } }
    if (!st.ground) { st.y += st.vy * DT - .5 * p.g * DT * DT; st.vy = Math.max(-22, st.vy - p.g * DT); }
    let top = -1e9, kill = false;
    for (const q of L.at('p', x)) if (q.x1 > x - .5 && q.x0 < x + .5) { if (q.kill) { if (st.y < q.y + .6) kill = true; } else if (q.y > top) top = q.y; }
    if (kill) die('pit');
    if (st.y <= top) { if (st.y < top - snap) die('wall'); else if (st.vy <= 0 || st.y < top - .05) { if (!st.ground) st.ev.push('land'); st.y = top; st.vy = 0; st.ground = true; } }
    else if (st.ground) { st.ground = false; st.vy = 0; }
    if (top < -1e8 && st.y < -60) die('fall');
  } else if (st.mode === 'ball') {
    if (st.press && st.ground) { st.g = -st.g; st.vy = 0; st.ground = false; st.press = false; st.ev.push('flip'); }
    if (!st.ground) { const a = -s.g * st.g; st.y += st.vy * DT + .5 * a * DT * DT; st.vy += a * DT; }
    const lo = s.F, hi = s.F + BALLH - 1;
    if (st.y <= lo && st.g > 0) { if (!st.ground) st.ev.push('land'); st.y = lo; st.vy = 0; st.ground = true; }
    if (st.y >= hi && st.g < 0) { if (!st.ground) st.ev.push('land'); st.y = hi; st.vy = 0; st.ground = true; }
  } else if (st.mode === 'ship') {
    st.vy = Math.max(-SHIP.v, Math.min(SHIP.v, st.vy + (st.held ? 1 : -1) * s.acc * DT)); st.y += st.vy * DT;
    const lo = s.F, hi = s.F + SHIPH - 1, was = st.ground; st.ground = false;
    if (st.y <= lo) { st.y = lo; st.vy = Math.max(0, st.vy); st.ground = true; } // 벽에 닿으면 미끄러진다
    if (st.y >= hi) { st.y = hi; st.vy = Math.min(0, st.vy); st.ground = true; }
    if (st.ground && !was) st.ev.push('graze');
    for (const z of s.zap) if (x > z.x0 && x < z.x1 && (st.y < lo + ZAP - .2 || st.y > hi - ZAP + .2)) die('zap');
    for (const q of L.at('h', x)) { const dx = Math.max(0, Math.abs(q.x - x) - .35);
      if (q.k === 'bar') { if (dx < .42 && st.y + .8 > q.a && st.y + .2 < q.b) die('bar'); }
      else { const dy = Math.max(0, Math.abs(q.y - st.y - .5) - .3); if (dx * dx + dy * dy < (q.r * .86) ** 2) die('saw'); } }
  } else {
    st.vy = (st.held ? 1 : -1) * s.sl; st.y += st.vy * DT;
    const w = wall(s, x); if (st.y + .68 > w.a || st.y + .32 < w.b) die('wall');
  }
  if (st.mode === 'cube' || st.mode === 'ball') for (const q of L.at('s', x)) {
    if (Math.abs(q.x - x) < CLR && (q.d > 0 ? st.y < q.y + SPH && st.y + 1 > q.y : st.y + 1 > q.y - SPH && st.y < q.y)) { die('spike'); break; }
  }
  st.x = x;
}

/* 정답 입력으로 한 번 달려 궤적과 체크포인트를 남긴다 */
function run(L, inputs, opt = {}) {
  const st = opt.from ? Object.assign({}, opt.from, { ev: [] }) : newState(L); let k = 0;
  while (k < inputs.length && inputs[k].t < st.t - 1e-9) k++;
  while (!st.dead && !st.won && !(opt.until && st.t > opt.until)) {
    while (k < inputs.length && inputs[k].t <= st.t + 1e-9) { inputs[k].d ? press(st) : release(st); k++; }
    step(L, st); if (opt.each) opt.each(st, k); st.ev.length = 0;
  }
  return st;
}
function trace(L) {
  L.path = []; let lastCp = 0, sec = 0;
  const downs = L.inputs.filter(q => q.d).map(q => q.t); let dk = 0;
  const end = run(L, L.inputs, {
    each(st) {
      if (st.i % 8 === 0) L.path.push(st.y);
      while (dk < downs.length && downs[dk] < st.t - 1e-9) dk++;
      const nx = dk < downs.length ? downs[dk] : 1e9, s = L.secs[st.sec];
      const calm = (st.mode === 'cube' || st.mode === 'ball') ? st.ground && !st.press && nx - st.t >= .5 : true;
      const fresh = st.sec !== sec && st.t - s.t0 > .02;
      if (calm && !st.held && (fresh || (st.i % 32 === 0 && st.t - lastCp >= 8 && s.t1 - st.t > 2)) && st.t - lastCp > 3) {
        const c = Object.assign({}, st); delete c.ev; c.held = false; c.press = false; L.cps.push(c); lastCp = st.t; sec = st.sec;
      } else if (st.sec !== sec && st.t - s.t0 > 4) sec = st.sec;
    }
  });
  L.ok = end.won; L.failAt = end.dead ? { t: end.t, why: end.why, mode: end.mode, sec: end.sec } : null;
}

const api = { compile, newState, press, release, step, run, wall, rng, SUB, DT, BALLH, SHIPH, ZAP };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
