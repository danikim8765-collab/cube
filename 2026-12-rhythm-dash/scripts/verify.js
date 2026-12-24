// 레벨이 실제로 깰 수 있는지 봇으로 확인한다: node scripts/verify.js
// 레벨마다 프로세스를 하나씩 띄워 동시에 돌린다. 하나만 보려면 뒤에 id를 붙인다.
const E = require('../engine.js'), LV = require('../levels.js');
const only = process.argv[2];
if (!only) {
  const { execFile } = require('child_process'), os = require('os'), jobs = LV.map(l => l.id); let bad = 0;
  const next = () => new Promise(done => { const id = jobs.shift(); if (!id) return done(); execFile(process.execPath, [__filename, id], (e, out, err) => { process.stdout.write(out + err); if (e) bad++; next().then(done); }); });
  Promise.all(Array.from({ length: Math.max(1, Math.min(LV.length, os.cpus().length)) }, next)).then(() => { console.log(bad ? '문제 있음' : '전부 통과'); process.exitCode = bad ? 1 : 0; });
} else check();
function check() {
let bad = 0;
for (const d of LV.filter(l => l.id === only)) {
  const L = E.compile(d), W = L.W, r = E.rng(5), ms = 60000 / d.bpm;
  const free = t => ['cube', 'ball'].includes(L.secAt(t + .01).m);           // 탭 하나하나가 독립인 모드
  const shift = f => L.inputs.map(q => ({ t: q.t + f(q), d: q.d })).sort((a, b) => a.t - b.t);
  const fail = {}; let n = 0, ok = 0;
  const go = (name, inp) => { const s = E.run(L, inp); n++; if (s.won) ok++; else { const k = `${name}: ${s.mode} sec${s.sec} t${s.t.toFixed(2)} ${s.why}`; fail[k] = (fail[k] || 0) + 1; } return s; };
  if (!L.ok) { console.log('!! 정답 입력으로도 죽음', d.name, L.failAt); process.exitCode = 1; return; }
  const e = W * .93;
  go('모두 빠르게', shift(q => free(q.t) ? -e : 0)); go('모두 늦게', shift(q => free(q.t) ? e : 0));
  for (let k = 0; k < 300; k++) { let last = 0; go('무작위', shift(q => { if (!free(q.t)) return 0; if (q.d) last = (r() * 2 - 1) * e; return last; })); }
  // 로켓과 화살: 정답 궤적을 눈으로 따라가는 봇. 반응이 ±W 안에서 흔들린다
  const Y = t => { const k = Math.min(L.path.length - 2, Math.max(0, t * 16 - 1)), f = Math.floor(k); return L.path[f] + (L.path[f + 1] - L.path[f]) * (k - f); };
  let fly = 0, flown = 0;
  for (const s of L.secs) if (s.m === 'ship' || s.m === 'wave') for (let k = 0; k < 40; k++) {
    let st = null; E.run(L, L.inputs, { until: s.t0 + .1, each(q) { if (q.sec === s.i && !st) st = Object.assign({}, q, { ev: [], held: q.held }); } });
    const tog = L.inputs.filter(q => q.t >= s.t0 && q.t < s.t1); let j = tog.findIndex(q => q.t > st.t), wait = 0, at = -1, off = 0;
    const hz = d.bpm / 60 * 128; // 초 -> 스텝
    while (!st.dead && st.t < s.t1 - .02) {
      if (s.m === 'ship') { // 80~130ms마다 한 번만 판단하고 위치를 조금 잘못 본다
        if (--wait <= 0) { const la = .12, yv = (Y(st.t + la + .1) - Y(st.t + la - .1)) / .2, e = Y(st.t + la) - st.y - st.vy * la + .3 * (yv - st.vy) + (r() - .5) * .3; e > 0 ? E.press(st) : E.release(st); wait = (.08 + r() * .05) * hz; }
      } else if (j >= 0 && j < tog.length) { // 벌어진 만큼 다음 꺾기에서 되돌린다 + 흔들림
        const q = tog[j], dir = q.d ? 1 : -1;
        if (at < 0) at = q.t + dir * off / (2 * s.sl) + (r() * 2 - 1) * e;
        if (st.t >= at) { q.d ? E.press(st) : E.release(st); off += dir * 2 * s.sl * (q.t - st.t); j++; at = -1; }
      }
      E.step(L, st); st.ev.length = 0;
    }
    flown++; if (!st.dead) fly++; else { const key = `비행: ${s.m} sec${s.i} t${(st.t - s.t0).toFixed(1)}`; fail[key] = (fail[key] || 0) + 1; }
  }
  const pass = [1, .95, .9, .8, .7][d.stars - 1]; // 로켓은 어려운 레벨일수록 봇도 가끔 죽는 게 정상
  if (fly / flown < pass) bad++;
  // 로켓: 벽에 붙기만 해서는 안 죽고, 가시 구간에서는 죽고, 벽에 붙어 끝까지 갈 수는 없다
  for (const s of L.secs) if (s.m === 'ship') for (const up of [0, 1]) {
    const go2 = (t0, strip) => { const keep = L.cell.h; if (strip) L.cell.h = []; const p = E.newState(L); Object.assign(p, { i: Math.round(t0 * 128), t: t0, sec: s.i, mode: 'ship', y: up ? s.F + E.SHIPH - 1 : s.F, held: !!up, press: false }); while (!p.dead && p.t < s.t1 - .05) { E.step(L, p); p.ev.length = 0; } L.cell.h = keep; return p; };
    const free0 = go2(s.t0 + .1, true), z = s.zap[0], hug = go2(s.t0 + .1, false);
    if (!(free0.why === 'zap' && Math.abs(free0.t - z.t0) < .05)) { bad++; console.log('!! 벽 규칙 이상', up, free0.why, free0.t); }
    for (const z of s.zap) if (!go2(z.t1 + .1, false).dead && z !== s.zap[s.zap.length - 1]) { bad++; console.log('!! 벽에 붙어 통과됨'); }
    if (hug.why !== 'bar' && hug.why !== 'saw' && hug.why !== 'zap') bad++; s.hug = (s.hug || []).concat(`${hug.why}@${(hug.t - s.t0).toFixed(1)}`);
  }
  const sh = L.secs.find(s => s.m === 'ship'); console.log(`  로켓: 장애물 ${L.hz.length}개, 벽에 붙어 가면 ${sh.hug.join(' ')}`);
  for (const c of L.cps) if (!E.run(L, L.inputs, { from: c }).won) { bad++; console.log('!! 체크포인트에서 못 깸', c.t); }
  // 탭을 하나씩 빼면 죽어야 한다
  const taps = L.inputs.filter(q => q.d && free(q.t)); let need = 0; const loose = [];
  for (const a of taps) { const inp = L.inputs.filter(q => q !== a), s = E.run(L, inp, { until: a.t + 6 }); if (s.dead) need++; else loose.push(a.t); }
  const sec = L.end * ms / 1000, mode = {}; L.secs.forEach(s => mode[s.m] = (mode[s.m] || 0) + s.bars);
  console.log(`${d.name} ${d.diff} | ${d.bpm}BPM ±${d.win}ms | ${sec.toFixed(0)}초 | 입력 ${L.notes.length}개 (${(L.notes.length / sec).toFixed(1)}/초) | 가시 ${L.spikes.length} 구슬 ${L.orbs.length} 발판 ${L.pads.length} | 체크포인트 ${L.cps.length} | 흔들림 생존 ${ok}/${n} | 비행 생존 ${fly}/${flown} | 필수 탭 ${need}/${taps.length}`, JSON.stringify(mode));
  if (ok < n) bad++; if (ok < n || fly < flown) { console.log(Object.entries(fail).sort((a, b) => b[1] - a[1]).slice(0, 6)); } if (loose.length) console.log('  없어도 되는 탭', loose.join(' '));
  if (E.run(L, []).won) { bad++; console.log('!! 아무것도 안 눌러도 깨짐'); }
}
process.exitCode = bad ? 1 : 0;
}
