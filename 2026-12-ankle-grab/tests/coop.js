// '배신의 협동'을 봇 둘이 실제로 협력해서 깰 수 있는지. 사용: node tests/coop.js [a,b ...]
const G = require('./load.js'), { beam, NONE, N } = require('./solve.js'), T = 32;
const lvl = G.LEVELS.find(l => l.id === 'betray'), id = c => G.CHARS.findIndex(x => x.id === c);
function play(ca, cb) {
  let w = new G.World(lvl, [ca, cb], 1); const rec = [[], []];
  const dead = me => w => w.players[me].deaths > 0;
  // 한 사람 계획 → 그 입력을 틀어 놓고 다른 사람 계획
  const solve = (w0, me, goal, target, other, both) => beam(w0, me, other, { t0: w0.t + 1 - 1, width: 90, patience: 90, dead: both ? w => w.players.some(p => p.deaths > 0) : dead(me), goal, score: w => { const p = w.players[me]; return -Math.abs(p.x + 11 - target(w)) + (p.gr ? 5 : 0) + 1e4; } });
  const why = (n, me, r) => { const v = r.bestNode && r.bestNode.w; return `${n}: ${G.CHARS[w.players[me].ci].name} ${r.fail}` + (v ? ` 최고 (${v.players.map(p => (p.x / T).toFixed(1) + ',' + (p.y / T).toFixed(1)).join(' / ')}) t=${(v.t / 60).toFixed(1)} 용암 ${(v.lavaX / T).toFixed(1)}` : ''); };
  const advance = (pa, pb) => { const n = Math.max(pa.length, pb.length); for (let k = 0; k < n; k++) { const i = [pa[k] || NONE, pb[k] || NONE]; rec[0].push(i[0]); rec[1].push(i[1]); w.step(i); } };
  const par = (A, B, name) => { // A={me,goal,x}
    const ra = solve(w, A.me, A.goal, A.x, null, false); if (ra.fail) return why(name + ' 먼저', A.me, ra);
    let pb = []; if (B) { const rb = solve(w, B.me, B.goal, B.x, ra.path, true); if (rb.fail) return why(name + ' 나중', B.me, rb); pb = rb.path; }
    const o = []; o[A.me] = ra.path; if (B) o[B.me] = pb; else o[1 - A.me] = []; advance(o[0], o[1]); return w.players.some(p => p.deaths) ? name + ': 죽음' : ''; };
  const on = (me, pl) => w => { const p = w.players[me]; return p.gr && Math.abs(p.x + 11 - pl.x) < 14 && Math.abs(p.y + 28 - pl.y) < 4 && Math.abs(p.vx) < 60; };
  const at = (me, x, r) => w => { const p = w.players[me]; return p.gr && Math.abs(p.x + 11 - x) < (r || 12) && Math.abs(p.vx) < 60; };
  // 출발실에서 대포까지
  let e = par({ me: 1, goal: w => w.players[1].ex >= 0, x: () => 9 * T + 60 }, { me: 0, goal: w => w.players[0].ex >= 0, x: () => 9 * T + 60 }, '출발'); if (e) return e;
  while (w.players.some(p => p.ex >= 0)) advance([NONE], [NONE]);
  for (let gi = 0; gi < lvl.coop.gates.length; gi++) {
    const q = lvl.coop.gates[gi], d = q.ent >= 0 ? w.ents[q.ent] : null, L = w => w.latched[gi]; const nm = `관문${gi + 1}(${q.k})`; let er = '';
    const [a, b] = w.players[0].x > w.players[1].x ? [0, 1] : [1, 0]; // a가 앞
    if (q.k === 'twin') er = par({ me: a, goal: on(a, q.b), x: () => q.b.x }, { me: b, goal: w => L(w), x: () => q.a.x }, nm);
    else if (q.k === 'relay') { er = par({ me: a, goal: on(a, q.a), x: () => q.a.x }, { me: b, goal: on(b, q.b), x: () => q.b.x }, nm) || par({ me: a, goal: w => L(w), x: () => q.b.x - 60 }, null, nm); }
    else if (q.k === 'bond') { er = par({ me: a, goal: at(a, d.x - 20), x: () => d.x - 20 }, { me: b, goal: at(b, d.x - 60, 20), x: () => d.x - 60 }, nm) || par({ me: a, goal: at(a, d.x + d.w + 26, 14), x: () => d.x + d.w + 26 }, null, nm + '건너기') || par({ me: b, goal: w => L(w), x: () => d.x + d.w + 60 }, null, nm + '따라 건너기'); }
    else { const m = lvl.movers[q.mv], cx = m.x0 + m.w / 2; er = par({ me: a, goal: at(a, cx + 34, 22), x: () => cx + 34 }, { me: b, goal: at(b, cx - 34, 22), x: () => cx - 34 }, nm); for (let k = 0; k < 200 && !L(w) && !er; k++) advance([NONE], [NONE]); if (!L(w) && !er) er = nm + ': 안 올라감'; }
    if (er) return er + ` (${w.players.map(p => (p.x / T).toFixed(0)).join(', ')}칸, 용암 ${(w.lavaX / T).toFixed(0)})`;
  }
  const t1 = w.t / 60; if (!w.betray) return '배신 구간이 안 열림';
  const r = beam(w, 0, null, { t0: w.t, width: 120, dead: dead(0), goal: w => w.win === 0, score: w => w.players[0].s }); if (r.fail) return '마지막 구간 ' + r.fail; advance(r.path, []);
  const v = new G.World(lvl, [ca, cb], 1); for (let k = 0; k < rec[0].length; k++) v.step([rec[0][k], rec[1][k]]);
  return v.win === 0 && !v.players[0].deaths ? { t1, t: v.t / 60 } : '재생 불일치';
}
const pairs = process.argv[2] ? process.argv.slice(2).map(s => s.split(',')) : [['base', 'base'], ['magnet', 'jangsa'], ['rabbit', 'lizard'], ['ghost', 'bomber']];
let bad = 0; for (const [a, b] of pairs) { const r = play(id(a), id(b)); if (typeof r === 'string') { bad++; console.log('✗', a, b, r); } else console.log('ok', a, b, `협동 ${r.t1.toFixed(1)}s + 배신 ${(r.t - r.t1).toFixed(1)}s = ${r.t.toFixed(1)}s`); } process.exitCode = bad ? 1 : 0;
