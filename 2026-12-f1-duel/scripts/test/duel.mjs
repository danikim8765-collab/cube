// 승부 균형: 타이어 전략별 기록, 실력이 같을 때와 다를 때의 결과.  node test/duel.mjs [서킷] [판 수]
import { G, run } from './load.mjs';
const N = +(process.argv[3] || 24);
for (const d of G.TRACK_DEFS.filter(d => !process.argv[2] || d.id === process.argv[2])) {
  const tr = G.buildTrack(d), laps = d.laps[4], q = f => Math.max(1, Math.round(laps * f)), out = [];
  for (const [n, start, stops] of [['S-M', 'S', [[q(.35), 'M']]], ['S-H', 'S', [[q(.3), 'H']]], ['M-S', 'M', [[q(.55), 'S']]], ['M-H', 'M', [[q(.45), 'H']]], ['H-S', 'H', [[q(.65), 'S']]], ['H-M', 'H', [[q(.55), 'M']]], ['S-M-S', 'S', [[q(.25), 'M'], [q(.7), 'S']]], ['S-S-M', 'S', [[q(.28), 'S'], [q(.6), 'M']]], ['M 그대로', 'M', []], ['H 그대로', 'H', []]]) { const c = run(tr, laps, [{ start, stops, err: 0, lag: 0 }, null], { seed: 5 }).race.cars[0]; out.push(`${n} ${c.total.toFixed(1)}`); }
  console.log(`${d.name} 전략(초): ${out.join(' | ')}`);
  for (const [n, a, b] of [['같은 실력', .05, .05], ['조금 차이', .035, .06], ['큰 차이', .03, .11]]) {
    let w = [0, 0], lc = 0, gap = 0, close = 0, fall = 0, late = 0, bad = 0;
    for (let k = 0; k < N; k++) { const p = (e, i) => ({ err: e, lag: .1 + e, react: .3, push: .99, start: 'SMH'[(k + i) % 3], stops: [[q([.35, .5, .6][(k + i) % 3]), 'MHS'[(k + i) % 3]]] }), { race: r, log } = run(tr, laps, [p(a, 0), p(b, k % 2)], { seed: k * 11 + 3 }), [x, y] = r.cars; if (!r.over) { bad++; continue; } w[r.winner]++; lc += r.leadChanges; const g = Math.abs(x.total - y.total); gap += g; if (g < 2) close++; fall += x.falls + y.falls; if (log.some(e => e.type === 'lead' && e.at > r.time * .75)) late++; }
    console.log(`  ${n}: 1P ${w[0]} : 2P ${w[1]}, 선두 교체 ${(lc / N).toFixed(1)}, 평균 차 ${(gap / N).toFixed(1)}초, 2초 안 ${close}, 막판 역전 ${late}, 탈선 ${(fall / N).toFixed(1)}, 미완주 ${bad}`);
  }
}
