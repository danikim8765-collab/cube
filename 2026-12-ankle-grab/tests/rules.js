// 방해 규칙이 실제로 작동하는지 확인. 사용: node tests/rules.js
const G = require('./load.js'), T = 32, L = id => G.LEVELS.find(l => l.id === id), C = id => G.CHARS.findIndex(c => c.id === id);
const I = s => ({ l: s.includes('l'), r: s.includes('r'), j: s.includes('j'), h: s.includes('h'), s: s.includes('s') });
let n = 0, bad = 0; const ok = (c, m, x) => { n++; if (!c) bad++; console.log((c ? '  ok ' : '✗ 실패 ') + m + (x !== undefined ? '  [' + x + ']' : '')); };
const mk = (id, a = 'base', b = 'base', o) => { const w = new G.World(L(id), [C(a), C(b)], 5, o); w.players.forEach(p => { p.inv = 0; }); return w; };
const put = (p, x, y) => { p.x = x; p.y = y - p.h; p.vx = p.vy = 0; p.inv = 0; p.gr = true; };
const run = (w, t, a = '', b = '', f) => { for (let i = 0; i < t * 60; i++) { w.step([I(typeof a === 'function' ? a(i) : a), I(typeof b === 'function' ? b(i) : b)]); if (f && f(w, i)) return i / 60; } return t; };
const gy = w => w.lvl.start.y, sx = w => w.lvl.start.x;
const E = (w, k, i = 0) => w.ents.filter(e => e.k === k)[i];
const mash = i => ['l', 'r'][(i / 5 | 0) % 2]; // 초당 12번 누르기 (두 손가락 연타)

console.log('잡기와 던지기');
const grab = (w) => { const [a, b] = w.players; put(a, sx(w) + 40, gy(w)); put(b, sx(w) + 66, gy(w)); a.face = 1; w.step([I('h'), I('')]); return w; };
{ const w = grab(mk('tower')); ok(w.players[1].heldBy === 0 && w.players[0].hk === 1, '손 키로 상대를 잡는다'); }
const escT = {}; for (const c of G.CHARS) { const w = grab(mk('tower', 'base', c.id)); escT[c.id] = run(w, 6, '', mash, w => w.players[1].heldBy < 0); }
ok(escT.rabbit > escT.base * 1.5, '토끼는 기본캐보다 늦게 빠져나온다', Object.entries(escT).map(([k, v]) => k + ' ' + v.toFixed(2) + 's').join(', '));
{ const w = grab(mk('tower')), t = run(w, 8, '', '', w => w.players[1].heldBy < 0); ok(t < 6, '가만히 있어도 결국 풀린다', t.toFixed(1) + 's'); }
const far = {}; for (const c of G.CHARS) { const w = grab(mk('ice', c.id, 'base')); w.players[1].esc = -5; w.step([I(''), I('')]); const x = w.players[1].x; w.step([I('h'), I('')]); run(w, 1.2, '', '', w => w.players[1].gr); far[c.id] = Math.round((w.players[1].x - x) / T * 10) / 10; }
ok(far.jangsa > far.base * 1.25 && far.ghost < far.base * 0.8, '장사는 멀리, 유령은 가깝게 던진다', Object.entries(far).map(([k, v]) => k + ' ' + v + '칸').join(', '));
{ const w = grab(mk('tower')); w.step([I(''), I('')]); w.step([I('jh'), I('')]); ok(w.players[1].vy < -600, '점프 키를 누른 채 던지면 위로'); }
{ const w = grab(mk('tower', 'base', 'ghost')); w.step([I(''), I('')]); w.step([I(''), I('s')]); ok(w.players[1].heldBy < 0 && w.players[1].phase > 0, '유령은 통과로 바로 빠져나온다'); }
{ const w = mk('tower'), [a, b] = w.players; put(a, 7 * T, gy(w)); put(b, 9.3 * T, gy(w)); const x = b.x; run(w, 0.5, 'r', ''); ok(b.x > x + 10, '몸으로 민다', ((b.x - x) / T).toFixed(1) + '칸'); }
{ const push = {}; for (const c of ['jangsa', 'base', 'lizard']) { const w = mk('ice', 'base', c), [a, b] = w.players; put(a, 3 * T, gy(w)); put(b, 5 * T, gy(w)); a.dash = 0.15; a.vx = 640; run(w, 0.8); push[c] = (b.x - 5 * T) / T; } ok(push.lizard > push.base && push.base > push.jangsa, '도마뱀은 많이, 장사는 적게 밀린다', JSON.stringify(push, (k, v) => typeof v === 'number' ? +v.toFixed(1) : v)); }
{ const w = mk('tower'), [a, b] = w.players; put(b, 7 * T, gy(w)); put(a, 7 * T + 4, gy(w) - 60); a.gr = false; a.vy = 200; run(w, 0.2); ok(b.stun > 0 && a.vy < 0, '머리를 밟으면 튀고 상대는 굳는다'); }

console.log('함정으로 죽이기');
const killBy = (name, w, f) => { const d = w.players[1].deaths; const t = run(w, 4, '', '', w => { f && f(w); return w.players[1].deaths > d; }); ok(w.players[1].deaths > d, name, t.toFixed(2) + 's'); return w; };
{ const w = mk('tower'), [, b] = w.players; put(b, 23 * T, gy(w) - 60); b.gr = false; b.hit = 0; b.hitT = 3; killBy('가시로 던지면 죽고 던진 사람 점수', w); ok(w.players[0].kills === 1, '처치 기록'); run(w, 1); ok(Math.abs(b.x - sx(w)) < 80 && !(b.dead > 0), '출발점에서 1초 안에 부활'); }
{ const w = mk('tower'), [a, b] = w.players, e = E(w, 'bspot'); put(a, e.x - 60, gy(w)); w.step([I('h'), I('')]); put(a, e.x - 4, gy(w)); w.step([I(''), I('')]); a.hcd = 0; w.step([I('h'), I('')]); ok(a.hk === 2, '폭탄을 집는다'); put(b, a.x + 150, gy(w)); w.step([I(''), I('')]); w.step([I('h'), I('')]); killBy('던진 폭탄에 죽는다', w); }
{ const w = mk('tower'), [a, b] = w.players, e = E(w, 'mon'); put(a, e.x - 34, gy(w)); a.face = 1; w.step([I('h'), I('')]); ok(a.hk === 2, '몬스터를 집는다'); put(b, a.x + 130, gy(w)); w.step([I(''), I('')]); w.step([I('h'), I('')]); killBy('던진 몬스터에 죽는다', w); }
{ const w = mk('tower'), [a, b] = w.players, i = w.ents.findIndex(e => e.k === 'boulder'), e = w.ents[i]; put(b, e.x + 14, e.y + 7.9 * T); w.fire(i, 0); killBy('떨어지는 바위에 죽는다', w, w => { if (b.dead <= 0 && w.t < 40) b.vx = 0; }); void a; }
{ const w = mk('tower'), [a, b] = w.players, lv = E(w, 'lever'), br = w.ents[lv.link]; put(a, lv.x, lv.y + 26); put(b, br.x + 60, br.y); w.step([I('h'), I('')]); const t = run(w, 1.5, '', '', w => b.y > br.y + 40); ok(t < 1.5 && !br.on, '레버를 당기면 다리가 사라져 떨어진다', t.toFixed(2) + 's'); run(w, 3.5); ok(br.on, '다리는 다시 생긴다'); }
{ const w = mk('tower'), [, b] = w.players, i = w.ents.findIndex(e => e.k === 'pop'), e = w.ents[i]; put(b, e.x + 40, e.y); w.fire(i, 0); killBy('숨은 가시에 죽는다', w); }
{ const w = mk('tower'), [, b] = w.players, e = E(w, 'cannon'); put(b, e.x, e.y - 10); b.gr = false; b.tumble = 0.5; b.hit = 0; b.hitT = 3; const x = b.x; run(w, 1.5); ok((b.x - x) * e.dir < -120 || b.deaths, '대포에 던져 넣으면 뒤로 쏜다', ((b.x - x) * e.dir / T).toFixed(1) + '칸'); }
{ const w = mk('tower'), [a] = w.players, e = E(w, 'cannon'); put(a, e.x, e.y + 34); w.step([I('h'), I('')]); const x = a.x; run(w, 1.4); ok((a.x - x) * e.dir > 120, '스스로 타면 앞으로 쏜다', ((a.x - x) * e.dir / T).toFixed(1) + '칸'); }
{ const w = mk('tower', 'base', 'bomber'), [a, b] = w.players; put(a, 9 * T, gy(w)); put(b, 9 * T + 50, gy(w)); w.kill(b, 'spike', -1); ok(a.deaths === 1, '폭탄마는 죽으면서 옆 사람도 데려간다'); }

console.log('멀리서 방해하기');
for (const l of G.LEVELS) { // 앞선 사람이 어디 있든 출발점 버튼으로 그 바로 앞에 뭔가 터지는가
  let hit = 0, tot = 0, ds = [], rock = 0; for (let k = 0.12; k < 0.93; k += 0.05) { const w = new G.World(l, [0, 0], 3, { betray: true }), [a, b] = w.players, st = w.ents.find(e => e.k === 'station'); let q = l.route[0]; for (const r of l.route) if (r.s <= l.len * k) q = r;
    a.inv = 0; b.inv = 0; put(a, st.x + 4, st.y + 40); b.x = q.x - 11; b.y = q.y - 14; b.s = q.s; b.vx = 200; tot++; const i = w.pickTrap(a); w.hand(a); const e = i >= 0 ? w.ents[i] : w.ents[w.ents.length - 1]; if (e.st === 'warn') hit++; if (e.sky) rock++; ds.push(Math.hypot(e.x + (e.w || 0) / 2 - q.x, e.y - q.y) / T); }
  ok(hit === tot && Math.max(...ds) < 24, `${l.name}: 출발점 버튼이 상대 근처에서 터진다 ${hit}/${tot}`, `맵 함정 ${tot - rock}, 바위 ${rock}, 거리 평균 ${(ds.reduce((a, b) => a + b) / tot).toFixed(1)}칸 최대 ${Math.max(...ds).toFixed(0)}칸`);
}
{ const w = mk('tower'), [a, b] = w.players, st = E(w, 'station'); put(a, st.x + 4, gy(w)); put(b, 14 * T, 14 * T); b.s = w.lvl.progress(b.x + 11, b.y + 14); let d = 0; run(w, 12, i => i % 20 === 0 ? 'h' : '', '', w => { d = b.deaths; return d > 0; }); ok(d > 0, '꼭대기에서 가만히 있으면 출발점 버튼에 맞는다'); }

console.log('체크포인트와 횟수 제한');
for (const l of G.LEVELS) { // 깃발마다: 밟으면 저장되고, 죽으면 거기서 살아나고, 가만히 서 있어도 안 죽는가. 위치는 두 사람 다, 중력은 양쪽 다
  let bad = ''; const s = l.checks.map(i => l.ents[i].s); if (s.some((v, i) => i && v <= s[i - 1])) bad = '순서'; const gap = Math.max(...s.concat(l.len).map((v, i, a) => i ? v - a[i - 1] : 0)) / T;
  for (const c of l.checks.slice(1)) for (const me of [0, 1]) for (const v of l.gravity ? [1, -1] : l.sw.length ? [1, 0] : [1]) {
    const w = new G.World(l, [0, 0], 3, { betray: true, on: v !== 0 }), p = w.players[me], o = w.players[1 - me], e = w.ents[c]; o.inv = 1e9; if (l.gravity) w.g = v; w.lavaY = 1e9;
    put(p, e.x + 4, e.y + e.h); p.s = l.progress(p.x + 11, p.y + 14, e.s); p.gr = v > 0; run(w, v < 0 ? 1.5 : 0.02); if (p.ck !== c) { bad = bad || `저장 안 됨 ${(e.s / T) | 0}칸`; continue; }
    p.inv = 0; w.kill(p, 'spike', -1); const d = p.deaths; run(w, 0.9); if (p.dead > 0 || Math.abs(p.s - e.s) > 4 * T) bad = bad || `엉뚱한 자리 ${(e.s / T) | 0}칸 → ${(p.s / T) | 0}칸`; run(w, l.wind ? 2.5 : 8); // 얼음 맵은 바람이 밀어서 오래 서 있을 수 없다
    if (p.deaths > d) bad = bad || `살아난 자리에서 죽음 ${(e.s / T) | 0}칸`; }
  ok(!bad && gap < 92, `${l.name}: 깃발 ${s.length}개가 모두 안전한 부활 자리`, bad || '제일 먼 간격 ' + gap.toFixed(0) + '칸'); }
{ let worst = 0; for (const l of G.LEVELS) { const w = new G.World(l, [0, 0], 3, { betray: true }), [a, b] = w.players, st = E(w, 'station'); let used = 0; for (let t = 0; t < 3600; t++) { a.inv = b.inv = 9; b.s = l.len * 0.5; const q = l.route.find(r => r.s >= b.s); b.x = q.x; b.y = q.y - 14; b.vx = b.vy = 0; w.lavaY = 1e9; put(a, st.x + 4, st.y + 40); w.step([I(t % 6 < 3 ? 'h' : ''), I('')]); used += w.ev.filter(e => e.e === 'lever' && e.k === 'station').length; } worst = Math.max(worst, used); if (used !== G.USES) worst = 99; } ok(worst === G.USES, '한 버튼을 1분 내내 눌러도 3번뿐 (모든 맵)', worst + '번'); }
{ const w = mk('tower'), [a, b] = w.players, st = E(w, 'station'); for (let t = 0; t < 900; t++) { put(a, st.x + 4, gy(w)); b.inv = 9; b.s = 60 * T; w.step([I(t % 6 < 3 ? 'h' : ''), I('')]); } ok(st.n0 === 0 && st.n1 === 3, '한 명이 다 써도 상대 몫은 남는다', `홍 ${st.n0}, 청 ${st.n1}`); const d = a.deaths; a.inv = 0; w.kill(a, 'spike'); run(w, 1); ok(a.deaths > d && st.n0 === 0, '죽었다 살아나도 횟수는 안 찬다'); const u = E(w, 'station', 1); put(a, u.x + 4, u.y + 40); a.s = u.s; a.hcd = 0; b.dead = 0; w.step([I(''), I('')]); w.step([I('h'), I('')]); ok(u.n0 === 2, '다음 버튼에서는 새로 3번'); }

console.log('ON/OFF 스위치');
{ const w = mk('onoff'), [a, b] = w.players, e = E(w, 'osw'), fl = e.y + 4 * T; put(a, e.x + 5, fl); const t = run(w, 1, 'j', '', w => !w.on); ok(t < 1, '머리로 받으면 바뀐다', t.toFixed(2) + 's'); ok(e.n0 === 2, '횟수가 준다'); let n = 0; for (let i = 0; i < 1800; i++) { const o = w.on; w.step([I(i % 60 < 20 ? 'j' : ''), I('')]); if (o !== w.on) n++; } ok(n === 2 && e.n0 === 0, '제자리에서 30초 뛰어도 모두 3번뿐', n + 1 + '번'); void b; }
{ const w = mk('onoff'), l = w.lvl, [a, b] = w.players, e = E(w, 'osw'); let c = 0; while (l.grid.findIndex((t, i) => t === 6 && i % l.w === c) < 0) c++; const r = l.grid.findIndex((t, i) => t === 6 && i % l.w === c) / l.w | 0; put(b, (c + 1) * T + 5, r * T); run(w, 0.2); ok(b.gr, 'ON 블록 위에 선다'); put(a, e.x + 5, e.y + 4 * T); run(w, 3, 'j', '', w => b.deaths > 0); ok(b.deaths === 1 && a.kills === 1, '상대가 스위치를 받으면 발밑이 사라져 죽고, 그 사람 점수'); }
{ const w = mk('onoff'), [a, b] = w.players, e = E(w, 'osw'); put(a, e.x - 60, e.y + 4 * T); put(b, e.x - 40, e.y + 4 * T); a.face = 1; w.step([I('h'), I('')]); b.esc = -5; w.step([I('r'), I('')]); run(w, 0.1, 'r'); w.step([I('jh'), I('')]); const t = run(w, 1.2, '', '', w => !w.on); ok(t < 1.2, '사람을 던져 맞혀도 바뀐다', t.toFixed(2) + 's'); }

console.log('아이템');
const item = (it, o = {}) => { const w = mk(o.m || 'ice', 'base', 'base'), [a, b] = w.players; put(a, 3 * T, gy(w)); put(b, 3 * T + (o.d || 200), gy(w)); a.item = it; w.step([I('s'), I('')]); return w; };
{ const w = item('hook'), b = w.players[1]; run(w, 1); ok(Math.abs(b.x - w.players[0].x) < 90, '갈고리: 끌려온다', ((b.x - w.players[0].x) / T).toFixed(1) + '칸 앞'); }
{ const w = item('ice'), b = w.players[1]; const t = run(w, 1, '', '', w => b.frozen > 0); ok(t < 1, '얼음총: 언다'); const t2 = run(w, 3, '', '', w => b.frozen <= 0); ok(t2 < 2.1, '시간이 지나면 녹는다', t2.toFixed(1) + 's'); }
{ const w = mk('tower'), [a, b] = w.players; put(b, 25 * T, 32 * T); a.item = 'swap'; const x = a.x, y = b.y; w.step([I('s'), I('')]); run(w, 0.9); ok(Math.abs(a.y - y) < 40 && Math.abs(b.x - x) < 40, '자리 바꾸기: 멀리서도 바뀐다'); }
{ const w = item('giant', { d: 60 }), [a, b] = w.players; w.step([I(''), I('')]); ok(a.big, '거대화'); put(b, a.x, gy(w)); a.y = gy(w) - 28 - a.h - 30; a.gr = false; a.vy = 200; run(w, 0.3); ok(b.deaths === 1, '거인이 밟으면 죽는다'); run(w, 7); ok(!a.big, '6초 뒤 원래대로'); }
{ const w = item('shield'), [a] = w.players; w.kill(a, 'spike', 1); ok(a.deaths === 0 && a.shield === 0, '방패: 죽음을 한 번 막는다'); }
{ const w = item('rev'), [, b] = w.players, x = b.x; run(w, 0.5, '', 'r'); ok(b.x < x, '좌우 반전'); }
{ const w = item('fake'), [a, b] = w.players, e = E(w, 'fake'); ok(!!e, '가짜 상자를 놓는다'); put(a, 12 * T, gy(w)); run(w, 1); put(b, e.x, gy(w)); run(w, 0.5); ok(b.deaths === 1, '가짜 상자를 열면 터진다'); }
{ const w = mk('tower'), cnt = [{}, {}]; w.players[1].s = w.lvl.len * 0.6; for (let i = 0; i < 4000; i++) for (const p of w.players) { const r = w.roll(p); cnt[p.i][r] = (cnt[p.i][r] || 0) + 1; } const pc = c => Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + Math.round(v / 40) + '%').join(', '); ok(!cnt[1].swap && cnt[0].swap > 400 && cnt[1].fake > cnt[0].fake * 2, '뒤처진 사람한테 좋은 게 더 나온다', `뒤: ${pc(cnt[0])} / 앞: ${pc(cnt[1])}`); }

console.log('맵 규칙');
{ const w = mk('flip'), e = E(w, 'gsw'), [a, b] = w.players; put(a, e.x, gy(w)); put(b, 5 * T, gy(w)); w.step([I('h'), I('')]); run(w, 1.2); ok(w.g === -1 && a.y < 7 * T && b.y < 7 * T, '스위치 하나로 둘 다 뒤집힌다'); }
{ const w = mk('betray'), [a, b] = w.players, ex = E(w, 'express'); put(a, ex.x, gy(w)); run(w, 2); ok(a.x > w.lvl.chase.safe, '합류 대포로 출발'); w.cp = 2; put(b, w.lvl.coop.points[3].x + 90, w.lvl.coop.points[3].y); w.kill(a, 'spike'); run(w, 1); put(a, ex.x, gy(w)); w.lavaX = 0; run(w, 1.7); ok(Math.abs(a.x - b.x) < 260, '죽은 사람이 짝 옆으로 돌아온다', ((b.x - a.x) / T).toFixed(1) + '칸 뒤'); }
{ const w = mk('betray'), [a, b] = w.players, q = w.lvl.coop.gates[0]; put(a, q.a.x - 11, q.a.y); put(b, q.a.x + 40, q.a.y); run(w, 0.3); ok(!w.latched[0], '한 명만 밟으면 문이 안 열린다'); put(b, q.b.x - 11, q.b.y); run(w, 0.3); ok(w.latched[0] && !w.ents[q.ent].on, '둘이 밟으면 열린다'); }
{ const w = mk('betray'), [a, b] = w.players; put(a, w.lvl.coop.points[0].x, w.lvl.coop.points[0].y); put(b, a.x + 60, w.lvl.coop.points[0].y); const t = run(w, 40, '', '', w => a.deaths > 0); ok(t < 25, '멈춰 있으면 용암에 잡힌다', t.toFixed(1) + 's'); }
{ const w = mk('lava'), [a, b] = w.players; const t = run(w, 40, '', '', w => a.deaths > 0); ok(t < 30, '용암이 차오른다', t.toFixed(1) + 's'); run(w, 2); ok(w.lavaY > w.lvl.start.y, '죽으면 용암이 빠진다'); void b; }
{ const w = mk('ice'); const s = new Set(); run(w, 13, '', '', w => { s.add(w.wind); }); ok(s.has(1) && s.has(-1) && s.has(0), '바람 방향이 바뀐다'); }

console.log('마구 누르기 (맵마다 두 사람이 아무 키나 40초 × 3회)');
{ let r = 99; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; const why = {};
  for (const l of G.LEVELS) { let err = '', d = 0; for (let k = 0; k < 3 && !err; k++) { const w = new G.World(l, [(rnd() * 7) | 0, (rnd() * 7) | 0], k + 1), cur = ['', '']; 
    for (let t = 0; t < 2400; t++) { for (const i of [0, 1]) if (t % 6 === i * 3) cur[i] = (rnd() < 0.6 ? 'r' : rnd() < 0.5 ? 'l' : '') + (rnd() < 0.5 ? 'j' : '') + (rnd() < 0.3 ? 'h' : '') + (rnd() < 0.2 ? 's' : ''); if (rnd() < 0.004) { const p = w.players[(rnd() * 2) | 0], q = l.route[(rnd() * l.route.length) | 0]; if (w.free(p)) { p.x = q.x - 11; p.y = q.y - 14; w.unstick(p); } } if (rnd() < 0.01) w.players[(rnd() * 2) | 0].item = Object.keys(G.ITEMS)[(rnd() * 7) | 0];
      w.step(cur.map(I)); for (const e of w.ev) if (e.e === 'die') why[e.why] = (why[e.why] || 0) + 1; w.win = -1;
      for (const p of w.players) { if (!Number.isFinite(p.x + p.y + p.vx + p.vy + p.s)) err = 'NaN'; if (p.heldBy >= 0 && w.players[p.heldBy].hk !== 1) err = '잡힘 상태 꼬임'; if (p.hk === 1 && w.players[p.hi].heldBy !== p.i) err = '잡은 상태 꼬임'; if (p.hk === 2 && w.ents[p.hi].st !== 'held') err = '물건 상태 꼬임 ' + w.ents[p.hi].k + w.ents[p.hi].st; if (w.free(p) && p.gr && w.solidAt(p.x + 3, p.y + 3, p.w - 6, p.h - 6)) err = `벽에 낌 (${(p.x / T).toFixed(1)}, ${(p.y / T).toFixed(1)})`; if (err) break; } if (err) { err += ' t=' + t; break; } } d += w.players[0].deaths + w.players[1].deaths; }
    ok(!err, l.name + ' 상태가 안 깨진다', err || '죽음 ' + d + '번'); }
  console.log('  죽은 이유', JSON.stringify(why)); }
console.log(`\n${n - bad}/${n} 통과`); process.exitCode = bad ? 1 : 0;
