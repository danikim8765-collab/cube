// 2P 보조 발판 찾기: 기술이 없는 셈인 태엽 인형으로 올라 보고, 막히면 다음 발판 사이에 하나씩 끼워 넣는다. 결과를 levels.js의 DUO에 옮긴다.
// 사용법: node scripts/place-duo.mjs 맵
import { G, solve } from './check.mjs';
const m = +process.argv[2], add = G.DUO[m]; let tries = 0;
for (; tries < 24; tries++) {
  const r = solve(m, 2); if (r.end) break;
  const P = r.w.plats, hit = [...r.reached].map(n => P[n]).sort((a, b) => a.y - b.y)[0], next = P.filter((q, n) => !r.reached.has(n) && q.y < hit.y - 10).sort((a, b) => b.y - a.y)[0];
  const c = q => q.x + q.w / 2, dh = hit.y - next.y, far = Math.abs(c(next) - c(hit)); let x = (c(hit) + c(next)) / 2 + (far < 60 ? (c(hit) > 160 ? -62 : 62) : 0), h = -(hit.y - Math.min(82, dh / 2));
  if (add.some(q => Math.abs(-q.y - h) < 12 && Math.abs(c(q) - x) < 14)) { x += tries % 2 ? 44 : -44; h -= 8; }
  add.push({ k: 'o', x: Math.round(Math.max(0, Math.min(284, x - 18))), y: -Math.round(h), w: 36, h: 8, duo: 1 });
}
console.log(m, solve(m, 2).end ? '완성' : '미완성', add.map(q => `O(${q.x}, ${-q.y}, 36)`).join(', '));
