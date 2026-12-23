// 화면, 입력, 저장, 진행
const $ = id => document.getElementById(id), KEY = 'dasi-wiro-1', MAPV = 1;
const INFO = [
  { n: '심해', who: '고물 잠수 로봇', skill: '물 분사', how: '공중에서 점프를 한 번 더 누르면 물을 뿜어요. 방향도 바꿀 수 있어요.', a: '바닥에 가라앉은 지 백 년. 오늘따라 위쪽이 밝다.', z: '처음 보는 햇빛. 녹슨 몸이 따뜻해졌다.' },
  { n: '한밤의 단지', who: '화분을 인 길고양이', skill: '벽 매달리기', how: '벽 쪽 방향을 누른 채 부딪히면 매달려요. 거기서 점프를 모아 반대편으로 뛰어요.', a: '옥상에서 떨어진 화분을 주웠다. 돌려놓아야겠다.', z: '화분은 제자리로. 내일은 꽃이 필 것 같다.' },
  { n: '멈춘 시계탑', who: '태엽 인형', skill: '시간 늦추기', how: '공중에서 점프를 누르거나 기술 버튼을 누르면 장치가 잠깐 느려져요.', a: '시계가 멈추자 도시도 멈췄다. 태엽은 아직 조금 남았다.', z: '마지막 태엽을 시계에 감았다. 종이 울린다.' },
  { n: '우주로 자라는 나무', who: '날고 싶은 씨앗', skill: '활공', how: '떨어질 때 점프를 누르고 있으면 천천히 날아요. 위로 갈수록 몸이 가벼워져요.', a: '땅에 심기기엔 하늘이 너무 궁금했다.', z: '별 사이에 뿌리를 내렸다. 여기서 또 자라겠지.' },
  { n: '하나의 탑', who: '모두 함께', skill: '챕터마다 바뀜', how: '네 챕터가 하나로 이어져 있어요. 떨어지면 끝도 없어요.', a: '처음부터, 끝까지, 쉬지 않고.', z: '바다 밑에서 별까지. 정말로 다 올라왔다.' },
];
let save = { best: {}, run: null, music: true, sfx: true };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.best) save = { ...save, ...s }; } catch (e) { /* 저장을 못 읽으면 새로 시작 */ }
if (save.run && save.run.v !== MAPV) save.run = null;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 저장이 막힌 브라우저 */ } };
const time = t => { const s = Math.floor(t / 60), h = Math.floor(s / 3600), p = n => String(n).padStart(2, '0'); return (h ? h + ':' + p(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + p(s % 60); };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const cvs = $('view'), g = cvs.getContext('2d');
let VW = 320, VH = 240, scale = 2, pad = 0, world, me, state = 'title', camY = 0, shake = 0, frame = 0, layers = {}, art = [], parts = [], shown = 0, fade = 0, runVals, titleCh = 0;

function resize() {
  const dpr = window.devicePixelRatio || 1, w = innerWidth, h = innerHeight, touch = document.body.classList.contains('touch');
  scale = Math.max(1, Math.min(Math.floor(w * dpr / 320), Math.max(1, Math.round(h * dpr / 250))));
  VW = Math.ceil(w * dpr / scale); VH = Math.ceil(h * dpr / scale); pad = touch && h > w ? Math.round(176 * dpr / scale) : 0;
  cvs.width = VW; cvs.height = VH; cvs.style.width = VW * scale / dpr + 'px'; cvs.style.height = VH * scale / dpr + 'px'; g.imageSmoothingEnabled = false; layers = {};
}
addEventListener('resize', resize);
const floorOf = c => { const s = world.starts.find(s => s.c === c); return s ? s.off : 0; };
const lay = c => layers[c] || (layers[c] = buildLayers(c, VW, VH, -LEVELS[c].plats.at(-1).y));
const platArt = n => art[n] || (art[n] = world.plats[n].k === 'b' ? [drawSign(world.plats[n], n, 0), drawSign(world.plats[n], n, 1)] : drawPlat(world.plats[n], n));
const camGoal = () => me.y + PH / 2 - (VH - pad) * 0.6;

function load(mode, run) {
  world = makeWorld(mode); art = []; parts = [];
  me = newPlayer(150, -PH);
  if (run) { for (const k of ['x', 'y', 'gr', 't', 'tick', 'jumps', 'falls']) me[k] = run[k]; me.from = me.y; }
  shown = world.chAt(me.y); fade = 0; camY = camGoal();
}
const inp = { l: 0, r: 0, j: 0, jp: 0, sp: 0 };
function play(mode, run) {
  load(mode, run); state = 'play'; Object.assign(inp, { l: 0, r: 0, j: 0, jp: 0, sp: 0 }); held.clear();
  document.activeElement?.blur?.(); show(null); Snd.start(); Snd.play(shown); banner(INFO[mode].n, run ? '하던 곳부터 이어서' : INFO[mode].a, INFO[shown].skill + ': ' + INFO[shown].how); hud(true);
}
function keep() { save.run = { v: MAPV, mode: world.mode, x: me.x, y: me.y, gr: me.gr, t: me.t, tick: me.tick, jumps: me.jumps, falls: me.falls }; store(); }

// ---- 입력 ----
const held = new Map(); // 손가락이나 키 → 버튼
function press(id, b) { if (held.get(id) === b) return; const had = [...held.values()].includes(b); held.set(id, b); if (!had) { if (b === 'j') inp.jp = 1; if (b === 's') inp.sp = 1; } sync(); }
function lift(id) { if (held.delete(id)) sync(); }
function sync() { const v = [...held.values()]; inp.l = +v.includes('l'); inp.r = +v.includes('r'); inp.j = +v.includes('j'); document.querySelectorAll('#pad [data-b]').forEach(e => e.classList.toggle('on', v.includes(e.dataset.b))); }
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'j', ArrowUp: 'j', KeyW: 'j', KeyZ: 'j', ShiftLeft: 's', ShiftRight: 's', KeyX: 's', ArrowDown: 's' };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'play') pause(); else if (state === 'pause') resume(); return; }
  if (e.code === 'KeyM') { toggle('music'); return; }
  const b = KEYS[e.code]; if (!b || state !== 'play') return; e.preventDefault(); if (!e.repeat) { Snd.start(); press(e.code, b); }
});
addEventListener('keyup', e => lift(e.code));
addEventListener('blur', () => { held.clear(); sync(); if (state === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); if (Snd.ac) document.hidden ? Snd.ac.suspend() : Snd.ac.resume(); });
function touchOn() { if (!document.body.classList.contains('touch')) { document.body.classList.add('touch'); resize(); } }
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touchOn(); }, true);
const padEl = $('pad'), hitB = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#pad [data-b]')?.dataset.b;
padEl.addEventListener('pointerdown', e => { e.preventDefault(); Snd.start(); const b = hitB(e); if (b && state === 'play') press(e.pointerId, b); try { e.target.releasePointerCapture(e.pointerId); } catch (x) { /* 캡처가 없었음 */ } });
addEventListener('pointermove', e => { const was = held.get(e.pointerId); if (was !== 'l' && was !== 'r') return; const b = hitB(e); if ((b === 'l' || b === 'r') && b !== was) press(e.pointerId, b); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => lift(e.pointerId));
padEl.addEventListener('contextmenu', e => e.preventDefault());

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
function pause() { state = 'pause'; held.clear(); sync(); $('p-how').textContent = INFO[shown].skill + ': ' + INFO[shown].how; $('p-restart').textContent = '처음부터 다시'; show('pause'); $('p-go').focus(); }
function resume() { state = 'play'; show(null); document.activeElement?.blur?.(); }
function title() {
  state = 'title'; $('banner').classList.remove('on'); show('title'); load(titleCh); Snd.play(titleCh);
  const done = [0, 1, 2, 3].filter(c => save.best[c]).length;
  $('cards').replaceChildren(...INFO.map((f, c) => {
    const b = document.createElement('button'), lock = c === 4 && done < 4, best = save.best[c]; b.className = 'card c' + c; b.id = 'ch' + c; b.disabled = lock;
    const pic = cv(c === 4 ? 68 : 20, 22), q = pic.getContext('2d'); (c === 4 ? [0, 1, 2, 3] : [c]).forEach((k, i) => q.drawImage(spriteOf(k, 'idle', 1), c === 4 ? i * 17 : 2, 3)); if (lock) { q.globalCompositeOperation = 'source-in'; q.fillStyle = '#4a4680'; q.fillRect(0, 0, 68, 22); }
    const t = document.createElement('span'); t.className = 'ct'; const n = document.createElement('b'); n.textContent = f.n; const s = document.createElement('small');
    s.textContent = lock ? `네 챕터를 모두 깨면 열려요 (${done}/4)` : best ? `최고 ${time(best.t)} · 추락 ${best.f}번` : `${f.who} · ${f.skill}`;
    t.append(n, s); b.append(pic, t); b.onclick = () => play(c); b.onpointerenter = b.onfocus = () => { if (c < 4 && c !== titleCh && state === 'title') { titleCh = c; load(c); Snd.play(c); } }; return b;
  }));
  const r = save.run; $('t-go').hidden = !r; if (r) $('t-go').textContent = `이어하기: ${INFO[r.mode].n} ${Math.round(-(r.y + PH) / 10)}m`;
}
function clear() {
  state = 'clear'; const m = world.mode, o = save.best[m], n = { t: me.tick, j: me.jumps, f: me.falls }, rec = !o || n.t < o.t, had = [0, 1, 2, 3].every(c => save.best[c]);
  if (rec) save.best[m] = n; save.run = null; store(); Snd.fx('clear');
  const opens = !had && [0, 1, 2, 3].every(c => save.best[c]);
  $('c-name').textContent = INFO[m].n + ' 정상'; $('c-story').textContent = INFO[m].z; $('c-t').textContent = time(n.t); $('c-j').textContent = n.j + '번'; $('c-f').textContent = n.f + '번';
  $('c-rec').textContent = opens ? '하드 모드 「하나의 탑」이 열렸어요!' : !o ? '첫 완주 기록이에요.' : rec ? `최고 기록을 ${time(o.t - n.t)} 줄였어요!` : `최고 기록은 ${time(o.t)}이에요.`;
  const nx = opens ? 4 : m < 3 ? m + 1 : -1; $('c-next').hidden = nx < 0; if (nx >= 0) { $('c-next').textContent = '다음: ' + INFO[nx].n; $('c-next').onclick = () => play(nx); }
  for (let i = 0; i < 70; i++) parts.push({ x: me.x + 6, y: me.y, vx: (Math.random() - .5) * 5, vy: -1 - Math.random() * 4, g: .1, life: 90, c: ['#fff', '#ffd84f', '#ff8e8e', '#7fe0d0'][i % 4], s: 2 });
  setTimeout(() => { if (state === 'clear') { show('clear'); (nx < 0 ? $('c-home') : $('c-next')).focus(); } }, 1300);
}
function toggle(k) { save[k] = !save[k]; k === 'music' ? Snd.setMusic(save.music) : Snd.sfx = save.sfx; store(); labels(); }
function labels() { document.querySelectorAll('[data-t=music]').forEach(e => { e.textContent = '음악 ' + (save.music ? '켜짐' : '꺼짐'); e.setAttribute('aria-pressed', save.music); }); document.querySelectorAll('[data-t=sfx]').forEach(e => { e.textContent = '효과음 ' + (save.sfx ? '켜짐' : '꺼짐'); e.setAttribute('aria-pressed', save.sfx); }); }
document.querySelectorAll('[data-t]').forEach(e => e.onclick = () => { Snd.start(); toggle(e.dataset.t); });
$('t-go').onclick = () => play(save.run.mode, save.run); $('b-pause').onclick = pause; $('p-go').onclick = resume; $('p-home').onclick = $('c-home').onclick = title;
$('p-restart').onclick = e => { if (e.target.dataset.sure === '1') { e.target.dataset.sure = ''; play(world.mode); } else { e.target.dataset.sure = '1'; e.target.textContent = '한 번 더 누르면 바닥부터 시작해요'; setTimeout(() => { e.target.dataset.sure = ''; e.target.textContent = '처음부터 다시'; }, 3000); } };
$('c-again').onclick = () => play(world.mode);

// ---- 매 프레임 ----
const puff = (n, c, sp, up = 1) => { for (let i = 0; i < n; i++) parts.push({ x: me.x + 6 + (Math.random() - .5) * 10, y: me.y + PH, vx: (Math.random() - .5) * sp, vy: -Math.random() * up, g: .03, life: 14 + Math.random() * 14, c, s: Math.random() < .4 ? 2 : 1 }); };
const DUST = ['#a8e8e0', '#d8c8f0', '#ffd890', '#e8ffb0'];
function update() {
  frame++; const ev = [], c0 = me.chg; step(world, me, inp, ev); inp.jp = inp.sp = 0; const ch = world.chAt(me.y);
  for (const e of ev) {
    Snd.fx(e, c0 / CMAX);
    if (e === 'jump') puff(5, DUST[ch], 2); if (e === 'land') { puff(4, DUST[ch], 1.6, .6); keep(); }
    if (e === 'splat') { puff(16, DUST[ch], 4, 1.6); shake = calm.matches ? 0 : 10; keep(); }
    if (e === 'jet') for (let i = 0; i < 16; i++) parts.push({ x: me.x + 6, y: me.y + 14, vx: -me.vx * .6 + (Math.random() - .5) * 1.6, vy: 1 + Math.random() * 2, g: -.05, life: 26, c: i % 2 ? '#e8fff8' : '#7fd8d8', s: 2 });
    if (e === 'bubble') for (let i = 0; i < 12; i++) parts.push({ x: me.x + 6, y: me.y + 8, vx: Math.cos(i) * 2, vy: Math.sin(i) * 2, g: 0, life: 18, c: '#d8fff8', s: 2 });
  }
  if (ch !== shown) { shown = ch; fade = 24; Snd.play(ch); if (world.mode === 4) banner(INFO[ch].n, INFO[ch].who, INFO[ch].skill + ': ' + INFO[ch].how); }
  camY += (camGoal() - camY) * (me.vy > 4 ? .2 : .09);
  if (ev.includes('jump') && ++hops === 3) $('banner').classList.remove('on');
  hud(); if (me.done && state === 'play') clear();
}
function tickParts() { parts = parts.filter(p => { p.x += p.vx; p.y += p.vy; p.vy += p.g; return --p.life > 0; }); if (shake > 0) shake--; if (fade > 0) fade--; }

function drawSky(ch, camH) {
  const top = -LEVELS[ch].plats.at(-1).y, st = SKY[ch];
  for (let y = 0; y < VH; y += 6) R(g, 0, y, VW, 6, mix(st, (camH + VH * 1.5 * (1 - y / VH) - VH * .3) / (top + VH * .3)));
  for (const L of lay(ch)) g.drawImage(L.c, 0, Math.round(VH - L.LH + camH * L.f));
  const cx = VW / 2, T = frame;
  if (ch === 0) { const lit = Math.max(0, camH / top - .25); for (let i = 0; i < 5; i++) for (let y = 0; y < VH; y += 6) R(g, cx - 150 + i * 70 + y * .35 + Math.sin(T * .006 + i) * 12, y, 16 + i * 3, 6, `rgba(200,255,230,${.1 * lit * (1 - y / VH)})`); for (let i = 0; i < 9; i++) { const s = .3 + i % 3 * .16, x = (i * 97 + T * s) % (VW + 60) - 30, y = VH - ((i * 71 - camH * .4) % VH + VH) % VH; R(g, x, y, 6, 3, 'rgba(160,230,230,.4)'); R(g, x - 2, y - 1, 2, 5, 'rgba(160,230,230,.4)'); } }
  if (ch === 2) for (let i = 0; i < 6; i++) { const r = [26, 40, 20, 34, 24, 44][i], x = cx + [-104, 92, 20, -70, 118, 0][i], y = VH - (((i * 190 + 60 - camH * .7) % 1140 + 1140) % 1140) + 120, k = Math.floor((me.t * (i % 2 ? .1 : -.13) / 2 % 8 + 8) % 8); g.globalAlpha = .62; g.drawImage(gear(r, 8 + r / 5 | 0, i % 2 ? '#54283a' : '#6b3630', '#c98a4a', k), Math.round(x - r), Math.round(y - r)); g.globalAlpha = 1; }
  for (let i = 0; i < 26; i++) { const r = i * 127.3, x = (r + Math.sin(T * .01 + i) * 12 + (ch === 3 ? T * .2 : 0)) % VW, v = ch === 0 ? .25 : ch === 3 ? -.2 : ch === 2 ? .06 : .03, y = VH - (((r * 3.7 + T * v - camH * .8) % VH) + VH) % VH; R(g, x, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2, ['rgba(190,250,240,.5)', 'rgba(255,214,150,.35)', 'rgba(255,224,150,.5)', 'rgba(240,255,190,.5)'][ch]); }
}
function render() {
  const ox = Math.round((VW - W) / 2) + (shake ? Math.round((Math.random() - .5) * shake * .6) : 0), cy = Math.round(camY) + (shake ? Math.round((Math.random() - .5) * shake * .6) : 0);
  const ch = shown, off = floorOf(ch), camH = -(cy + VH) - off + pad * .5; g.globalAlpha = 1; drawSky(ch, camH);
  // 벽
  const tile = wallTile(ch); for (let y = -(((cy % 128) + 128) % 128); y < VH; y += 128) { for (let x = ox - 64; x > -64; x -= 64) g.drawImage(tile, x, y); for (let x = ox + W; x < VW; x += 64) g.drawImage(tile, x, y); }
  for (const x of [ox - 3, ox + W]) { R(g, x, 0, 3, VH, 'rgba(10,6,24,.75)'); R(g, x < VW / 2 ? x + 2 : x, 0, 1, VH, WALL_EDGE[ch]); }
  g.save(); g.beginPath(); g.rect(ox, 0, W, VH); g.clip(); g.translate(ox, -cy);
  const see = (y, m = 60) => y > cy - m && y < cy + VH + m;
  for (const z of world.zones) if (z.y < cy + VH && z.y + z.h > cy) for (let i = 0; i < 14; i++) { const sp = 1.6, h = Math.abs(z.ax) > .01, L = h ? z.w : z.h, k = (i * 37 + me.t * sp) % L, x = h ? (z.ax > 0 ? z.x + k : z.x + z.w - k) : z.x + (i * 53) % z.w, y = h ? z.y + (i * 29) % z.h + Math.sin(k * .06 + i) * 3 : z.y + z.h - k, a = Math.sin(k / L * 3.14) * .75; R(g, x, y, h ? 9 : 1, h ? 1 : 9, `rgba(230,255,250,${a})`); }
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
    if (q.floor && q.w === W) R(g, 0, q.y + q.h - 2, W, VH, ['#1b2c4c', '#4d3a74', '#5a2f2c', '#4a2a20'][q.ch]);
  });
  world.bubbles.forEach((b, n) => { if (!see(b.y)) return; if (me.bb[n] > me.tick) { disc(g, b.x, b.y, 2, 'rgba(216,255,248,.5)'); return; } const y = b.y + Math.sin(frame * .05 + n) * 2 | 0; disc(g, b.x, y, 10, 'rgba(190,250,240,.28)'); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; R(g, b.x + Math.cos(a) * 10, y + Math.sin(a) * 10, 1, 1, '#d8fff8'); } R(g, b.x - 5, y - 6, 3, 2, '#fff'); R(g, b.x - 7, y - 3, 2, 2, '#fff'); });
  drawMe(ch);
  for (const p of parts) R(g, p.x, p.y, p.s, p.s, p.c);
  g.restore();
  if (me.slow) { R(g, 0, 0, VW, VH, 'rgba(70,190,190,.13)'); const n = Math.ceil(me.slow / SLOW * 12); for (let i = 0; i < n; i++) R(g, VW / 2 - 35 + i * 6, 36, 4, 4, '#b8f0d8'); }
  if (state === 'title') heroes();
  if (fade) R(g, 0, 0, VW, VH, `rgba(10,6,24,${fade / 24 * .8})`);
}
function drawMe() {
  const ch = world.chAt(me.y), x = Math.round(me.x) - 2, y = Math.round(me.y), air = me.gr < 0 && !me.cling;
  let pose = 'idle'; if (me.stun > 0) pose = 'lie'; else if (me.chg) pose = 'c' + Math.min(4, 1 + Math.floor(me.chg / CMAX * 3.9)); else if (air) pose = me.vy < -1 ? 'up' : 'idle'; else if (Math.abs(me.vx) > .5 && me.gr >= 0) pose = (frame >> 3) % 2 ? 'w1' : 'w2';
  const s = spriteOf(ch, pose, me.cling ? me.side : me.face), full = me.chg >= CMAX, sy = y + PH - s.height;
  if (ch === 3 && me.gliding) { disc(g, x + 8, sy - 7, 7, 'rgba(255,255,255,.4)'); for (let i = -7; i <= 7; i += 2) { R(g, x + 8 + i, sy - 13 + Math.abs(i) * .7, 1, 2, '#fff'); line(g, x + 8 + i, sy - 11 + Math.abs(i) * .7, x + 8, sy, 'rgba(255,255,255,.6)'); } }
  g.drawImage(s, x + (full && (frame >> 2) % 2 ? 1 : 0) - (pose === 'lie' ? 1 : 0), sy);
  if (me.stun > 0) for (let i = 0; i < 3; i++) { const a = frame * .12 + i * 2.1; R(g, x + 8 + Math.cos(a) * 9, y - 3 + Math.sin(a) * 3, 2, 2, '#ffe08a'); }
  if (me.chg) { const n = Math.round(me.chg / CMAX * 16); R(g, x - 1, y - 11, 18, 5, '#160f2a'); R(g, x, y - 10, n, 3, full ? ((frame >> 2) % 2 ? '#fff' : '#ff5f6e') : n > 10 ? '#ffb03f' : '#ffe98a'); }
  else if (me.cling) { R(g, x + 1, y - 9, Math.round(me.cling / CLING * 14), 2, '#8dffb0'); }
  else if (ch === 3 && air && me.glide < GLIDE) R(g, x + 1, y - (me.gliding ? 22 : 9), Math.round(me.glide / GLIDE * 14), 2, '#d4ff9a');
  else if (air && me.sk && ch < 3) { R(g, x + 7, y - 9, 2, 4, '#fff'); R(g, x + 6, y - 8, 4, 2, '#fff'); }
}
// 첫 화면: 네 주인공이 메뉴 위에 서서 번갈아 뛴다
function heroes() {
  const r = document.querySelector('.menu').getBoundingClientRect(), k = cvs.height / parseFloat(cvs.style.height), h1 = document.querySelector('#title header').getBoundingClientRect(), room = (r.top - h1.bottom) * k;
  const z = Math.min(4, Math.floor(room / 26), Math.floor(r.width * k / 84)); if (z < 1) return; const y0 = Math.round(r.top * k), gap = Math.min(r.width * k / 4, z * 30);
  for (let c = 0; c < 4; c++) {
    const t = calm.matches ? 99 : (frame + 200 - c * 38) % 200, up = t >= 34 && t < 74 ? (t - 34) / 40 : -1, pose = t < 34 ? 'c' + (1 + Math.floor(t / 9)) : up >= 0 ? (up < .5 ? 'up' : 'idle') : 'idle', s = spriteOf(c, pose, 1);
    const x = Math.round(r.left * k + r.width * k / 2 + (c - 1.5) * gap - s.width * z / 2), y = y0 - s.height * z - (up >= 0 ? Math.round(Math.min(room * .3, z * 14) * 4 * up * (1 - up)) : 0);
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
    else if (state === 'clear') { frame++; camY += (camGoal() - camY) * .09; }
    if (state !== 'pause') tickParts();
  }
  render();
}
g.imageSmoothingEnabled = false; resize(); Snd.music = save.music; Snd.sfx = save.sfx; labels(); title();
document.fonts?.ready.then(() => document.body.classList.add('ready')); requestAnimationFrame(loop);
