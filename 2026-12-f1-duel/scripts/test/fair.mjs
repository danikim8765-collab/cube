// 출발 자리가 유리한지: 같은 두 계획을 자리만 바꿔 달리고, 첫 코너 안쪽/바깥쪽 승수를 센다.  node fair.mjs 서킷 엇갈림px 시드시작
import { G } from './load.mjs'; import { run, rng } from './bots.mjs';
const d = G.TRACK_DEFS.find(d => d.id === process.argv[2]), tr = G.buildTrack(d), stagger = process.argv[3] === undefined ? undefined : +process.argv[3], laps = 6, side = [0, 0], seat = [0, 0];
const S = [['M', 3, 'H'], ['H', 4, 'M'], ['S', 2, 'H'], ['H', 4, 'S']];
const from = +(process.argv[4] || 0);
for (let k = from; k < from + 9; k++) { const r = rng(k * 31 + 3), P = () => { const s = S[Math.floor(r() * 4)]; return { start: s[0], stops: [[s[1], s[2]]], skill: .965, pitErr: .05 }; }, a = P(), b = P(); for (const pl of [[a, b], [b, a]]) for (const flip of [false, true]) { const w = run(tr, laps, pl, { seed: k + 9, dt: 1 / 60, opt: { flip, stagger, sameStart: true } }).race.winner; seat[w]++; const dd = (w === 0 ? -1 : 1) * (flip ? -1 : 1); side[dd * tr.firstTurn > 0 ? 0 : 1]++; } }
console.log(d.name, '엇갈림', stagger ?? d.stagger, '안쪽:바깥쪽', side.join(':'), ' 1P:2P', seat.join(':'));
