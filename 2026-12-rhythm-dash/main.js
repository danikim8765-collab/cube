/* 쿵짝 대시 진행: 화면 전환, 소리 시계, 입력, 판정, 기록 */
{
const E = window.Engine, R = window.Render, M = window.Music, LV = window.LEVELS, $ = id => document.getElementById(id);
const KEY = 'kungjjak-dash-v1', save = { best: {}, prac: {}, tries: {}, acc: {}, vol: 80, off: 0, guide: false, calm: matchMedia('(prefers-reduced-motion:reduce)').matches, lite: false, last: 0 };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const built = LV.map(() => null), songs = {}; const lev = i => built[i] || (built[i] = E.compile(LV[i]));

/* ---------- 소리 ---------- */
let ac = null, gain, an, spec, sfx = {}, src = null, map = null;
function audio() {
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C({ latencyHint: 'interactive' }); gain = ac.createGain(); an = ac.createAnalyser(); an.fftSize = 64; an.smoothingTimeConstant = .72; spec = new Uint8Array(32); gain.connect(an); an.connect(ac.destination); setVol();
    for (const k in M.sfx) { const d = M.sfx[k](), b = ac.createBuffer(1, d.length, M.SR); b.copyToChannel(d, 0); sfx[k] = b; } }
  if (ac.state !== 'running') ac.resume();
}
const setVol = () => { if (gain) gain.gain.value = (save.vol / 100) ** 1.6; };
const play = (k, at = 0, g = 1) => { if (!ac) return; const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = sfx[k]; v.gain.value = g; s.connect(v); v.connect(gain); s.start(at); return s; };
let fading = null;
function stopSong(drop) { if (!drop && fading) { try { fading.stop(); } catch (e) {} fading = null; } if (!src) return; const s = src; src = null; try { if (drop) { fading = s; s.playbackRate.setTargetAtTime(.25, ac.currentTime, .12); s.g.gain.setTargetAtTime(0, ac.currentTime, .13); s.stop(ac.currentTime + .7); } else s.stop(); } catch (e) {} }
// 게임 시계는 화면 시계로 흐른다. 소리와의 차이(map)와 소리 지연(hw)은 프레임마다 아주 조금씩만 따라가서
// 기기가 보고하는 값이 흔들려도 게임이 멈칫하거나 거꾸로 가지 않는다.
let hw = 0, far = 0;
const hwNow = () => ac && ac.outputLatency > 0 && ac.outputLatency < .5 ? ac.outputLatency : 0;
const audioTime = now => ac ? now / 1000 - map : now / 1000;
function syncClock(now) {
  if (!ac) return; const d = now / 1000 - ac.currentTime, l = hwNow(), creep = (e, r) => Math.max(-.0003, Math.min(.0003, e * r));
  if (map === null || ac.currentTime < G.a0) { map = d; hw = l; far = 0; return; } // 소리가 나오기 전에는 바로 맞춘다
  far = Math.abs(d - map) > .12 ? far + 1 : 0; if (far > 15) { map = d; far = 0; return; } // 소리가 정말 끊겼을 때만 건너뛴다
  map += creep(d - map, .03); hw += creep(l - hw, .01);
}

/* ---------- 상태 ---------- */
let marks = []; // 연습에서 직접 만든 체크포인트(시간순)
let view = 'menu', cur = Math.min(save.last, LV.length - 1), G = null, last = performance.now(), slow = 0;
const setView = v => { view = v; document.body.dataset.view = v; };
const spb = () => 60 / G.L.bpm;
function newRun(o) { // o: {practice, demo, from}
  const old = G && !G.attract ? G.held : null, L = lev(cur), st = o.from ? Object.assign({}, o.from, { ev: [] }) : E.newState(L);
  G = { L, st, beat: st.t, k: 0, q: [], held: old || new Set(), marks, playing: true, practice: !!o.practice, demo: !!o.demo, guide: o.practice || LV[cur].guide || save.guide, snap: true, jd: new Set(), err: [], score: 0, seen: 0, combo: 0, max: 0, deadAt: 0, from: o.from || null, wait: 0, newBest: false };
  if (!o.demo) { const id = LV[cur].id; save.tries[id] = (save.tries[id] || 0) + 1; G.attempt = save.tries[id]; store(); }
  if (o.from) while (G.k < L.inputs.length && L.inputs[G.k].t < st.t - 1e-9) G.k++;
  if (o.from && G.held.size && (st.mode === 'ship' || st.mode === 'wave')) st.held = true; // 누른 채로 다시 시작하면 이어서 누른 것으로 친다
  document.body.dataset.practice = o.practice ? 1 : 0; R.reset(); begin(o.from ? 0 : .12);
  $('tag').textContent = o.demo ? '시범' : o.practice ? '연습' : ''; const b = save[o.practice ? 'prac' : 'best'][LV[cur].id] || 0; $('mark').style.left = b + '%'; $('mark').hidden = !b;
}
function begin(lead) { // 지금 박자부터 소리를 튼다
  const s = songs[LV[cur].id]; G.b0 = G.beat; G.lead = lead;
  if (ac && s && !lead) return launch(s);
  if (ac && s) { stopSong(); src = ac.createBufferSource(); src.g = ac.createGain(); src.buffer = s; src.connect(src.g); src.g.connect(gain); G.a0 = ac.currentTime + lead; src.start(G.a0, G.beat * spb()); map = null; syncClock(performance.now()); } else G.a0 = performance.now() / 1000 + lead;
}
// 준비 시간 없이 바로 출발: 게임은 지금 박자에서 곧장 흐르고, 소리는 기기의 소리 지연만큼 앞선 곳부터 틀어 박자를 맞춘다
function launch(s) {
  const now = performance.now(), d = now / 1000 - ac.currentTime; if (map === null || Math.abs(d - map) > .06) { map = d; hw = hwNow(); } far = 0;
  const t = audioTime(now), from = G.beat * spb(); G.a0 = t - lag(); const at = t + Math.max(.02, -lag() + .005);
  stopSong(); src = ac.createBufferSource(); src.g = ac.createGain(); src.buffer = s; src.connect(src.g); src.g.connect(gain); src.g.gain.setValueAtTime(0, at); src.g.gain.linearRampToValueAtTime(1, at + .012); src.start(at, from + at - G.a0);
}
const lag = () => save.off / 1000 + hw;
const beatAt = now => G.b0 + (audioTime(now) - G.a0 - lag()) / spb();
async function start(o) {
  if (document.activeElement) document.activeElement.blur(); marks = []; audio(); const d = LV[cur]; save.last = cur; store();
  if (!songs[d.id] && ac) { setView('load'); $('loadBar').style.width = '4%'; const rest = () => new Promise(r => setTimeout(r, 0)); await rest(); await new Promise(requestAnimationFrame);
    const s = await M.render(lev(cur), p => { $('loadBar').style.width = p * 100 + '%'; }, rest); const b = ac.createBuffer(2, s.ch[0].length, s.sr); b.copyToChannel(s.ch[0], 0); b.copyToChannel(s.ch[1], 1); songs[d.id] = b; }
  newRun(o); setView('play');
}
function attract() { stopSong(); const L = lev(cur); G = { L, st: E.newState(L), beat: 0, k: 0, q: [], held: new Set(), attract: true, demo: true, snap: true, wait: 0 }; const s = L.secs[1]; advance(s.t0 + 2, true); G.beat = G.st.t; G.snap = true; R.reset(); }
function home() { attract(); setView('menu'); cards(); }

/* ---------- 달리기 ---------- */
function advance(to, quiet) {
  const { st, L } = G; let guard = 0;
  while (st.t + E.DT <= to && !st.dead && !st.won && guard++ < 60000) {
    if (G.demo) while (G.k < L.inputs.length && L.inputs[G.k].t <= st.t + 1e-9) { const q = L.inputs[G.k++]; q.d ? E.press(st) : E.release(st); if (!quiet && !G.attract) judge(q.t, q.d); }
    else while (G.q.length && G.q[0].b <= st.t + E.DT / 2) { const q = G.q.shift(); q.d ? E.press(st) : E.release(st); judge(q.b, q.d); }
    E.step(L, st);
    if (st.ev.length) { if (!quiet) for (const e of st.ev) event(e); st.ev.length = 0; }
  }
}
function event(e) {
  R.fx(e, G.st); if (G.attract) return;
  if (e === 'die') died(); if (e === 'win') won();
}
function judge(b, down) {
  const L = G.L, ms = spb() * 1000; let best = null, bd = 170;
  for (const n of L.notes) { const d = (b - n.t) * ms; if (d < -170) break; if (d > 170 || !n.judge || G.jd.has(n) || (n.k === 'release') === !!down) continue; if (Math.abs(d) < Math.abs(bd)) { bd = d; best = n; } }
  if (!best) return; G.jd.add(best); if (!G.demo) G.err.push(bd);
  const a = Math.abs(bd), w = L.def.win, great = a <= Math.max(20, w * .42), good = a <= w; G.seen++; G.score += great ? 1 : good ? .7 : .3; G.combo = good ? G.combo + 1 : 0; G.max = Math.max(G.max, G.combo);
  R.fx('judge', G.st, { text: great ? '완벽!' : good ? '좋아' : bd < 0 ? '빠름' : '늦음', great, combo: G.combo });
}
const pct = () => Math.min(100, Math.floor(G.st.t / G.L.end * 100));
function died() {
  stopSong(true); play('die', 0, .9); G.deadAt = performance.now(); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
  if (G.demo) return; const id = LV[cur].id, k = G.practice ? 'prac' : 'best', p = pct(); if (p > (save[k][id] || 0)) { save[k][id] = p; if (!G.practice && p > 5) { G.newBest = true; $('tag').textContent = `최고 기록 ${p}%`; } } store();
}
function again() { let from = null; if (G.practice) { from = markAt(); if (!from) for (const c of G.L.cps) if (c.t <= G.st.t) from = c; } newRun({ practice: G.practice, demo: G.demo, from }); }
// 직접 만든 체크포인트가 있으면 그곳에서, 없으면 자동 체크포인트에서 다시 시작한다
const markAt = () => marks.filter(c => c.t <= G.st.t + 1e-9).pop() || null;
function addMark() {
  if (view !== 'play' || !G.practice || G.st.dead || G.wonAt || G.wait || G.st.t <= 0 || marks.some(c => Math.abs(c.t - G.st.t) < .05)) return;
  marks.push(Object.assign({}, G.st, { ev: [], held: false, press: false })); marks.sort((a, b) => a.t - b.t); play('ui'); R.fx('mark', G.st, { text: '체크포인트' });
}
function delMark() {
  if (view !== 'play' || !G.practice || G.wonAt || !marks.length) return; const c = markAt() || marks[marks.length - 1];
  marks.splice(marks.indexOf(c), 1); play('tick', 0, .6); R.fx('mark', G.st, { text: '지움' });
}
function won() {
  play('win', 0, .8); G.wonAt = performance.now(); if (G.demo) return; const id = LV[cur].id; save[G.practice ? 'prac' : 'best'][id] = 100; store();
}
function result() {
  if (G.demo) return home(); const n = G.L.notes.filter(q => q.judge).length, acc = G.score / Math.max(1, G.practice ? G.seen : n) * 100, id = LV[cur].id, avg = G.err.reduce((a, b) => a + b, 0) / (G.err.length || 1);
  const rank = acc >= 96 ? 'S' : acc >= 88 ? 'A' : acc >= 78 ? 'B' : 'C'; if (!G.practice) { save.acc[id] = Math.max(save.acc[id] || 0, Math.round(acc * 10) / 10); store(); }
  $('rTitle').textContent = G.practice ? '연습 완주!' : '완주!'; $('rank').textContent = rank;
  $('rStats').innerHTML = [['정확도', acc.toFixed(1) + '%'], ['최대 콤보', G.max], ['도전', (save.tries[id] || 1) + '번']].map(q => `<div><dt>${q[0]}</dt><dd>${q[1]}</dd></div>`).join('');
  const bins = Array(21).fill(0); G.err.forEach(q => bins[Math.max(0, Math.min(20, Math.round(q / 10) + 10))]++); const mx = Math.max(1, ...bins); $('spread').innerHTML = G.err.length ? bins.map((b, i) => `<i class="${i > 7 && i < 13 ? 'mid' : ''}" style="height:${b / mx * 100}%"></i>`).join('') : '';
  const off = Math.round(avg / 5) * 5, sy = Math.abs(off) >= 15; $('rTip').textContent = `평균 ${Math.abs(avg).toFixed(0)}ms ${avg < 0 ? '빠르게' : '늦게'} 눌렀어요. ${sy ? '한쪽으로 쏠려 있으니 싱크를 맞추면 더 쉬워져요.' : '박자에 잘 맞아요.'}`; $('bSync').hidden = !sy; $('bSync').style.display = sy ? '' : 'none'; $('bSync').textContent = `소리 싱크 ${off > 0 ? '+' : ''}${off}ms 적용`; $('bSync').onclick = () => { save.off = Math.max(-150, Math.min(350, save.off + off)); store(); $('bSync').style.display = 'none'; $('rTip').textContent = `적용했어요. 지금 소리 싱크는 ${save.off}ms입니다.`; };
  $('bNext').textContent = G.practice ? '이제 진짜로 도전' : cur < LV.length - 1 ? `다음 곡: ${LV[cur + 1].name}` : '처음 곡부터 다시'; const p = G.practice; $('bNext').onclick = () => { if (!p) cur = (cur + 1) % LV.length; start({}); }; $('bAgain').onclick = () => start({ practice: p });
  setView('result');
}
function pause() { if (view !== 'play' || G.wonAt) return; if (G.st.dead) again(); G.pausedBeat = G.beat; stopSong(); releaseAll(); $('pInfo').textContent = `${LV[cur].name}, ${pct()}% 지점`; $('bMode').textContent = G.practice ? '실전으로 바꾸기' : '연습으로 바꾸기'; setView('pause'); }
function resume() { audio(); G.beat = G.st.t; begin(.9); setView('play'); }

/* ---------- 입력 ---------- */
const stamp = e => { const n = performance.now(), t = e.timeStamp; return t > 0 && t <= n + 5 && n - t < 150 ? t : n; };
function down(id, e) { if (view !== 'play' || !G || G.held.has(id)) return; G.held.add(id); if (G.demo || G.st.dead || G.wonAt) return; input(beatAt(stamp(e)), 1); }
// 다음 프레임을 기다리지 않고 누른 즉시 물리에 반영한다
function input(b, d) { const run = G.beat > G.b0 && !G.wait; if (run) advance(b); G.q.push({ b, d }); if (run) advance(Math.max(b, G.st.t) + E.DT * 2.01); }
function up(id, e) { if (!G || !G.held.delete(id) || G.held.size || G.demo) return; if (G.st.dead || G.wonAt) return; input(beatAt(stamp(e)), 0); }
function releaseAll() { if (G && G.held.size) { G.held.clear(); G.q.length = 0; E.release(G.st); } }
const KEYS = new Set(['Space', 'ArrowUp', 'KeyW', 'KeyK', 'KeyL', 'Enter']);
$('cv').addEventListener('pointerdown', e => { e.preventDefault(); if (e.button) return; if (view === 'play') down('p' + e.pointerId, e); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => up('p' + e.pointerId, e));
addEventListener('contextmenu', e => { if (view === 'play') e.preventDefault(); });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (view === 'play') { if (KEYS.has(e.code)) { e.preventDefault(); if (!e.repeat) down(e.code, e); } else if (e.code === 'Escape' || e.code === 'KeyP') pause(); else if (e.code === 'KeyZ') { if (!e.repeat) addMark(); } else if (e.code === 'KeyX') { if (!e.repeat) delMark(); } else if (e.code === 'KeyR' && !G.demo) { stopSong(); newRun({ practice: G.practice }); } }
  else if (view === 'pause') { if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); resume(); } }
  else if (view === 'settings') { if (e.code === 'Escape') closeSet(); else if (e.code === 'Space' && tap && !e.repeat) { e.preventDefault(); tapHit(e); } }
  else if (view === 'menu') { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { e.preventDefault(); choose((cur + (e.code === 'ArrowRight' ? 1 : LV.length - 1)) % LV.length); } else if ((e.code === 'Space' || e.code === 'Enter') && (document.activeElement === document.body || document.activeElement.classList.contains('card')) && !e.repeat) { e.preventDefault(); start({}); } }
});
addEventListener('keyup', e => up(e.code, e));
addEventListener('blur', () => pause()); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ---------- 매 프레임 ---------- */
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(.05, Math.max(.001, raw)); last = now; if (!G) return;
  if (view === 'menu' || view === 'settings') { G.beat += dt / spb(); if (G.st.won || G.st.dead) attract(); advance(G.beat); }
  else if (view === 'play') {
    syncClock(now);
    if (raw > .6 && !G.st.dead) return pause();
    if (G.st.dead) { if (now - G.deadAt > (G.practice ? 250 : G.newBest ? 1150 : 750)) again(); }
    else if (G.wonAt) { G.beat += dt / spb(); if (now - G.wonAt > 1700) return result(); }
    else { const b = beatAt(now); G.wait = b < G.b0 && G.b0 > 0 ? Math.min(1, (G.b0 - b) * spb()) : 0; G.beat = Math.max(G.b0 > 0 ? G.b0 : -1, b); advance(G.beat); }
    const p = G.wonAt ? 100 : Math.max(0, G.st.t / G.L.end * 100); $('fill').style.width = p + '%'; $('pct').textContent = Math.floor(p) + '%';
  } else if (view !== 'pause' && view !== 'result') return;
  if (view === 'pause') return;
  if (an && src) { an.getByteFrequencyData(spec); G.spec = spec; } else G.spec = null;
  const late = R.draw(G, dt) === false;
  if (late || (raw > .024 && raw < .3)) { if (++slow > 24) { slow = 0; if (!R.slower() && !R.lite) R.lite = true; } } else slow = Math.max(0, slow - .5);
}

/* ---------- 메뉴와 설정 ---------- */
function cards() {
  $('cards').innerHTML = LV.map((d, i) => { const p = d.secs[0].pal, q = d.secs[Math.min(4, d.secs.length - 1)].pal, b = save.best[d.id] || 0; return `<button class="card" role="option" data-i="${i}" aria-selected="${i === cur}" style="--a:${p[0]};--b:${q[0]}"><b>${d.name}</b><span>${[1, 2, 3, 4, 5].map(s => `<i class="${s <= d.stars ? 'on' : ''}"></i>`).join('')}<em>${d.diff}</em></span><u aria-label="최고 ${b}%"><s style="width:${b}%"></s></u></button>`; }).join('');
  const d = LV[cur], b = save.best[d.id] || 0, t = save.tries[d.id] || 0; $('lvName').textContent = d.name;
  $('lvInfo').textContent = [`${d.bpm} BPM`, `허용 오차 ±${d.win}ms`, `${Math.round(lev(cur).end * 60 / d.bpm)}초`, b === 100 ? `완주, 정확도 ${save.acc[d.id] || 0}%` : t ? `최고 ${b}%, 도전 ${t}번` : '첫 도전'].join(' · ');
}
function choose(i) { cur = i; cards(); attract(); const el = $('cards').children[i], r = $('cards'); r.scrollTo({ left: el.offsetLeft - r.offsetLeft - r.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' }); }
$('cards').addEventListener('click', e => { const b = e.target.closest('.card'); if (!b) return; const i = +b.dataset.i; if (i !== cur) { choose(i); $('cards').children[i].focus({ preventScroll: true }); } });
$('bPlay').onclick = () => start({}); $('bPractice').onclick = () => start({ practice: true }); $('bDemo').onclick = () => start({ demo: true });
for (const [id, f] of [['bMark', addMark], ['bUnmark', delMark]]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); f(); });
$('bPause').onclick = pause; $('bResume').onclick = resume; $('bRetry').onclick = () => { start({ practice: G.practice, demo: G.demo }); }; $('bMode').onclick = () => start({ practice: !G.practice }); $('bQuit').onclick = $('bHome').onclick = home;
let tap = null;
function apply() { R.calm = save.calm; R.lite = save.lite; setVol(); $('vol').value = save.vol; $('volO').textContent = save.vol + '%'; $('off').value = save.off; $('offO').textContent = (save.off > 0 ? '+' : '') + save.off + 'ms'; $('sGuide').checked = save.guide; $('sCalm').checked = save.calm; $('sLite').checked = save.lite; }
$('bSet').onclick = () => { audio(); apply(); setView('settings'); };
$('vol').oninput = e => { save.vol = +e.target.value; apply(); store(); }; $('vol').onchange = () => play('ui'); $('off').oninput = e => { save.off = +e.target.value; apply(); store(); };
for (const [id, k] of [['sGuide', 'guide'], ['sCalm', 'calm'], ['sLite', 'lite']]) $(id).onchange = e => { save[k] = e.target.checked; apply(); store(); };
function endTap() { if (tap) { tap.s.forEach(s => { try { s.stop(); } catch (e) {} }); tap = null; } $('bTap').textContent = '소리에 맞춰 여기를 누르기'; }
function closeSet() { endTap(); setView('menu'); }
$('bClose').onclick = closeSet;
function tapHit(e) {
  const hw = hwNow(), t = stamp(e) / 1000 - (performance.now() / 1000 - ac.currentTime), d = t - tap.t0 - hw, n = Math.round((d - .1) / .5); if (n < 2) return; tap.d.push((d - n * .5) * 1000);
  $('bTap').textContent = `${tap.d.length} / 12`; if (tap.d.length < 12) return;
  const s = tap.d.slice(2).sort((a, b) => a - b), m = (s[4] + s[5]) / 2, sp = s[8] - s[1]; endTap();
  if (sp > 120) { $('tapO').textContent = '누른 간격이 들쭉날쭉해서 재지 못했어요. 소리에 익숙해진 뒤 한 번 더 해보세요.'; return; }
  save.off = Math.max(-150, Math.min(350, Math.round(m / 5) * 5)); store(); apply(); $('tapO').textContent = `소리 싱크를 ${save.off}ms로 맞췄어요.`;
}
$('bTap').addEventListener('pointerdown', e => { e.preventDefault(); audio(); if (!ac) return; if (tap) return tapHit(e); tap = { t0: ac.currentTime + .3, d: [], s: [] }; for (let i = 0; i < 40; i++) tap.s.push(play(i % 4 ? 'tick' : 'tock', tap.t0 + i * .5)); $('bTap').textContent = '소리에 맞춰 누르세요'; tap.s[39].onended = () => { if (tap) endTap(); }; });
$('bTap').addEventListener('click', e => { if (e.detail === 0 && !tap) $('bTap').dispatchEvent(new PointerEvent('pointerdown')); });

addEventListener('resize', () => R.resize());
R.onsize = () => { const t = $('pick').offsetTop; if (t > 60) R.menuH = t; };
R.init($('cv')); apply(); home(); R.onsize(); if (document.fonts) document.fonts.ready.then(R.onsize); requestAnimationFrame(frame);
window.__game = { get G() { return G; }, get view() { return view; }, start, save, R, beatAt, lev }; // 점검용
}
