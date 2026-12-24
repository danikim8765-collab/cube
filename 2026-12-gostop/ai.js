// 컴퓨터의 수 고르기. rule()은 어림셈, think()는 안 보이는 패를 여러 번 섞어 끝까지 둬 보는 방식이다.
// think()는 상대 손패와 더미 순서를 들여다보지 않는다.
(function (root) {
'use strict';
const E = (typeof module !== 'undefined' ? require('./engine.js') : root).Gostop;
const {CARDS, month, isBonus} = E;
const SETS = {};
for (const c of CARDS) if (c.s) (SETS[c.s] = SETS[c.s] || []).push(c.id);

const has = (cap, ids) => { let n = 0; for (const i of ids) if (cap.includes(i)) n++; return n; };
// 이 패를 me가 가져갈 때의 값어치
function worth(id, mine, theirs) {
  const c = CARDS[id];
  let v = c.k === 'g' ? 3.2 : c.k === 'y' ? 1.6 : c.k === 't' ? 1.7 : c.v === 2 ? 2.7 : 1.1;
  if (id === E.GUKJIN) v = 3;
  if (c.s) {
    const a = has(mine, SETS[c.s]), b = has(theirs, SETS[c.s]), pt = c.s === 'go' ? 1.6 : 1;
    if (!b) v += pt * [0.8, 1.6, 4][a];
    if (!a) v += pt * [0, 0.7, 3.2][b];
  }
  if (c.k === 'g') {
    const a = mine.filter(x => CARDS[x].k === 'g').length, b = theirs.filter(x => CARDS[x].k === 'g').length;
    if (a === 2) v += 3; if (b === 2) v += 2.5; if (a === 0) v += 0.8;
  }
  return v;
}

// 상대가 얼마나 7점에 가까운지: 지금 점수에 곧 완성될 족보를 더한다.
const GO = {max: 3, min: 4};
function danger(op, me) {
  const r = E.score(op);
  let d = r.total;
  for (const k in SETS) if (has(op, SETS[k]) === 2 && !has(me, SETS[k])) d += k === 'go' ? 2.5 : 1.5;
  if (r.g === 2) d += 1;
  if (r.p >= 7 && r.p < 10) d += (r.p - 6) * 0.5;
  if (r.y === 4) d += 0.5;
  if (r.t === 4) d += 0.5;
  return d;
}

function rule(st, rnd, noise) {
  const p = st.turn, me = st.caps[p], op = st.caps[1 - p], acts = E.actions(st);
  const w = id => worth(id, me, op);
  if (st.phase === 'shake') return acts[0];
  if (st.phase === 'pick') return acts.reduce((a, b) => w(b.c) > w(a.c) ? b : a);
  if (st.phase === 'gostop') {
    return danger(op, me) <= GO.max && E.cardsLeft(st, p) >= GO.min ? acts[0] : acts[1];
  }
  let best = null, bs = -1e9;
  for (const a of acts) {
    let s;
    if (a.t === 'blank') s = 0.2;
    else if (isBonus(a.c)) s = 50;
    else {
      const m = month(a.c), n = E.onFloor(st, m), slot = n ? st.floor[E.find(st, m)] : null;
      const inHand = st.hands[p].filter(c => month(c) === m).length;
      if (n === 0) {
        // 버리는 패: 상대가 먹을 확률이 클수록, 귀한 패일수록 손해
        const seen = me.concat(op).filter(c => month(c) === m).length;
        const out = 4 - inHand - seen;
        s = -worth(a.c, op, me) * (out > 0 ? 0.35 + 0.15 * out : 0) + (inHand > 1 ? 0.5 : 0);
        if (inHand === 3) s += 1.5;
      } else if (n === 3) { s = 4; for (const c of slot.cards) s += w(c); s += w(a.c); }
      else if (inHand === 3) { s = 6; for (const c of slot.cards) s += w(c); }
      else { s = w(a.c) + Math.max(...slot.cards.map(w)); if (inHand === 2 && n === 1) s += 0.3; if (n === 2) s += 0.2; }
    }
    if (noise) s += (rnd() - 0.5) * noise;
    if (s > bs) { bs = s; best = a; }
  }
  return best;
}

// 안 보이는 패를 무작위로 다시 나눈다.
function guess(st, me, rnd) {
  const s = E.clone(st), o = 1 - me, known = s.shown[o].filter(c => s.hands[o].includes(c));
  const pool = E.shuffle(s.deck.concat(s.hands[o].filter(c => !known.includes(c))), rnd);
  s.hands[o] = known.concat(pool.splice(0, s.hands[o].length - known.length));
  s.deck = pool;
  return s;
}
function playout(s, me, rnd) {
  let guard = 0;
  while (s.phase !== 'over' && guard++ < 200) E.act(s, rule(s, rnd, 1.2));
  const r = s.result;
  return !r || r.winner < 0 ? 0 : (r.winner === me ? 1 : -1) * (Math.min(r.total, 60) + 15);
}
function think(st, ms, maxN, rnd) {
  rnd = rnd || Math.random;
  const acts = E.actions(st), me = st.turn;
  if (acts.length === 1) return acts[0];
  if (st.phase === 'play') { const b = acts.find(a => a.t === 'play' && isBonus(a.c)); if (b) return b; }
  // 가망 없는 수를 단계마다 절반씩 버리면서 남은 수를 더 많이 둬 본다.
  let live = acts.map(a => ({a, sum: 0, n: 0}));
  const t0 = Date.now(), rounds = Math.ceil(Math.log2(live.length));
  for (let r = 0; r < rounds && live.length > 1; r++) {
    const end = ms * (r + 1) / rounds, cap = Math.ceil(maxN * acts.length / (rounds * live.length));
    for (let i = 0; i < cap && (i < 6 || Date.now() - t0 < end); i++) {
      const g = guess(st, me, rnd);
      for (const x of live) { const s = E.clone(g); E.act(s, x.a); x.sum += playout(s, me, rnd); x.n++; }
    }
    live.sort((x, y) => y.sum / y.n - x.sum / x.n);
    live = live.slice(0, Math.ceil(live.length / 2));
  }
  return live[0].a;
}
function choose(st, level) {
  if (level === 0) return rule(st, Math.random, 6);
  if (level === 1) return rule(st, Math.random, 0.4);
  return think(st, 400, 500);
}
root.GostopAI = {GO, rule, think, choose, guess};
})(typeof module !== 'undefined' ? module.exports : window);
