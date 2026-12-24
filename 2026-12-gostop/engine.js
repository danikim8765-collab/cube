// 맞고(2인 고스톱) 규칙 엔진. 화면과 무관한 순수 로직이라 Node에서도 그대로 돈다.
// 상태(state)는 전부 JSON으로 저장할 수 있는 값이다.
(function (root) {
'use strict';

// 카드 id: 0~47은 월별 4장씩, 48·49는 보너스 쌍피.
// k: 광 g, 열끗 y, 띠 t, 피 p / v: 피 장수 / s: 족보(고도리 go, 홍단 hong, 청단 cheong, 초단 cho)
const G = {k:'g'}, Y = {k:'y'}, GO = {k:'y', s:'go'}, T = {k:'t'};
const HONG = {k:'t', s:'hong'}, CHEONG = {k:'t', s:'cheong'}, CHO = {k:'t', s:'cho'};
const P = {k:'p', v:1}, PP = {k:'p', v:2};
const CARDS = [
  G, HONG, P, P,        // 1 송학
  GO, HONG, P, P,       // 2 매조
  G, HONG, P, P,        // 3 벚꽃
  GO, CHO, P, P,        // 4 흑싸리
  Y, CHO, P, P,         // 5 난초
  Y, CHEONG, P, P,      // 6 모란
  Y, CHO, P, P,         // 7 홍싸리
  G, GO, P, P,          // 8 공산
  Y, CHEONG, P, P,      // 9 국화 (열끗은 쌍피로도 쓴다)
  Y, CHEONG, P, P,      // 10 단풍
  G, PP, P, P,          // 11 오동
  G, Y, T, PP,          // 12 비
  PP, PP                // 보너스
].map((c, id) => ({id, m: id < 48 ? (id >> 2) + 1 : 0, ...c}));
const GUKJIN = 32, BI_GWANG = 44;
const isBonus = id => id >= 48;
const month = id => CARDS[id].m;
const WIN = 7;

// ---------- 점수 ----------
function piOf(cap) {
  let n = 0;
  for (const id of cap) if (CARDS[id].k === 'p') n += CARDS[id].v;
  return n;
}
function tally(cap, gukAsPi) {
  let g = 0, bi = false, y = 0, t = 0, p = 0;
  const s = {go: 0, hong: 0, cheong: 0, cho: 0};
  for (const id of cap) {
    const c = CARDS[id];
    if (c.s) s[c.s]++;
    if (c.k === 'g') { g++; if (id === BI_GWANG) bi = true; }
    else if (c.k === 'y') { if (id === GUKJIN && gukAsPi) p += 2; else y++; }
    else if (c.k === 't') t++;
    else p += c.v;
  }
  const parts = [], add = (name, pt) => { if (pt > 0) parts.push([name, pt]); };
  add(g === 5 ? '오광' : g === 4 ? '사광' : bi ? '비삼광' : '삼광', g === 5 ? 15 : g === 4 ? 4 : g === 3 ? (bi ? 2 : 3) : 0);
  add('고도리', s.go === 3 ? 5 : 0);
  add('홍단', s.hong === 3 ? 3 : 0);
  add('청단', s.cheong === 3 ? 3 : 0);
  add('초단', s.cho === 3 ? 3 : 0);
  add('열끗 ' + y + '장', y - 4);
  add('띠 ' + t + '장', t - 4);
  add('피 ' + p + '장', p - 9);
  let total = 0;
  for (const x of parts) total += x[1];
  return {total, parts, g, y, t, p, gukAsPi: !!gukAsPi};
}
// 국화 열끗은 점수가 더 나는 쪽으로 자동 계산한다.
function score(cap) {
  const a = tally(cap, false);
  if (!cap.includes(GUKJIN)) return a;
  const b = tally(cap, true);
  const worth = r => r.total * (r.y >= 7 ? 2 : 1);
  return worth(b) >= worth(a) ? b : a;
}

// ---------- 판 시작 ----------
function shuffle(a, rnd) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const byMonth = (a, b) => (month(a) || 99) - (month(b) || 99) || a - b;

function deal(opt) {
  const rnd = opt.rnd || Math.random;
  for (;;) {
    const d = shuffle(CARDS.map(c => c.id), rnd);
    const st = {
      deck: d.slice(28), hands: [d.slice(0, 10), d.slice(10, 20)],
      floor: Array(12).fill(null), caps: [[], []],
      blanks: [0, 0], go: [0, 0], goScore: [0, 0], shake: [0, 0], shown: [[], []], ppeok: [0, 0],
      turn: opt.first || 0, first: opt.first || 0, mult: opt.mult || 1,
      phase: 'play', cur: null, ask: null, result: null, turns: 0
    };
    const fl = d.slice(20, 28);
    // 바닥에 깔린 보너스패는 선이 가져가고 더미에서 채운다.
    for (let i = 0; i < fl.length; i++) while (isBonus(fl[i])) { st.caps[st.turn].push(fl[i]); fl[i] = st.deck.pop(); }
    for (const id of fl) put(st, id);
    if (st.floor.some(s => s && s.cards.length === 4)) continue; // 바닥 총통이면 다시 돌린다
    st.hands.forEach(h => h.sort(byMonth));
    return st;
  }
}
function start(st, ev) {
  const quad = st.hands.map(h => fourOf(h));
  if (quad[0] && quad[1]) { finish(st, -1, 'nagari', ev); return st; }
  for (const p of [0, 1]) if (quad[p]) { st.shown[p] = st.hands[p].filter(c => month(c) === quad[p]); finish(st, p, 'chongtong', ev); }
  return st;
}
function fourOf(h) { for (let m = 1; m <= 12; m++) if (h.filter(c => month(c) === m).length === 4) return m; return 0; }

// ---------- 바닥 ----------
const find = (st, m) => st.floor.findIndex(s => s && s.m === m);
const onFloor = (st, m) => { const i = find(st, m); return i < 0 ? 0 : st.floor[i].cards.length; };
function put(st, id) {
  let i = find(st, month(id));
  if (i < 0) {
    i = st.floor.indexOf(null);
    st.floor[i] = {m: month(id), cards: [], bonus: [], by: -1};
  }
  st.floor[i].cards.push(id);
  return i;
}
function take(st, p, m, ids) {
  const i = find(st, m), s = st.floor[i];
  if (!ids) { st.caps[p].push(...s.cards, ...s.bonus); st.floor[i] = null; return; }
  s.cards = s.cards.filter(c => !ids.includes(c));
  st.caps[p].push(...ids);
  if (!s.cards.length) st.floor[i] = null;
}
function steal(st, p, n) {
  const from = st.caps[1 - p]; let got = 0;
  while (n-- > 0) {
    let best = -1;
    from.forEach((id, i) => { if (CARDS[id].k === 'p' && (best < 0 || CARDS[id].v < CARDS[from[best]].v)) best = i; });
    if (best < 0) break;
    st.caps[p].push(...from.splice(best, 1)); got++;
  }
  return got;
}

// ---------- 진행 ----------
const same = (a, b) => { const x = CARDS[a], y = CARDS[b]; return x.k === 'p' && y.k === 'p' && x.v === y.v; };
const cardsLeft = (st, p) => st.hands[p].length + st.blanks[p];

// 가능한 행동 목록
function actions(st) {
  const p = st.turn;
  if (st.phase === 'play') {
    const a = st.hands[p].map(c => ({t: 'play', c}));
    if (st.blanks[p]) a.push({t: 'blank'});
    return a;
  }
  if (st.phase === 'shake') return [{t: 'yes'}, {t: 'no'}];
  if (st.phase === 'pick') return st.ask.from.map(c => ({t: 'pick', c}));
  if (st.phase === 'gostop') return [{t: 'go'}, {t: 'stop'}];
  return [];
}

// ev(이름, 정보): 화면이 중간 과정을 그릴 때 쓰는 콜백. 없으면 건너뛴다.
function act(st, a, ev) {
  const p = st.turn; ev = ev || (() => {});
  if (st.phase === 'play') {
    if (a.t === 'blank') {
      st.blanks[p]--; st.cur = {m: 0, c: -1, n: 0, jokers: []};
      flip(st, ev); return st;
    }
    if (isBonus(a.c)) {
      drop(st.hands[p], a.c); st.caps[p].push(a.c); ev('bonus', {p, c: a.c});
      steal(st, p, 1) && ev('steal', {p, n: 1});
      st.hands[p].push(st.deck.pop()); st.hands[p].sort(byMonth); ev('draw', {p});
      return st;
    }
    const m = month(a.c), trio = st.hands[p].filter(c => month(c) === m);
    if (trio.length === 3 && onFloor(st, m) < 2) {
      st.phase = 'shake'; st.ask = {c: a.c, kind: onFloor(st, m) ? 'bomb' : 'shake'};
      return st;
    }
    playHand(st, a.c, false, ev); return st;
  }
  if (st.phase === 'shake') {
    const {c, kind} = st.ask; st.ask = null; st.phase = 'play';
    if (a.t === 'yes') {
      st.shake[p]++;
      if (kind === 'shake') { st.shown[p].push(...st.hands[p].filter(x => month(x) === month(c))); ev('shake', {p, m: month(c)}); }
    }
    playHand(st, c, a.t === 'yes' && kind === 'bomb', ev); return st;
  }
  if (st.phase === 'pick') {
    const k = st.ask.kind; st.ask = null; st.phase = 'play';
    if (k === 'hand') { st.cur.pick = a.c; flip(st, ev); }
    else { st.cur.fpick = a.c; resolve(st, ev); }
    return st;
  }
  if (st.phase === 'gostop') {
    if (a.t === 'stop') { ev('stop', {p}); finish(st, p, 'stop', ev); return st; }
    st.go[p]++; st.goScore[p] = score(st.caps[p]).total; ev('go', {p, n: st.go[p]});
    pass(st, ev); return st;
  }
  return st;
}
function drop(arr, id) { arr.splice(arr.indexOf(id), 1); }

function playHand(st, c, bomb, ev) {
  const p = st.turn, m = month(c), n = onFloor(st, m);
  const before = n ? st.floor[find(st, m)].cards.slice() : [];
  const cs = bomb ? st.hands[p].filter(x => month(x) === m) : [c];
  for (const x of cs) { drop(st.hands[p], x); put(st, x); }
  if (bomb) st.blanks[p] += 2;
  st.shown[p] = st.shown[p].filter(x => !cs.includes(x));
  st.cur = {m, c, n, bomb, jokers: []};
  ev(bomb ? 'bomb' : 'play', {p, c, m, n});
  if (n === 2) {
    if (same(before[0], before[1])) st.cur.pick = before[0];
    else { st.phase = 'pick'; st.ask = {kind: 'hand', from: before, c}; return; }
  }
  flip(st, ev);
}

function flip(st, ev) {
  const cur = st.cur;
  let f = st.deck.pop();
  while (isBonus(f)) { cur.jokers.push(f); ev('flipBonus', {c: f}); f = st.deck.pop(); }
  const m = month(f), n = onFloor(st, m), before = n ? st.floor[find(st, m)].cards.slice() : [];
  put(st, f); cur.f = f; cur.fn = n;
  ev('flip', {c: f, m, n});
  if (m !== cur.m && n === 2) {
    if (same(before[0], before[1])) cur.fpick = before[0];
    else { st.phase = 'pick'; st.ask = {kind: 'flip', from: before, c: f}; return; }
  }
  resolve(st, ev);
}

function resolve(st, ev) {
  const p = st.turn, cur = st.cur, fm = month(cur.f), last = cardsLeft(st, p) === 0;
  let rob = 0, ppeok = false; const marks = [];
  const eatPile = m => { // 세 장 쌓인 더미를 먹는다
    const own = st.floor[find(st, m)].by === p;
    take(st, p, m); rob += own ? 2 : 1; marks.push(own ? 'jappeok' : 'pile');
  };
  if (cur.m && fm === cur.m) {
    if (cur.n === 0) { take(st, p, fm); if (!last) { rob++; marks.push('jjok'); } }
    else if (cur.n === 1) {
      const s = st.floor[find(st, fm)]; s.by = p; s.bonus.push(...cur.jokers); cur.jokers = [];
      ppeok = true; st.ppeok[p]++; ev('ppeok', {p, m: fm, n: st.ppeok[p]});
    } else { take(st, p, fm); if (!last) { rob++; marks.push('ttadak'); } }
  } else {
    if (cur.m) {
      if (cur.bomb) { take(st, p, cur.m); rob++; }
      else if (cur.n === 1) take(st, p, cur.m);
      else if (cur.n === 2) take(st, p, cur.m, [cur.pick, cur.c]);
      else if (cur.n === 3) eatPile(cur.m);
    }
    if (cur.fn === 1) take(st, p, fm);
    else if (cur.fn === 2) take(st, p, fm, [cur.fpick, cur.f]);
    else if (cur.fn === 3) eatPile(fm);
  }
  if (cur.jokers.length) { st.caps[p].push(...cur.jokers); rob += cur.jokers.length; }
  if (!ppeok && !last && st.floor.every(s => !s)) { rob++; marks.push('sweep'); }
  st.cur = null; st.turns++;
  ev('take', {p, marks});
  if (rob) { const n = steal(st, p, rob); if (n) ev('steal', {p, n}); }

  if (st.ppeok[p] === 3) { finish(st, p, 'ppeok3', ev); return; }
  const now = score(st.caps[p]).total;
  if (now >= WIN && now > st.goScore[p]) {
    if (last) { finish(st, p, 'stop', ev); return; }
    st.phase = 'gostop'; return;
  }
  pass(st, ev);
}
function pass(st, ev) {
  st.phase = 'play'; st.turn = 1 - st.turn;
  if (!cardsLeft(st, st.turn)) {
    if (!cardsLeft(st, 1 - st.turn)) finish(st, -1, 'nagari', ev);
    else st.turn = 1 - st.turn;
  }
}

// ---------- 정산 ----------
function settle(st, p, why) {
  const lines = [], mult = [];
  let base;
  if (why === 'chongtong') { base = 10; lines.push(['총통', 10]); }
  else if (why === 'ppeok3') { base = 10; lines.push(['쓰리뻑', 10]); }
  else {
    const s = score(st.caps[p]), l = 1 - p, lc = st.caps[l], go = st.go[p];
    base = s.total; lines.push(...s.parts);
    if (go) { base += go; lines.push([go + '고', go]); }
    if (go >= 3) mult.push([go + '고', 2 ** (go - 2)]);
    const lpi = piOf(lc) + (lc.includes(GUKJIN) ? 2 : 0);
    if (s.p >= 10 && lpi > 0 && lpi <= 7) mult.push(['피박', 2]);
    if (s.g >= 3 && !lc.some(c => CARDS[c].k === 'g')) mult.push(['광박', 2]);
    if (s.y >= 7) mult.push(['멍따', 2]);
    if (st.go[l] > 0) mult.push(['고박', 2]);
    if (st.shake[p]) mult.push(['흔들기·폭탄 ' + st.shake[p] + '번', 2 ** st.shake[p]]);
  }
  if (st.mult > 1) mult.push(['지난 판 나가리', st.mult]);
  let total = base; for (const x of mult) total *= x[1];
  return {lines, mult, base, total};
}
function finish(st, winner, why, ev) {
  st.phase = 'over'; st.ask = null; st.cur = null;
  st.result = winner < 0 ? {winner, why, total: 0, lines: [], mult: []} : {winner, why, ...settle(st, winner, why)};
  ev && ev('over', {winner, why});
}

const clone = st => {
  const c = Object.assign({}, st);
  c.deck = st.deck.slice(); c.hands = st.hands.map(h => h.slice()); c.caps = st.caps.map(h => h.slice());
  c.floor = st.floor.map(s => s && {m: s.m, cards: s.cards.slice(), bonus: s.bonus.slice(), by: s.by});
  for (const k of ['blanks', 'go', 'goScore', 'shake', 'ppeok']) c[k] = st[k].slice();
  c.shown = st.shown.map(h => h.slice());
  c.cur = st.cur && Object.assign({}, st.cur, {jokers: st.cur.jokers.slice()});
  c.ask = st.ask && Object.assign({}, st.ask);
  return c;
};

root.Gostop = {CARDS, GUKJIN, BI_GWANG, WIN, isBonus, month, piOf, tally, score, deal, start, actions, act, settle,
  clone, shuffle, byMonth, onFloor, find, cardsLeft};
})(typeof module !== 'undefined' ? module.exports : window);
