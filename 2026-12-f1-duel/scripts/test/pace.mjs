// 실력별 랩 타임과 탈선 횟수.  node test/pace.mjs [서킷]
import { G, run } from './load.mjs';
for (const d of G.TRACK_DEFS.filter(d => !process.argv[2] || d.id === process.argv[2])) { const tr = G.buildTrack(d), laps = d.laps[4];
  console.log(`\n${d.name} ${tr.L | 0}px ${laps}랩, 코너 ${tr.corners.length}개, 제한 ${tr.corners.map(c => Math.round(Math.sqrt(500 / c.k) * .75)).join(' ')} km/h`);
  for (const [n, p] of [['완벽', { push: 1, err: 0, lag: 0 }], ['숙련', { push: 1.0, err: .035, lag: .1 }], ['보통', { push: .99, err: .07, lag: .15 }], ['처음', { push: .98, err: .11, lag: .2 }], ['계속 누르기', { push: 9, lag: 0 }]]) {
    const { race } = run(tr, laps, [{ ...p, start: 'M', stops: [[Math.round(laps * .45), 'H']] }, null], { seed: 3 }), c = race.cars[0];
    console.log(' ', n.padEnd(6), '총', c.total?.toFixed(0), '초, 탈선', c.falls, ' 랩', c.laps.map(x => x.toFixed(1)).join(' ')); } }
