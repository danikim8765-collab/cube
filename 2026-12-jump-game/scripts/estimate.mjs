// 난이도 추정: 모으기·위치·타이밍이 조금씩 틀리는 가상의 사람이 오르는 시간을 잰다. 실제 사람 기록이 아니라 비교용 수치다.
// 사용법: node scripts/estimate.mjs 챕터(0~3) [판 수]
import { G, act, actions } from './check.mjs';
const mode = +process.argv[2], runs = +(process.argv[3] || 5), w = G.makeWorld(mode), t0 = Date.now();
let seed = 7 + mode; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gs = s => s * Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.283 * rnd());
const noisy = (a, s) => ({ ...a, walk: Math.round(a.walk + (a.walk ? gs(s * .7) : 0)), wait: Math.max(0, Math.round(a.wait + (a.wait ? gs(s * 1.5) : 0))),
  c: Math.max(3, Math.min(G.CMAX, Math.round(a.c + (a.c >= G.CMAX ? 0 : gs(s))))), s: a.s && Math.max(2, Math.round(a.s + gs(s * 1.5))), c2: a.c2 && Math.max(3, Math.min(G.CMAX, Math.round(a.c2 + gs(s)))) });
const cache = new Map();
function plan(p) {
  const q = w.plats[p.gr], timed = 'mpbk'.includes(q.k) || w.plats.some(o => 'mpb'.includes(o.k) && Math.abs(o.y - q.y) < 170);
  const key = p.gr + ':' + Math.round(p.x / 10); if (!timed && cache.has(key)) return cache.get(key);
  let all = [...actions(w, p)]; const lim = timed ? 260 : 900;
  if (all.length > lim) all = Array.from({ length: lim }, () => all[Math.floor(rnd() * all.length)]);
  const good = []; for (const a of all) { const r = act(w, p, a); if (r) good.push([r.gr, a]); }
  good.sort((a, b) => b[0] - a[0]);
  let best = null, bs = -1e9;
  for (const [, a] of good.slice(0, 14)) { let s = 0; for (let n = 0; n < 6; n++) { const r = act(w, p, noisy(a, 2.5)); s += r ? Math.max(-6, Math.min(2, r.gr - p.gr)) : 0; } if (s > bs) { bs = s; best = a; } }
  best = best || { walk: 0, wait: 20, d: rnd() < .5 ? 1 : -1, c: 14 };
  if (!timed && bs > 0) cache.set(key, best);
  return best;
}
const out = [];
for (let r = 0; r < runs && Date.now() - t0 < 25000; r++) {
  let p = G.newPlayer(150, -G.PH), ticks = 0, tries = {}, worst = {}, miss = 0;
  while (!p.done && ticks < 60 * 60 * 90 && Date.now() - t0 < 32000) {
    const n = p.gr; tries[n] = (tries[n] || 0) + 1;
    const q = act(w, p, noisy(plan(p), Math.max(1.6, 4.5 * .88 ** tries[n])));
    ticks += 80; if (!q) { ticks += 60; miss++; cache.delete(n + ':' + Math.round(p.x / 10)); if (miss > 40) { console.log('막힘?', n, p.x.toFixed(1), JSON.stringify(plan(p))); break; } continue; } miss = 0;
    if (q.gr < n - 3) worst[n] = (worst[n] || 0) + 1;
    ticks += q.tick - p.tick; p = q;
  }
  out.push({ min: +(ticks / 3600).toFixed(1), done: !!p.done, jumps: p.jumps, falls: p.falls, worst: Object.entries(worst).sort((a, b) => b[1] - a[1]).slice(0, 4).map(e => e.join('x')).join(' ') });
}
const m = out.filter(o => o.done).map(o => o.min).sort((a, b) => a - b), W = {}; out.forEach(o => o.worst.split(' ').forEach(e => { const [a, b] = e.split('x'); if (b) W[a] = (W[a] || 0) + +b; }));
console.log(`챕터 ${mode + 1}: ${m.length}/${out.length} 완주, 분 ${m.join(' ')} | 중간값 ${m[m.length >> 1]} | 많이 떨어진 발판`, JSON.stringify(W));
