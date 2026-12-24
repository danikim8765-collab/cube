// 화면 전환, 키 입력, 계기판, 결과표
const $ = id => document.getElementById(id);
const KEYS = [
  { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], ers: ['Space'], drs: ['KeyE'], pit: ['KeyQ'] },
  { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], ers: ['Enter', 'NumpadEnter'], drs: ['Slash', 'NumpadDivide'], pit: ['Period', 'NumpadDecimal'] },
];
const CAP = [{ up: 'W', down: 'S', left: 'A', right: 'D', ers: 'Space', drs: 'E', pit: 'Q' }, { up: '↑', down: '↓', left: '←', right: '→', ers: 'Enter', drs: '/', pit: '.' }];
const TIRE_NOTE = { S: '가장 빠르지만 금방 닳아요.', M: '속도와 수명이 중간이에요.', H: '느리지만 가장 오래 버텨요.' };
const sec = (t, d = 3) => { if (t == null) return '-'; const m = Math.floor(t / 60), s = (t - m * 60).toFixed(d); return m ? `${m}:${s.padStart(d + 3, '0')}` : s; };

const cfg = { team: ['jebi', 'dongbaek'], tyre: ['M', 'M'], track: 0, len: 4, sound: true };
try { const o = JSON.parse(localStorage.getItem('matsu-gp') || '{}'); if (o.team && o.team[0] !== o.team[1] && o.team.every(t => TEAMS.some(q => q.id === t))) cfg.team = o.team; if (o.tyre && o.tyre.every(t => COMPOUNDS[t])) cfg.tyre = o.tyre; if (TRACK_DEFS[o.track]) cfg.track = o.track; if ([3, 4, 5].includes(o.len)) cfg.len = o.len; if (o.sound === false) cfg.sound = false; } catch (e) { }
const save = () => { try { localStorage.setItem('matsu-gp', JSON.stringify(cfg)); } catch (e) { } };
const tracks = TRACK_DEFS.map(buildTrack), sound = new Sound(); sound.on = cfg.sound;
const view = new View($('live')), map = new MiniMap($('map'));
const G = { screen: 'menu', race: null, paused: false, wins: [0, 0], n: Math.random() < .5 ? 0 : 1, acc: 0, over: 0, cams: [null, null], flow: [] };
const teams = () => cfg.team.map(teamById);

// ---------- 입력 ----------
const down = new Set(), tap = new Set();
const read = () => KEYS.map(K => { const o = {}; for (const k in K) o[k] = K[k].some(c => down.has(c) || tap.has(c)); o.go = o.up; return o; });
const GAMEKEYS = new Set(KEYS.flatMap(K => Object.values(K).flat()));
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const c = e.code, typed = e.target.closest?.('button') && e.target.matches(':focus-visible');
  if (G.screen === 'race' || G.screen === 'result' || !typed) if (GAMEKEYS.has(c) || c === 'Tab' && G.screen === 'race' && !G.paused) e.preventDefault();
  if (e.repeat) return;
  sound.start();
  if (c === 'KeyM') return setSound(!cfg.sound);
  if (!$('rules').hidden) { if (['Escape', 'Enter', 'Space'].includes(c)) { e.preventDefault(); $('rules').hidden = true; } return; }
  if (G.screen === 'menu') return menuKey(c, typed);
  if (G.screen === 'result') { if (typed || performance.now() - G.shown < 1300) return; if (c === 'Enter' || c === 'NumpadEnter') startRace(); if (c === 'Escape') toMenu(); return; }
  if (c === 'Escape' || c === 'KeyP') return setPause(!G.paused);
  if (!G.paused) { down.add(c); tap.add(c); }
});
addEventListener('keyup', e => down.delete(e.code));
const lost = () => { down.clear(); if (G.screen === 'race' && !G.paused && !G.race.over) setPause(true); };
addEventListener('blur', lost); document.addEventListener('visibilitychange', () => document.hidden && lost());
addEventListener('pointerup', e => { const b = e.target.closest?.('button'); if (b) b.blur(); });
addEventListener('pointerdown', () => sound.start());

function setSound(v) { cfg.sound = sound.toggle(v); save(); for (const b of [$('mute'), $('mute2')]) b.textContent = cfg.sound ? '소리 끄기 M' : '소리 켜기 M'; }
function setPause(v) { if (G.race?.over) return; G.paused = v; $('pause').hidden = !v; if (v) { down.clear(); tap.clear(); } G.last = 0; }

// ---------- 메뉴 ----------
const slide = [0, 0], wob = [0, 0];
function nextTeam(p, d) { let i = TEAMS.findIndex(t => t.id === cfg.team[p]); do i = (i + d + TEAMS.length) % TEAMS.length; while (TEAMS[i].id === cfg.team[1 - p]); cfg.team[p] = TEAMS[i].id; slide[p] = 1; save(); drawMenu(); }
function nextTyre(p, d) { cfg.tyre[p] = COMP_KEYS[(COMP_KEYS.indexOf(cfg.tyre[p]) + d + 3) % 3]; wob[p] = 1; save(); drawMenu(); }
function menuKey(c, typed) {
  KEYS.forEach((K, p) => { if (K.left.includes(c)) nextTeam(p, -1); if (K.right.includes(c)) nextTeam(p, 1); if (K.up.includes(c)) nextTyre(p, -1); if (K.down.includes(c)) nextTyre(p, 1); });
  const n = { Digit1: 0, Digit2: 1, Digit3: 2 }[c]; if (n !== undefined) { cfg.track = n; save(); drawMenu(); }
  if (!typed && (c === 'Enter' || c === 'NumpadEnter')) startRace();
}
function mini(tr) { let d = ''; for (let i = 0; i < tr.N; i += 4) d += (i ? 'L' : 'M') + tr.X[i].toFixed(0) + ' ' + tr.Y[i].toFixed(0); const s = tr.at(0); return `<svg viewBox="60 60 2640 1720" aria-hidden="true"><path d="${d}Z" fill="none" stroke="currentColor" stroke-width="120" stroke-linejoin="round"/><path d="M${s.x} ${s.y - 110}V${s.y + 110}" stroke="#e2374a" stroke-width="56"/></svg>`; }
function drawMenu() {
  document.querySelectorAll('.side').forEach((el, p) => {
    const t = teamById(cfg.team[p]), K = CAP[p];
    if (!el.firstChild) {
      el.innerHTML = `<div class="gridcar"></div>
      <div class="who"><button class="arrow" data-a="-1" aria-label="${p + 1}P 이전 팀">${K.left}</button><div></div><button class="arrow" data-a="1" aria-label="${p + 1}P 다음 팀">${K.right}</button></div>
      <div class="start"><div class="chips">${COMP_KEYS.map(k => `<button class="chip" data-t="${k}" style="--t:${COMPOUNDS[k].color}">${COMPOUNDS[k].name}</button>`).join('')}</div><p></p></div>
      <div class="keys"><p><kbd>${K.up}</kbd> 누르면 가속, 떼면 브레이크</p><span><kbd>${K.ers}</kbd>ERS</span><span><kbd>${K.drs}</kbd>DRS</span><span><kbd>${K.pit}</kbd>피트</span></div>`;
      el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a) nextTeam(p, +b.dataset.a); if (b.dataset.t) { cfg.tyre[p] = b.dataset.t; wob[p] = 1; save(); drawMenu(); } });
    }
    const w = el.querySelector('.who>div'); w.style.cssText = `--c:${t.c};--k:${t.ink}`; w.innerHTML = `<b>${p + 1}P</b>${logoSVG(t, 30, t.ink)}${t.name}`;
    el.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === cfg.tyre[p]));
    el.querySelector('.start p').innerHTML = `<b>출발 타이어</b> <kbd>${K.up}</kbd> <kbd>${K.down}</kbd> ${TIRE_NOTE[cfg.tyre[p]]}`;
  });
  $('trks').innerHTML = tracks.map((t, i) => `<button data-i="${i}" aria-pressed="${i === cfg.track}">${mini(t)}<strong>${t.name}</strong><span>${t.kind} <kbd>${i + 1}</kbd></span></button>`).join('');
  const d = TRACK_DEFS[cfg.track]; $('tnote').textContent = d.note;
  $('len').innerHTML = '<span>경기 길이</span>' + [3, 4, 5].map(n => `<button data-n="${n}" aria-pressed="${n === cfg.len}">약 ${n}분, ${d.laps[n]}바퀴</button>`).join('');
}
$('trks').onclick = e => { const b = e.target.closest('button'); if (b) { cfg.track = +b.dataset.i; save(); drawMenu(); } };
$('len').onclick = e => { const b = e.target.closest('button'); if (b) { cfg.len = +b.dataset.n; save(); drawMenu(); } };
$('go').onclick = () => startRace(); $('rulesb').onclick = () => $('rules').hidden = false; $('rulesx').onclick = () => $('rules').hidden = true;
$('mute').onclick = $('mute2').onclick = () => setSound(!cfg.sound); $('pauseb').onclick = () => setPause(true);
$('resume').onclick = () => setPause(false); $('restart').onclick = () => { setPause(false); startRace(); }; $('tomenu').onclick = () => { setPause(false); toMenu(); };

// 메뉴 배경: 출발 그리드에 선 두 대를 크게 그린다
function drawGrid(dt, now) {
  const c = $('gridc'), g = c.getContext('2d'), r = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
  if (c.width !== Math.round(W * r) || c.height !== Math.round(H * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); G.tarmac = null; }
  if (!G.tarmac) { const t = G.tarmac = document.createElement('canvas'); t.width = t.height = 256; const q = t.getContext('2d'); q.fillStyle = '#5c5e6a'; q.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { q.fillStyle = i % 2 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.085)'; q.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } }
  g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = g.createPattern(G.tarmac, 'repeat'); g.fillRect(0, 0, W, H);
  document.querySelectorAll('.gridcar').forEach((el, p) => {
    const b = el.getBoundingClientRect(), k = Math.min(b.height / 55, b.width / 27), cx = b.left + b.width / 2, cy = b.top + b.height / 2 + k * 1.5, t = teamById(cfg.team[p]);
    if (b.bottom < 0 || b.top > H) return;
    slide[p] = Math.max(0, slide[p] - dt * 2.4); wob[p] = Math.max(0, wob[p] - dt * 2.5);
    g.save(); g.beginPath(); g.rect(b.left - 20, 0, b.width + 40, b.bottom + 6); g.clip();
    g.strokeStyle = '#fff'; g.lineWidth = k * .9; g.beginPath(); g.moveTo(cx - k * 12.5, cy - k * 14); g.lineTo(cx - k * 12.5, cy - k * 26); g.lineTo(cx + k * 12.5, cy - k * 26); g.lineTo(cx + k * 12.5, cy - k * 14); g.stroke();
    const s = slide[p], y = cy + s * s * k * 62;
    g.translate(cx, y); g.rotate(-Math.PI / 2);
    g.save(); g.translate(-k * 1.6, k * 1.5); g.scale(k, k); g.fillStyle = 'rgba(10,8,30,.34)'; g.beginPath(); g.roundRect(-23, -9.8, 45, 19.6, 3); g.fill(); g.restore();
    g.scale(k, k); drawCar(g, { team: t, comp: cfg.tyre[p], steer: Math.sin(now * .8 + p) * .25 + Math.sin(wob[p] * 9) * wob[p], num: p + 1, big: true }); g.restore();
  });
}

// ---------- 레이스 ----------
function startRace() {
  if (matchMedia('(max-width:900px)').matches && !matchMedia('(pointer:fine)').matches) return;
  sound.start(); const tr = tracks[cfg.track], T = teams();
  G.race = new Race(tr, { laps: tr.def.laps[cfg.len], start: cfg.tyre, flip: G.n++ % 2 === 1 });
  G.screen = 'race'; G.paused = false; G.acc = 0; G.last = 0; G.over = 0; G.flow = [[0, 0]]; G.leadAt = -9; G.pits = []; down.clear(); tap.clear(); document.activeElement?.blur?.();
  $('menu').hidden = $('gridc').hidden = $('result').hidden = $('pause').hidden = true; $('stage').hidden = false;
  resize(); view.setRace(tr, T); map.set(tr, T, Math.min(3, Math.max(1, view.k * view.r)));
  $('tname').textContent = tr.name; $('fast').hidden = true; $('flash').className = '';
  buildHud(T);
  [0, 1].forEach(i => {
    const cv = document.querySelector(`.hud.p${i} canvas`);
    const old = G.cams[i]; if (old && old.ok) { cv.replaceWith(old.canvas); } else G.cams[i] = new PitCam(cv);
    const P = G.cams[i]; P.setTeam(T[i], i + 1, tr.id); sizeCam(i);
    // 셰이더를 미리 만들어 피트인 순간에 끊기지 않게 한다
    P.render({ stage: 'in', u: 100, t: 0, sel: 'M', from: 'S', wheel: 0, kind: 0 }, 480, .016, 0);
  });
  $('lights').className = ''; $('lmsg').innerHTML = `불이 모두 꺼지면 <kbd>W</kbd> <kbd>↑</kbd> 누르기. 코너 앞에서는 떼야 해요`;
}
function toMenu() { G.screen = 'menu'; G.race = null; $('stage').hidden = $('result').hidden = $('pause').hidden = true; $('menu').hidden = $('gridc').hidden = false; sound.update(null, false, 0); drawMenu(); }

let H = [];
function buildHud(T) {
  H = T.map((t, i) => {
    const el = document.querySelector(`.hud.p${i}`), K = CAP[i]; el.style.cssText = `--c:${t.c};--k:${t.ink}`;
    el.innerHTML = `<div class="toast"></div>
    <div class="dash"><header><b class="ps"></b>${logoSVG(t, 24, t.ink)}<span>${t.name}</span><em>${i + 1}P</em></header>
    <div class="body"><div class="tyre"><svg viewBox="0 0 134 134"><circle cx="67" cy="67" r="63" fill="#1b1b21"/><circle cx="67" cy="67" r="52" fill="none" stroke="#3d3b4a" stroke-width="11"/><circle class="arc" cx="67" cy="67" r="52" fill="none" stroke-width="11" stroke-dasharray="326.7" transform="rotate(-90 67 67)"/><text class="life num" x="67" y="70"></text><text class="cmp" x="67" y="95"></text></svg></div>
    <div class="mid2"><div class="spd num"></div><div class="stints"></div></div>
    <div class="acts"><div class="ers"><div class="lab"><kbd>${K.ers}</kbd>ERS <span class="state"></span><span class="num"></span></div><div class="cells">${'<i></i>'.repeat(12)}</div></div>
    <div class="two"><div class="act drs"><div class="lab"><kbd>${K.drs}</kbd>DRS</div><span class="state"></span></div><div class="act bx"><div class="lab"><kbd>${K.pit}</kbd>피트</div><span class="state"></span></div></div></div></div></div>
    <div class="pit" hidden><canvas></canvas><div class="cap"></div><div class="time num"></div><div class="pick"><kbd>${K.left}</kbd>${COMP_KEYS.map(k => `<span data-t="${k}" style="--t:${COMPOUNDS[k].color}">${COMPOUNDS[k].name}</span>`).join('')}<kbd>${K.right}</kbd></div><div class="bar"><p>흰 막대가 초록 칸에 올 때 <kbd>${K.up}</kbd></p><div class="trk"><div class="z1"></div><div class="z2"></div><div class="mk"></div></div></div></div>`;
    const q = s => el.querySelector(s);
    return { el, ps: q('.ps'), arc: q('.arc'), life: q('.life'), cmp: q('.cmp'), stints: q('.stints'), ers: q('.ers'), ersN: q('.ers .lab .num'), ersS: q('.ers .state'), cells: [...el.querySelectorAll('.cells i')], drs: q('.drs'), drsS: q('.drs .state'), bx: q('.bx'), bxS: q('.bx .state'), msg: q('.toast'), spd: q('.spd'), pit: q('.pit'), cap: q('.cap'), time: q('.time'), pick: q('.pick'), picks: [...el.querySelectorAll('.pick span')], bar: q('.bar'), z1: q('.z1'), z2: q('.z2'), mk: q('.mk'), say: null, c: {} };
  });
}
// 바뀐 값만 화면에 쓴다
const put = (h, k, v, f) => { if (h.c[k] !== v) { h.c[k] = v; f(v); } };
function say(i, text, cls = '', hold = 2.6) { H[i].say = { text, cls, t: hold }; }
let flashT = 0, shoutT = 0;
function flash(team, html, hold = 1.8) { const f = $('flash'); f.style.cssText = `--c:${team ? team.c : '#241f52'};--k:${team ? team.ink : '#fff'}`; f.innerHTML = html; f.className = 'on'; flashT = hold; }
function shout(t, hold = .9) { $('shout').textContent = t; $('shout').className = 'on'; shoutT = hold; }

function onEvent(e) {
  sound.event(e); const r = G.race, T = teams(), i = e.car, c = r.cars[i], o = i >= 0 ? 1 - i : 0;
  switch (e.type) {
    case 'light': document.querySelectorAll('#lights .rig div').forEach((d, k) => d.className = k < e.n ? 'lit' : ''); break;
    case 'go': document.querySelectorAll('#lights .rig div').forEach(d => d.className = ''); $('lights').className = 'off'; shout('출발!'); break;
    case 'jump': say(i, '부정 출발이에요. 3초 벌칙', 'warn', 4); break;
    case 'react': say(i, `반응 ${e.t.toFixed(2)}초${e.t < .22 ? ', 완벽한 출발!' : e.t < .34 ? ', 좋은 출발' : ''}`, e.t < .34 ? 'good' : '', 2.4); break;
    case 'ersOut': say(i, 'ERS를 다 썼어요'); break;
    case 'empty': say(i, 'ERS가 비었어요. 가속을 떼면 차요'); break;
    case 'noDrs': say(i, '앞차와 1초 안이어야 DRS가 켜져요', '', 1.8); break;
    case 'noPit': say(i, '마지막 바퀴에는 피트에 못 들어가요'); break;
    case 'drsReady': say(i, `DRS를 쓸 수 있어요. ${CAP[i].drs} 키!`, 'good', 2.2); break;
    case 'worn': say(i, '타이어 한계! 코너에서 더 빨리 떼세요', 'warn', 4); break;
    case 'box': say(i, `피트 준비. ${CAP[i].pit} 키로 취소할 수 있어요`); say(o, '상대가 피트를 불렀어요', '', 2.4); break;
    case 'unbox': say(i, '피트를 취소했어요'); say(o, '상대가 피트를 취소했어요', '', 2.4); break;
    case 'pitIn': say(o, '상대가 피트에 들어갔어요. 지금 달려요!', 'good', 3); c.pit.snap = 1; G.pits.push([Math.max(0, c.prog) / r.track.L, i]); break;
    case 'pitGo': flash(T[i], `${i + 1}P 피트스톱 ${e.t.toFixed(1)}초`); break;
    case 'last': say(i, '마지막 바퀴예요!', 'good', 3); if (r.leader === i) flash(null, '마지막 바퀴'); break;
    case 'lap': { const left = r.laps - c.lap + 1; if (left <= 4 && left > 1 && new Set(c.used).size < 2 && !c.box && c.mode !== 'pit') say(i, '타이어를 안 바꿨어요. 이대로면 20초 벌칙', 'warn', 4); if (r.leader === i && c.lap > 1) G.flow.push([c.lap - 1, r.gap * (i ? -1 : 1)]); break; }
    case 'lead': if (!e.pit && r.cars[i].mode === 'race' && r.time - (G.leadAt ?? -9) > 5) G.leadAt = r.time, flash(T[i], `${logoSVG(T[i], 24, T[i].ink)} ${i + 1}P 선두로!`); break;
    case 'fastest': flash(T[i], `${i + 1}P 최고 랩 ${e.t.toFixed(2)}초`, 1.5); break;
    case 'derail': say(i, '탈선! 코너에서 너무 빨랐어요', 'warn', 2.2); say(o, '상대가 탈선했어요!', 'good', 2.2); view.cam[i] && (view.cam[i].shake = 1); break;
    case 'crash': view.sparks(e.x, e.y, 16); view.cam[i] && (view.cam[i].shake = 1); break;
    case 'back': say(i, `다시 출발! ${CAP[i].up} 키를 누르세요`, 'good', 1.4); break;
    case 'finish': if (r.cars[o].finish === null) { flash(T[i], `${i + 1}P 결승선 통과!`, 3); shout(`${i + 1}P 골인!`, 1.4); } say(i, c.pen ? `완주! 벌칙 ${c.pen}초가 더해져요` : '완주했어요!', c.pen ? 'warn' : 'good', 30); break;
    case 'over': G.over = 2.6; break;
  }
}

function hud(dt) {
  const r = G.race, T = teams(), L = r.leader;
  put(H[0], 'lap', `랩 ${Math.min(r.laps, Math.max(1, r.cars[L].lap))} / ${r.laps}`, v => $('lap').textContent = v);
  put(H[0], 'ord', L, () => [$('pos1'), $('pos2')].forEach((el, k) => { const i = k ? 1 - L : L, t = T[i]; el.style.cssText = `--c:${t.c};--k:${t.ink}`; el.innerHTML = `<b>${k + 1}</b>${logoSVG(t, 24, t.ink)}${t.name}<i>${i + 1}P</i>`; }));
  put(H[0], 'gap', r.phase === 'race' && r.time > 2 ? `+${r.gap.toFixed(r.gap < 10 ? 2 : 1)}초` : '', v => $('gap').textContent = v);
  put(H[0], 'hot', r.phase === 'race' && r.time > 2 && r.gap < 1, v => $('gap').className = v ? 'num hot' : 'num');
  if (r.fastest) put(H[0], 'fast', `최고 랩 ${r.fastest.car + 1}P ${r.fastest.t.toFixed(2)}`, v => { $('fast').hidden = false; $('fast').textContent = v; });
  if (flashT > 0 && (flashT -= dt) <= 0) $('flash').className = ''; if (shoutT > 0 && (shoutT -= dt) <= 0) $('shout').className = '';
  r.cars.forEach((c, i) => {
    const h = H[i], o = r.cars[1 - i], co = COMPOUNDS[c.tyre.comp], life = Math.max(0, Math.round((1 - c.tyre.wear) * 100));
    put(h, 'ps', L === i ? 1 : 2, v => h.ps.textContent = v);
    put(h, 'life', life, v => { h.life.textContent = v + '%'; h.arc.setAttribute('stroke-dashoffset', 326.7 * (1 - v / 100)); });
    put(h, 'cmp', c.tyre.comp + (life <= 30), () => { h.arc.setAttribute('stroke', co.color); h.cmp.textContent = co.name; h.cmp.setAttribute('fill', co.color); h.life.style.fill = life <= 30 ? '#ff8a80' : '#fff'; });
    put(h, 'st', c.used.join(), () => { h.stints.innerHTML = (new Set(c.used).size < 2 ? '교체 필수' : '교체 완료') + c.used.slice(-4).map(k => `<span class="dot" style="--t:${COMPOUNDS[k].color}">${k}</span>`).join(''); });
    const e = Math.round(c.ers * 100); put(h, 'ers', e, v => { h.ersN.textContent = v + '%'; h.cells.forEach((el, k) => el.style.setProperty('--f', Math.max(0, Math.min(1, v / 100 * 12 - k)).toFixed(2))); });
    put(h, 'ersOn', c.ersOn, v => { h.ers.className = v ? 'ers on' : 'ers'; h.ersS.textContent = v ? '방출 중' : ''; });
    put(h, 'drs', c.drs, v => { h.drs.className = 'act drs' + (v === 'open' ? ' on' : v === 'off' ? '' : ' ready'); h.drsS.textContent = { off: '1초 안에 붙기', ready: '지금 누르기!', armed: '곧 열려요', open: '열림' }[v]; });
    const need = c.mode === 'race' && c.tyre.wear > .58; put(h, 'bx', c.box ? 2 : need ? 1 : 0, v => { h.bx.className = 'act bx' + (v === 2 ? ' box' : v ? ' hint' : ''); h.bxS.textContent = v === 2 ? '들어가요' : v ? '교체할 때!' : '눌러서 예약'; });
    if (h.say && (h.say.t -= dt) <= 0) h.say = null;
    const s = h.say || (c.slip > .4 && c.mode === 'race' ? { text: '슬립스트림', cls: 'dim' } : { text: '', cls: '' });
    put(h, 'msg', s.text + s.cls, () => { h.msg.textContent = s.text; h.msg.className = 'toast ' + s.cls + (s.text ? ' on' : ''); });
    put(h, 'spd', Math.round(c.v * KMH / 2) * 2, v => h.spd.innerHTML = `${v}<small>km/h</small>`);
    put(h, 'dng', c.mode === 'off' ? 2 : c.slide > .08 ? 1 : 0, v => h.spd.className = 'spd num' + (v ? ' hot' : ''));

    // 피트 창
    let q = c.pit; if (q) h.q = q; const box = r.track.pit.box[i];
    if (!q && h.q && h.q.stage === 'out') { h.q.u += 300 * dt; }      // 레인을 벗어난 뒤에도 잠깐 비춘다
    const show = h.q && (h.q.stage !== 'out' || (h.q.u - box) < 118);
    if (!show) h.q = null; put(h, 'pit', !!show, v => h.pit.hidden = !v);
    if (show) {
      q = h.q; const stop = q.stage === 'stop';
      put(h, 'pk', q.stage === 'in', v => h.pick.hidden = !v); put(h, 'br', stop && !q.result, v => { h.bar.hidden = !v; if (v) { h.z1.style.cssText = `left:${(q.zone - .2) * 100}%;width:40%`; h.z2.style.cssText = `left:${(q.zone - .08) * 100}%;width:16%`; } });
      put(h, 'sel', q.sel + c.used.length + q.stage, () => { const u = new Set(c.used); h.picks.forEach(p => { p.className = (p.dataset.t === q.sel ? 'sel ' : '') + (u.size < 2 && !u.has(p.dataset.t) ? 'need' : ''); }); });
      if (stop && !q.result) h.mk.style.left = q.bar * 100 + '%';
      put(h, 'tm', q.stage === 'in' ? '' : (stop ? q.t : q.need).toFixed(1), v => { h.time.hidden = !v; h.time.textContent = v; });
      put(h, 'cap', q.stage + (q.result || ''), () => { h.cap.className = 'cap ' + (q.result || ''); h.cap.textContent = q.stage === 'in' ? '타이어를 고르세요' : !q.result ? '작업 중' : q.result === 'perfect' ? '완벽해요!' : q.result === 'good' ? '괜찮아요' : q.late ? '너무 늦었어요! ' + FUMBLES[q.kind] : FUMBLES[q.kind]; });
      G.cams[i].render(q, box, dt, G.now);
    }
  });
}

// ---------- 결과 ----------
function showResult() {
  const r = G.race, T = teams(), w = r.winner, W = T[w], [a, b] = r.cars; G.wins[w]++; G.screen = 'result'; G.shown = performance.now(); down.clear();
  const d = Math.abs(a.total - b.total), row = (n, f, best) => { const v = r.cars.map(f), k = best && v.every(x => x != null) ? (v[0] < v[1] ? 0 : v[1] < v[0] ? 1 : -1) : -1; return `<tr><th>${n}</th>${v.map((x, i) => `<td${k === i ? ' class="best"' : ''}>${best ? best(x) : x}</td>`).join('')}</tr>`; };
  const pen = c => c.penWhy.length ? c.penWhy.map(p => `${p[0]} +${p[1]}초`).join('<br>') : '없음';
  const plan = c => c.stints.map(s => { const n = (s.to ?? r.laps) - s.from; return `<i style="flex:${Math.max(.3, n).toFixed(2)};--t:${COMPOUNDS[s.comp].color}">${COMPOUNDS[s.comp].name} ${Math.max(1, Math.round(n))}랩</i>`; }).join('');
  $('result').innerHTML = `<div class="card"><div class="win" style="--c:${W.c};--k:${W.ink}">${logoSVG(W, 66, W.ink)}<div><h2>${w + 1}P ${W.name} 승리!</h2><p>${d < .1 ? '사진 판정! ' : ''}${d.toFixed(2)}초 차이, 선두가 ${r.leadChanges}번 바뀌었어요</p></div><div class="tally">오늘 전적<b>${G.wins[0]} : ${G.wins[1]}</b></div></div>
  <div class="res"><table><thead><tr><th></th>${T.map((t, i) => `<th><i class="sw" style="--c:${t.c}"></i>${i + 1}P</th>`).join('')}</tr></thead><tbody>
  ${row('기록 (벌칙 포함)', c => c.total, x => sec(x, 2))}${row('가장 빠른 랩', c => c.best, x => sec(x, 2))}${row('출발 반응', c => c.jumped ? null : c.react, x => x == null ? '부정 출발' : x.toFixed(2))}${row('탈선', c => c.falls, x => x + '번')}${row('피트 정차', c => c.stops.length ? c.stops.map(s => s.t.toFixed(1)).join(', ') + '초' : '안 들어감')}${row('벌칙', pen)}</tbody></table>
  <div><h3>타이어 전략</h3><div class="plan"><span>1P</span><div class="run">${plan(a)}</div><span>2P</span><div class="run">${plan(b)}</div></div></div>
  <div><h3>레이스 흐름</h3><canvas id="flow"></canvas></div>
  <div class="row"><button class="btn main" id="again">한 번 더 <kbd>Enter</kbd></button><button class="btn" id="back">메뉴로 <kbd>Esc</kbd></button></div></div></div>`;
  $('result').hidden = false; $('again').onclick = () => startRace(); $('back').onclick = toMenu; drawFlow();
}
// 위로 갈수록 1P가, 아래로 갈수록 2P가 앞선 정도
function drawFlow() {
  const c = $('flow'); if (!c) return; const r = G.race, T = teams(), q = Math.min(devicePixelRatio || 1, 2), W = c.clientWidth, HH = c.clientHeight, g = c.getContext('2d'); c.width = W * q; c.height = HH * q; g.scale(q, q);
  const [a, b] = r.cars, P = [...G.flow, [r.laps, b.finish - a.finish]], mx = Math.max(2, ...P.map(p => Math.abs(p[1]))), X = l => 40 + l / r.laps * (W - 58), Y = v => HH / 2 - 6 - v / mx * (HH / 2 - 20);
  for (const s of [1, -1]) { g.save(); g.beginPath(); g.rect(0, s > 0 ? 0 : Y(0), W, s > 0 ? Y(0) : HH); g.clip(); g.beginPath(); g.moveTo(X(0), Y(0)); P.forEach(p => g.lineTo(X(p[0]), Y(p[1]))); g.lineTo(X(r.laps), Y(0)); g.closePath(); g.fillStyle = T[s > 0 ? 0 : 1].c; g.fill(); g.restore(); }
  g.strokeStyle = '#1c1840'; g.lineWidth = 2; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); g.stroke(); g.lineWidth = 1; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(r.laps), Y(0)); g.stroke();
  g.font = '700 13px "Plex KR",sans-serif'; g.fillStyle = '#1c1840'; g.textBaseline = 'middle'; g.fillText('1P', 6, Y(0) - 22); g.fillText('2P', 6, Y(0) + 22);
  const at = l => { for (let i = 1; i < P.length; i++) if (P[i][0] >= l) { const [x0, y0] = P[i - 1], [x1, y1] = P[i]; return y0 + (y1 - y0) * (l - x0) / Math.max(.01, x1 - x0); } return 0; };
  g.textAlign = 'center'; for (const [l, i] of G.pits) { const x = X(l), y = Y(at(l)); g.beginPath(); g.arc(x, y, 9, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = T[i].c; g.stroke(); g.fillStyle = '#1c1840'; g.font = '700 11px "Plex KR",sans-serif'; g.fillText(i + 1, x, y + .5); }
  g.font = '500 13px "Plex KR",sans-serif'; g.fillStyle = '#5b5779'; g.textAlign = 'left'; g.fillText('출발', X(0), HH - 6); g.textAlign = 'right'; g.fillText(`동그라미는 피트스톱, 최대 ${mx.toFixed(1)}초 차`, X(r.laps), HH - 6);
}

// ---------- 고리 ----------
function sizeCam(i) { const P = G.cams[i]; if (P) P.size(700, 408, Math.min(1.7, Math.max(.8, view.k * (devicePixelRatio || 1)))); }
function resize() { view.resize(); $('stage').style.transform = `translate(${view.ox}px,${view.oy}px) scale(${view.k})`; if (G.race) { [0, 1].forEach(sizeCam); if (view.track) map.set(view.track, view.teams, Math.min(3, Math.max(1, view.k * view.r))); if (G.screen === 'result') drawFlow(); } }
addEventListener('resize', resize);

function frame(ms) {
  requestAnimationFrame(frame);
  const now = G.now = ms / 1000, dt = Math.min(.05, G.last ? now - G.last : .016); G.last = now;
  if (G.screen === 'menu') { drawGrid(dt, now); return; }
  const r = G.race; if (!r) return;
  if (G.paused) { sound.update(r, false, dt); return; }
  G.acc += dt; const inp = read();
  let ran = false; while (G.acc >= 1 / 120) { ran = true; G.acc -= 1 / 120; r.step(1 / 120, inp); view.fx(r, 1 / 120); }
  if (ran) tap.clear();
  for (const e of r.drain()) onEvent(e);
  view.draw(r, dt, now, G.acc); map.draw(r, now); hud(dt); sound.update(r, G.screen === 'race', dt);
  if (r.over && G.screen === 'race' && (G.over -= dt) <= 0) showResult();
}

setSound(cfg.sound);
drawMenu(); try { self.focus(); } catch (e) { }
Promise.all(['20px "Black Han Sans"', '500 16px "Plex KR"', '700 16px "Plex KR"'].map(f => document.fonts.load(f, '가A1'))).catch(() => { }).then(() => requestAnimationFrame(frame));
