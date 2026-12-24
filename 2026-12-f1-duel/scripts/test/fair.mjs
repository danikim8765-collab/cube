// 자리 공정성: 같은 두 사람을 자리만 바꿔 앉혀서 1P 자리와 2P 자리의 승수를 센다.  node test/fair.mjs 서킷 [시작 번호]
import { G, run } from './load.mjs'; const d = G.TRACK_DEFS.find(d => d.id === process.argv[2]), from = +(process.argv[3] || 0), tr = G.buildTrack(d), laps = d.laps[3], w = [0, 0];
for (let k = from; k < from + 45; k++) { const a = { err: .05, lag: .15, react: .3, start: 'S', stops: [[Math.round(laps * .4), 'M']] }, b = { ...a, start: 'M', stops: [[Math.round(laps * .55), 'S']] }; for (const p of [[a, b], [b, a]]) w[run(tr, laps, p, { seed: k * 13 + 1, opt: { flip: k % 2 > 0 } }).race.winner]++; }
console.log(d.name, '1P 자리', w[0], ': 2P 자리', w[1]);
