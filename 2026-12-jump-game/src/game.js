// 화면, 입력, 저장, 진행
const $ = id => document.getElementById(id), KEY = 'dasi-wiro-1', MAPV = 1;
const INFO = [
  { n: '심해', who: '고물 잠수 로봇', skill: '물 분사', how: '공중에서 점프를 한 번 더 누르면 물을 뿜어요. 방향도 바꿀 수 있어요.', a: '바닥에 가라앉은 지 백 년. 오늘따라 위쪽이 밝다.', z: '처음 보는 햇빛. 녹슨 몸이 따뜻해졌다.' },
  { n: '한밤의 단지', who: '화분을 인 길고양이', skill: '벽 매달리기', how: '벽 쪽 방향을 누른 채 부딪히면 매달려요. 거기서 점프를 모아 반대편으로 뛰어요.', a: '옥상에서 떨어진 화분을 주웠다. 돌려놓아야겠다.', z: '화분은 제자리로. 내일은 꽃이 필 것 같다.' },
  { n: '멈춘 시계탑', who: '태엽 인형', skill: '시간 늦추기', how: '공중에서 점프를 누르거나 기술 버튼을 누르면 장치가 잠깐 느려져요.', a: '시계가 멈추자 도시도 멈췄다. 태엽은 아직 조금 남았다.', z: '마지막 태엽을 시계에 감았다. 종이 울린다.' },
  { n: '우주로 자라는 나무', who: '날고 싶은 씨앗', skill: '활공', how: '떨어질 때 점프를 누르고 있으면 천천히 날아요. 위로 갈수록 몸이 가벼워져요.', a: '땅에 심기기엔 하늘이 너무 궁금했다.', z: '별 사이에 뿌리를 내렸다. 여기서 또 자라겠지.' },
  { n: '잠든 화산', who: '꺼지지 않는 등불', skill: '이단 점프', how: '공중에서 점프를 한 번 더 누르면 불꽃을 튀기며 또 뛰어요. 누르고 있는 방향으로 꺾여요.', a: '산이 잠들자 온 마을의 불이 꺼졌다. 이 불씨만 빼고.', z: '꼭대기 봉화에 불을 옮겼다. 아래 창문들이 하나둘 켜진다.' },
  { n: '하나의 탑', who: '모두 함께', skill: '챕터마다 바뀜', how: '다섯 챕터가 하나로 이어져 있어요. 떨어지면 끝도 없어요.', a: '처음부터, 끝까지, 쉬지 않고.', z: '바다 밑에서 별까지. 정말로 다 올라왔다.' },
  { n: '구름 항구', who: '갈고리 문어 선장', skill: '갈고리', how: '공중에서 점프를 누르고 있으면 위쪽 고리나 발판에 줄을 걸어요. 방향으로 흔들고, 놓으면 튀어 올라요.', a: '배가 나만 두고 떠났다. 저 위 항로에서 따라잡자.', z: '깃발을 올리자 모든 배가 뱃고동으로 답했다.' },
  { n: '흑백 극장', who: '낡은 영사기', skill: '되감기', how: '뛴 지 얼마 안 됐을 때 공중에서 점프를 누르면 뛰었던 자리로 돌아가요. 다시 쓰려면 8초 걸려요.', a: '마지막 상영일. 필름의 끝 장면만 비어 있다.', z: '빈 장면에 오늘을 담았다. 객석에 불이 켜진다.' },
  { n: '팝업북 골짜기', who: '종이학', skill: '종이비행기', how: '공중에서 점프를 누르면 몸을 접어 수평으로 쭉 날아요. 한 번 더 누르면 멈춰요.', a: '책을 펼치니 골짜기가 일어섰다. 마지막 쪽이 궁금하다.', z: '마지막 쪽에는 별 하나와, 다음 권 표시가 있었다.' },
  { n: '한밤의 냉장고', who: '푸딩', skill: '내려찍기', how: '공중에서 점프를 누르면 아래로 찍고 튀어 올라요. 높은 데서 찍을수록 더 높이 튀어요.', a: '불이 꺼졌다. 맨 위 칸 접시까지, 아무도 모르게.', z: '접시 위에 앉았다. 문이 열리고 환한 빛이 들어온다.' },
  { n: '두 번째 탑', who: '새 친구들', skill: '챕터마다 바뀜', how: '냉장고, 극장, 골짜기, 항구가 하나로 이어져 있어요.', a: '냉장고 바닥에서 구름 위까지.', z: '부엌에서 출발해 구름을 넘었다. 믿기지 않는다.' },
];
const NICK = ['잠수 로봇', '길고양이', '태엽 인형', '씨앗', '등불', '', '문어 선장', '영사기', '종이학', '푸딩'], TINT = ['#ff7d6e', '#6fe3c4'], OLD = [0, 1, 2, 3, 4], NEW = [6, 7, 8, 9];
let save = { best: {}, run: null, music: true, sfx: true };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.best) save = { ...save, ...s }; } catch (e) { /* 저장을 못 읽으면 새로 시작 */ }
if (!save.ver) { // 화산이 생기기 전 저장: 하드 모드 번호가 4에서 5로 바뀌었고 탑이 높아져 옛 탑 기록은 따로 둔다
  if (save.best[4]) { save.oldTower = save.best[4]; delete save.best[4]; }
  if (save.run && save.run.mode === 4) save.run = null;
  save.open = [0, 1, 2, 3].every(c => save.best[c]); save.ver = 2;
}
if (save.run && save.run.v !== MAPV) save.run = null;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 저장이 막힌 브라우저 */ } };
const time = t => { const s = Math.floor(t / 60), h = Math.floor(s / 3600), p = n => String(n).padStart(2, '0'); return (h ? h + ':' + p(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + p(s % 60); };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const cvs = $('view'), g = cvs.getContext('2d');
let VW = 320, VH = 240, scale = 2, pad = 0, world, me, state = 'title', camY = 0, shake = 0, frame = 0, layers = {}, art = [], parts = [], shown = 0, fade = 0, runVals, titleCh = 0;
let zoom = 1, linger = 0, TW = 320, TH = 240, stack = false, duo = null; // duo = {map, who:[a,b], ps, views, wins}
const DIV = 12, whoOf = p => p.who ?? world.chAt(p.y);

function resize() {
  const dpr = window.devicePixelRatio || 1, w = innerWidth * dpr, h = innerHeight * dpr, touch = document.body.classList.contains('touch');
  stack = !!duo && touch && h > w; document.body.classList.toggle('stack', stack);
  if (!duo) scale = Math.max(1, Math.min(Math.floor(w / 320), Math.max(1, Math.round(h / 250))));
  else scale = Math.max(0.5, Math.floor(4 * (stack ? Math.min(w / 322, h / 2 / 230) : Math.min(w / (2 * 322 + DIV), h / 250))) / 4);
  TW = Math.ceil(w / scale); TH = Math.ceil(h / scale);
  VW = duo && !stack ? Math.floor((TW - DIV) / 2) : TW; VH = stack ? Math.floor((TH - DIV) / 2) : TH;
  pad = !touch ? 0 : duo ? Math.round((stack ? 96 : 60) * dpr / scale) : h > w ? Math.round(176 * dpr / scale) : 0;
  cvs.width = TW; cvs.height = TH; cvs.style.width = TW * scale / dpr + 'px'; cvs.style.height = TH * scale / dpr + 'px'; g.imageSmoothingEnabled = false; layers = {};
}
addEventListener('resize', resize);
const floorOf = c => { const s = world.starts.find(s => s.c === c); return s ? s.off : 0; };
const lay = c => layers[c] || (layers[c] = buildLayers(c, VW, VH, -LEVELS[c].plats.at(-1).y));
const platArt = n => art[n] || (art[n] = world.plats[n].k === 'b' ? [drawSign(world.plats[n], n, 0), drawSign(world.plats[n], n, 1)] : drawPlat(world.plats[n], n));
// 카메라: zoom 1이 보통이고, 떨어지면 작아져서(넓게 보여서) 아래 발판이 드러난다
const wide = () => Math.max(0.45, Math.min(1, (VH - pad) * 0.74 / 400));
const camGoal = () => { const H = (VH - pad) / zoom, f = zoom < 1 ? (1 - zoom) / (1 - wide()) : 0; return Math.min(me.y + PH / 2 - H * (0.6 - 0.34 * f), 52 - H); }; // 바닥 아래는 조금만 보인다
function moveCam() {
  const down = me.gr < 0 && !me.cling && !me.ride && !me.rope && me.vy > 1.5 && me.y > me.from + 22;
  if (down) linger = 24; else if (linger > 0) linger--;
  zoom += ((linger > 0 ? wide() : 1) - zoom) * (linger > 0 ? 0.13 : 0.07); if (zoom > 0.995) zoom = 1;
  camY += (camGoal() - camY) * (me.vy > 4 ? 0.24 : 0.09);
}

function load(mode, run) {
  if (duo) { duo = null; document.body.classList.remove('duo'); resize(); }
  world = makeWorld(mode); art = []; parts = [];
  me = newPlayer(150, -PH);
  if (run) { for (const k of ['x', 'y', 'gr', 't', 'tick', 'jumps', 'falls']) me[k] = run[k]; me.from = me.y; }
  shown = world.chAt(me.y); fade = 0; zoom = 1; linger = 0; camY = camGoal();
}
const newInp = () => ({ l: 0, r: 0, j: 0, jp: 0, sp: 0, a: 0, b: 0 }), inp = newInp(), inp2 = newInp(), inps = [inp, inp2];
function play(mode, run) {
  load(mode, run); state = 'play'; Object.assign(inp, newInp()); held.clear();
  document.activeElement?.blur?.(); show(null); Snd.start(); Snd.play(shown); banner(INFO[mode].n, run ? '하던 곳부터 이어서' : INFO[mode].a, INFO[shown].skill + ': ' + INFO[shown].how); hud(true);
}
function keep() { if (duo) return; save.run = { v: MAPV, mode: world.mode, x: me.x, y: me.y, gr: me.gr, t: me.t, tick: me.tick, jumps: me.jumps, falls: me.falls }; store(); }

// ---- 둘이서 ----
const pick = { map: 0, who: [0, 1] };
function playDuo() {
  const wins = duo?.wins || keepWins || [0, 0]; world = makeWorld(pick.map, true); art = []; parts = []; fade = shake = 0; shown = pick.map;
  const ps = [0, 1].map(n => ({ ...newPlayer(n ? 190 : 118, -PH), who: pick.who[n], face: n ? -1 : 1 })); ps[1].cr = ps[0].cr; ps[1].bb = ps[0].bb; // 부서지는 발판과 거품은 함께 쓴다
  duo = { ps, wins, views: ps.map(p => ({ me: p, camY: 0, zoom: 1, linger: 0, shake: 0 })), text: [] }; me = ps[0]; document.body.classList.add('duo'); resize();
  zoom = 1; linger = 0; for (const v of duo.views) { me = v.me; v.camY = camGoal(); } me = ps[0];
  state = 'play'; inps.forEach(i => Object.assign(i, newInp())); held.clear(); document.activeElement?.blur?.(); show(null); Snd.start(); Snd.play(pick.map); duoHud();
  const t = document.body.classList.contains('touch');
  banner('먼저 정상에 닿으면 승리', t ? '밀기로 밀치고, 가까이서 업기로 업어요' : '1P  A D 이동 · W 점프 · F 밀치기 · S 업기', t ? '업은 채 밀기를 누르면 던져요. 머리를 밟아도 돼요' : '2P  ← → 이동 · ↑ 점프 · / 밀치기 · ↓ 업기');
}
function duoHud() { duo.ps.forEach((p, n) => { const v = `${n + 1}P ${NICK[p.who]}|${Math.max(0, Math.round(-(p.y + PH) / 10))}m`; if (v !== duo.text[n]) { duo.text[n] = v; const [a, b] = v.split('|'); $('d-n' + n).textContent = a; $('d-m' + n).textContent = b; } }); }
function updateDuo() {
  frame++; const evs = [[], []], c0 = duo.ps.map(p => p.chg); step2(world, duo.ps, inps, evs); inps.forEach(i => { i.jp = i.sp = i.a = i.b = 0; });
  evs.forEach((ev, n) => { me = duo.ps[n]; effects(ev, c0[n], duo.views[n]); if (ev.includes('jump') && ++hops === 5) $('banner').classList.remove('on'); });
  for (const v of duo.views) { me = v.me; ({ camY, zoom, linger } = v); moveCam(); Object.assign(v, { camY, zoom, linger }); if (v.shake) v.shake--; }
  me = duo.ps[0]; duoHud(); const won = duo.ps.map(p => p.done); if (won[0] || won[1]) clearDuo(won);
}
function clearDuo(won) {
  state = 'clear'; Snd.fx('clear'); const both = won[0] && won[1], n = won[0] ? 0 : 1, [a, b] = duo.ps; won.forEach((v, k) => { if (v) { duo.wins[k]++; me = duo.ps[k]; confetti(); } }); me = a;
  $('c-name').textContent = both ? '함께 정상!' : `${n + 1}P 승리!`; $('c-story').textContent = both ? '업고 업혀서 같이 도착했어요.' : `${NICK[duo.ps[n].who]}, ${INFO[pick.map].n} 정상에 먼저 도착했어요.`;
  $('c-tl').textContent = '시간'; $('c-t').textContent = time(a.tick); $('c-jl').textContent = '1P 추락'; $('c-j').textContent = a.falls + '번'; $('c-fl').textContent = '2P 추락'; $('c-f').textContent = b.falls + '번';
  $('c-rec').textContent = `지금까지 1P ${duo.wins[0]}승, 2P ${duo.wins[1]}승`; $('c-next').hidden = false; $('c-next').textContent = '한 판 더'; $('c-next').onclick = playDuo; $('c-again').textContent = '캐릭터·맵 바꾸기'; $('c-again').onclick = duoPick;
  setTimeout(() => { if (state === 'clear') { show('clear'); $('c-next').focus(); } }, 1300);
}
function duoPick() {
  const wins = duo?.wins; if (state !== 'title') { load(pick.map); state = 'title'; } titleCh = pick.map; $('banner').classList.remove('on'); show('pick'); keepWins = wins || keepWins;
  for (const n of [0, 1]) $('pk' + n).replaceChildren(...CHS.map(c => {
    const e = document.createElement('button'), pic = cv(20, 20), on = pick.who[n] === c; pic.getContext('2d').drawImage(spriteOf(c, 'idle', n ? -1 : 1), 2, 1);
    e.id = `pk${n}-${c}`; e.className = 'who c' + c; e.setAttribute('aria-pressed', on); e.setAttribute('aria-label', `${n + 1}P ${NICK[c]}`); e.append(pic); e.onclick = () => { pick.who[n] = c; duoPick(); $(e.id).focus(); }; return e;
  }));
  for (const n of [0, 1]) $('pn' + n).textContent = `${NICK[pick.who[n]]}, ${INFO[pick.who[n]].skill}`;
  $('pk-map').replaceChildren(...CHS.map(c => { const e = document.createElement('button'); e.id = 'pm' + c; e.className = 'c' + c; e.textContent = INFO[c].n; e.setAttribute('aria-pressed', pick.map === c); e.onclick = () => { pick.map = c; load(c); Snd.play(c); duoPick(); $(e.id).focus(); }; return e; }));
}
let keepWins = null;
// ---- 입력 ----
const held = new Map(); // 손가락이나 키 → 버튼 글자 + 플레이어 번호 (예: 'j1'은 2P 점프)
function press(id, b) {
  if (b.length === 1) b += '0'; if (held.get(id) === b) return; const had = [...held.values()].includes(b); held.set(id, b);
  if (!had) { const i = inps[+b[1]]; if (b[0] === 'j') i.jp = 1; if (b[0] === 's') i.sp = 1; if (b[0] === 'a') i.a = 1; if (b[0] === 'b') i.b = 1; } sync();
}
function lift(id) { if (held.delete(id)) sync(); }
function sync() { const v = [...held.values()]; inps.forEach((i, n) => { i.l = +v.includes('l' + n); i.r = +v.includes('r' + n); i.j = +v.includes('j' + n); }); document.querySelectorAll('[data-b]').forEach(e => e.classList.toggle('on', v.includes((e.dataset.b + '0').slice(0, 2)))); }
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'j', ArrowUp: 'j', KeyW: 'j', KeyZ: 'j', ShiftLeft: 's', ShiftRight: 's', KeyX: 's', ArrowDown: 's' };
const KEYS2 = { KeyA: 'l0', KeyD: 'r0', KeyW: 'j0', Space: 'j0', KeyF: 'a0', KeyS: 'b0', ArrowLeft: 'l1', ArrowRight: 'r1', ArrowUp: 'j1', Slash: 'a1', ShiftRight: 'a1', Numpad0: 'a1', ArrowDown: 'b1' };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'play') pause(); else if (state === 'pause') resume(); return; }
  if (e.code === 'KeyM') { toggle('music'); return; }
  const b = (duo ? KEYS2 : KEYS)[e.code]; if (!b || state !== 'play') return; e.preventDefault(); if (!e.repeat) { Snd.start(); press(e.code, b); }
});
addEventListener('keyup', e => lift(e.code));
addEventListener('blur', () => { held.clear(); sync(); if (state === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); if (Snd.ac) document.hidden ? Snd.ac.suspend() : Snd.ac.resume(); });
function touchOn() { if (!document.body.classList.contains('touch')) { document.body.classList.add('touch'); resize(); } }
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touchOn(); }, true);
const hitB = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-b]')?.dataset.b;
for (const el of [$('pad'), $('duo')]) {
  el.addEventListener('pointerdown', e => { const b = hitB(e); if (!b) return; e.preventDefault(); Snd.start(); if (state === 'play') press(e.pointerId, b); try { e.target.releasePointerCapture(e.pointerId); } catch (x) { /* 캡처가 없었음 */ } });
  el.addEventListener('contextmenu', e => e.preventDefault());
}
addEventListener('pointermove', e => { const was = held.get(e.pointerId); if (!was || !'lr'.includes(was[0])) return; const b = hitB(e); if (b && 'lr'.includes(b[0]) && (b + '0')[1] === was[1]) press(e.pointerId, b); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => lift(e.pointerId));

// ---- 화면 전환 ----
function show(id) { for (const e of document.querySelectorAll('.screen')) e.hidden = e.id !== id; document.body.classList.toggle('playing', !id); }
function hud(first) {
  const c = world.chAt(me.y), top = world.tops.at(-1);
  const v = [INFO[world.mode].n, Math.max(0, Math.round(-(me.y + PH) / 10)) + 'm / ' + Math.round(top / 10) + 'm', time(me.tick), '추락 ' + me.falls].join('|');
  if (v !== runVals || first) { runVals = v; const [a, b, t, f] = v.split('|'); $('h-name').textContent = a; $('h-m').textContent = b; $('h-t').textContent = t; $('h-f').textContent = f; }
  $('b-skill').hidden = c !== 2;
}
let bannerT, hops = 0;
function banner(a, b, c) { hops = 0; $('ban-a').textContent = a; $('ban-b').textContent = b; $('ban-c').textContent = c; $('banner').classList.add('on'); clearTimeout(bannerT); bannerT = setTimeout(() => $('banner').classList.remove('on'), 7000); }
function pause() { state = 'pause'; held.clear(); sync(); $('p-how').textContent = duo ? (document.body.classList.contains('touch') ? '밀기로 밀치고, 업기로 업고, 업은 채 밀기로 던져요.' : '1P: A D 이동, W 점프, F 밀치기, S 업기. 2P: ← → 이동, ↑ 점프, / 밀치기, ↓ 업기. 업은 채 밀치면 던져요.') : INFO[shown].skill + ': ' + INFO[shown].how; $('p-restart').textContent = '처음부터 다시'; show('pause'); $('p-go').focus(); }
function resume() { state = 'play'; show(null); document.activeElement?.blur?.(); }
function title() {
  keepWins = null; load(titleCh); state = 'title'; $('banner').classList.remove('on'); show('title'); Snd.play(titleCh);
  const count = a => a.filter(c => save.best[c]).length;
  const card = (id, cls, heads, name, sub, go, lock) => {
    const b = document.createElement('button'), pic = cv(heads.length > 1 ? heads.length * 17 : 20, 22), q = pic.getContext('2d'); b.className = 'card ' + cls; b.id = id; b.disabled = !!lock; b.onclick = go;
    heads.forEach((k, i) => q.drawImage(spriteOf(k, 'idle', heads.length === 2 && i ? -1 : 1), heads.length > 1 ? i * 17 : 2, 3)); if (lock) { q.globalCompositeOperation = 'source-in'; q.fillStyle = '#4a4680'; q.fillRect(0, 0, 99, 22); }
    const t = document.createElement('span'), n = document.createElement('b'), s = document.createElement('small'); t.className = 'ct'; n.textContent = name; s.textContent = sub; t.append(n, s); b.append(pic, t); return b;
  }, rec = (c, or) => save.best[c] ? `최고 ${time(save.best[c].t)} · 추락 ${save.best[c].f}번` : or;
  $('cards').replaceChildren(...CHS.map(c => { const e = card('ch' + c, 'c' + c, [c], INFO[c].n, rec(c, INFO[c].skill), () => play(c)); e.onpointerenter = e.onfocus = () => { if (c !== titleCh && state === 'title') { titleCh = c; load(c); Snd.play(c); } }; return e; }),
    card('duo-go', 'cd', [0, 1], '둘이서 하기', '화면을 나눠 밀치고 업으며 경주', () => { Snd.start(); duoPick(); }),
...[5, 10].map(m => { const list = m === 5 ? OLD : NEW, n = count(list), ok = (m === 5 && save.open) || n === list.length; return card('ch' + m, 'tower', TOWERS[m], INFO[m].n, ok ? rec(m, `${list.length}개 챕터를 한 번에`) : `${m === 5 ? '첫 다섯' : '새 네'} 챕터를 깨면 열려요 (${n}/${list.length})`, () => play(m), !ok); }));
  const r = save.run; $('t-go').hidden = !r; if (r) $('t-go').textContent = `이어하기: ${INFO[r.mode].n} ${Math.round(-(r.y + PH) / 10)}m`;
}
function clear() {
  state = 'clear'; const m = world.mode, o = save.best[m], n = { t: me.tick, j: me.jumps, f: me.falls }, rec = !o || n.t < o.t, all = a => a.every(c => save.best[c]), had = [save.open || all(OLD), all(NEW)];
  if (rec) save.best[m] = n; save.run = null; store(); Snd.fx('clear');
  const opens = !had[0] && all(OLD) ? 5 : !had[1] && all(NEW) ? 10 : 0; if (all(OLD) && !save.open) { save.open = true; store(); }
  $('c-tl').textContent = '시간'; $('c-jl').textContent = '점프'; $('c-fl').textContent = '추락'; $('c-again').textContent = '다시 도전'; $('c-again').onclick = () => play(m);
  $('c-name').textContent = INFO[m].n + ' 정상'; $('c-story').textContent = INFO[m].z; $('c-t').textContent = time(n.t); $('c-j').textContent = n.j + '번'; $('c-f').textContent = n.f + '번';
  $('c-rec').textContent = opens ? `하드 모드 「${INFO[opens].n}」이 열렸어요!` : !o ? '첫 완주 기록이에요.' : rec ? `최고 기록을 ${time(o.t - n.t)} 줄였어요!` : `최고 기록은 ${time(o.t)}이에요.`;
  const nx = opens || (TOWERS[m] ? -1 : CHS[CHS.indexOf(m) + 1] ?? -1); $('c-next').hidden = nx < 0; if (nx >= 0) { $('c-next').textContent = '다음: ' + INFO[nx].n; $('c-next').onclick = () => play(nx); }
  confetti();
  setTimeout(() => { if (state === 'clear') { show('clear'); (nx < 0 ? $('c-home') : $('c-next')).focus(); } }, 1300);
}
function confetti() { for (let i = 0; i < 70; i++) parts.push({ x: me.x + 6, y: me.y, vx: (Math.random() - .5) * 5, vy: -1 - Math.random() * 4, g: .1, life: 90, c: ['#fff', '#ffd84f', '#ff8e8e', '#7fe0d0'][i % 4], s: 2 }); }
function toggle(k) { save[k] = !save[k]; k === 'music' ? Snd.setMusic(save.music) : Snd.sfx = save.sfx; store(); labels(); }
function labels() { document.querySelectorAll('[data-t=music]').forEach(e => { e.textContent = '음악 ' + (save.music ? '켜짐' : '꺼짐'); e.setAttribute('aria-pressed', save.music); }); document.querySelectorAll('[data-t=sfx]').forEach(e => { e.textContent = '효과음 ' + (save.sfx ? '켜짐' : '꺼짐'); e.setAttribute('aria-pressed', save.sfx); }); }
document.querySelectorAll('[data-t]').forEach(e => e.onclick = () => { Snd.start(); toggle(e.dataset.t); });
$('t-go').onclick = () => play(save.run.mode, save.run); $('b-pause').onclick = pause; $('p-go').onclick = resume; $('p-home').onclick = $('c-home').onclick = title;
$('p-restart').onclick = e => { if (e.target.dataset.sure === '1') { e.target.dataset.sure = ''; duo ? playDuo() : play(world.mode); } else { e.target.dataset.sure = '1'; e.target.textContent = '한 번 더 누르면 바닥부터 시작해요'; setTimeout(() => { e.target.dataset.sure = ''; e.target.textContent = '처음부터 다시'; }, 3000); } };
$('k-go').onclick = playDuo; $('k-back').onclick = title;

// ---- 매 프레임 ----
const puff = (n, c, sp, up = 1) => { for (let i = 0; i < n; i++) parts.push({ x: me.x + 6 + (Math.random() - .5) * 10, y: me.y + PH, vx: (Math.random() - .5) * sp, vy: -Math.random() * up, g: .03, life: 14 + Math.random() * 14, c, s: Math.random() < .4 ? 2 : 1 }); };
const DUST = ['#a8e8e0', '#d8c8f0', '#ffd890', '#e8ffb0', '#ffb070', '', '#fff0c8', '#d8d4cc', '#ffffff', '#ffe0a0'];
function update() {
  if (duo) return updateDuo();
  frame++; const ev = [], c0 = me.chg; step(world, me, inp, ev); inp.jp = inp.sp = 0; const ch = world.chAt(me.y);
  effects(ev, c0);
  if (ch !== shown) { shown = ch; fade = 24; Snd.play(ch); if (TOWERS[world.mode]) banner(INFO[ch].n, INFO[ch].who, INFO[ch].skill + ': ' + INFO[ch].how); }
  moveCam();
  if (ev.includes('jump') && ++hops === 3) $('banner').classList.remove('on');
  hud(); if (me.done && state === 'play') clear();
}
function effects(ev, c0, view) {
  const ch = world.chAt(me.y);
  for (const e of ev) {
    Snd.fx(e, c0 / CMAX);
    if (e === 'jump') puff(5, DUST[ch], 2); if (e === 'land') { puff(4, DUST[ch], 1.6, .6); keep(); }
    if (e === 'splat') { puff(16, DUST[ch], 4, 1.6); if (!calm.matches) { if (view) view.shake = 10; else shake = 10; } keep(); }
    if (e === 'jet') for (let i = 0; i < 16; i++) parts.push({ x: me.x + 6, y: me.y + 14, vx: -me.vx * .6 + (Math.random() - .5) * 1.6, vy: 1 + Math.random() * 2, g: -.05, life: 26, c: i % 2 ? '#e8fff8' : '#7fd8d8', s: 2 });
    if (e === 'bubble') for (let i = 0; i < 12; i++) parts.push({ x: me.x + 6, y: me.y + 8, vx: Math.cos(i) * 2, vy: Math.sin(i) * 2, g: 0, life: 18, c: '#d8fff8', s: 2 });
    if (e === 'hop') for (let i = 0; i < 14; i++) parts.push({ x: me.x + 6, y: me.y + PH, vx: Math.cos(i * .45) * 1.8, vy: .4 + Math.random() * 1.2, g: .02, life: 22, c: ['#ffdf8a', '#ff9a3c', '#ff5f3a'][i % 3], s: 2 });
    if (e === 'rewind' || e === 'plane' || e === 'boing') for (let i = 0; i < 18; i++) parts.push({ x: me.x + 6, y: me.y + (e === 'boing' ? PH : 8), vx: Math.cos(i * .35) * 2.2, vy: e === 'boing' ? -Math.random() : Math.sin(i * .35) * 2.2, g: 0, life: 18, c: { rewind: ['#fff', '#8d8996'], plane: ['#fff', '#c9d4f4'], boing: ['#ffd76a', '#9a4a24'] }[e][i % 2], s: 2 });
    if (e === 'swing' || e === 'shove' || e === 'throw') for (let i = 0; i < (e === 'swing' ? 4 : 12); i++) parts.push({ x: me.x + 6 + me.face * 10, y: me.y + 2 + i, vx: me.face * (1 + Math.random() * 2), vy: (Math.random() - .5) * 1.5, g: 0, life: 12, c: '#fff', s: e === 'swing' ? 1 : 2 });
  }
}
function tickParts() { parts = parts.filter(p => { p.x += p.vx; p.y += p.vy; p.vy += p.g; return --p.life > 0; }); if (shake > 0) shake--; if (fade > 0) fade--; }

function drawSky(ch, camH) {
  const top = -LEVELS[ch].plats.at(-1).y, st = SKY[ch];
  for (let y = 0; y < VH; y += 6) R(g, 0, y, VW, 6, mix(st, (camH + VH * 1.5 * (1 - y / VH) - VH * .3) / (top + VH * .3)));
  for (const L of lay(ch)) g.drawImage(L.c, 0, Math.round(VH - L.LH + camH * L.f));
  const cx = VW / 2, T = frame;
  if (ch === 0) { const lit = Math.max(0, camH / top - .25); for (let i = 0; i < 5; i++) for (let y = 0; y < VH; y += 6) R(g, cx - 150 + i * 70 + y * .35 + Math.sin(T * .006 + i) * 12, y, 16 + i * 3, 6, `rgba(200,255,230,${.1 * lit * (1 - y / VH)})`); for (let i = 0; i < 9; i++) { const s = .3 + i % 3 * .16, x = (i * 97 + T * s) % (VW + 60) - 30, y = VH - ((i * 71 - camH * .4) % VH + VH) % VH; R(g, x, y, 6, 3, 'rgba(160,230,230,.4)'); R(g, x - 2, y - 1, 2, 5, 'rgba(160,230,230,.4)'); } }
  if (ch === 2) for (let i = 0; i < 6; i++) { const r = [26, 40, 20, 34, 24, 44][i], x = cx + [-104, 92, 20, -70, 118, 0][i], y = VH - (((i * 190 + 60 - camH * .7) % 1140 + 1140) % 1140) + 120, k = Math.floor((me.t * (i % 2 ? .1 : -.13) / 2 % 8 + 8) % 8); g.globalAlpha = .62; g.drawImage(gear(r, 8 + r / 5 | 0, i % 2 ? '#54283a' : '#6b3630', '#c98a4a', k), Math.round(x - r), Math.round(y - r)); g.globalAlpha = 1; }
  for (let i = 0; i < 26; i++) { const r = i * 127.3, x = (r + Math.sin(T * .01 + i) * 12 + (ch === 3 ? T * .2 : 0)) % VW, v = ch === 0 ? .25 : ch === 4 ? -.3 : ch === 3 ? -.2 : ch === 2 ? .06 : .03, y = VH - (((r * 3.7 + T * v - camH * .8) % VH) + VH) % VH; R(g, x, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2, ['rgba(190,250,240,.5)', 'rgba(255,214,150,.35)', 'rgba(255,224,150,.5)', 'rgba(240,255,190,.5)', 'rgba(255,150,80,.65)', '', 'rgba(255,255,255,.5)', 'rgba(255,255,255,.35)', 'rgba(255,255,255,.75)', 'rgba(255,255,255,.65)'][ch]); }
}
function render() {
  if (!duo) { view(); return; }
  g.globalAlpha = 1; R(g, 0, 0, TW, TH, '#120c2b');
  duo.views.forEach((v, n) => {
    me = v.me; ({ camY, zoom, shake } = v); g.save();
    if (stack) { if (n) { g.translate(TW, VH); g.rotate(Math.PI); } else g.translate(0, TH - VH); } else g.translate(n ? TW - VW : 0, 0); // 폰을 세우면 마주 앉도록 2P 화면을 뒤집는다
    g.beginPath(); g.rect(0, 0, VW, VH); g.clip(); view(); finder(n); g.restore();
  });
  me = duo.ps[0]; shake = 0; zoom = 1; const L = stack ? TW : TH, top = world.tops[0]; // 가운데 막대: 두 사람의 높이
  const bar = (at, len, c, o = 3, w = DIV - 6) => stack ? R(g, at, VH + o, len, w, c) : R(g, VW + o, L - at - len, w, len, c); bar(24, L - 48, '#3b3075');
  duo.ps.forEach((p, n) => { const f = Math.max(0, Math.min(1, -(p.y + PH) / top)), s = spriteOf(p.who, 'idle', 1), at = 24 + f * (L - 48); bar(24, f * (L - 48), TINT[n], n ? 7 : 3, 3); g.drawImage(s, Math.round(stack ? at - 8 : VW + DIV / 2 - 8 + (n ? 4 : -4)), Math.round(stack ? VH + DIV / 2 - 9 + (n ? -4 : 4) : L - at - 9)); });
}
// 상대가 화면 밖이면 가장자리에 방향과 거리를 보여 준다
function finder(n) {
  const o = duo.ps[1 - n], sy = (o.y - camY) * zoom, low = VH - pad, up = sy < -PH, down = sy > low; if (!up && !down) return;
  const x = Math.round((VW - W) / 2 + Math.max(10, Math.min(W - 26, o.x - 2))), y = up ? 48 : low - 34; R(g, x - 3, y - 3, 22, 24, 'rgba(18,12,43,.75)'); g.drawImage(spriteOf(o.who, 'idle', o.face), x, y);
  for (let i = 0; i < 5; i++) R(g, x + 8 - i, up ? y - 9 + i : y + 26 - i, 2 * i + 1, 1, TINT[1 - n]);
}
function view() {
  const ox = Math.round((VW / zoom - W) / 2) + (shake ? Math.round((Math.random() - .5) * shake * .6) : 0), cy = Math.round(camY) + (shake ? Math.round((Math.random() - .5) * shake * .6) : 0);
  const ch = shown, off = floorOf(ch), camH = -(cy + VH / zoom) - off + pad * .5; g.globalAlpha = 1; drawSky(ch, camH);
  const w0 = VW, h0 = VH; g.save(); g.scale(zoom, zoom); VW = Math.ceil(VW / zoom); VH = Math.ceil(VH / zoom);
  // 벽
  const tile = wallTile(ch); for (let y = -(((cy % 128) + 128) % 128); y < VH; y += 128) { for (let x = ox - 64; x > -64; x -= 64) g.drawImage(tile, x, y); for (let x = ox + W; x < VW; x += 64) g.drawImage(tile, x, y); }
  for (const x of [ox - 3, ox + W]) { R(g, x, 0, 3, VH, 'rgba(10,6,24,.75)'); R(g, x < VW / 2 ? x + 2 : x, 0, 1, VH, WALL_EDGE[ch]); }
  g.save(); g.beginPath(); g.rect(ox, 0, W, VH); g.clip(); g.translate(ox, -cy);
  const see = (y, m = 60) => y > cy - m && y < cy + VH + m;
  for (const z of world.zones) if (z.T && z.ay && z.y < cy + VH && z.y + z.h > cy - 20) { // 간헐천
    const f = (me.t / z.T + z.ph) % 1, on = f < z.on, soon = f > .86, b = z.y + z.h; R(g, z.x + z.w / 2 - 8, b - 3, 16, 3, '#ff7a35'); R(g, z.x + z.w / 2 - 6, b - 5, 12, 2, '#ffd27a');
    if (on || soon) for (let i = 0; i < (on ? 34 : 7); i++) { const k = (i * 41 + me.t * 4) % (on ? z.h : 24), s = 2 + (k / z.h * 5 | 0); R(g, z.x + z.w / 2 - s / 2 + Math.sin(i * 2.4) * z.w * (.12 + .3 * k / z.h), b - k - 4, s, s, `rgba(255,${244 - (i % 3) * 22},${226 - (i % 3) * 40},${(on ? .75 : .5) * (1 - k / z.h * .7)})`); }
  }
  for (const z of world.zones) if ((!z.T || (!z.ay && zoneOn(z, me.t))) && z.y < cy + VH && z.y + z.h > cy) for (let i = 0; i < 14; i++) { const sp = 1.6, h = Math.abs(z.ax) > .01, L = h ? z.w : z.h, k = (i * 37 + me.t * sp) % L, x = h ? (z.ax > 0 ? z.x + k : z.x + z.w - k) : z.x + (i * 53) % z.w, y = h ? z.y + (i * 29) % z.h + Math.sin(k * .06 + i) * 3 : z.y + z.h - k, a = Math.sin(k / L * 3.14) * .75; R(g, x, y, h ? 9 : 1, h ? 1 : 9, `rgba(230,255,250,${a})`); }
  world.plats.forEach((q, n) => {
    const a = platPos(q, me.t); if (!see(a[1], q.floor ? 80 : q.h + 60) && !(q.k === 'p' && see(q.py, q.len))) return;
    if (q.k === 'p') { line(g, q.px, q.py, a[0] + q.w / 2, a[1], '#1d0f1c', 3); line(g, q.px, q.py, a[0] + q.w / 2, a[1], '#c98a4a', 1); disc(g, q.px, q.py, 5, '#1d0f1c'); disc(g, q.px, q.py, 3, '#f3c34f'); }
    if (q.k === 'm') { const v = Math.abs(q.dy) > Math.abs(q.dx), x = q.x + q.w / 2; for (let k = -1; k <= 1; k += .1) R(g, x + q.dx * k - 1, q.y + 4 + q.dy * k, v ? 2 : 3, v ? 3 : 2, 'rgba(243,195,79,.5)'); }
    let s = platArt(n), sx = 0;
    if (q.k === 'b') { const f = (me.t / q.T + q.ph) % 1, on = f < q.on; if (on && f > q.on - .14 && (frame >> 2) % 2) g.globalAlpha = .35; s = s[+on]; }
    if (q.k === 'k') { const c = me.cr[n], d = c ? me.tick - c : 999; if (d < 55) sx = Math.round(Math.sin(d) * (d > 20 ? 1.4 : .6)); else if (d < 230) { g.globalAlpha = Math.max(0, 1 - (d - 55) / 20); a[1] += (d - 55) ** 2 * .08; if (d > 215) { g.globalAlpha = (d - 215) / 30; a[1] = q.y; } } }
    g.drawImage(s.c, Math.round(a[0]) + s.ox + sx, Math.round(a[1]) + s.oy);
    if (q.k === 'c') for (let k = 0; k < q.w / 8; k++) { const x = (((k * 8 + me.t * q.v) % (q.w - 4)) + q.w - 4) % (q.w - 4); R(g, a[0] + 1 + x, a[1] + 1, 3, 2, '#f3c34f'); R(g, a[0] + 1 + x, a[1] + 9, 3, 1, '#c98a4a'); }
    g.globalAlpha = 1;
    if (q.floor && q.w === W) R(g, 0, q.y + q.h - 2, W, VH, ['#1b2c4c', '#4d3a74', '#5a2f2c', '#4a2a20', '#33263c', '', '#6f4030', '#24202c', '#5a4a88', '#35689a'][q.ch]);
  });
  world.bubbles.forEach((b, n) => { if (!see(b.y)) return; if (me.bb[n] > me.tick) { disc(g, b.x, b.y, 2, 'rgba(216,255,248,.5)'); return; } const y = b.y + Math.sin(frame * .05 + n) * 2 | 0; disc(g, b.x, y, 10, 'rgba(190,250,240,.28)'); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; R(g, b.x + Math.cos(a) * 10, y + Math.sin(a) * 10, 1, 1, '#d8fff8'); } R(g, b.x - 5, y - 6, 3, 2, '#fff'); R(g, b.x - 7, y - 3, 2, 2, '#fff'); });
  for (const h of world.hooks) if (see(h.y)) { const y = h.y + Math.round(Math.sin(frame * .04 + h.x) * 1.5); disc(g, h.x, y - 17, 8, '#1c2a4a'); disc(g, h.x, y - 17, 7, h.x % 2 ? '#ff7a6a' : '#ffd84f'); R(g, h.x - 4, y - 22, 3, 3, '#fff'); R(g, h.x, y - 9, 1, 5, '#1c2a4a'); disc(g, h.x, y, 5, '#1c2a4a'); disc(g, h.x, y, 4, '#f4f0e0'); disc(g, h.x, y, 2, '#1c2a4a'); }
  for (const p of duo ? duo.ps : [me]) if (p.rope) { const a = ropeEnd(world, p.rope, p.t); line(g, p.x + 6, p.y + 4, a.x, a.y, '#1c1638', 3); line(g, p.x + 7, p.y + 5, a.x + 1, a.y + 1, '#ffe6a8', 1); R(g, a.x - 2, a.y - 1, 5, 4, '#e4ecf4'); }
  if (duo) for (const p of duo.ps) { if (see(p.y)) drawMe(p); } else drawMe(me);
  for (const p of parts) R(g, p.x, p.y, p.s, p.s, p.c);
  g.restore(); g.restore(); VW = w0; VH = h0;
  if (me.slow) { R(g, 0, 0, VW, VH, 'rgba(70,190,190,.13)'); const n = Math.ceil(me.slow / SLOW * 12); for (let i = 0; i < n; i++) R(g, VW / 2 - 35 + i * 6, 36, 4, 4, '#b8f0d8'); }
  if (state === 'title' && !$('title').hidden) heroes();
  if (fade) R(g, 0, 0, VW, VH, `rgba(10,6,24,${fade / 24 * .8})`);
}
function drawMe(me) {
  const ch = whoOf(me), x = Math.round(me.x) - 2, y = Math.round(me.y), air = me.gr < 0 && !me.cling && !me.ride;
  let pose = 'idle'; if (me.slam) pose = 'c4'; else if (me.stun > 0) pose = 'lie'; else if (me.chg) pose = 'c' + Math.min(4, 1 + Math.floor(me.chg / CMAX * 3.9)); else if (air) pose = me.vy < -1 ? 'up' : 'idle'; else if (Math.abs(me.vx) > .5 && me.gr >= 0) pose = (frame >> 3) % 2 ? 'w1' : 'w2';
  const s = spriteOf(ch, pose, me.cling ? me.side : me.face), full = me.chg >= CMAX, sy = y + PH - s.height;
  if (ch === 3 && me.gliding) { disc(g, x + 8, sy - 7, 7, 'rgba(255,255,255,.4)'); for (let i = -7; i <= 7; i += 2) { R(g, x + 8 + i, sy - 13 + Math.abs(i) * .7, 1, 2, '#fff'); line(g, x + 8 + i, sy - 11 + Math.abs(i) * .7, x + 8, sy, 'rgba(255,255,255,.6)'); } }
  if (me.push > 5) R(g, x + (me.face > 0 ? 14 : -4), y + 5, 6, 3, '#fff');
  if (me.plane) { const d = me.pd, y0 = y + 8; for (let i = 0; i < 20; i++) { R(g, x + 8 + d * (10 - i), y0 - i * .35, 1, Math.max(1, i * .5 | 0), '#ffffff'); R(g, x + 8 + d * (10 - i), y0 + 1, 1, Math.max(1, i * .28 | 0), '#c9d4f4'); } R(g, x + 8 - d * 9, y0 - 7, 1, 13, '#4a3a6a'); return; }
  g.drawImage(s, x + (me.push > 5 ? me.face * 3 : 0) + (full && (frame >> 2) % 2 ? 1 : 0) - (pose === 'lie' ? 1 : 0), sy);
  if (me.stun > 0) for (let i = 0; i < 3; i++) { const a = frame * .12 + i * 2.1; R(g, x + 8 + Math.cos(a) * 9, y - 3 + Math.sin(a) * 3, 2, 2, '#ffe08a'); }
  if (me.chg) { const n = Math.round(me.chg / CMAX * 16); R(g, x - 1, y - 11, 18, 5, '#160f2a'); R(g, x, y - 10, n, 3, full ? ((frame >> 2) % 2 ? '#fff' : '#ff5f6e') : n > 10 ? '#ffb03f' : '#ffe98a'); }
  else if (me.cling) { R(g, x + 1, y - 9, Math.round(me.cling / CLING * 14), 2, '#8dffb0'); }
  else if (ch === 3 && air && me.glide < GLIDE) R(g, x + 1, y - (me.gliding ? 22 : 9), Math.round(me.glide / GLIDE * 14), 2, '#d4ff9a');
  else if (ch === 7 && me.rw) R(g, x + 1, y - 9, Math.round((1 - me.rw / REST) * 14), 2, '#ffb0a8');
  else if (air && me.sk && ch !== 3 && !me.rope) { R(g, x + 7, y - 9, 2, 4, '#fff'); R(g, x + 6, y - 8, 4, 2, '#fff'); }
  if (duo && !me.stun) { const n = duo.ps.indexOf(me), ty = y - (duo.ps[1 - n].ride ? 0 : 19), c = TINT[n]; if (!duo.ps[1 - n].ride) { R(g, x + 2, ty, 12, 6, '#120c2b'); for (let i = 0; i <= n; i++) R(g, x + 6 + i * 3 - n, ty + 1, 2, 4, c); } R(g, x + 2, y + PH, 12, 1, c); }
}
// 첫 화면: 네 주인공이 메뉴 위에 서서 번갈아 뛴다
function heroes() {
  const r = document.querySelector('.menu').getBoundingClientRect(), k = cvs.height / parseFloat(cvs.style.height), h1 = document.querySelector('#title header').getBoundingClientRect(), room = (r.top - h1.bottom) * k;
  const z = Math.min(4, Math.floor(room / 26), Math.floor(r.width * k / 158)); if (z < 1) return; const y0 = Math.round(r.top * k), gap = Math.min(r.width * k / CHS.length, z * 24);
  for (let c = 0; c < CHS.length; c++) {
    const t = calm.matches ? 99 : (frame + 360 - c * 38) % 360, up = t >= 34 && t < 74 ? (t - 34) / 40 : -1, pose = t < 34 ? 'c' + (1 + Math.floor(t / 9)) : up >= 0 ? (up < .5 ? 'up' : 'idle') : 'idle', s = spriteOf(CHS[c], pose, 1);
    const x = Math.round(r.left * k + r.width * k / 2 + (c - (CHS.length - 1) / 2) * gap - s.width * z / 2), y = y0 - s.height * z - (up >= 0 ? Math.round(Math.min(room * .3, z * 14) * 4 * up * (1 - up)) : 0);
    R(g, x + 2 * z, y0 - z, 12 * z, z, 'rgba(10,6,24,.5)'); g.drawImage(s, x, y, s.width * z, s.height * z);
  }
}
let last = 0, acc = 0;
function loop(now) {
  requestAnimationFrame(loop); acc += Math.min(100, now - last); last = now;
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    if (state === 'play') update();
    else if (state === 'title') { frame++; me.t++; me.tick++; if (!calm.matches) { const top = world.tops[0]; camY = -VH * .8 - (.18 + (1 - Math.cos(frame * .0011)) * .41) * (top - VH * .6); } me.y = world.plats[0].y - PH; }
    else if (state === 'clear') { frame++; if (!duo) moveCam(); }
    if (state !== 'pause') tickParts();
  }
  render();
}
g.imageSmoothingEnabled = false; resize(); Snd.music = save.music; Snd.sfx = save.sfx; labels(); title();
document.fonts?.ready.then(() => document.body.classList.add('ready')); requestAnimationFrame(loop);
