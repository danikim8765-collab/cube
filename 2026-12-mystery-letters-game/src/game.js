'use strict';
{
/* ───────── 도우미 ───────── */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rand = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const D = (() => { const b = Uint8Array.from(atob(SEALED), c => c.charCodeAt(0)); for (let i = 0; i < b.length; i++) b[i] ^= (i * 31 + 87) & 255; return JSON.parse(new TextDecoder().decode(b)); })();
const N = D.people, TELL = ['ms', 'jh', 'eh', 'gs', 'ng'];
const TEXT = {};
for (const L of Object.values(D.letters)) for (const b of L.b) for (const x of b.l) for (const s of x === null ? [] : Array.isArray(x) ? x : [x]) TEXT[s.i] = s.t.trim().replace(/\*\*/g, '');
for (const d of Object.values(D.docs)) for (const s of d.l) TEXT[s.i] = s.name ? s.name + ' ' + s.t : s.t;
const root = document.documentElement.style;
root.setProperty('--table', `url(${ASSETS.table})`); root.setProperty('--fine', `url(${ASSETS.paper_fine})`); root.setProperty('--mid', `url(${ASSETS.paper_mid})`); root.setProperty('--rough', `url(${ASSETS.paper_rough})`);

/* ───────── 저장 ───────── */
const KEY = 'umbra-save-1';
const fresh = () => ({ v: 1, step: 'pro', open: [], mail: [], pairs: [], bonus: false, kept: [], struck: [], hints: {}, stage: 1, dial: [[0, 0, 0, 0], [0, 0, 0, 0]], cards: {}, fill: {}, L: 'req', R: 'note', tab: 'kept', a: null, b: null, to: null, end: 0, ph: 1 });
let S = fresh(), CFG = { snd: true, vol: 2, size: 1, plain: false };
let hasSave = false;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
const load = () => { const s = store.get(KEY) ?? window.claude?.hot?.data?.umbra; if (s && s.v === 1) { S = { ...fresh(), ...s }; hasSave = true; } CFG = { ...CFG, ...store.get(KEY + '-cfg') }; };
const save = () => { hasSave = true; store.set(KEY, S); };
const applyCfg = () => { const big = clamp(Math.min(innerWidth / 1480, innerHeight / 860), 1, 1.3); root.setProperty('--fs', ([.9, 1, 1.16][CFG.size] * big).toFixed(3)); root.setProperty('--big', big.toFixed(3)); document.body.classList.toggle('plain', CFG.plain); store.set(KEY + '-cfg', CFG); snd.level(); };

/* ───────── 소리 (모두 그 자리에서 만든다) ───────── */
const snd = (() => {
  let c, out, nb, wind;
  const lv = () => CFG.snd ? [.35, .65, 1][CFG.vol - 1] ?? .65 : 0;
  function boot() {
    if (c) { if (c.state !== 'running') c.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      c = new AC(); out = c.createGain(); out.gain.value = lv(); out.connect(c.destination);
      nb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // 바람
      wind = c.createGain(); wind.gain.value = 0; wind.connect(out);
      for (const [f, q, g, sp] of [[230, .9, .5, .071], [520, 3.2, .16, .113], [900, 7, .05, .19]]) {
        const n = c.createBufferSource(); n.buffer = nb; n.loop = true; n.playbackRate.value = .5 + Math.random() * .2;
        const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const a = c.createGain(); a.gain.value = g;
        const o = c.createOscillator(), og = c.createGain(), fg = c.createGain(); o.frequency.value = sp; og.gain.value = g * .7; fg.gain.value = f * .35; o.connect(og).connect(a.gain); o.connect(fg).connect(b.frequency); o.start();
        n.connect(b).connect(a).connect(wind); n.start();
      }
      wind.gain.linearRampToValueAtTime(.16, c.currentTime + 4);
    } catch { c = null; }
  }
  const burst = (t, len, f, q, g, type = 'bandpass', f2 = f) => {
    if (!c) return; const n = c.createBufferSource(); n.buffer = nb; const b = c.createBiquadFilter(), a = c.createGain(); b.type = type; b.Q.value = q;
    const T = c.currentTime + t; b.frequency.setValueAtTime(f, T); b.frequency.exponentialRampToValueAtTime(f2, T + len);
    a.gain.setValueAtTime(0, T); a.gain.linearRampToValueAtTime(g, T + len * .18); a.gain.exponentialRampToValueAtTime(.0004, T + len);
    n.connect(b).connect(a).connect(out); n.start(T, Math.random() * 3, len + .05);
  };
  const R = Math.random;
  return {
    boot, hush(h) { if (c) h ? c.suspend?.() : c.resume?.(); }, level() { if (out) out.gain.setTargetAtTime(lv(), c.currentTime, .1); },
    paper(g = 1) { for (let i = 0; i < 5; i++) burst(i * .055 + R() * .03, .1 + R() * .12, 2200 + R() * 2600, .8, .10 * g * (.5 + R() * .5)); },
    unfold() { for (let i = 0; i < 11; i++) burst(.1 + i * .085 + R() * .04, .07 + R() * .1, 1500 + R() * 3800, 1, .11 * (.4 + R() * .6)); },
    tear(g = 1) { burst(0, .07 + R() * .05, 3200 + R() * 1800, .7, .15 * g, 'bandpass', 2300); },
    pencil(n = 3) { for (let i = 0; i < n; i++) burst(i * .11 + R() * .03, .08 + R() * .05, 3600 + R() * 1500, 1.6, .045); },
    mail() { burst(0, .16, 260, .8, .5, 'lowpass', 90); burst(.05, .2, 2600, .8, .08); burst(.34, .1, 420, 1.5, .16, 'lowpass', 140); },
    click() { burst(0, .025, 3000, 2, .3); burst(.06, .03, 1700, 2, .22); },
    tick() { burst(0, .03, 1400, 2, .09); },
    bell(far = 0, len = 1.05) {
      if (!c) return; const T = c.currentTime, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = far ? 900 : 5200; g.gain.value = far ? .10 : .17; g.connect(lp).connect(out);
      for (const [f, v, d] of [[1046, .5, .16], [1318, .5, .16], [2510, .22, .09], [3340, .14, .06], [523, .12, .2]]) {
        const o = c.createOscillator(), a = c.createGain(); o.frequency.value = f * (1 + (R() - .5) * .002); a.gain.setValueAtTime(0, T);
        const hits = len * 22 | 0; for (let i = 0; i < hits; i++) { const t = T + i / 22; if ((i % 2 ? 1318 : 1046) === f || f > 2000 || f < 600) { a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(v * .25, t + 1 / 23); } }
        a.gain.exponentialRampToValueAtTime(.0003, T + len + d * 6); o.connect(a).connect(g); o.start(T); o.stop(T + len + 1.4);
      }
    },
    breath() { for (let i = 0; i < 3; i++) { burst(i * 2.1, 1.0, 900, .8, .05, 'bandpass', 1500); burst(i * 2.1 + 1.05, .95, 1200, .8, .04, 'bandpass', 600); } },
  };
})();
for (const e of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(e, () => snd.boot(), true);
document.addEventListener('visibilitychange', () => snd.hush(document.hidden));

/* ───────── 하늘과 달 ───────── */
const IMG = k => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = ASSETS[k]; });
const sky = (() => {
  const cv = $('#sky'), x = cv.getContext('2d'); let W, H, k, moon, stars = [], mode = 'title', off = -3.75, goal = -3.75, last = 0, dirty = true;
  const mc = document.createElement('canvas'), m = mc.getContext('2d');
  const r = rand(21); for (let i = 0; i < 620; i++) { const b = r() ** 5; stars.push([r(), r() ** 1.15, .45 + b * 1.5, .25 + b * .75, r() * 6.28, r()]); }
  // 본그림자는 달의 약 2.7배, 반그림자는 그 바깥으로 달 지름만큼
  const lit = o => clamp((Math.abs(o) - 1.7) / 2.05), total = o => clamp((2.1 - Math.abs(o)) / .5);
  function drawMoon(c, cx, cy, R, o) {
    const s = Math.ceil(R * 2 * k); mc.width = mc.height = s; m.drawImage(moon, 0, 0, s, s);
    const h = s / 2, T = total(o), e = .30 + .62 * T, col = (a, b, d) => `rgb(${a * e | 0},${b * e | 0},${d * e | 0})`;
    const g = m.createRadialGradient(h + o * h, h + .3 * h, 0, h + o * h, h + .3 * h, h * 4.7);
    g.addColorStop(0, col(172, 52, 26)); g.addColorStop(.3, col(200, 74, 38)); g.addColorStop(.49, col(196, 98, 66)); g.addColorStop(.555, col(150, 128, 120));
    g.addColorStop(.60, '#a7a29c'); g.addColorStop(.75, '#dcd8cf'); g.addColorStop(1, '#fff');
    m.globalCompositeOperation = 'multiply'; m.fillStyle = g; m.fillRect(0, 0, s, s); m.globalCompositeOperation = 'destination-in'; m.drawImage(moon, 0, 0, s, s); m.globalCompositeOperation = 'source-over';
    const L = lit(o), hz = c.createRadialGradient(cx, cy, R * .9, cx, cy, R * 5);
    hz.addColorStop(0, `rgba(${190 + 20 * L | 0},${lerp(80, 215, L) | 0},${lerp(50, 245, L) | 0},${.09 + .25 * L})`); hz.addColorStop(.35, `rgba(150,180,235,${.09 * L})`); hz.addColorStop(1, 'rgba(120,150,220,0)');
    c.fillStyle = hz; c.fillRect(cx - R * 5, cy - R * 5, R * 10, R * 10); c.drawImage(mc, cx - R, cy - R, R * 2, R * 2);
  }
  function ridge(seed, y, amp, col) { const q = rand(seed), a = [q() * 6, q() * 6, q() * 6, q() * 6]; x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W + 8; i += 8) { const u = i / W * 6.28; x.lineTo(i, y - amp * (Math.sin(u * 1.3 + a[0]) * .5 + Math.sin(u * 2.9 + a[1]) * .3 + Math.sin(u * 7.1 + a[2]) * .11 + Math.sin(u * 17 + a[3]) * .04)); } x.lineTo(W, H); x.fill(); }
  function size() { k = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * k; cv.height = H * k; dirty = true; }
  function draw(t) {
    const L = lit(off), g = x.createLinearGradient(0, 0, 0, H); x.setTransform(k, 0, 0, k, 0, 0);
    g.addColorStop(0, `rgb(${6 + 9 * L},${10 + 17 * L},${24 + 28 * L})`); g.addColorStop(.7, `rgb(${15 + 19 * L},${24 + 31 * L},${46 + 45 * L})`); g.addColorStop(1, `rgb(${24 + 24 * L},${36 + 36 * L},${62 + 46 * L})`); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const c = cover(), fade = 1 - .62 * L;
    for (const [a, b, s, al, ph, w] of stars) { const tw = calm ? 1 : .78 + .22 * Math.sin(t / 700 * (.5 + w) + ph); x.globalAlpha = al * fade * tw; x.fillStyle = w > .85 ? '#ffe3c4' : w < .15 ? '#c4d8ff' : '#f2f5ff'; x.beginPath(); x.arc(a * W, b * H * (mode === 'desk' ? .5 : .85), s * (W > 1500 ? 1.15 : .9), 0, 7); x.fill(); }
    x.globalAlpha = 1;
    if (mode === 'desk') {
      drawMoon(x, c.x + c.w * .652, c.y + c.h * .125, c.w * .040, off);
      const y = c.y + c.h * .335, s = L; ridge(3, y - c.h * .045, c.h * .045, `rgb(${20 + 44 * s},${30 + 54 * s},${52 + 64 * s})`); ridge(8, y - c.h * .012, c.h * .035, `rgb(${12 + 22 * s},${18 + 30 * s},${32 + 40 * s})`);
    } else drawMoon(x, c.x + c.w * .70, c.y + c.h * .20, c.w * .058, off);
  }
  function loop(t) {
    requestAnimationFrame(loop); if (t - last < 66 || !moon) return; last = t;
    const vis = mode === 'desk' ? $('#desk').classList.contains('on') : $('#title').classList.contains('on'); if (!vis) return;
    if (mode === 'title' && S.step !== 'done') { off = -1.2 - 1.5 * (.5 + .5 * Math.cos(t / 26000)); dirty = true; const v = $('#title'); if (!v.classList.contains('end')) root.setProperty('--ux', (24 + 9 * Math.sin(t / 9000)).toFixed(1) + '%'); }
    else if (Math.abs(goal - off) > .004) { off += clamp(goal - off, -.022, .022); dirty = true; $('#moonL').style.opacity = moonK(); }
    if (dirty || !calm) { draw(t); dirty = false; }
  }
  const moonK = () => (.05 + .95 * lit(off)) * (lampOn ? .42 : 1);
  return {
    async init() { moon = await IMG('moon'); size(); requestAnimationFrame(loop); }, size,
    set(o, now) { goal = o; if (now) off = o; dirty = true; $('#moonL').style.opacity = moonK(); }, mode(m) { mode = m; dirty = true; }, get off() { return off; }, moonK, drawMoon, setK() { k ??= 1; }
  };
})();
// 진행 정도 → 달이 가려진 정도. 그림자는 왼쪽에서 들어와 오른쪽으로 빠진다.
function moonGoal() {
  const o1 = S.open.filter(i => /1$/.test(i)).length, o2 = S.open.filter(i => /2$/.test(i)).length;
  if (S.step === 'pro') return -3.75; if (S.step === 'first') return -3.75 + 1.1 * o1 / 5; if (S.step === 'ask') return -2.65 + .85 * o2 / 5;
  if (S.step === 'deduce') return -1.6 + 1.6 * (S.stage - 1) / 5; return 3.9;
}
function cover() { const w = innerWidth, h = innerHeight, s = Math.max(w / 16, h / 9), W = s * 16, H = s * 9; return { x: (w - W) / 2, y: (h - H) * .6, w: W, h: H }; }

/* ───────── 화면 바꾸기 ───────── */
let scene = 'title', lampOn = true;
async function go(name, fade = true) {
  hidePick(); $('#toast').classList.remove('on'); if (fade) { $('#fade').classList.add('on'); await wait(calm ? 30 : 480); }
  $$('.scene').forEach(s => s.classList.toggle('on', s.id === name)); scene = name;
  $('#gear').hidden = name === 'title' || name === 'table' || name === 'dark' || S.end >= 5 && S.step === 'end';
  if (name === 'desk' || name === 'title') { sky.mode(name); layout(); }
  if (name === 'desk') drawDesk(); if (name === 'table') drawTable(); if (name === 'title') drawTitle();
  if (fade) { await wait(60); $('#fade').classList.remove('on'); }
}
function layout() { const c = cover(); for (const e of $$('.cover')) Object.assign(e.style, { left: c.x + 'px', top: c.y + 'px', width: c.w + 'px', height: c.h + 'px' }); }
let toastT; function toast(t, ms = 2600) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }
function modal(html) { hidePick(); const m = $('#modal'); m.innerHTML = html; m.hidden = false; const b = $('button', m); b?.focus({ preventScroll: true }); return m; }
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }

/* ───────── 제목 ───────── */
function drawTitle(sure) {
  $('#hill').src ||= ASSETS.hill; const done = S.step === 'done'; $('#title').classList.toggle('end', done); if (done) sky.set(3.9, true);
  $('.t-menu').innerHTML = (hasSave ? `<button data-act="cont">${done ? '편지 다시 읽기' : '이어서 하기'}</button>` : '') + `<button data-act="new">${hasSave ? '처음부터 하기' : '시작하기'}</button><button data-act="set">설정</button>` +
    (sure ? `<div class="ask"><span>지금까지 한 것이 지워집니다.</span><button class="btn sm" data-act="wipe">지우고 처음부터</button><button class="btn sm" data-act="nowipe">그만두기</button></div>` : '');
}

/* ───────── 책상 ───────── */
function goalText() {
  if (S.step === 'pro') return '부탁 편지를 썼다. 부치기 전에 한 번 더 읽는다.';
  if (S.mail.length) return '우편함에 편지가 왔다.';
  if (S.step === 'ask') return '답장끼리 어긋나는 두 문장을 찾아 다시 묻는다.';
  if (S.step === 'deduce') return '답장이 다 모였다. 수첩에서 그 밤을 맞춘다.';
  if (S.step === 'end') return ['편지를 쓴다.', '', '다섯 분께 편지를 쓴다.', '사건 기록을 고쳐 적는다.', '이 묶음을 넣을 상자를 고른다.', '폐관하는 날. 불을 끈다.'][S.end] ?? '';
  if (S.step === 'done') return '편지는 모두 여기에 있다.'; return '';
}
function drawDesk() {
  const L = LAYOUT, img = (n, k) => { const p = L.patch[k]; return `<img alt="" draggable="false" src="${ASSETS[n]}" style="left:${p[0] * 100}%;top:${p[1] * 100}%;width:${(p[2] - p[0]) * 100}%;height:${(p[3] - p[1]) * 100}%">`; };
  const fin = S.step === 'end' && S.end >= 4, let_ = S.step === 'pro' ? 'letters0' : S.open.includes('ms3') ? 'letters2' : S.open.length ? 'letters1' : null;
  const mk = m => `<img alt="" draggable="false" src="${ASSETS['desk_' + m]}">` + (S.mail.length ? img('p_mail_' + m, 'mail') : '') + (let_ && !fin ? img(`p_${let_}_${m}`, 'letters') : '') + (fin || S.step === 'done' ? img('p_ask_' + m, 'ask') : '');
  const key = [S.mail.length > 0, let_, fin, S.step === 'done'].join(); if (drawDesk.key !== key) { drawDesk.key = key; $('#lampL').innerHTML = mk('lamp'); $('#moonL').innerHTML = mk('moon'); }
  const sp = (id, name, lab, hot) => { const h = L.hot[id]; return `<button data-spot="${id}" class="${hot ? 'hot' : ''} ${id === 'ask' || id === 'letters' ? 'up' : ''}" aria-label="${name}" style="left:${h[0] * 100}%;top:${h[1] * 100}%;width:${(h[2] - h[0]) * 100}%;height:${(h[3] - h[1]) * 100}%">${lab ? `<span class="lab">${lab}</span>` : ''}</button>`; };
  let s = sp('lamp', '스탠드', '');
  if (S.step === 'end' && S.end === 5) s = sp('lamp', '스탠드 끄기', '', true);
  else if (S.step === 'end' && S.end === 4) s += sp('keep', '남길 것 상자', '', true);
  else {
    s += sp('mail', '우편함', S.mail.length ? '편지가 왔다' : '', S.mail.length);
    const w = S.step === 'end' && [0, 2, 3].includes(S.end);
    if (let_) s += sp('letters', '편지', S.step === 'pro' ? '부탁 편지' : w ? ['편지 쓰기', '', '편지 쓰기', '사건 기록'][S.end] : '편지', S.step === 'pro' || w);
    if (S.open.length) s += sp('note', '수첩', '', S.step === 'deduce' && !S.mail.length);
    if (S.open.length) s += sp('ask', '물어볼 것 상자의 자료', '자료');
  }
  $('#spots').innerHTML = s; $('#goal').textContent = goalText(); $('#lampL').classList.toggle('off', !lampOn); $('.bundle')?.remove();
  sky.set(moonGoal(), fin); if (S.step === 'end' && S.end === 4) bundle();
}
function toggleLamp(on = !lampOn) { lampOn = on; snd.click(); $('#lampL').classList.toggle('off', !on); $('#moonL').style.transition = 'opacity .4s'; $('#moonL').style.opacity = sky.moonK(); }
function onSpot(id) {
  snd.boot();
  if (id === 'lamp') { if (S.step === 'end' && S.end === 5) return lastNight(); return toggleLamp(); }
  if (id === 'mail') { if (S.mail.length) return openMail(); return toast('우편함은 비어 있다.'); }
  if (id === 'letters') {
    if (S.step === 'pro') return readOne('req', { btn: '다섯 통을 부친다', done: async () => { S.step = 'first'; S.mail = [D.first[0]]; save(); await sendoff(); snd.mail(); go('desk'); } });
    if (S.step === 'end' && S.end === 0) return writeOne('out', '봉투에 넣어 부친다', async () => { S.end = 1; S.open.push('out'); S.mail = ['ms3']; save(); await sendoff(); await go('desk'); snd.mail(); });
    if (S.step === 'end' && S.end === 2) return writeOne('fin', '다섯 통을 부친다', async () => { S.end = 3; S.open.push('fin'); save(); await sendoff(); go('desk'); });
    if (S.step === 'end' && S.end === 3) return record();
    if (S.R === S.L) S.R = 'note'; return go('table');
  }
  if (id === 'note') { S.R = 'note'; if (S.step === 'deduce') S.tab = 'solve'; return go('table'); }
  if (id === 'ask') return picker('L', true);
}
async function sendoff() { modal(`<div class="sendoff">${envHTML('ij', false)}</div>`); $('#modal').style.background = 'none'; snd.paper(); await wait(calm ? 200 : 1350); $('#modal').style.background = ''; closeModal(); }

/* ───────── 봉투 ───────── */
const stamp = `<svg class="stamp" viewBox="0 0 82 100"><path fill="#ece6d6" d="${(() => { let d = 'M0 0'; const n = 8, m = 10; for (let i = 0; i < n; i++) d += `h${82 / n * .25}a${82 / n * .25} ${82 / n * .25} 0 0 0 ${82 / n * .5} 0h${82 / n * .25}`; for (let i = 0; i < m; i++) d += `v2.5a2.5 2.5 0 0 0 0 5v2.5`; for (let i = 0; i < n; i++) d += `h-${82 / n * .25}a${82 / n * .25} ${82 / n * .25} 0 0 0 -${82 / n * .5} 0h-${82 / n * .25}`; for (let i = 0; i < m; i++) d += `v-2.5a2.5 2.5 0 0 0 0 -5v-2.5`; return d + 'z'; })()}"/><rect x="9" y="9" width="64" height="82" fill="#24385c"/><circle cx="41" cy="40" r="19" fill="#e9e3d0"/><circle cx="51" cy="37" r="19" fill="#24385c"/><path d="M9 91V74l14-9 11 7 14-12 12 10 13-6v27z" fill="#8fa3bd"/></svg>`;
const mark = `<svg class="mark" viewBox="0 0 120 80" fill="none" stroke="#1f2c49" stroke-width="2.6"><circle cx="38" cy="40" r="31"/><circle cx="38" cy="40" r="22"/><path d="M18 40h40M70 18q8 7 16 0t16 0 16 0M70 33q8 7 16 0t16 0 16 0M70 48q8 7 16 0t16 0 16 0M70 63q8 7 16 0t16 0 16 0"/></svg>`;
const ENV = { ms: '#d9d3c2', jh: '#bfa777', eh: '#b9cbe3', gs: '#d8c9a4', ng: '#e4e3de', ij: '#c9bfa6' }, FACE = { ms: 'Ms', jh: 'Jh', eh: 'Eh', gs: 'Gs', ng: 'Ng', ij: 'Pencil' };
function envHTML(who, sealed = true) {
  const teeth = r => { const q = rand(who.charCodeAt(0) * 9 + 5); let p = []; for (let i = 0; i <= 60; i++) p.push(`${(i / 60 * 100).toFixed(1)}% ${(12 + (q() - .5) * 1.7).toFixed(2)}%`); return p; }, t = teeth();
  const face = `font-family:'${CFG.plain ? 'Ui' : FACE[who]}','Ui',sans-serif`, front = `<div class="addr from" style="${face}"><small>보내는 사람</small>${N[who]}</div>` + (who === 'ij' ? '' : `<div class="addr to" style="${face}"><small>받는 사람</small>서이재</div>`) + stamp + (sealed ? mark : '');
  return `<div class="ev" style="--e:${ENV[who]};${sealed ? '' : 'width:100%;animation:none'}"><div class="back"></div><div class="let"></div><div class="body" style="clip-path:polygon(${t.join(',')},100% 100%,0 100%)">${front}</div><div class="strip" style="clip-path:polygon(0 0,100% 0,${[...t].reverse().join(',')})">${front}</div>${sealed ? '<div class="line"></div><div class="cue">봉투 위쪽을 옆으로 그어 뜯는다</div>' : ''}</div>`;
}
async function openMail() {
  const id = S.mail[0], who = D.letters[id].who; $('#env').innerHTML = envHTML(who); await go('env'); snd.paper(.7);
  const ev = $('.ev'), strip = $('.strip', ev), bx = () => ev.getBoundingClientRect(); let from = null, p = 0, done = false, moved = 0, lastTick = 0;
  ev.tabIndex = 0; ev.setAttribute('role', 'button'); ev.setAttribute('aria-label', N[who] + '의 봉투 뜯기');
  const set = v => { p = Math.max(p, clamp(v)); strip.style.transformOrigin = `${p * 100}% 12%`; strip.style.transform = `translateY(${-p * 7}%) rotate(${p * 5}deg)`; $('.line', ev).style.clipPath = `inset(0 0 0 ${p * 100}%)`; if (p - lastTick > .05) { lastTick = p; snd.tear(); } if (p > .9) finish(); };
  const auto = async () => { while (!done) { set(p + .06); await wait(26); } };
  const finish = async () => {
    if (done) return; done = true; ev.classList.add('open'); strip.classList.add('off'); snd.tear(1.4); await wait(calm ? 60 : 420); $('.let', ev).style.transform = 'translateY(-64%)'; snd.paper(); await wait(calm ? 100 : 820);
    S.mail.shift(); S.open.push(id); save();
    readOne(id, { unfold: true, btn: '책상에 올려 둔다', done: () => afterRead(id) });
  };
  ev.onpointerdown = e => { from = [e.clientX, p]; moved = 0; ev.setPointerCapture(e.pointerId); };
  ev.onpointermove = e => { if (!from || done) return; const d = Math.abs(e.clientX - from[0]); moved = Math.max(moved, d); if (d > 6) set(from[1] + d / bx().width * 1.12); };
  ev.onpointerup = () => { if (from && moved < 8 || p > .55) auto(); from = null; }; ev.onpointercancel = () => { from = null; };
  ev.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); auto(); } };
}
async function afterRead(id) {
  if (S.step === 'first') { const n = S.open.filter(i => /1$/.test(i)).length; if (n < 5) S.mail = [D.first[n]]; else { S.step = 'ask'; S.tab = 'ask'; } S.L = id; S.R = 'note'; save(); await go('desk'); if (S.mail.length) { await wait(900); snd.mail(); } else firstAsk(); return; }
  if (id === 'ms3') { S.end = 2; save(); return go('desk'); }
  if (D.strikes[id]) {
    S.L = id.replace('2', '1'); S.R = id; if (TELL.every(w => S.open.includes(w + '2'))) { S.step = 'deduce'; S.tab = 'solve'; } save(); await go('table');
    toast('첫 답장에서 사실이 아닌 곳에 연필로 줄을 그었다.', 3800); return;
  }
  go('desk');
}
function firstAsk() {
  modal(`<div class="panel"><h2>다섯 통이 다 왔다</h2><p>답장끼리 서로 어긋나는 곳이 있다. 어긋나는 문장 둘을 나란히 놓고, 누구에게 다시 물을지 정해서 편지를 보낸다.</p><p style="margin-top:10px">문장을 누르면 나란히 놓거나 수첩에 적어 둘 수 있다. 월식 예보표 같은 자료의 줄도 고를 수 있다.</p><div class="row"><button class="btn" data-act="totable">편지를 펼친다</button></div></div>`);
}

/* ───────── 종이에 쓰기 ───────── */
const strikesOn = () => { const o = {}; for (const [k, v] of Object.entries(D.strikes)) if (k === 'stage3' ? S.stage > 3 : S.open.includes(k) && !(scene === 'sheet')) for (const [i, sub] of v) o[i] = { sub, fresh: !S.struck.includes(k), k }; return o; };
function sent(s, st) {
  const tail = s.t.match(/\s*$/)[0], t = s.t.slice(0, s.t.length - tail.length); let h = esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); const k = st?.[s.i];
  if (k) { const c = k.fresh ? 'st new' : 'st'; h = k.sub ? h.replace(esc(k.sub), m => `<i class="${c}">${m}</i>`) : `<i class="${c}">${h}</i>`; }
  return `<span class="s${S.kept.includes(s.i) ? ' kept' : ''}" data-i="${s.i}" role="button" tabindex="0">${h}</span>${tail}`;
}
function paperHTML(id) {
  if (D.letters[id]) {
    const L = D.letters[id], st = strikesOn(); let qn = 0;
    const cls = id === 'req' ? 'p-req' : 'p-' + L.who;
    return `<article class="paper ${cls}" data-doc="${id}">` + L.b.map((b, n) => {
      if (b.k === 'p') { const short = b.l.flat().length <= 2 && TEXT[b.l[0][0].i].length < 26, last = n === L.b.length - 1; return `<p class="${last && short ? 'sig' : ''}">${b.l.map(l => l.map(s => sent(s, st)).join('')).join('<br>')}</p>`; }
      if (b.k === 'ul') return `<ul class="ul">${b.l.map(s => `<li>${sent(s, st)}</li>`).join('')}</ul>`;
      if (id === 'fin') return `<p class="note-q">${b.l.map(s => sent(s, st)).join('')}</p>`;
      return `<ul class="log ${qn++ ? '' : 'sy'}">${b.l.map(s => s === null ? '<li class="gap"></li>' : `<li class="${s.t.startsWith('**') ? 'h' : /^\d/.test(s.t) ? '' : 'n'}">${sent(s, st)}</li>`).join('')}</ul>`;
    }).join('') + '</article>';
  }
  const d = D.docs[id];
  if (id === 'fc') return `<article class="paper doc" data-doc="fc"><h2>${esc(d.title)}</h2><div class="fc-moon">${[0, 1, 2, 3, 4].map(() => '<canvas width="120" height="120" style="width:60px"></canvas>').join('')}</div>` + d.l.map((s, n) => { if (n === 5) return `<p style="margin-top:20px">${sent(s)}</p>`; const m = s.t.match(/^(.*?)( )((?:다음 날 )?\S+)$/); return `<div class="fc-row s${S.kept.includes(s.i) ? ' kept' : ''}" data-i="${s.i}" role="button" tabindex="0"><span>${esc(m[1])} </span><b>${esc(m[3])}</b></div>`; }).join('') + '</article>';
  if (id === 'map') return `<article class="paper doc" data-doc="map"><h2>${esc(d.title)}</h2>${mapSVG()}<p>${d.l.map(s => sent({ ...s, t: s.t + ' ' })).join('')}</p></article>`;
  if (id === 'ppl') return `<article class="paper doc" data-doc="ppl"><h2>${esc(d.title)}</h2>${d.l.map(s => `<div class="who-row"><b>${esc(s.name)}</b><span class="s${S.kept.includes(s.i) ? ' kept' : ''}" data-i="${s.i}" role="button" tabindex="0">${esc(s.t)}</span></div>`).join('')}</article>`;
  if (id === 'trail') return `<div style="padding:18px"><div class="trail"><canvas width="1100" height="780"></canvas></div></div>`;
  if (id === 'photos') return `<div class="p-photos"><canvas width="1500" height="1000" role="img" aria-label="옥상 카메라가 찍은 사진"></canvas><div class="ph-ctl"><button data-ph="-1" aria-label="앞 사진">◀</button><input type="range" min="1" max="150" value="${S.ph}" aria-label="사진 번호"><button data-ph="1" aria-label="다음 사진">▶</button><button class="play" data-ph="play">넘기기</button><output></output></div></div>`;
  return '';
}
function docName(id) { const L = D.letters[id]; if (L) return [id === 'req' || L.who === 'ij' ? '서이재' : N[L.who], L.title]; return [{ fc: '월식 예보표', map: '천문대 그림', ppl: '사람들', trail: '별 사진', photos: '사진 150장', note: '수첩' }[id], '']; }

/* ───────── 한 장 읽기, 쓰기 ───────── */
async function readOne(id, { btn, done, unfold }) {
  scene = 'sheet'; const h = paperHTML(id);
  $('#sheet').innerHTML = `<div class="one"><div class="p-body">${h}</div>${unfold && !calm ? `<div class="fold" aria-hidden="true"></div>` : ''}</div><div class="under"><button class="btn">${btn}</button></div>`;
  const body = $('#sheet .p-body');
  if (unfold && !calm) {
    const f = $('.fold'); f.innerHTML = ['t', 'm', 'b'].map(c => `<div class="${c}">${h}</div>`).join(''); body.style.visibility = 'hidden';
    requestAnimationFrame(() => { const H = body.clientHeight; $$('.fold .paper').forEach((p, i) => { p.style.top = -H / 3 * i + 'px'; p.style.width = body.clientWidth + 'px'; }); });
    setTimeout(() => { body.style.visibility = ''; f.remove(); }, 480 + 1420);
  }
  await go('sheet'); if (unfold) snd.unfold(); body.scrollTop = 0;
  let once = false; $('#sheet .btn').onclick = () => { if (once) return; once = true; snd.paper(); done(); };
}
async function writeOne(id, btn, done) {
  scene = 'sheet'; $('#sheet').innerHTML = `<div class="one w"><div class="p-body">${paperHTML(id)}</div></div><div class="under"><button class="btn" hidden>${btn}</button><button class="lnk">한 번에 보기</button></div>`;
  await go('sheet'); const ss = $$('#sheet .s'), [b, skip] = $$('#sheet .under button'), body = $('#sheet .p-body'); let fast = calm; const end = () => { fast = true; };
  skip.onclick = end; let once = false; b.onclick = () => { if (once) return; once = true; snd.paper(); done(); };
  let hold = false; body.addEventListener('wheel', () => hold = true, { passive: true }); body.addEventListener('touchmove', () => hold = true, { passive: true });
  for (const s of ss) {
    if (scene !== 'sheet') return; s.classList.add('go'); if (fast) continue; snd.pencil(3);
    if (!hold) { const r = s.getBoundingClientRect(), q = body.getBoundingClientRect(); if (r.bottom > q.bottom - 60) body.scrollBy({ top: r.bottom - q.bottom + q.height * .45, behavior: 'smooth' }); }
    const T = 420 + s.textContent.length * 58; for (let t = 0; t < T && !fast; t += 60) await wait(60);
  }
  skip.hidden = true; b.hidden = false;
}

/* ───────── 두 장 펼치기 ───────── */
const scrolls = {}; let solo = null;
function drawTable() {
  $('#goal2').textContent = goalText(); $('.panes').classList.toggle('solo', !!solo); drawPane('L'); drawPane('R'); drawTray();
  const ks = [...new Set($$('.st.new').map(e => strikesOn()[e.closest('.s').dataset.i]?.k))].filter(Boolean); if (ks.length) { snd.pencil(6); setTimeout(() => { S.struck.push(...ks); save(); }, 2600); }
}
function drawPane(side, keep = true) {
  const el = $('#' + side), id = S[side], old = $('.p-body', el), was = el.dataset.doc; if (old && was) scrolls[side + was + (was === 'note' ? el.dataset.nt : '')] = old.scrollTop;
  el.classList.toggle('big', solo === side); const [a, b] = docName(id);
  el.innerHTML = `<div class="p-head"><button class="who" data-pick="${side}" aria-label="다른 것 펼치기"><span>${a}</span>${b ? `<small>${b}</small>` : ''}</button><button class="big-b" data-solo="${side}">${solo ? '나란히 보기' : '크게 보기'}</button></div><div class="p-body" tabindex="-1">${id === 'note' ? noteHTML() : paperHTML(id)}</div>`;
  el.dataset.doc = id; el.dataset.nt = S.tab; const body = $('.p-body', el); const at = scrolls[side + id + (id === 'note' ? S.tab : '')]; body.scrollTop = at ?? 0; if (at === undefined && id === 'note' && S.tab === 'solve') body.scrollTop = $('.stg:last-of-type', body).offsetTop - 60;
  body.addEventListener('scroll', hidePick, { passive: true });
  if (id === 'photos') bindPhotos(body); if (id === 'trail') drawTrail($('canvas', body)); if (id === 'fc') drawFc(body);
}
function drawFc(b) { sky.setK(); $$('canvas', b).forEach((c, i) => { const x = c.getContext('2d'); moonSmall(x, [-3.75, -1.7, 0, 1.7, 3.75][i]); }); }
async function moonSmall(x, o) { const tmp = document.createElement('canvas'); tmp.width = tmp.height = 120; await moonReady; sky.drawMoon(tmp.getContext('2d'), 60, 60, 44, o); x.beginPath(); x.arc(60, 60, 45, 0, 7); x.clip(); x.drawImage(tmp, 0, 0); }
function avail() {
  const o = S.open, g = [];
  for (const w of TELL) { const l = ['1', '2', '3'].map(n => w + n).filter(i => o.includes(i)); if (l.length) g.push([N[w], l]); }
  const mine = ['req', ...['out', 'fin'].filter(i => o.includes(i))]; g.push(['서이재', mine]);
  g.push(['자료', ['fc', 'map', 'ppl', ...(o.includes('eh1') ? ['trail'] : []), ...(o.includes('eh2') ? ['photos'] : [])]]); g.push(['', ['note']]); return g;
}
function picker(side, fromDesk) {
  modal(`<div class="panel shelf"><h2>${fromDesk ? '무엇을 펼칠까' : side === 'L' ? '왼쪽에 무엇을 펼칠까' : '오른쪽에 무엇을 펼칠까'}</h2>${avail().map(([n, l]) => `<div class="sh-r"><b>${n}</b><div>${l.map(i => `<button class="pick-d ${S[side] === i ? 'cur' : ''}" data-open="${i}" data-side="${side}">${docName(i)[1] || docName(i)[0]}</button>`).join('')}</div></div>`).join('')}<div class="row"><button class="lnk" data-act="close">닫기</button></div></div>`);
}
function openDoc(side, id) { const other = side === 'L' ? 'R' : 'L'; if (S[other] === id) S[other] = S[side]; S[side] = id; save(); snd.paper(); closeModal(); if (scene !== 'table') go('table'); else { drawPane('L'); drawPane('R'); } }

/* 문장 고르기 */
let picked = null;
function hidePick() { $('#pick').hidden = true; $$('.s.sel').forEach(e => e.classList.remove('sel')); picked = null; }
function showPick(el) {
  const i = el.dataset.i; if (picked === i) return hidePick(); hidePick(); picked = i; $$(`.s[data-i="${i}"]`).forEach(e => e.classList.add('sel')); snd.tick();
  const p = $('#pick'), blank = S.step === 'deduce' && scene === 'table' ? aimBlank() : null;
  p.innerHTML = (blank ? '<button data-do="fill">빈칸에 넣기</button>' : '') + (S.step === 'ask' && scene === 'table' ? '<button data-do="tray">나란히 놓기</button>' : '') + `<button data-do="keep">${S.kept.includes(i) ? '수첩에서 지우기' : '수첩에 적기'}</button>`;
  p.hidden = false; const r = el.getClientRects(), a = r[0], w = p.offsetWidth, h = p.offsetHeight, pane = el.closest('.p-body').getBoundingClientRect();
  let y = a.top - h - 8; if (y < Math.max(pane.top - 44, 4)) y = Math.min(r[r.length - 1].bottom + 8, innerHeight - h - 8);
  p.style.top = y + 'px'; p.style.left = clamp(a.left + Math.min(a.width, 200) / 2 - w / 2, 8, innerWidth - w - 8) + 'px';
}
function doPick(what) {
  const i = picked; if (!i) return; hidePick();
  if (what === 'keep') { const on = !S.kept.includes(i); S.kept = on ? [...S.kept, i] : S.kept.filter(x => x !== i); $$(`[data-i="${i}"]`).forEach(e => e.classList.toggle('kept', on)); snd.pencil(); toast(on ? '수첩에 적어 두었다.' : '수첩에서 지웠다.', 1500); refreshNote(); }
  if (what === 'tray') place(i); if (what === 'fill') putBlank(i); save();
}
const srcName = i => { const [a, b] = docName(i.split(':')[0]); return a + (b ? ' ' + b : ''); };
function refreshNote() { for (const s of ['L', 'R']) if (S[s] === 'note' && scene === 'table') drawPane(s); }

/* ───────── 다시 묻기 ───────── */
const need = w => D.pairs.map((p, n) => n).filter(n => D.pairs[n].to === w), found = w => need(w).filter(n => S.pairs.includes(n)), closed = w => found(w).length === need(w).length;
function place(i) { if (S.a === i || S.b === i) return toast('이미 놓은 문장이다.'); if (!S.a) S.a = i; else S.b = i; snd.paper(.6); save(); drawTray(); }
function drawTray() {
  const t = $('#tray'); t.hidden = S.step !== 'ask'; if (t.hidden) return;
  const slot = (k, h) => S[k] ? `<div class="ts"><div><small>${esc(srcName(S[k]))}</small>${esc(TEXT[S[k]])}</div><button class="x" data-clear="${k}" aria-label="빼기">×</button></div>` : `<div class="ts none">${h}</div>`;
  t.innerHTML = slot('a', '편지에서 문장을 눌러 나란히 놓는다') + slot('b', '어긋나는 다른 문장') + `<div class="tos"><span>누구에게 다시 물을까</span>${TELL.map(w => `<button class="chip" data-to="${w}" aria-pressed="${S.to === w}" ${closed(w) ? 'disabled' : ''}>${N[w]}</button>`).join('')}</div><button class="btn send" data-act="send" ${S.a && S.b && S.to ? '' : 'disabled'}>묻는다</button>`;
}
async function ask() {
  const { a, b, to } = S, hit = (p) => p.a.includes(a) && p.b.includes(b) || p.a.includes(b) && p.b.includes(a);
  if (hit(D.bonus)) { if (!S.bonus) { S.bonus = true; S.a = S.b = null; save(); snd.pencil(6); } modal(`<div class="panel"><h2>수첩에 적었다</h2><p class="memo">${esc(D.bonus.memo)}</p><div class="row"><button class="btn" data-act="close">덮는다</button></div></div>`); drawTray(); refreshNote(); return; }
  const n = D.pairs.findIndex(hit), P = D.pairs[n], face = () => `<article class="paper reply p-${to}"><p>${esc(D.wrong[to])}</p><p class="sig">${N[to]}</p></article>`;
  if (P && P.to === to && S.pairs.includes(n)) return toast('이미 물어본 것이다.');
  await sendoff();
  if (P && P.to === to) {
    S.pairs.push(n); S.a = S.b = null; const all = closed(to); if (all) { S.mail.push(to + '2'); S.to = null; } save(); drawTable(); snd.pencil(4);
    if (all) { snd.mail(); modal(`<div class="panel"><h2>두 번째 답장이 왔다</h2><p>${N[to]}에게서 온 편지가 우편함에 있다.</p><div class="row"><button class="lnk" data-act="close">나중에</button><button class="btn" data-act="openmail">뜯어 본다</button></div></div>`); }
    else modal(`<div class="panel"><h2>말문이 막힌 것 같다</h2><p>이 두 문장은 분명히 어긋난다. 그런데 ${N[to]}에게는 물을 것이 하나 더 남아 있다. 그것까지 물어야 답장이 올 것이다.</p><div class="row"><button class="btn" data-act="close">더 찾아본다</button></div></div>`);
    return;
  }
  snd.paper(); modal(`<div class="stack">${face()}${P ? '<div class="panel"><p class="memo" style="padding:0">두 문장이 어긋나는 것은 맞다. 물어볼 사람이 이 사람이 아닌 것 같다.</p></div>' : ''}<button class="btn" data-act="close">접어 둔다</button></div>`);
}

/* ───────── 수첩 ───────── */
function noteHTML() {
  const tabs = [['kept', '적어 둔 문장']]; if (S.step !== 'first') tabs.push(['ask', '다시 묻기']); if (['deduce', 'end', 'done'].includes(S.step)) tabs.push(['solve', '마지막 추리']);
  if (!tabs.some(t => t[0] === S.tab)) S.tab = 'kept';
  return `<div class="nb"><div class="tabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${S.tab === k}">${n}</button>`).join('')}</div><div class="nb-in">${{ kept: keptHTML, ask: askHTML, solve: solveHTML }[S.tab]()}</div></div>`;
}
function keptHTML() {
  const b = S.step === 'deduce' && aimBlank();
  return (S.bonus ? `<p class="memo">${esc(D.bonus.memo)}</p>` : '') + (S.kept.length ? S.kept.map(i => `<div class="kept-i"><button class="q" data-find="${i}"><small>${esc(srcName(i))}</small>${esc(TEXT[i])}</button>${S.step === 'ask' ? `<button class="btn sm" data-lay="${i}">놓기</button>` : b ? `<button class="btn sm" data-put="${i}">넣기</button>` : ''}<button class="x" data-drop="${i}" aria-label="지우기">×</button></div>`).join('') : '<p class="tip">편지에서 문장을 누르면 여기에 적어 둘 수 있다.</p>');
}
const hintHTML = (k, h) => { const n = S.hints[k] ?? 0; return h.slice(0, n).map(t => `<p class="hint">${esc(t)}</p>`).join('') + (n < 2 ? `<button class="lnk" data-hint="${k}">${n ? '힌트 하나 더 보기' : '힌트 보기'}</button>` : ''); };
function askHTML() {
  return `<p class="tip">어긋나는 두 문장을 찾아 그 말을 한 사람에게 다시 묻는다.</p>` + TELL.map(w => {
    const f = found(w), n = need(w), left = n.find(k => !f.includes(k));
    return `<div class="per"><div class="per-h"><b>${N[w]}</b><span>${closed(w) ? S.open.includes(w + '2') ? '두 번째 답장을 받았다' : '두 번째 답장이 우편함에 있다' : `어긋난 곳 ${n.length}군데 가운데 ${f.length}군데를 찾았다`}</span></div>${f.map(k => { const p = D.pairs[k]; return `<div class="found">${esc(TEXT[p.a[0]])}<br>${esc(TEXT[p.b[0]])}</div>`; }).join('')}${left !== undefined ? hintHTML('p' + left, D.pairs[left].h) : ''}</div>`;
  }).join('');
}

/* ───────── 마지막 추리 ───────── */
let aim = null, openOpt = null, selCard = null, result = '';
const CARDS = D.stages[1].cards.map(c => c[1]).concat(D.stages[1].fake), ORDER = [9, 4, 7, 1, 11, 6, 2, 12, 0, 8, 5, 10, 3];
const stg = () => D.stages[S.stage - 1];
function aimBlank() { const s = stg(); if (!s || s.kind !== 'fill') return null; const f = S.fill[S.stage] ?? {}; if (aim && s.f[aim]?.s) return aim; return Object.keys(s.f).find(k => s.f[k].s && !f[k]) ?? Object.keys(s.f).find(k => s.f[k].s) ?? null; }
function putBlank(i) { const k = aimBlank(); if (!k) return; (S.fill[S.stage] ??= {})[k] = i; aim = null; result = ''; snd.pencil(); save(); S.tab = 'solve'; if (S.L !== 'note' && S.R !== 'note') { S.R = 'note'; drawPane('R'); } else refreshNote(); }
function fillView(s, f, live) {
  return s.q.map(q => `<p class="fill">${esc(q).replace(/\[(\w)\]/g, (_, k) => { const b = s.f[k], v = f[k], t = v ? b.s ? TEXT[v] : v : b.s ? '편지에서 문장을 고른다' : '고른다'; return live ? `<button class="blank ${v ? '' : 'none'} ${aim === k || openOpt === k ? 'aim' : ''}" data-blank="${k}">${esc(t)}</button>` : `<span class="blank">${esc(t)}</span>`; })}</p>` +
    (live && openOpt && q.includes(`[${openOpt}]`) ? `<div class="opts">${s.f[openOpt].o.map(o => `<button class="card" data-opt="${o}">${o}</button>`).join('')}</div>` : '')).join('');
}
function solveHTML() {
  return D.stages.slice(0, Math.min(S.stage, 5)).map((s, n) => {
    const live = n + 1 === S.stage, body = {
      clock: () => s.q.map(([q, a], j) => { const d = live ? S.dial[j] : [...a.replace(':', '')]; return `<div class="ck"><p>${esc(q)}</p><div class="dial">${d.map((v, i) => `${i === 2 ? '<i>:</i>' : ''}<div>${live ? `<button data-dial="${j},${i},1" aria-label="올리기">▲</button>` : ''}<span>${v}</span>${live ? `<button data-dial="${j},${i},-1" aria-label="내리기">▼</button>` : ''}</div>`).join('')}</div></div>`; }).join(''),
      cards: () => {
        const used = Object.values(S.cards), card = c => `<button class="card ${selCard === c ? 'sel' : ''}" data-card="${c}">${esc(CARDS[c])}</button>`;
        return (live ? '<p class="tip">카드를 시각 옆으로 끌어다 놓는다. 눌러서 고른 다음 자리를 눌러도 된다. 쓰지 않는 카드도 있다.</p><div class="duo">' : '') + `<div class="slots">${s.cards.map(([t, x], k) => `<div class="slot"><time>${t}</time>${live ? `<div class="hole ${S.cards[k] !== undefined ? 'full' : ''} ${selCard !== null ? 'aim' : ''}" data-slot="${k}">${S.cards[k] !== undefined ? card(S.cards[k]) : ''}</div>` : `<span>${esc(x)}</span>`}</div>`).join('')}</div>${live ? `<div class="pool" data-slot="pool">${ORDER.filter(c => !used.includes(c)).map(card).join('')}</div></div>` : ''}`;
      },
      fill: () => fillView(s, S.fill[n + 1] ?? {}, live) + (live && Object.values(s.f).some(f => f.s) ? '<p class="tip">문장 칸은 다른 쪽에 편지를 펼쳐 놓고, 문장을 눌러 넣는다.</p>' : ''),
    }[s.kind]();
    return `<section class="stg ${live ? '' : 'done'}"><h3>${esc(s.t)}</h3>${body}${live ? `<p class="res" role="status">${result}</p><div class="row"><button class="btn" data-act="check">맞춰 본다</button>${hintHTML('s' + S.stage, s.h)}</div>` : ''}</section>`;
  }).join('') + (S.stage > 5 ? '<p class="memo">그 밤을 다 맞췄다.</p>' : '');
}
async function check() {
  const s = stg(); let bad = 0, empty = false;
  if (s.kind === 'clock') s.q.forEach(([, a], j) => { if (S.dial[j].join('') !== a.replace(':', '')) bad++; });
  if (s.kind === 'cards') s.cards.forEach(([, x], k) => { if (S.cards[k] === undefined) empty = true; else if (CARDS[S.cards[k]] !== x) bad++; });
  if (s.kind === 'fill') for (const [k, b] of Object.entries(s.f)) { const v = S.fill[S.stage]?.[k]; if (!v) empty = true; else if (b.s ? !b.s.includes(v) : v !== b.ok) bad++; }
  const single = s.kind === 'fill' && Object.keys(s.f).length === 1;
  if (empty || bad) { result = empty ? '아직 빈칸이 있다.' : bad === 1 && !single ? '거의 다 맞았다.' : '어딘가 맞지 않는다.'; snd.tick(); refreshNote(); return; }
  result = ''; aim = openOpt = selCard = null; snd.pencil(8); S.stage++; save();
  if (S.stage === 5) return darkness();
  if (S.stage > 5) { S.step = 'end'; S.end = 0; S.a = S.b = null; save(); lampOn = true; hidePick(); $('#fade').classList.add('on'); await wait(1500); for (let i = 0; i < 3; i++) { snd.bell(1); await wait(calm ? 300 : 2300); } drawDesk.key = null; await go('desk', false); $('#fade').classList.remove('on'); return; }
  $('#goal2').textContent = goalText(); drawTable(); toast('맞다. 다음으로 넘어간다.');
  const side = S.R === 'note' ? '#R' : '#L'; $(side + ' .stg:last-of-type')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
async function pencilType(el, t, ms = 70) { el.innerHTML = [...t].map(c => `<span>${esc(c)}</span>`).join(''); el.classList.add('write'); let i = 0; for (const s of $$('span', el)) { s.classList.add('go'); if (i++ % 4 === 0) snd.pencil(1); await wait(calm ? 4 : ms); } }
async function darkness() {
  $('#dark').innerHTML = '<div><p></p><p></p></div>'; await go('dark'); await wait(1300); const [a, b] = $$('#dark p'); await pencilType(a, D.dark[0]); await wait(1300); await pencilType(b, D.dark[1], 110); await wait(900);
  const d = document.createElement('button'); d.className = 'btn'; d.style.marginTop = '34px'; d.textContent = '수첩을 다시 펼친다'; $('#dark div').append(d);
  d.onclick = async () => { S.tab = 'solve'; if (S.L !== 'note') S.R = 'note'; await go('table'); $$('.stg').pop()?.scrollIntoView({ block: 'start' }); };
}
// 카드 끌기
let drag = null;
addEventListener('pointerdown', e => { const c = e.target.closest?.('[data-card]'); if (!c || e.button) return; drag = { c: +c.dataset.card, el: c, x: e.clientX, y: e.clientY, id: e.pointerId, g: null }; });
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.g) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return; drag.g = drag.el.cloneNode(true); drag.g.classList.add('ghost'); drag.g.style.width = drag.el.offsetWidth + 'px'; document.body.append(drag.g); drag.el.classList.add('lift'); snd.paper(.4); }
  drag.g.style.left = e.clientX + 'px'; drag.g.style.top = e.clientY + 'px'; const h = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]'); $$('.hole.over').forEach(x => x.classList.remove('over')); h?.classList.contains('hole') && h.classList.add('over');
  const b = drag.el.closest('.p-body'), r = b?.getBoundingClientRect(); if (r) { if (e.clientY < r.top + 50) b.scrollTop -= 9; if (e.clientY > r.bottom - 50) b.scrollTop += 9; }
});
const dropEnd = e => {
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.g) return; d.g.remove(); d.el.classList.remove('lift'); suppress = performance.now();
  const h = e.type === 'pointerup' && document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]'); if (h) moveCard(d.c, h.dataset.slot);
};
addEventListener('pointerup', dropEnd); addEventListener('pointercancel', dropEnd); let suppress = 0;
function moveCard(c, to) {
  const from = Object.keys(S.cards).find(k => S.cards[k] === c); if (from !== undefined) delete S.cards[from];
  if (to !== 'pool') { const prev = S.cards[to]; S.cards[to] = c; if (prev !== undefined && prev !== c && from !== undefined) S.cards[from] = prev; } selCard = null; result = ''; snd.paper(.5); save(); refreshNote();
}

/* ───────── 옥상 카메라 사진 ───────── */
// 북쪽 하늘의 밝은 별 [적경(시), 적위(도), 등급]
const STAR = [[2.53, 89.26, 1.98], [14.85, 74.16, 2.08], [15.35, 71.83, 3.0], [16.29, 75.76, 4.9], [15.73, 77.79, 4.3], [16.77, 82.04, 4.2], [17.54, 86.59, 4.35], [11.06, 61.75, 1.79], [11.03, 56.38, 2.37], [11.9, 53.69, 2.44], [12.26, 57.03, 3.31], [12.9, 55.96, 1.77], [13.4, 54.93, 2.04], [13.79, 49.31, 1.86], [.15, 59.15, 2.27], [.68, 56.54, 2.23], [.95, 60.72, 2.4], [1.43, 60.24, 2.68], [1.91, 63.67, 3.37], [5.28, 46, .08], [5.99, 44.95, 1.9], [3.41, 49.86, 1.8], [3.08, 53.51, 2.9], [3.72, 47.79, 3.0], [21.31, 62.59, 2.5], [21.48, 70.56, 3.2], [22.83, 66.2, 3.5], [23.66, 77.63, 3.2], [22.18, 58.2, 3.35], [17.94, 51.49, 2.23], [17.51, 52.3, 2.8], [19.21, 67.66, 3.07], [16.4, 61.51, 2.73], [14.07, 64.38, 3.65], [11.52, 69.33, 3.8], [8.5, 60.72, 3.35], [9.55, 51.68, 3.2], [8.99, 48.04, 3.1], [20.69, 45.28, 1.25], [6.31, 59, 4.4], [4.9, 66.34, 4.3], [5.06, 60.44, 4.0], [7.0, 58.42, 4.4], [9.53, 63.06, 3.65], [6.88, 77, 4.6]];
{ const r = rand(77); for (let i = 0; i < 1500; i++) STAR.push([r() * 24, Math.asin(lerp(.12, 1, r())) * 57.2958, 4.2 + 2.6 * Math.sqrt(r()), r()]); }
const LST0 = 6.2, PX = 13.4, PY = .30; // 1번 사진의 항성시, 1도당 화소(1000px 높이), 북극성 높이
function eachStar(W, H, n, f) {
  const k = H / 1000, cx = W * .5, cy = H * PY;
  for (const [ra, de, mg, h = .5] of STAR) { const a = ((LST0 - ra) * 15 + (n - 1) * .25) * Math.PI / 180, d = (90 - de) * PX * k; f(cx - Math.sin(a) * d, cy - Math.cos(a) * d, mg, h, a, d); }
}
const PH = {}; let phReady;
const loadPh = () => phReady ??= Promise.all(['dark', 'win', 'moon', 'red'].map(async k => PH[k] = await IMG('ph_' + k)));
const between = (n, a, b) => n >= a && n <= b;
function photo(cv, n) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, m = n < 71 ? 0 : lerp(.36, .8, (n - 71) / 63 > 1 ? 1 : (n - 71) / 63), win = between(n, 45, 48) || between(n, 64, 76), red = between(n, 76, 81) || between(n, 88, 134);
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; const g = x.createLinearGradient(0, 0, 0, H * .85); g.addColorStop(0, `rgb(${5 + 14 * m},${8 + 21 * m},${19 + 34 * m})`); g.addColorStop(1, `rgb(${11 + 24 * m},${17 + 34 * m},${33 + 48 * m})`); x.fillStyle = g; x.fillRect(0, 0, W, H);
  eachStar(W, H, n, (a, b, mg, h) => { if (a < -5 || a > W + 5 || b < -5 || b > H * .9) return; const s = Math.max(.85, 4.6 - mg * .62) * H / 1000; x.globalAlpha = clamp((1.25 - mg * .13) * (1 - .55 * m) - (mg > 5.2 ? m * .35 : 0)); if (x.globalAlpha <= 0) return; x.fillStyle = h > .8 ? '#ffdcb8' : h < .25 ? '#bcd2ff' : '#f4f6ff'; x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); });
  x.globalAlpha = 1; const gh = W / 3, gy = H - gh; x.drawImage(PH.dark, 0, gy, W, gh); x.globalCompositeOperation = 'lighter';
  const add = (k, a) => { x.globalAlpha = a; x.drawImage(PH[k], 0, gy, W, gh); }; if (m) add('moon', m); if (win) add('win', .95); if (red) { add('red', 1); if (m > .2) add('red', clamp(m * 1.2)); }
  if (n === 51) { x.globalAlpha = 1; x.save(); x.translate(W * .372, gy + gh * .56); x.rotate(.32); const s = H * .001; for (const [w, h, a] of [[30, 92, .30], [15, 62, .34], [60, 130, .12]]) { x.save(); x.scale(w * s, h * s); const q = x.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(205,196,190,${a})`); q.addColorStop(1, 'rgba(205,196,190,0)'); x.fillStyle = q; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); } x.restore(); }
  // 필름 알갱이와 가장자리 어둠
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = .07; const gr = grain(), r = rand(n * 31); for (let ox = -(r() * 256 | 0); ox < W; ox += 256) for (let oy = -(r() * 256 | 0) - 0; oy < H; oy += 256) x.drawImage(gr, ox, oy);
  x.globalAlpha = 1; const v = x.createRadialGradient(W / 2, H * .52, H * .5, W / 2, H * .52, W * .66); v.addColorStop(0, '#0000'); v.addColorStop(1, '#0009'); x.fillStyle = v; x.fillRect(0, 0, W, H);
}
let gr_; const grain = () => { if (gr_) return gr_; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256), r = rand(5); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return gr_ = c; };
let playT;
async function bindPhotos(b) {
  const cv = $('canvas', b), rg = $('input', b), out = $('output', b), pl = $('.play', b); await loadPh(); if (!cv.isConnected) return;
  const set = n => { S.ph = clamp(n, 1, 150); rg.value = S.ph; out.textContent = `${S.ph} / 150`; photo(cv, S.ph); }; const stop = () => { clearInterval(playT); playT = 0; pl.textContent = '넘기기'; save(); };
  set(S.ph); clearInterval(playT); playT = 0; rg.oninput = () => { if (playT) stop(); set(+rg.value); }; rg.onchange = save;
  $('.ph-ctl', b).onclick = e => { const v = e.target.closest('[data-ph]')?.dataset.ph; if (!v) return; if (v === 'play') { if (playT) return stop(); if (S.ph >= 150) set(1); pl.textContent = '멈추기'; playT = setInterval(() => { if (!cv.isConnected || scene !== 'table') return stop(); if (S.ph >= 150) return stop(); set(S.ph + 1); }, 240); } else { stop(); snd.tick(); set(S.ph + +v); } };
}
function drawTrail(cv) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height; x.fillStyle = '#0a1226'; x.fillRect(0, 0, W, H); const g = x.createRadialGradient(W / 2, H * .5, 0, W / 2, H * .5, W * .7); g.addColorStop(0, '#16233f'); g.addColorStop(1, '#080e1d'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.lineCap = 'round';
  const k = 1.25 * H / 1000; for (const [ra, de, mg, h = .5] of STAR) { if (mg > 6.3) continue; const a = -((LST0 - ra) * 15) * Math.PI / 180 - Math.PI / 2, d = (90 - de) * PX * k; x.strokeStyle = h > .8 ? '#ffd9b0' : h < .25 ? '#b9d0ff' : '#eef2ff'; x.globalAlpha = clamp(1.15 - mg * .15, .08, 1); x.lineWidth = Math.max(.7, 3.4 - mg * .5); x.beginPath(); x.arc(W / 2, H * .5, Math.max(d, .5), a - 149 * .25 * Math.PI / 180, a); x.stroke(); } x.globalAlpha = 1;
}

/* ───────── 천문대 그림 ───────── */
function mapSVG() {
  const T = (x, y, t, a = 'middle', s = 25) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${s}">${t}</text>`, rail = [], st = [];
  for (let i = 0; i <= 8; i++) rail.push(`M${620 + i * 20.5} ${178 + i * 33}v-27`); for (let i = 0; i < 18; i++) st.push(`M${620 + i * 9.6} ${181 + i * 15.4}h12`);
  const inner = [[180, 268], [268, 356], [356, 444]].map(([a, b], i) => { const [l, r] = i % 2 ? [446, 396] : [396, 446]; return `M${l} ${b}L${r} ${a + 4}M${l + 13} ${b}L${r + 13} ${a + 4}`; }).join('');
  return `<svg id="mapsvg" viewBox="60 30 830 470" fill="none" stroke="#33363f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="옆에서 본 천문대 단면"><defs><filter id="wob" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="4"/></filter></defs>
<g filter="url(#wob)"><path d="M140 444V180H620V444M140 356H620M140 268H620M70 444H880"/><path d="M196 180V158H384V180M190 158H390M204 158a86 86 0 0 1 172 0M268 76l-9 80M300 74l-4 82"/><path d="M284 154l34-52 11 7-33 50M296 160v20" stroke-width="2"/><path d="M414 180v-20M454 180v-20M494 180v-20M534 180v-20M574 180v-20M614 180v-20M410 160H620"/>
<path d="M232 356V444M382 268V444M474 268V444"/><path d="M382 268V180M474 268V180M474 356V268M520 268V356M568 268V356" stroke-width="2"/><path d="M166 444V398H206V444M250 444V398H286V444M604 444V402H620" stroke-width="2"/><path d="M500 414h74M508 414v30M566 414v30M518 414v-10h24v10M552 412l4-7h12" stroke-width="2"/>
<path d="${inner}" stroke-width="1.8"/><path d="M620 178L786 446M620 151L788 422"/><path d="${rail.join('')}${st.join('')}" stroke-width="1.7"/><path d="M802 444V384H872V444M794 384L837 370L880 384"/><path d="M824 444V404H848V444" stroke-width="1.8"/></g>
<circle cx="702" cy="284" r="7.5" fill="#b03a28" stroke="none"/><circle cx="702" cy="284" r="14" stroke="#b03a2866" stroke-width="1.6"/>
<g fill="#2b2e36" stroke="none" font-family="Pencil,Ui,sans-serif">${T(400, 92, '돔')}${T(530, 146, '옥상 관측대')}${T(262, 232, '기계실')}${T(262, 320, '강의실')}${T(497, 320, '방')}${T(544, 320, '방')}${T(594, 320, '방')}${T(186, 388, '현관', 'middle', 21)}${T(334, 414, '식당')}${T(268, 388, '뒷문', 'middle', 21)}${T(530, 388, '관리실')}${T(646, 398, '옆문', 'middle', 21)}${T(428, 212, '안쪽', 'middle', 19)}${T(428, 232, '계단', 'middle', 19)}${T(726, 280, '빨간 유도등', 'start')}${T(676, 222, '철계단', 'start')}${T(832, 358, '가스 창고')}${T(112, 410, '1층')}${T(112, 322, '2층')}${T(112, 234, '3층')}${T(730, 478, '마당')}</g></svg>`;
}

/* ───────── 결말 ───────── */
async function record() {
  const ul = D.letters.req.b.find(b => b.k === 'ul').l, i = ul.findIndex(s => s.t.includes('바로 의식을')), t = ul[i].t, k = t.indexOf('바로 의식을'), q = D.letters.fin.b.find(b => b.k === 'q').l[0].t;
  $('#record').innerHTML = `<article class="paper rec p-req"><ul class="ul">${ul.map((s, n) => n === i ? `<li>${esc(t.slice(0, k))}<span class="cut" role="button" tabindex="0">${esc(t.slice(k))}</span></li>` : `<li>${esc(s.t)}</li>`).join('')}</ul><p class="new"></p><div class="row" style="justify-content:flex-end;min-height:50px"><span class="tip" style="color:#5a5c64">사실이 아닌 말 위로 연필을 긋는다</span></div></article>`;
  await go('record'); const c = $('.cut'), rec = $('.rec'); let w = 0, on = false, done = false, tk = 0;
  const fin = async () => { if (done) return; done = true; while (w < 100) { w = Math.min(100, w + 5); c.style.setProperty('--w', w + '%'); await wait(22); } $('.rec .tip').remove(); await wait(700); await pencilType($('.rec .new'), q, 95); await wait(500); $('.rec .row').innerHTML = '<button class="btn">묶음에 끼운다</button>'; $('.rec .btn').onclick = () => { S.end = 4; save(); snd.paper(); go('desk'); }; };
  const at = e => { const r = [...c.getClientRects()], j = r.findIndex(b => e.clientY >= b.top - 14 && e.clientY <= b.bottom + 14); if (j < 0) return; const tot = r.reduce((a, b) => a + b.width, 0), before = r.slice(0, j).reduce((a, b) => a + b.width, 0), p = (before + clamp(e.clientX - r[j].left, 0, r[j].width)) / tot * 100; if (p > w && p < w + 34) { w = p; c.style.setProperty('--w', w + '%'); if (w - tk > 6) { tk = w; snd.pencil(1); } if (w > 92) fin(); } };
  rec.onpointerdown = e => { on = true; at(e); }; rec.onpointermove = e => { if (on && !done) at(e); }; rec.onpointerup = e => { on = false; if (!done && w > 55) fin(); }; c.onclick = () => { if (w < 12) fin(); }; c.onkeydown = e => { if (e.key === 'Enter') fin(); };
}
function bundle() {
  const c = cover(), b = document.createElement('div'), w = c.w * .135, h = w * .72; b.className = 'bundle'; b.setAttribute('role', 'button'); b.tabIndex = 0; b.setAttribute('aria-label', '묶음을 남길 것 상자에 넣기');
  b.innerHTML = [-3, 2, -1.2, .8, 0].map((r, i) => `<i style="background-color:${[ENV.eh, ENV.jh, ENV.ng, ENV.ms, '#a5875a'][i]};transform:rotate(${r}deg) translateY(${(4 - i) * 2}px)"></i>`).join('') + `<b style="left:0;right:0;top:46%;height:2.5px"></b><b style="top:0;bottom:0;left:49%;width:2.5px"></b>`;
  const X = c.w * .42 - w / 2, Y = c.h * .72; Object.assign(b.style, { width: w + 'px', height: h + 'px', left: X + 'px', top: Y + 'px' }); $('#room').append(b);
  const k = LAYOUT.hot.keep, tx = (k[0] + k[2]) / 2 * c.w - X - w / 2, ty = k[1] * c.h - Y; let f = null, dx = 0, dy = 0, done = false;
  const put = async () => { if (done) return; done = true; b.classList.add('fly'); b.style.transform = `translate(${tx}px,${ty}px) scale(.72,.5)`; snd.paper(); await wait(calm ? 200 : 1000); snd.mail(); b.remove(); S.end = 5; save(); $('#fade').classList.add('on'); await wait(1600); drawDesk(); await wait(500); $('#fade').classList.remove('on'); };
  b.onpointerdown = e => { f = [e.clientX, e.clientY]; b.setPointerCapture(e.pointerId); snd.paper(.5); }; b.onpointermove = e => { if (!f || done) return; dx = e.clientX - f[0]; dy = e.clientY - f[1]; b.style.transform = `translate(${dx}px,${dy}px)`; };
  b.onpointerup = e => { if (!f) return; f = null; const tap = Math.hypot(dx, dy) < 8, near = Math.hypot(dx - tx, dy - ty) < c.w * .13; if (tap || near) put(); else { b.style.transition = 'transform .3s'; b.style.transform = ''; setTimeout(() => b.style.transition = '', 320); } dx = dy = 0; }; b.onkeydown = e => { if (e.key === 'Enter') put(); }; bundle.put = put;
}
let busy = false;
async function lastNight() {
  if (busy) return; busy = true; $('#desk').classList.add('quiet'); $('#spots').innerHTML = ''; $('#gear').hidden = true; toggleLamp(false); sky.set(3.9);
  await wait(calm ? 800 : 4200); const box = $('#call'); box.className = 'scene'; box.innerHTML = ''; let on = true, rings = 0, choice = null;
  const h = LAYOUT.hot.phone, ph = document.createElement('div'); Object.assign(ph.style, { position: 'absolute', left: (h[0] - .02) * 100 + '%', top: (h[1] - .02) * 100 + '%', width: (h[2] - h[0] + .04) * 100 + '%', height: (h[3] - h[1] + .04) * 100 + '%', background: 'radial-gradient(closest-side,#bcd0ff4d,#bcd0ff00)', opacity: 0, transition: 'opacity .15s' }); $('#spots').append(ph);
  const ring = async () => { while (on && rings < 23) { rings++; snd.bell(0, .9); ph.style.opacity = 1; setTimeout(() => ph.style.opacity = 0, 900); for (let i = 0; i < 15 && on; i++) await wait(100); } };
  const rg = ring(); await wait(2400); box.innerHTML = '<div class="row"><button class="btn">받는다</button><button class="btn">받지 않는다</button></div>'; box.classList.add('on'); const [y, n] = $$('button', box);
  await new Promise(r => { y.onclick = () => { choice = 'y'; r(); }; n.onclick = () => { choice = 'n'; r(); }; rg.then(() => { choice ??= 'n'; r(); }); });
  box.classList.remove('on');
  if (choice === 'y') {
    on = false; await wait(260); snd.click(); await wait(600); snd.breath(); await wait(calm ? 500 : 4300); box.classList.add('top'); box.innerHTML = '<blockquote></blockquote>'; box.classList.add('on'); await pencilType($('blockquote', box), D.child, 95); await wait(700);
    const f = document.createElement('form'); f.innerHTML = '<input id="answer" type="text" maxlength="80" autocomplete="off" aria-label="대답" placeholder="대답을 적는다"><button class="btn">대답한다</button>'; box.append(f); await new Promise(r => f.onsubmit = e => { e.preventDefault(); $('#answer').blur(); f.remove(); r(); }); await wait(700); snd.click(); box.classList.remove('on'); await wait(1500);
  } else { let skip = false; const sk = () => skip = true; setTimeout(() => addEventListener('pointerdown', sk, { once: true }), 5000); while (on && rings < 23 && !skip) await wait(150); on = false; await rg; await wait(2600); }
  S.step = 'done'; S.L = 'req'; S.R = 'fin'; save(); $('#fade').style.transition = 'opacity 2.6s'; $('#fade').classList.add('on'); await wait(calm ? 200 : 2900); lampOn = true; $('#desk').classList.remove('quiet'); busy = false; ending();
}
async function ending() {
  await go('title', false); $('.t-menu').innerHTML = ''; $('.t-sub').style.opacity = 0; $('.t-box').style.opacity = 0; await wait(300); $('#fade').classList.remove('on'); await wait(calm ? 200 : 3000);
  $('.t-box').style.transition = 'opacity 3s'; $('.t-box').style.opacity = 1; await wait(calm ? 200 : 4500); $('#fade').style.transition = ''; $('.t-sub').style.opacity = ''; drawTitle();
}

/* ───────── 설정 ───────── */
function settings() {
  const seg = (k, o) => `<div class="seg">${o.map(([v, n]) => `<button data-cfg="${k}" data-v="${v}" aria-pressed="${String(CFG[k]) === String(v)}">${n}</button>`).join('')}</div>`, full = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  modal(`<div class="panel"><h2>설정</h2><div class="setl"><span>소리</span>${seg('snd', [[true, '켜기'], [false, '끄기']])}</div><div class="setl"><span>소리 크기</span>${seg('vol', [[1, '작게'], [2, '보통'], [3, '크게']])}</div><div class="setl"><span>편지 글자 크기</span>${seg('size', [[0, '작게'], [1, '보통'], [2, '크게']])}</div><div class="setl"><span>편지 글씨체</span>${seg('plain', [[false, '손글씨'], [true, '읽기 편한 글씨']])}</div>${full ? '<div class="setl"><span>화면</span><div class="seg"><button data-act="full">전체 화면</button></div></div>' : ''}<div class="row"><button class="lnk" data-act="totitle">제목 화면으로</button><button class="btn" data-act="close">닫기</button></div><p class="credit">진행 상황은 이 기기의 브라우저에 자동으로 저장된다.</p></div>`);
}

/* ───────── 누르기 ───────── */
const ACT = {
  new() { if (hasSave) return drawTitle(true); start(); }, wipe() { S = fresh(); start(); }, nowipe() { drawTitle(); }, cont() { snd.click(); drawDesk.key = null; sky.set(moonGoal(), true); lampOn = true; go('desk'); },
  set: settings, close: closeModal, desk() { snd.paper(.6); solo = null; go('desk'); }, note() { S.R = 'note'; if (S.L === 'note') S.L = 'req'; solo = null; snd.paper(.6); drawTable(); },
  totable() { closeModal(); S.L = 'ms1'; S.R = 'jh1'; go('table'); }, send: ask, openmail() { closeModal(); openMail(); }, check,
  totitle() { closeModal(); solo = null; go('title'); },
  full() { const d = document, e = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else (e.requestFullscreen || e.webkitRequestFullscreen).call(e)?.catch?.(() => toast('이 화면에서는 전체 화면을 쓸 수 없다.')); },
};
function start() { S = fresh(); save(); snd.click(); drawDesk.key = null; lampOn = true; for (const k in scrolls) delete scrolls[k]; sky.set(-3.75, true); go('desk'); }
addEventListener('click', e => {
  if (performance.now() - suppress < 60) return; const q = s => e.target.closest?.(s); let t;
  if (t = q('#pick [data-do]')) return doPick(t.dataset.do);
  if (t = q('.s[data-i]')) return showPick(t); if (!q('#pick')) hidePick();
  if (t = q('[data-act]')) return ACT[t.dataset.act]?.(); if (t = q('[data-spot]')) { if (t.dataset.spot === 'keep') return bundle.put?.(); return onSpot(t.dataset.spot); }
  if (t = q('[data-pick]')) return picker(t.dataset.pick); if (t = q('[data-open]')) return openDoc(t.dataset.side, t.dataset.open);
  if (t = q('[data-solo]')) { solo = solo ? null : t.dataset.solo; return drawTable(); } if (t = q('[data-tab]')) { S.tab = t.dataset.tab; snd.paper(.5); save(); return refreshNote(); }
  if (t = q('[data-clear]')) { S[t.dataset.clear] = null; save(); return drawTray(); } if (t = q('[data-to]')) { S.to = t.dataset.to; snd.tick(); save(); return drawTray(); }
  if (t = q('[data-lay]')) return place(t.dataset.lay); if (t = q('[data-put]')) return putBlank(t.dataset.put); if (t = q('[data-drop]')) { S.kept = S.kept.filter(i => i !== t.dataset.drop); save(); drawPane('L'); return drawPane('R'); }
  if (t = q('[data-find]')) { const i = t.dataset.find, d = i.split(':')[0], side = S.L === 'note' ? 'R' : 'L'; S[side] = d; save(); if (scene !== 'table') return; drawPane(side); const s = $(`#${side} .s[data-i="${i}"]`); s?.scrollIntoView({ block: 'center' }); s?.classList.add('sel'); return; }
  if (t = q('[data-hint]')) { S.hints[t.dataset.hint] = (S.hints[t.dataset.hint] ?? 0) + 1; snd.pencil(); save(); return refreshNote(); }
  if (t = q('[data-dial]')) { const [j, i, d] = t.dataset.dial.split(',').map(Number), m = [3, 10, 6, 10][i]; S.dial[j][i] = (S.dial[j][i] + d + m) % m; result = ''; snd.tick(); save(); return refreshNote(); }
  if (t = q('[data-blank]')) { const k = t.dataset.blank, b = stg().f[k]; if (b.s) { aim = aim === k ? null : k; openOpt = null; if (aim) toast('편지에서 문장을 누르면 이 칸에 넣을 수 있다.'); } else { openOpt = openOpt === k ? null : k; aim = null; } snd.tick(); return refreshNote(); }
  if (t = q('[data-opt]')) { (S.fill[S.stage] ??= {})[openOpt] = t.dataset.opt; openOpt = null; result = ''; snd.pencil(); save(); return refreshNote(); }
  if (t = q('[data-card]')) { const c = +t.dataset.card, h = t.closest('.hole'); if (selCard !== null && selCard !== c && h) return moveCard(selCard, h.dataset.slot); selCard = selCard === c ? null : c; snd.tick(); return refreshNote(); }
  if ((t = q('[data-slot]')) && selCard !== null) return moveCard(selCard, t.dataset.slot);
  if (t = q('[data-cfg]')) { const v = t.dataset.v; CFG[t.dataset.cfg] = v === 'true' ? true : v === 'false' ? false : +v; applyCfg(); snd.tick(); settings(); if (scene === 'table') drawTable(); return; }
  if (e.target.id === 'modal' && $('.panel', e.target) && !$('.reply', e.target)) closeModal();
});
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#pick').hidden) return hidePick(); if (!$('#modal').hidden) return closeModal(); if (scene === 'table') return ACT.desk(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.s')) { e.preventDefault(); showPick(e.target); $('#pick button').focus(); }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && scene === 'table' && $('.p-photos') && e.target.type !== 'range') { e.preventDefault(); $(`[data-ph="${e.key === 'ArrowLeft' ? -1 : 1}"]`).click(); }
});
document.addEventListener('scroll', e => { const t = e.target; if (t === document) scrollTo(0, 0); else if (t === document.body || t.classList?.contains('scene')) t.scrollTo(0, 0); }, true);
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { hidePick(); applyCfg(); sky.size(); layout(); if (scene === 'desk' && !busy) drawDesk(); }, 120); });
addEventListener('gesturestart', e => e.preventDefault()); addEventListener('dblclick', e => e.preventDefault());
document.addEventListener('contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); });

/* ───────── 시작 ───────── */
load(); applyCfg(); window.claude?.hot?.snapshot?.(() => ({ umbra: S }));
const moonReady = sky.init(); layout(); drawTitle(); $('#title').classList.add('on'); $('#gear').hidden = true;
// 책상 그림을 미리 풀어 둔다
for (const k in ASSETS) if (/^(desk|p_)/.test(k)) { const i = new Image(); i.src = ASSETS[k]; i.decode?.().catch(() => { }); }
}
