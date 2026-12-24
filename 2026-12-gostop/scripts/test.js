// 규칙 점검: node scripts/test.js [판수]
// 난이도 비교까지: node scripts/test.js 1000 duel (1분쯤 걸린다)
const assert = require('assert');
const E = require('../engine.js').Gostop, A = require('../ai.js').GostopAI;
const N = +process.argv[2] || 20000;
let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const all = st => [].concat(st.deck, ...st.hands, ...st.caps, ...st.floor.filter(Boolean).flatMap(s => [s.cards, s.bonus]), st.cur ? st.cur.jokers : []);

// 1) 무작위 판: 패가 늘거나 줄지 않고, 항상 끝난다
const stat = {}, bump = k => stat[k] = (stat[k] || 0) + 1;
for (let g = 0; g < N; g++) {
  const st = E.start(E.deal({rnd, first: g & 1}));
  let steps = 0;
  while (st.phase !== 'over') {
    const as = E.actions(st);
    assert(as.length, 'no action in ' + st.phase);
    E.act(st, g % 3 ? A.rule(st, rnd, 2) : as[Math.floor(rnd() * as.length)], (t, d) => { bump(t); (d.marks || []).forEach(bump); });
    const c = all(st); assert.equal(c.length, 50); assert.equal(new Set(c).size, 50);
    for (const s of st.floor) if (s) assert(s.cards.length >= 1 && s.cards.length <= 4 && s.cards.every(x => E.month(x) === s.m));
    assert(st.deck.every(x => x !== undefined)); assert(++steps < 200);
  }
  bump('end:' + st.result.why);
  if (st.result.why === 'nagari' && st.turns) { assert.equal(st.deck.length, 0); assert(st.floor.every(s => !s), '끝까지 치면 바닥이 비어야 한다'); }
  if (st.result.why === 'stop') assert(st.result.base >= 7);
}
console.log(N + '판', stat);

// 2) 점수
const sc = (...c) => E.score(c).total;
assert.equal(sc(0, 8, 28), 3); assert.equal(sc(0, 8, 44), 2); assert.equal(sc(0, 8, 28, 44), 4); assert.equal(sc(0, 8, 28, 40, 44), 15);
assert.equal(sc(4, 12, 29), 5); assert.equal(sc(1, 5, 9), 3); assert.equal(sc(21, 33, 37), 3); assert.equal(sc(13, 17, 25), 3);
assert.equal(sc(13, 17, 46), 0); assert.equal(sc(1, 5, 9, 13, 46), 4);
assert.equal(sc(2, 3, 6, 7, 10, 11, 14, 15, 41), 1); assert.equal(sc(2, 3, 6, 7, 10, 11, 14, 15, 32), 1);
assert.equal(sc(16, 20, 24, 36, 32), 1);

// 3) 상황별 규칙
function set(o) {
  const st = E.deal({rnd: () => 0.5}); Object.assign(st, {deck: [], hands: [[], []], caps: [[], []], floor: Array(12).fill(null), turn: 0, first: 0});
  (o.floor || []).forEach((cs, i) => st.floor[i] = {m: E.month(cs[0]), cards: cs, bonus: [], by: o.by ?? -1});
  st.hands = o.hands; st.caps = o.caps || [[], []]; st.deck = o.deck.slice().reverse(); return st;
}
const run = (st, ...as) => { const log = []; for (const a of as) E.act(st, a, (t, d) => log.push(t, ...(d.marks || []))); return log; };
const other = [26, 27];
let st = set({floor: [[4]], hands: [[0, 9], other], deck: [1, 6], caps: [[], [10, 11]]});   // 쪽
let lg = run(st, {t: 'play', c: 0}); assert(lg.includes('jjok')); assert.deepEqual(st.caps[0].sort((a, b) => a - b), [0, 1, 10]);
st = set({floor: [[2], [4]], hands: [[0, 9], other], deck: [1, 6]});                          // 뻑
lg = run(st, {t: 'play', c: 0}); assert(lg.includes('ppeok')); assert.equal(st.caps[0].length, 0); assert.equal(st.floor[0].by, 0);
st = set({floor: [[2], [4]], hands: [[0, 9], other], deck: [48, 1, 6]});                      // 보너스 뒤집고 뻑이면 더미에 남는다
run(st, {t: 'play', c: 0}); assert.deepEqual(st.floor[0].bonus, [48]);
st = set({floor: [[0, 1, 2], [4]], by: 0, hands: [[3, 9], other], deck: [16], caps: [[], [10, 11, 14]]}); // 자뻑 2장
run(st, {t: 'play', c: 3}); assert.equal(E.piOf(st.caps[1]), 1); assert.equal(st.caps[0].length, 6);
st = set({floor: [[2, 0], [4]], hands: [[1, 9], other], deck: [3], caps: [[], [10, 11]]});    // 따닥
lg = run(st, {t: 'play', c: 1}); assert.equal(st.phase, 'pick'); lg = run(st, {t: 'pick', c: 0}); assert(lg.includes('ttadak')); assert.equal(st.caps[0].length, 5);
st = set({floor: [[2], [4]], hands: [[0, 1, 3, 9], other], deck: [16], caps: [[], [10, 11]]}); // 폭탄
run(st, {t: 'play', c: 0}); assert.equal(st.ask.kind, 'bomb'); run(st, {t: 'yes'}); assert.equal(st.blanks[0], 2); assert.equal(st.shake[0], 1); assert.equal(st.caps[0].length, 5);
st = set({floor: [[4]], hands: [[0, 1, 3, 9], other], deck: [16]});                           // 흔들기
run(st, {t: 'play', c: 0}); assert.equal(st.ask.kind, 'shake'); run(st, {t: 'yes'}); assert.equal(st.shake[0], 1); assert.equal(st.hands[0].length, 3);
st = set({floor: [[2], [6]], hands: [[0, 9], other], deck: [4], caps: [[], [10, 11]]});       // 싹쓸이
lg = run(st, {t: 'play', c: 0}); assert(lg.includes('sweep')); assert.equal(st.caps[0].length, 5);
st = set({floor: [[2]], hands: [[48, 9], other], deck: [16, 17], caps: [[], [10, 11]]});      // 손에 든 보너스
run(st, {t: 'play', c: 48}); assert.equal(st.turn, 0); assert.equal(st.hands[0].length, 2); assert.equal(st.caps[0].length, 2);

// 4) 정산: 피박·광박·고박·3고
st = set({floor: [], hands: [[], []], deck: [], caps: [[0, 8, 28, 2, 3, 6, 7, 10, 11, 14, 15, 41, 47], [18, 19]]});
let r = E.settle(st, 0, 'stop'); assert.equal(r.base, 6); assert.equal(r.total, 24);
st.go = [3, 1]; r = E.settle(st, 0, 'stop'); assert.equal(r.total, 9 * 2 * 2 * 2 * 2);
st.caps[1] = []; st.go = [0, 0]; r = E.settle(st, 0, 'stop'); assert.equal(r.total, 12);       // 피가 0장이면 피박 면제

if (process.argv[3] !== 'duel') { console.log('규칙 모두 통과'); process.exit(); }

// 5) 난이도 순서: 위 단계가 아래 단계를 이긴다
function duel(a, b, n) {
  let w = 0, m = 0, d = 0;
  for (let g = 0; g < n; g++) {
    const s = E.start(E.deal({rnd, first: g & 1}));
    while (s.phase !== 'over') E.act(s, (s.turn ? b : a)(s));
    if (s.result.winner < 0) d++; else { w += s.result.winner === 0; m += (s.result.winner ? -1 : 1) * s.result.total; }
  }
  return {판: n, 승률: +(w / (n - d)).toFixed(3), 판당점수: +(m / n).toFixed(2), 나가리: d};
}
const L0 = s => A.rule(s, rnd, 6), L1 = s => A.rule(s, rnd, 0.4), L2 = s => A.think(s, 1e9, 60, rnd);
const a = duel(L1, L0, 4000), b = duel(L2, L1, 300);
console.log('보통 대 쉬움', a, '\n어려움 대 보통', b);
assert(a.판당점수 > 0 && b.판당점수 > 0);
console.log('모두 통과');
