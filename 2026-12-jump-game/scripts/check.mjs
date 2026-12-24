// 등반 검사: 실제 게임 물리로 모든 챕터를 바닥부터 꼭대기까지 오르는 입력을 찾고, 그 입력을 처음부터 다시 재생해 확인한다.
// 사용법: node scripts/check.mjs [모드 0~10, 5와 10은 하드 모드]
//         node scripts/check.mjs duo [맵]   2P 맵을 모든 캐릭터 모두로 확인
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const src = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src');
const code = ['physics.js', 'levels.js', 'duo.js'].map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n');
const G = new Function(code + ';return {W,PW,PH,CMAX,CH,LEVELS,makeWorld,CHS,TOWERS,DUO,newPlayer,step2,clonePlayer,step,platPos,isSolid}')();
const { PW, PH, CMAX, makeWorld, newPlayer, clonePlayer, step, platPos } = G;
const I0 = { l: 0, r: 0, j: 0, jp: 0, sp: 0 };
const D = d => ({ ...I0, l: d < 0 ? 1 : 0, r: d > 0 ? 1 : 0 });

// 행동 = {walk: 걸어갈 틱(부호는 방향), wait, d, c(모으기), s(공중 기술 시점), sd, c2}. 착지할 때까지 흉내 낸다.
function act(w, p0, a, rec) {
  const p = clonePlayer(p0), ch = p.who ?? w.chAt(p.y), ev = [];
  const go = i => { step(w, p, i, ev); if (rec) rec.push(i); };
  for (let n = 0; n < p0.stun; n++) go(I0);
  if (a.gs) go({ ...I0, sp: 1 });
  for (let n = 0; n < Math.abs(a.walk); n++) { go(D(a.walk)); if (p.gr < 0) return null; }
  for (let n = 0; n < a.wait; n++) { go(I0); if (p.gr < 0) return null; }
  for (let n = 0; n < a.c; n++) { go({ ...D(a.d), j: 1, jp: n ? 0 : 1 }); if (p.gr < 0) return null; }
  go(D(a.d));
  if (p.gr >= 0) return null;
  let air = 0, cl = 0;
  while (p.gr < 0 && air < 420) {
    let i = D(a.d);
    if (ch === 0 && a.s && air >= a.s) i = { ...D(a.sd), j: air === a.s ? 1 : 0, jp: air === a.s ? 1 : 0 };
    if (ch === 1) { if (p.cling) { cl++; i = { ...D(p.side), j: cl <= a.c2 ? 1 : 0, jp: cl === 1 ? 1 : 0 }; } else if (cl) i = I0; else if (!a.c2) i = I0; }
    if (ch === 2) i = I0;
    if (ch >= 7 && !a.s) i = I0;
    if (ch === 6) i = a.s && air >= a.s && air < a.s + a.hl ? { ...D(a.sd), j: 1, jp: air === a.s ? 1 : 0 } : a.s && air >= a.s ? (a.s2 && air >= a.s + a.hl + a.s2 && air < a.s + a.hl + a.s2 + 50 ? { ...D(a.sd), j: 1, jp: air === a.s + a.hl + a.s2 ? 1 : 0 } : D(a.sd)) : I0;
    if ((ch === 4 || ch >= 8) && a.s) i = air < a.s ? D(a.d) : { ...D(a.sd), j: air === a.s ? 1 : 0, jp: air === a.s ? 1 : 0 };
    if (ch === 3) i = a.s && air >= a.s && air < a.s + a.sl ? { ...D(a.sd), j: 1, jp: air === a.s ? 1 : 0 } : I0;
    go(i); air++;
  }
  if (p.gr < 0) return null;
  for (let n = 0; p.stun > 0; n++) go(I0);
  if (p.gr >= 0 && w.plats[p.gr].k === 'i') for (let n = 0; n < 20 && p.gr >= 0; n++) go(D(-Math.sign(p.vx)));
  return p.gr < 0 ? null : p;
}
function* actions(w, p, fine) {
  const ch = p.who ?? w.chAt(p.y), q = w.plats[p.gr], a = platPos(q, p.t), spd = 1.2;
  const moving = 'mp'.includes(q.k), L = Math.ceil((p.x - a[0] + 8) / spd), R = Math.ceil((a[0] + q.w - p.x - 4) / spd);
  const walks = q.k === 'k' ? [0, -8, 8, -16, 16] : [0]; 
  if (q.k !== 'k') for (let n = 8; n < 260; n += 8) { if (n <= L) walks.push(-n); if (n <= R) walks.push(n); }
  const timed = w.chAt(p.y) === 2 || moving || w.zones.some(z => z.T && Math.abs(z.y + z.h - q.y) < 60) || q.k === 'b' || w.plats.some(o => 'mpb'.includes(o.k) && Math.abs(o.y - q.y) < 170);
  const waits = timed ? [0, 25, 50, 75, 100, 125, 150, 175, 200, 225] : [0];
  const cs = []; for (let c = 6; c <= CMAX; c += fine ? 1 : 4) cs.push(c); if (!fine) cs.push(CMAX);
  for (const walk of walks) for (const wait of waits) for (const d of [-1, 1, 0]) for (const c of cs) {
    const b = { walk, wait, d, c };
    if (d || ch === 0 || ch === 3 || ch === 4 || ch >= 8) yield b;
    if (ch >= 8 && c >= 14) for (const s of [14, 26, 38]) for (const sd of [-1, 1]) yield { ...b, s, sd };
    if (ch === 6 && c >= 14 && wait % 50 === 0) for (const s of [12, 26]) for (const sd of [-1, 1]) for (const hl of [30, 55, 80]) { yield { ...b, s, sd, hl }; if (c === CMAX) yield { ...b, s, sd, hl, s2: 8 }; }
    if (ch === 4 && c >= 14) for (const s of [20, 32, 44]) for (const sd of [-1, 1]) yield { ...b, s, sd };
    if (ch === 0) for (const s of [22, 34, 44, 54]) for (const sd of [-1, 1]) yield { ...b, s, sd };
    if (ch === 1 && d) for (const c2 of [16, 26, 38]) yield { ...b, c2 };
    if (ch === 2 && d && c >= 22 && wait % 50 === 0) yield { ...b, gs: 1 };
    if (ch === 3 && c >= 18) for (const s of [26, 44]) for (const sd of [-1, 1]) yield { ...b, s, sd, sl: 90 };
  }
}
export function solve(mode, who = null) {
  const w = makeWorld(mode, who !== null), start = { ...newPlayer(150, -PH), who }, seen = new Map(), key = p => {
    const q = w.plats[p.gr]; // 깜빡이는 발판은 켜지고 꺼지는 시점까지 구분한다
    return p.gr + ':' + Math.round((p.x - platPos(q, p.t)[0]) / 14) + (q.k === 'b' ? ':' + Math.floor(((p.t / q.T + q.ph) % 1) * 6) : '');
  };
  const queue = [{ p: start, prev: null, a: null }]; seen.set(key(start), queue[0]);
  let best = 0, end = null;
  while (queue.length && !end) {
    queue.sort((a, b) => a.p.y - b.p.y);
    const n = queue.shift();
    for (const a of actions(w, n.p)) {
      const p = act(w, n.p, a); if (!p || p.y > n.p.y + 60) continue;
      const k = key(p); if (seen.has(k)) continue;
      const m = { p, prev: n, a }; seen.set(k, m); queue.push(m);
      best = Math.max(best, p.gr);
      if (p.done) { end = m; break; }
    }
  }
  const reached = new Set([...seen.keys()].map(k => +k.split(':')[0]));
  return { w, start, end, best, reached, high: Math.max(...[...seen.values()].map(n => -n.p.y - PH)) };
}
function replay(r) {
  const chain = []; for (let n = r.end; n.prev; n = n.prev) chain.unshift(n.a);
  const rec = []; let p = r.start; for (const a of chain) p = act(r.w, p, a, rec);
  const q = clonePlayer(r.start); for (const i of rec) step(r.w, q, i, []);
  return { ok: !!q.done, jumps: q.jumps, ticks: q.tick, chain, rec };
}
export { G, act, actions, replay, I0, D };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const duo = process.argv[2] === 'duo', arg = process.argv[duo ? 3 : 2], modes = arg ? [+arg] : duo ? G.CHS : [...G.CHS, 5, 10];
  let bad = 0;
  const only = duo && process.argv[4]; // 캐릭터 하나만 볼 때
  for (const m of modes) for (const who of duo ? (only ? [+only] : G.CHS) : [null]) {
    const t = Date.now(), r = solve(m, who), name = duo ? `2P 맵 ${m} 캐릭터 ${who}` : `모드 ${m}`, miss = r.w.plats.map((_, n) => n).filter(n => !r.reached.has(n));
    if (!r.end) { bad++; console.log(`${name}: 실패. 높이 ${Math.round(r.high)}/${r.w.height}까지. 못 밟은 발판`, miss.slice(0, 5).map(n => n + '@' + -r.w.plats[n].y).join(' ')); continue; }
    const v = replay(r); if (!v.ok) bad++;
    console.log(`${name}: ${v.ok ? '통과' : '재생 실패'} 높이 ${r.w.height}, 점프 ${v.jumps}, 최단 ${(v.ticks / 60).toFixed(0)}초, 건너뛴 발판 ${miss.join(',') || '없음'} (${Date.now() - t}ms)`);
  }
  process.exit(bad ? 1 : 0);
}
