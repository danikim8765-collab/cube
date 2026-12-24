// 실제 게임 규칙 위에서 맵을 깨는 봇. 빔 탐색으로 입력을 찾고, 그 입력을 처음부터 다시 재생해 확인한다.
// 사용: node tests/solve.js [맵id|all] [캐릭터번호|all] [--margin=3] [--off=1: ON/OFF 맵을 OFF로 시작]
const G = require('./load.js');
const N = 7; // 한 번 정한 입력을 유지하는 틱 수(약 0.12초)
const NONE = { l: false, r: false, j: false, h: false, s: false };
const ACT = [];
for (const d of [1, -1, 0]) for (const j of [true, false]) ACT.push({ l: d < 0, r: d > 0, j, h: false, s: false });
const HAND = { l: false, r: false, j: false, h: true, s: false };
let seedN = 7; const rnd = () => (seedN = (seedN * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

// goal(w) → 끝났나, score(w) → 클수록 좋음, alive(w)
function beam(w0, me, script, o) {
  let front = [{ w: w0, path: null, sc: -1e9 }], best = -1e9, bestNode = null, lastImp = 0;
  for (let step = 0; step < (o.maxSteps || 1300); step++) {
    const next = new Map();
    for (const nd of front) {
      const p = nd.w.players[me];
      const acts = o.hand && nd.w.flipCd <= 0 && nd.w.ents.some(e => e.k === 'gsw' && nd.w.near(p, e, 30)) ? ACT.concat([HAND]) : ACT;
      for (const a of acts) {
        const w = nd.w.clone(); let ok = true, done = false;
        for (let k = 0; k < N; k++) {
          const inp = []; for (let i = 0; i < w.players.length; i++) inp[i] = i === me ? a : (script && script[w.t - o.t0] || NONE);
          w.step(inp); if (o.dead(w)) { ok = false; break; } if (o.goal(w)) { done = true; break; }
        }
        if (!ok) continue;
        const nn = { w, path: { a, up: nd.path }, sc: 0 };
        if (done) return { path: unroll(nn.path), w, step };
        const q = w.players[me];
        // 공중에서 윗길에 스친 것을 진행으로 치지 않도록, 마지막으로 디딘 곳 기준으로 조금만 쳐준다
        nn.gs = q.gr ? o.score(w) : nd.gs === undefined ? o.score(w) : nd.gs; nn.sc = (q.gr ? nn.gs : Math.min(o.score(w), nn.gs + 90)) + rnd() * 6;
        const key = ((q.x / 9) | 0) + '|' + ((q.y / 9) | 0) + '|' + Math.round(q.vx / 110) + '|' + Math.round(q.vy / 170) + '|' + (q.gr ? 1 : 0) + (q.pj ? 1 : 0) + q.dj + w.g + w.on;
        const c = next.get(key); if (!c || c.sc < nn.sc) next.set(key, nn);
      }
    }
    if (!next.size) return { fail: 'all dead', best, bestNode, step };
    const arr = [...next.values()].sort((a, b) => b.sc - a.sc), W = o.width || 140;
    front = arr.slice(0, W * 0.75 | 0); for (let i = 0; i < W * 0.25 && arr.length > W; i++) front.push(arr[(W * 0.75 + rnd() * (arr.length - W * 0.75)) | 0]);
    if (arr[0].sc > best + 10) { best = arr[0].sc; bestNode = arr[0]; lastImp = step; }
    if (step - lastImp > (o.patience || 130)) return { fail: 'stuck', best, bestNode, step };
  }
  return { fail: 'timeout', best, bestNode };
}
function unroll(p) { const r = []; while (p) { r.push(p.a); p = p.up; } r.reverse(); const f = []; for (const a of r) for (let k = 0; k < N; k++) f.push(a); return f; }

function solo(lvl, ci, margin, width, on) { // on: ON/OFF 맵을 시작할 때의 상태
  const w = new G.World(lvl, [ci], 1, { margin, betray: true, on });
  const lock = w => { for (const i of lvl.sw) w.ents[i].n0 = 0; return w; }; lock(w); // 스위치를 못 쓰게 막는다: 어느 상태에서든 길이 있어야 한다
  const r = beam(w, 0, null, { hand: lvl.gravity, width, t0: 0, dead: w => w.players[0].deaths > 0, goal: w => w.win === 0, score: w => w.players[0].s });
  if (r.fail) return r;
  // 재생 확인
  const v = lock(new G.World(lvl, [ci], 1, { margin, betray: true, on })); for (const a of r.path) v.step([a]);
  if (v.win !== 0 || v.players[0].deaths) return { fail: 'replay mismatch', best: 0 };
  return { time: v.t / 60, path: r.path };
}
module.exports = { beam, solo, NONE, N, ACT };

if (require.main === module) {
  const { fork } = require('child_process'), args = process.argv.slice(2), opt = {}; const pos = args.filter(a => { const m = a.match(/^--(\w+)=(.*)$/); if (m) opt[m[1]] = m[2]; return !m; });
  const ms = !pos[0] || pos[0] === 'all' ? G.LEVELS.map(l => l.id) : pos[0].split(','), cs = !pos[1] || pos[1] === 'all' ? G.CHARS.map((_, i) => i) : pos[1].split(',').map(Number);
  if (process.env.JOB) {
    process.on('message', j => { if (!j) process.exit(); const l = G.LEVELS.find(l => l.id === j.m), r = solo(l, j.c, j.margin, j.width, j.on);
      if (r.fail && r.bestNode) { const p = r.bestNode.w.players[0]; r.at = `(${(p.x / 32).toFixed(1)}, ${(p.y / 32).toFixed(1)}) s=${(p.s / 32) | 0}/${(l.len / 32) | 0}`; }
      process.send({ ...j, time: r.time, fail: r.fail, at: r.at, path: j.keep ? r.path : null }); });
  } else {
    const jobs = []; for (const m of ms) for (const c of cs) jobs.push({ m, c, margin: +(opt.margin || 0), width: +(opt.width || 140), keep: !!opt.out, on: opt.off !== '1' });
    const res = {}, paths = {}; let left = jobs.length, bad = 0;
    for (let i = 0; i < 4; i++) { const ch = fork(__filename, args, { env: { ...process.env, JOB: 1 } }); const nx = () => ch.send(jobs.shift() || null); ch.on('message', r => {
      (res[r.m] = res[r.m] || {})[r.c] = r; if (r.path) paths[r.m + r.c] = r.path; if (r.fail) { bad++; console.log('✗', r.m, G.CHARS[r.c].name, r.fail, r.at); } else if (opt.v) console.log('ok', r.m, G.CHARS[r.c].name, r.time.toFixed(1) + 's');
      if (--left === 0) { console.log('맵'.padEnd(8), G.CHARS.map(c => c.name.padEnd(5)).join(' ')); for (const m of ms) console.log(m.padEnd(8), G.CHARS.map((_, c) => (res[m][c] ? res[m][c].fail ? '실패' : res[m][c].time.toFixed(1) + 's' : '-').padEnd(7)).join(' '));
        if (opt.out) require('fs').writeFileSync(opt.out, JSON.stringify(paths)); process.exitCode = bad ? 1 : 0; } nx(); }); nx(); }
  }
}
