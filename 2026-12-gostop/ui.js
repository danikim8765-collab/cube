// 화면, 애니메이션, 소리, 저장
{
'use strict';
const E = Gostop, AI = GostopAI, {CARDS} = E;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const mat = $('#mat'), layer = $('#cards'), RATIO = 1.631, KEY = 'gostop-v1', START = 100000;
const MON = ['보너스', '송학', '매조', '벚꽃', '흑싸리', '난초', '모란', '홍싸리', '공산', '국화', '단풍', '오동', '비'];
const SETNAME = {go: '고도리', hong: '홍단', cheong: '청단', cho: '초단'};
const cardName = id => {
  const c = CARDS[id];
  if (!c.m) return '보너스 쌍피';
  const kind = c.k === 'g' ? '광' : c.k === 'y' ? '열끗' : c.k === 't' ? '띠' : c.v === 2 ? '쌍피' : '피';
  return `${c.m}월 ${MON[c.m]} ${kind}${c.s ? ' ' + SETNAME[c.s] : ''}`;
};
const won = n => n.toLocaleString('ko-KR') + '원';
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- 상대 ----------
const FOES = [
  {name: '막내 조카', lv: '쉬움', go: '고고고!', stop: '나 났어요!', ppeok: '아 쌌다…', robbed: '제 피 돌려줘요', win: '제가 이겼죠?', lose: '한 판만 더요'},
  {name: '옆집 아저씨', lv: '보통', go: '고!', stop: '스톱, 여기까지', ppeok: '어이쿠, 쌌네', robbed: '살살 치지', win: '허허, 미안하네', lose: '오늘 패가 안 붙네'},
  {name: '복순 할머니', lv: '어려움', go: '못 먹어도 고', stop: '그만, 돈 내라', ppeok: '에구, 싸 버렸네', robbed: '그걸 가져가냐', win: '아직 멀었다', lose: '제법 치는구나'}
];
function face(i, mood) {
  const skin = ['#ffd3b0', '#eeb98f', '#f4c8a6'][i], y = mood > 0 ? 5 : mood < 0 ? -4 : 1;
  const mouth = `<path d="M41 ${70 - y / 3}q9 ${y * 1.7} 18 0" fill="none" stroke="#7a1c22" stroke-width="3" stroke-linecap="round"/>`;
  const eye = mood > 0 ? '<path d="M31 53q4-5 8 0M61 53q4-5 8 0" fill="none" stroke="#2b1218" stroke-width="3" stroke-linecap="round"/>' : '<circle cx="35" cy="52" r="3" fill="#2b1218"/><circle cx="65" cy="52" r="3" fill="#2b1218"/>';
  const cheeks = '<circle cx="28" cy="62" r="5" fill="#f08a80" opacity=".6"/><circle cx="72" cy="62" r="5" fill="#f08a80" opacity=".6"/>';
  const body = ['#2f7fc1', '#5b6b3a', '#7b3fa0'][i];
  const hair = [
    '<path d="M22 46q-2-30 28-30t28 30l-6-8H28z" fill="#2b1a14"/><path d="M20 36q2-24 30-24t30 24z" fill="#e23b3b"/><path d="M50 30h40q2 6-6 7H50z" fill="#b52424"/>',
    '<path d="M22 48q-4-32 26-33 34-1 30 33-3-14-10-17-18 4-36-3-8 6-10 20z" fill="#33241f"/><path d="M37 66q13-8 26 0-13-3-26 0z" fill="#33241f"/><path d="M29 45l11-2M60 43l11 2" stroke="#33241f" stroke-width="3.5"/>',
    [[24, 34, 11], [33, 23, 11], [46, 17, 12], [60, 19, 11], [71, 28, 11], [78, 41, 9], [21, 47, 9], [50, 27, 12]].map(c => `<circle cx="${c[0]}" cy="${c[1]}" r="${c[2]}" fill="#c9c3cf"/>`).join('') + '<g fill="none" stroke="#a3243f" stroke-width="2.5"><circle cx="35" cy="52" r="9"/><circle cx="65" cy="52" r="9"/><path d="M44 52h12"/></g>'
  ][i];
  const vest = i === 2 ? [[30, 92], [44, 96], [58, 95], [71, 92]].map(c => `<circle cx="${c[0]}" cy="${c[1]}" r="4" fill="#ffd23e"/><circle cx="${c[0]}" cy="${c[1]}" r="1.6" fill="#c4122f"/>`).join('') : '';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><clipPath id="k${i}"><circle cx="50" cy="50" r="50"/></clipPath><g clip-path="url(#k${i})"><path d="M0 0h100v100H0z" fill="#fff1dc"/><path d="M12 100q4-22 38-22t38 22z" fill="${body}"/>${vest}<ellipse cx="50" cy="52" rx="28" ry="31" fill="${skin}"/>${cheeks}${eye}${mouth}${hair}</g></svg>`;
}

// ---------- 저장 ----------
let G = {st: null, money: [START, START], rec: {w: 0, l: 0, d: 0, best: 0}, lvl: 1, unit: 100, fast: false, months: true, snd: true, first: 0, mult: 1, paid: false};
let saved = null;
const save = () => { saved = JSON.stringify(G); try { localStorage.setItem(KEY, saved); } catch (e) {} };
const valid = o => o && Array.isArray(o.money) && o.st && Array.isArray(o.st.deck) && o.st.hands && o.st.floor;
let busy = false, epoch = 0, mood = 0, hint = null;

// ---------- 소리 ----------
let ac = null;
function sound(kind) {
  if (!G.snd || !ac) return;
  try {
    const t = ac.currentTime;
    if (kind === 'slap' || kind === 'flip' || kind === 'boom') {
      const len = kind === 'boom' ? .3 : .09, b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * (kind === 'boom' ? 6 : 9));
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'lowpass'; f.frequency.value = {slap: 2300, flip: 4200, boom: 700}[kind]; g.gain.value = {slap: .8, flip: .3, boom: 1.2}[kind];
      s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start(t);
    } else {
      const notes = {take: [660, 880], good: [523, 659, 784], bad: [330, 262], win: [523, 659, 784, 1047], ask: [784, 988]}[kind];
      notes.forEach((hz, i) => {
        const o = ac.createOscillator(), g = ac.createGain(), at = t + i * .085;
        o.type = 'triangle'; o.frequency.value = hz; g.gain.setValueAtTime(.13, at); g.gain.exponentialRampToValueAtTime(.001, at + .22);
        o.connect(g).connect(ac.destination); o.start(at); o.stop(at + .24);
      });
    }
  } catch (e) {}
}
addEventListener('pointerdown', () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} });

// ---------- 패 요소 ----------
const sprite = id => `${id % 8 * 100 / 7}% ${(id >> 3) * 100 / 6}%`;
const els = CARDS.map(c => {
  const b = document.createElement('button');
  b.className = 'card'; b.dataset.id = c.id; b.disabled = true; b.type = 'button';
  b.innerHTML = `<i class="face" style="background-position:${sprite(c.id)}"></i><i class="back"></i>${c.m ? `<i class="mon">${c.m}</i>` : ''}`;
  layer.append(b); return b;
});
let W = 60;
const box = el => { const r = el.getBoundingClientRect(), m = mat.getBoundingClientRect(); return {x: r.left - m.left - mat.clientLeft, y: r.top - m.top - mat.clientTop, w: r.width, h: r.height}; };
const tilt = id => ((id * 37) % 11 - 5) * .7;

function layout(st) {
  const pos = [], set = (id, cx, cy, w, z, up, o) => { pos[id] = {cx, cy, w, z, up, r: 0, ...o}; };
  // 내 손패
  const h = box($('#hand')), wide = h.w >= 600, cols = wide ? 10 : 5, rows = wide ? 1 : 2, gap = wide ? 6 : 4;
  W = Math.floor(Math.min((h.w - gap * (cols - 1)) / cols, (h.h - 10 - gap * (rows - 1)) / rows / RATIO));
  const H = W * RATIO, mine = st.hands[0], myMove = !busy && st.phase === 'play' && st.turn === 0;
  const perRow = wide ? 10 : mine.length > 5 ? Math.ceil(mine.length / 2) : 5;
  mine.forEach((id, i) => {
    const r = Math.floor(i / perRow), n = Math.min(perRow, mine.length - r * perRow), nr = Math.ceil(mine.length / perRow);
    const match = E.isBonus(id) || E.onFloor(st, E.month(id));
    set(id, h.x + h.w / 2 + (i % perRow - (n - 1) / 2) * (W + gap), h.y + 10 + H / 2 + r * (H + gap) + (rows - nr) * (H + gap) / 2 - (match && myMove ? 8 : 0), W, 300 + i, true, {num: 1, live: myMove});
  });
  // 상대 손패
  const o = box($('#ohand')), ow = o.h / RATIO, op = st.hands[1], open = st.phase === 'over';
  const os = op.length > 1 ? Math.min(ow * .75, (o.w - ow) / (op.length - 1)) : 0;
  op.forEach((id, i) => set(id, o.x + o.w - ow / 2 - (op.length - 1 - i) * os, o.y + o.h / 2, ow, 100 + i, open || st.shown[1].includes(id)));
  // 바닥과 더미
  const f = box($('#floor')), fw = f.w >= 600;
  const C = fw ? 7 : 4, R = fw ? 2 : 3, cw = f.w / C, rh = f.h / R;
  const w = Math.min(cw * (fw ? .62 : .56), rh * (fw ? .88 : .94) / RATIO, W * 1.05), step = Math.min(w * .42, (cw - w) / 1.6);
  const spots = fw ? [[2, 0], [4, 0], [2, 1], [4, 1], [1, 0], [5, 0], [1, 1], [5, 1], [0, 0], [6, 0], [0, 1], [6, 1]]
    : [[1, 0], [2, 0], [1, 2], [2, 2], [0, 1], [3, 1], [0, 0], [3, 0], [0, 2], [3, 2], [.95, 1], [2.05, 1]];
  const dx = f.x + f.w / 2, dy = f.y + f.h / 2, dw = fw ? w : Math.min(w, cw * .5);
  st.deck.forEach((id, i) => set(id, dx - i * .35, dy - i * .5, dw, 10 + i, false));
  const ask = st.phase === 'pick' && st.turn === 0 && !busy ? st.ask.from : [];
  st.floor.forEach((s, i) => {
    if (!s) return;
    const [c, r] = spots[i], cx = f.x + (c + .5) * cw, cy = f.y + (r + .5) * rh, all = [...s.cards, ...s.bonus], k = all.length;
    const st2 = Math.min(step, (cw * 1.02 - w) / Math.max(1, k - 1));
    if (ask.length && s.cards.includes(ask[0])) { // 고를 두 장은 겹치지 않게 벌리고, 막 낸 패는 그 뒤에 둔다
      const bw = Math.max(w * 1.1, 52), mx = Math.min(f.x + f.w - bw * 1.1, Math.max(f.x + bw * 1.1, cx));
      const my = Math.min(f.y + f.h - bw * .8, Math.max(f.y + bw * 1.1, cy));
      all.forEach(id => { const j = ask.indexOf(id); j < 0 ? set(id, mx, my - bw * .35, bw, 940, true, {num: 1, dim: 1}) : set(id, mx + (j ? .56 : -.56) * bw, my, bw, 950 + j, true, {num: 1, choose: 1}); });
      return;
    }
    all.forEach((id, j) => set(id, cx + (j - (k - 1) / 2) * st2, cy + (j % 2 ? 3 : 0), w, 40 + i * 6 + j, true, {r: tilt(id), num: 1, dim: ask.length}));
  });
  if (st.cur) st.cur.jokers.forEach((id, i) => set(id, dx + dw * (.45 + i * .3), dy + 4, dw, 200 + i, true, {r: 6}));
  // 먹은 패
  for (const p of [0, 1]) {
    const s = E.score(st.caps[p]), z = $$(`#caps${p} .cap`), g = [[], [], [], []];
    for (const id of st.caps[p]) { const c = CARDS[id]; g[id === E.GUKJIN && s.gukAsPi ? 3 : 'gytp'.indexOf(c.k)].push(id); }
    g.forEach((ids, k) => {
      if (k < 3) ids.sort((a, b) => (CARDS[a].s || 'z') < (CARDS[b].s || 'z') ? -1 : 1);
      const b = box(z[k]), ch = b.h - 19, cw2 = ch / RATIO, sp = ids.length > 1 ? Math.min(cw2 * .8, (b.w - cw2) / (ids.length - 1)) : 0;
      ids.forEach((id, i) => set(id, b.x + cw2 / 2 + i * sp, b.y + ch / 2, cw2, 20 + i, true));
      const n = [s.g, s.y, s.t, s.p][k];
      z[k].firstElementChild.textContent = ['광', '열끗', '띠', '피'][k] + ' ' + n;
    });
  }
  return pos;
}
let prev = [];
function render(st) {
  const pos = layout(st);
  mat.style.setProperty('--w', W + 'px');
  pos.forEach((q, id) => {
    const el = els[id], a = prev[id], moved = a && (Math.abs(a.cx - q.cx) + Math.abs(a.cy - q.cy) > W * .8);
    el.style.transform = `translate(${(q.cx - W / 2).toFixed(1)}px,${(q.cy - W * RATIO / 2).toFixed(1)}px) rotate(${q.r}deg) scale(${(q.w / W).toFixed(4)})`;
    el.style.zIndex = moved ? 900 + q.z : q.z;
    if (moved) { clearTimeout(el._z); el._z = setTimeout(() => el.style.zIndex = q.z, 300); }
    const c = el.classList;
    c.toggle('up', q.up); c.toggle('num', !!q.num); c.toggle('live', !!q.live); c.toggle('choose', !!q.choose); c.toggle('dim', !!q.dim);
    c.toggle('tip', !!hint && hint.c === id);
    c.remove('aim');
    el.disabled = !(q.live || q.choose);
    if (q.up) { el.setAttribute('aria-label', cardName(id)); el.title = cardName(id); el.removeAttribute('aria-hidden'); }
    else { el.removeAttribute('title'); el.setAttribute('aria-hidden', 'true'); el.setAttribute('aria-label', '뒤집힌 패'); }
  });
  prev = pos;
  for (const p of [0, 1]) {
    const s = E.score(st.caps[p]), w = $('#who' + p);
    w.querySelector('.cash').textContent = won(G.money[p]);
    w.querySelector('.pts').innerHTML = `${s.total}<small>점</small>`;
    const tags = (st.go[p] ? `<span class="tag">${st.go[p]}고</span>` : '') + (st.shake[p] ? `<span class="tag">×${2 ** st.shake[p]}</span>` : '');
    w.querySelector('.why').innerHTML = tags + s.parts.map(x => `${x[0]} ${x[1]}점`).join(', ');
  }
  $('#who1 b').textContent = FOES[G.lvl].name;
  $('#who1 .pic').innerHTML = face(G.lvl, mood);
}

// ---------- 말과 안내 ----------
let sayT = 0;
function say(t, m) { const s = $('#say'); s.textContent = t; s.classList.add('on'); mood = m || 0; clearTimeout(sayT); sayT = setTimeout(() => { s.classList.remove('on'); }, 1900); $('#who1 .pic').innerHTML = face(G.lvl, mood); }
function shout(t) { const b = document.createElement('b'); b.textContent = t; $('#shout').replaceChildren(b); setTimeout(() => b.remove(), 900); }
function bar(text, btns) {
  const p = document.createElement('p'); p.textContent = text;
  $('#bar').replaceChildren(p, ...(btns || []).map(([label, cls, fn, key]) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; if (hint && key && hint.t === key) b.classList.add('tip'); b.onclick = fn; return b; }));
}
function guide() {
  const st = G.st;
  if (st.phase === 'over') return bar('');
  if (st.turn === 1) return bar(FOES[G.lvl].name + ' 차례');
  if (st.phase === 'play') {
    const n = st.blanks[0], btn = n ? [[`더미만 뒤집기 (${n}번 남음)`, st.hands[0].length ? '' : 'hot', () => move({t: 'blank'}), 'blank']] : [];
    return bar(hint ? (hint.t === 'blank' ? '이번엔 더미만 뒤집는 게 좋겠어요' : '노란 테두리 패가 좋겠어요') : G.mult > 1 && !st.turns ? `지난 판이 나가리라 이번 판은 ${st.mult}배예요. 내 차례` : '내 차례, 낼 패를 고르세요', btn);
  }
  if (st.phase === 'pick') return bar(`${E.month(st.ask.c)}월 패 두 장 중에 가져올 것을 고르세요`);
  if (st.phase === 'shake') {
    const m = E.month(st.ask.c);
    return st.ask.kind === 'bomb'
      ? bar(`${m}월 세 장을 폭탄으로 낼까요?`, [['폭탄', 'hot big', () => move({t: 'yes'}), 'yes'], ['한 장만', '', () => move({t: 'no'}), 'no']])
      : bar(`${m}월이 세 장이에요. 흔들까요?`, [['흔들기', 'hot big', () => move({t: 'yes'}), 'yes'], ['그냥 내기', '', () => move({t: 'no'}), 'no']]);
  }
  if (st.phase === 'gostop') {
    const s = E.settle(st, 0, 'stop');
    return bar(`지금 멈추면 ${s.total}점, ${won(s.total * G.unit)}`, [['고', 'hot big', () => move({t: 'go'}), 'go'], ['스톱', 'big', () => move({t: 'stop'}), 'stop']]);
  }
}

// ---------- 진행 ----------
const MARK = {jjok: '쪽!', ttadak: '따닥!', sweep: '싹쓸이!', pile: '먹었다!', jappeok: '자뻑!'};
async function move(a) {
  if (busy || G.st.phase === 'over') return;
  const me = epoch, log = [], st = G.st, foe = FOES[G.lvl];
  busy = true; hint = null; bar('');
  E.act(st, a, (t, d) => log.push({t, d, s: E.clone(st)}));
  const k = G.fast ? .5 : 1;
  for (const {t, d, s} of log) {
    if (me !== epoch) return;
    if (t !== 'over' && t !== 'go' && t !== 'stop' && t !== 'shake') render(s);
    let ms = 0;
    if (t === 'play') { sound('slap'); ms = 430; }
    else if (t === 'bomb') { sound('boom'); shout('폭탄!'); ms = 900; }
    else if (t === 'flip') { sound('flip'); ms = 520; }
    else if (t === 'flipBonus') { sound('flip'); shout('보너스!'); ms = 700; }
    else if (t === 'bonus') { sound('take'); ms = 380; }
    else if (t === 'draw') ms = 300;
    else if (t === 'shake') { sound('good'); shout('흔들기!'); if (d.p) say(d.m + '월 흔든다', 1); ms = 900; }
    else if (t === 'ppeok') { sound('bad'); shout('뻑!'); if (d.p) say(foe.ppeok, -1); else mood = 1; ms = 850; }
    else if (t === 'take') {
      const m = d.marks.find(x => MARK[x]);
      if (m) { shout(MARK[m]); sound('good'); ms = 800; } else ms = 330;
    } else if (t === 'steal') { sound('take'); if (!d.p) say(foe.robbed, -1); ms = 380; }
    else if (t === 'go') { sound('good'); shout(d.n + '고!'); if (d.p) say(foe.go, 1); ms = 950; }
    else if (t === 'stop') { shout('스톱!'); if (d.p) say(foe.stop, 1); ms = 900; }
    await wait(ms * k * (calm ? .8 : 1));
  }
  if (me !== epoch) return;
  busy = false; settleUp(); save(); guide(); render(st); next();
}
async function next() {
  const st = G.st, me = epoch;
  if (st.phase === 'over') return showEnd();
  if (st.turn !== 1) { if (st.phase === 'gostop') sound('ask'); return; }
  await wait(G.fast ? 160 : 420);
  if (me !== epoch || busy) return;
  move(AI.choose(st, G.lvl));
}
function settleUp() {
  const st = G.st, r = st.result;
  if (st.phase !== 'over' || G.paid) return;
  G.paid = true;
  if (r.winner < 0) { G.rec.d++; G.mult = Math.min(st.mult * 2, 16); G.first = st.first; r.pay = 0; return; }
  const w = r.winner, l = 1 - w;
  r.pay = Math.min(r.total * G.unit, G.money[l]);
  G.money[w] += r.pay; G.money[l] -= r.pay;
  G.mult = 1; G.first = w;
  if (w === 0) { G.rec.w++; G.rec.best = Math.max(G.rec.best, r.total); } else G.rec.l++;
}
function showEnd() {
  const st = G.st, r = st.result, foe = FOES[G.lvl], el = $('#end');
  const head = r.winner < 0 ? '나가리' : r.winner === 0 ? '이겼어요!' : '졌어요';
  let html = `<h2>${head}</h2>`;
  if (r.winner < 0) html += `<p>${st.turns ? '아무도 나지 못했어요.' : '둘 다 총통이에요.'} 다음 판은 ${G.mult}배로 쳐요.</p>`;
  else {
    html += '<dl>' + r.lines.map(x => `<dt>${x[0]}</dt><dd>${x[1]}점</dd>`).join('') + r.mult.map(x => `<dt>${x[0]}</dt><dd>×${x[1]}</dd>`).join('') +
      `<dt class="sum">${r.total}점</dt><dd class="sum">${r.winner ? '−' : '+'}${won(r.pay)}</dd></dl>`;
    if (!G.money[1]) html += `<p>${foe.name}의 돈을 다 땄어요. 상대가 새 밑천 ${won(START)}으로 다시 앉아요.</p>`;
    if (!G.money[0]) html += `<p>돈을 다 잃었어요. ${won(START)}을 새로 받아 이어서 쳐요.</p>`;
    sound(r.winner ? 'bad' : 'win'); say(r.winner ? foe.win : foe.lose, r.winner ? 1 : -1);
  }
  el.innerHTML = html + '<button class="btn hot" id="again">다음 판</button>';
  el.hidden = false; $('#again').onclick = newRound; $('#again').focus({preventScroll: true});
}
async function newRound() {
  const me = ++epoch;
  G.money = G.money.map(m => m || START);
  $('#end').hidden = true; hint = null; mood = 0; busy = true;
  // 모두 더미로 모았다가 돌린다
  const st = E.deal({first: G.first, mult: G.mult});
  const pile = E.clone(st); pile.deck = CARDS.map(c => c.id); pile.hands = [[], []]; pile.floor = Array(12).fill(null); pile.caps = [[], []];
  bar('패를 돌려요'); render(pile); await wait(calm ? 0 : 330); if (me !== epoch) return;
  sound('flip'); G.st = E.start(st); G.paid = false;
  settleUp(); save(); render(st); await wait(calm ? 0 : 420); if (me !== epoch) return;
  busy = false; render(st);
  if (st.phase === 'over' && st.result.winner >= 0) shout('총통!');
  guide(); next();
}

// ---------- 입력 ----------
function pickCard(id) {
  const st = G.st; if (busy || st.turn !== 0) return;
  if (st.phase === 'play' && st.hands[0].includes(id)) move({t: 'play', c: id});
  else if (st.phase === 'pick' && st.ask.from.includes(id)) move({t: 'pick', c: id});
}
layer.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) pickCard(+c.dataset.id); });
const aim = (e, on) => {
  const c = e.target.closest && e.target.closest('.card'); if (!c || !G.st) return;
  const id = +c.dataset.id, i = G.st.hands[0].includes(id) && !busy ? E.find(G.st, E.month(id)) : -1;
  els.forEach(x => x.classList.remove('aim'));
  if (on && i >= 0) G.st.floor[i].cards.forEach(x => els[x].classList.add('aim'));
};
for (const [t, on] of [['pointerover', 1], ['pointerout', 0], ['focusin', 1], ['focusout', 0]]) layer.addEventListener(t, e => aim(e, on));
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || !/^[0-9]$/.test(e.key) || !G.st) return;
  const id = G.st.hands[0][(+e.key + 9) % 10]; if (id !== undefined && G.st.phase === 'play') pickCard(id);
});
$('#b-hint').onclick = () => {
  const st = G.st; if (busy || st.turn !== 0 || st.phase === 'over') return;
  hint = AI.think(st, 400, 500); render(st); guide();
};
$$('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
$('#b-rule').onclick = () => $('#d-rule').showModal();
$('#b-set').onclick = () => { drawSet(); $('#d-set').showModal(); };

function drawSet() {
  $('#foes').innerHTML = FOES.map((f, i) => `<button type="button" data-i="${i}" aria-pressed="${i === G.lvl}">${face(i, 1)}${f.name}<small>${f.lv}</small></button>`).join('');
  $('#s-unit').value = G.unit; $('#s-fast').checked = G.fast; $('#s-months').checked = G.months; $('#s-snd').checked = G.snd;
  $('#s-rec').textContent = `${G.rec.w}승 ${G.rec.l}패, 최고 ${G.rec.best}점`;
}
$('#foes').onclick = e => { const b = e.target.closest('button'); if (!b) return; G.lvl = +b.dataset.i; mood = 0; keep(); drawSet(); if (!busy) { render(G.st); guide(); } };
// 애니메이션 중에는 판 상태가 어중간하므로 설정만 바꿔 저장한다
function keep() { if (!busy) return save(); try { const o = JSON.parse(saved); for (const k of ['lvl', 'unit', 'fast', 'months', 'snd']) o[k] = G[k]; saved = JSON.stringify(o); localStorage.setItem(KEY, saved); } catch (e) {} }
$('#s-unit').onchange = e => { G.unit = +e.target.value; keep(); if (!busy) guide(); };
$('#s-fast').onchange = e => { G.fast = e.target.checked; keep(); };
$('#s-snd').onchange = e => { G.snd = e.target.checked; keep(); };
$('#s-months').onchange = e => { G.months = e.target.checked; mat.classList.toggle('months', G.months); keep(); };
$('#s-reset').onclick = () => { G.money = [START, START]; G.rec = {w: 0, l: 0, d: 0, best: 0}; G.first = 0; G.mult = 1; $('#d-set').close(); newRound(); };

// ---------- 규칙표와 담요 무늬 ----------
$('#sets').innerHTML = [
  ['오광 15점', '광 다섯 장. 네 장이면 4점', [0, 8, 28, 40, 44]], ['삼광 3점', '광 세 장. 비광이 끼면 2점', [0, 8, 28]],
  ['고도리 5점', '2, 4, 8월 새 그림 세 장', [4, 12, 29]], ['홍단 3점', '1, 2, 3월 띠', [1, 5, 9]], ['청단 3점', '6, 9, 10월 띠', [21, 33, 37]],
  ['초단 3점', '4, 5, 7월 띠. 글씨 없는 비 띠는 끼지 않는다', [13, 17, 25]],
  ['열끗, 띠 5장에 1점', '한 장 늘 때마다 1점씩', [16, 20, 24, 36, 45]], ['피 10장에 1점', '한 장 늘 때마다 1점씩. 쌍피는 두 장으로 센다', [41, 47, 48]],
  ['국화 열끗', '열끗과 쌍피 중 점수가 더 나는 쪽으로 알아서 센다', [32]]
].map(([a, b, ids]) => `<div class="set"><div class="mini">${ids.map(i => `<i role="img" aria-label="${cardName(i)}" style="background-position:${sprite(i)}"></i>`).join('')}</div><b>${a}<small>${b}</small></b></div>`).join('');

function quilt() {
  const w = mat.clientWidth, h = mat.clientHeight, big = Math.max(150, Math.min(w, h) * .34);
  const petals = (n, r, len, wd, fill, off) => Array.from({length: n}, (_, i) => `<ellipse cx="0" cy="${-r}" rx="${wd}" ry="${len}" fill="${fill}" transform="rotate(${i * 360 / n + off})"/>`).join('');
  const peony = (x, y, s, t) => `<g transform="translate(${x} ${y}) rotate(${t}) scale(${s / 100})">` +
    [30, 95, 200, 265].map(a => `<path d="M0 -70q34 -34 8 -92q-52 34 -8 92" fill="var(--leaf)" transform="rotate(${a})"/>`).join('') +
    petals(8, 58, 40, 34, 'var(--petal)', 0) + petals(8, 44, 34, 27, 'var(--petal2)', 22) + petals(7, 28, 28, 21, 'var(--petal)', 8) + petals(6, 14, 20, 14, 'var(--petal2)', 30) + '<circle r="9" fill="var(--leaf)"/></g>';
  $('#quilt').innerHTML = peony(w * .1, h * .42, big, 10) + peony(w * .92, h * .58, big * 1.05, 60) + peony(w * .52, h * .5, big * .8, 35) + peony(w * .3, h * .95, big * .75, 80) + peony(w * .72, h * .06, big * .75, 120);
}

// ---------- 시작 ----------
let seen = '';
const ro = new ResizeObserver(() => {
  const k = mat.clientWidth + 'x' + mat.clientHeight; if (k === seen || !G.st) return; seen = k;
  quilt(); if (!busy) { layer.style.display = 'none'; void layer.offsetWidth; layer.style.display = ''; render(G.st); }
});
function boot(data) {
  let o = data && data.g;
  if (!valid(o)) { try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) { o = null; } }
  const ok = valid(o); if (ok) G = {...G, ...o};
  mat.classList.toggle('months', G.months); quilt();
  if (ok) { save(); render(G.st); guide(); next(); } else { G.first = Math.random() < .5 ? 0 : 1; newRound(); }
  ro.observe(mat);
  if (document.fonts) document.fonts.ready.then(() => { if (!busy) render(G.st); });
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({g: saved ? JSON.parse(saved) : null}));
if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
}
