{
const STEPS = window.STEPS || {};
const D = Object.assign({ units: [], notes: [], ox: [], cards: [], blanks: [], quiz: [], passages: {}, exam: { date: '' } }, window.DATA || {});
const app = document.getElementById('app');
const ctaEl = document.getElementById('cta');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = window.MD;
const NUM = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮'.split('');
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = s => String(s).replace(/[\s.,'"‘’“”·~\-()]/g, '');

const sv = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const I = {
  back: sv('<path d="M15 5l-7 7 7 7" stroke-width="2.2"/>'),
  chev: sv('<path d="M9 6l6 6-6 6"/>', 'class="chev"'),
  ok: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  no: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
  flag: sv('<path d="M6 4h12v17l-6-4-6 4z"/>'),
  book: sv('<path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z"/>'),
  check: sv('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>'),
  blank: sv('<path d="M4 7h5M15 7h5M4 12h3M17 12h3M4 17h9"/><rect x="9.5" y="5" width="5" height="4" rx="1"/><rect x="7.5" y="10" width="9" height="4" rx="1"/>'),
  list: sv('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="5" cy="6" r="1.2"/><circle cx="5" cy="12" r="1.2"/><circle cx="5" cy="18" r="1.2"/>'),
  redo: sv('<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6"/><path d="M4 4v4.6h4.6"/>'),
  timer: sv('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/>'),
  stairs: sv('<path d="M4 20h5v-5h5v-5h5V5"/>'),
  bolt: sv('<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>'),
};

/* ---------- 기록 (브라우저에 저장, Claude에서 열면 계정으로 동기화) ---------- */
const KEY = 'phys-v1';
let store = {};
try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { store = {}; }
store.r = store.r || {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };
const rec = id => store.r[id];
const mark = (id, ok) => { const o = store.r[id] || { n: 0 }; o.n++; o.ok = !!ok; o.w = !ok; o.t = Date.now(); store.r[id] = o; save(); pushAll(); };
const toggleFlag = id => { const o = store.r[id] || { n: 0 }; o.f = !o.f; o.ft = Date.now(); store.r[id] = o; save(); pushAll(); return o.f; };

/* 두 기록 합치기: 문항마다 더 나중에 푼 쪽, 헷갈림 표시는 더 나중에 누른 쪽을 따른다. dst가 바뀌면 true */
function mergeInto(dst, r) {
  let changed = false;
  for (const [id, b] of Object.entries(r || {})) {
    if (!b || typeof b !== 'object') continue;
    const a = dst[id];
    if (!a) { dst[id] = Object.assign({}, b); changed = true; continue; }
    const o = Object.assign({}, a);
    o.n = Math.max(a.n || 0, b.n || 0);
    if ((b.t || 0) > (a.t || 0)) { o.ok = b.ok; o.w = b.w; o.t = b.t; }
    if ((b.ft || 0) > (a.ft || 0)) { o.f = b.f; o.ft = b.ft; }
    if (JSON.stringify(o) !== JSON.stringify(a)) { dst[id] = o; changed = true; }
  }
  return changed;
}
const mergeIn = r => mergeInto(store.r, r);

/* 기록 옮기기 코드: 'KG1' + gzip + base64url (gzip이 없으면 'KG0' + base64url) */
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); const b = atob(s + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); };
const pipe = (u8, T) => new Response(new Blob([u8]).stream().pipeThrough(new T('gzip'))).arrayBuffer().then(b => new Uint8Array(b));
async function exportCode() {
  const raw = new TextEncoder().encode(JSON.stringify(store.r));
  try { return 'KG1' + b64(await pipe(raw, CompressionStream)); } catch (e) { return 'KG0' + b64(raw); }
}
async function importCode(code) {
  code = (code || '').replace(/\s+/g, '');
  const m = /^KG([01])([A-Za-z0-9_-]+)$/.exec(code);
  if (!m) throw new Error('code');
  let u8 = unb64(m[2]);
  if (m[1] === '1') u8 = await pipe(u8, DecompressionStream);
  return JSON.parse(new TextDecoder().decode(u8));
}

/* 홈 화면이 떠 있고 창이 열려 있지 않을 때만 다시 그린다 */
const refreshHome = () => { if (!location.hash.slice(1) && !document.querySelector('.dlg')) home(); };

/* Claude 계정 동기화 (Claude 링크에서 열었을 때만) */
const sync = {
  on: false, state: 'off', doc: null, t: 0,
  push() {
    if (!this.doc) return;
    clearTimeout(this.t);
    this.t = setTimeout(() => {
      this.t = 0;
      this.doc.set({ j: JSON.stringify(store.r), at: Date.now() }).then(() => { this.state = 'ok'; }, () => { this.state = 'err'; });
    }, 1500);
  },
  pull(snap) {
    if (!snap || !snap.exists) return false;
    let r; try { r = JSON.parse(snap.data().j || '{}'); } catch (e) { return false; }
    const changed = mergeIn(r);
    if (changed) save();
    return changed;
  },
  async start() {
    const use = window.claude && window.claude.use;
    if (typeof use !== 'function') return;
    try {
      const [db, user] = await Promise.all([use('db'), use('user')]);
      if (!db || !user) return;
      const id = await user.id();
      if (!id) return;
      this.doc = db.doc('data/users/' + id + '/progress');
      this.on = true; this.state = 'wait';
      refreshHome();
      const first = await this.doc.get();
      this.pull(first);
      this.state = 'ok';
      // 이 기기에만 있던 기록이 있으면 올린다
      const remote = first && first.exists ? first.data().j : '';
      if (remote !== JSON.stringify(store.r)) this.push();
      refreshHome();
      this.doc.onSnapshot(s => {
        if (s.metadata && s.metadata.hasPendingWrites) return;
        if (this.pull(s)) refreshHome();
      }, () => { this.state = 'err'; });
    } catch (e) { this.state = 'err'; this.on = !!this.doc; }
  },
};

/* GitHub Gist 동기화 (GitHub 페이지처럼 Claude 밖에서 열었을 때): 내 계정의 비공개 Gist 하나에 기록을 둔다 */
const GKEY = 'phys-gist', GDESC = '물리 시험 복습 기록 (phys-sync)', GFILE = 'phys-progress.json';
const gist = {
  cfg: null, state: 'off', last: 0, t: 0, busy: null, again: false, timer: 0,
  load() { try { this.cfg = JSON.parse(localStorage.getItem(GKEY)) || null; } catch (e) { this.cfg = null; } return this.cfg; },
  async api(path, opt = {}) {
    const r = await fetch('https://api.github.com' + path, Object.assign({ cache: 'no-store' }, opt, {
      headers: { Authorization: 'Bearer ' + this.cfg.token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
    }));
    if (r.status === 401 || r.status === 403 || r.status === 404) { const e = new Error('auth'); e.auth = true; throw e; }
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  },
  body: () => JSON.stringify({ files: { [GFILE]: { content: JSON.stringify({ v: 1, r: store.r }) } } }),
  async find() { // 이미 만든 기록 Gist가 있으면 그걸 쓰고, 없으면 비공개로 새로 만든다
    for (let page = 1; page <= 10; page++) {
      const list = await this.api('/gists?per_page=100&page=' + page);
      const g = list.find(x => x.description === GDESC && x.files && x.files[GFILE]);
      if (g) return g.id;
      if (list.length < 100) break;
    }
    const g = await this.api('/gists', { method: 'POST', body: JSON.stringify(Object.assign(JSON.parse(this.body()), { description: GDESC, public: false })) });
    return g.id;
  },
  async connect(input) {
    input = (input || '').trim();
    let cfg = null;
    if (/^KGL[A-Za-z0-9_-]+$/.test(input)) { try { cfg = JSON.parse(new TextDecoder().decode(unb64(input.slice(3)))); } catch (e) {} }
    else if (/^(ghp_|github_pat_|gho_)[A-Za-z0-9_]+$/.test(input)) cfg = { token: input };
    if (!cfg || !cfg.token) throw new Error('format');
    this.cfg = cfg;
    try {
      if (!cfg.id) cfg.id = await this.find();
      await this.round(true);
      if (this.state !== 'ok') throw new Error(this.state);
    } catch (e) { this.cfg = null; this.state = 'off'; throw e; }
    localStorage.setItem(GKEY, JSON.stringify(cfg));
    this.watch();
  },
  disconnect() { localStorage.removeItem(GKEY); this.cfg = null; this.state = 'off'; clearInterval(this.timer); },
  code() { return 'KGL' + b64(new TextEncoder().encode(JSON.stringify(this.cfg))); },
  async read() {
    const g = await this.api('/gists/' + this.cfg.id);
    const f = g.files && g.files[GFILE];
    if (!f) return {};
    const txt = f.truncated ? await fetch(f.raw_url, { cache: 'no-store' }).then(r => r.text()) : f.content;
    try { return JSON.parse(txt).r || {}; } catch (e) { return {}; }
  },
  /* 한 번 맞추기: 받아서 합치고, 저쪽에 없는 게 있으면 올린다 */
  round(quiet) {
    if (!this.cfg || !this.cfg.id) return Promise.resolve();
    if (this.busy) { this.again = true; return this.busy; }
    this.busy = (async () => {
      try {
        const remote = await this.read();
        if (mergeIn(remote)) save();
        if (mergeInto(JSON.parse(JSON.stringify(remote)), store.r)) await this.api('/gists/' + this.cfg.id, { method: 'PATCH', body: this.body() });
        this.state = 'ok'; this.last = Date.now();
      } catch (e) { this.state = e.auth ? 'auth' : 'err'; }
      this.busy = null;
      if (!quiet) refreshHome();
      if (this.again) { this.again = false; return this.round(quiet); }
    })();
    return this.busy;
  },
  push() { if (!this.cfg) return; clearTimeout(this.t); this.t = setTimeout(() => { this.t = 0; this.round(); }, 2000); },
  watch() {
    clearInterval(this.timer);
    this.timer = setInterval(() => { if (document.visibilityState === 'visible') this.round(); }, 60000);
  },
  start() {
    if (!this.load()) return;
    this.state = 'wait';
    this.round();
    this.watch();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') this.round(); });
    // 올리기 전에 닫혀도 기록은 이 기기에 남아 있고, 다음에 열 때 올라간다
  },
};
const pushAll = () => { sync.push(); gist.push(); };
const inClaude = () => !!(window.claude && typeof window.claude.use === 'function');
const syncText = () => {
  if (sync.on) return { err: '동기화가 잠시 안 되고 있어요', wait: '기록 불러오는 중' }[sync.state] || 'Claude 계정으로 기록이 동기화돼요';
  if (gist.cfg) return { err: '동기화가 잠시 안 되고 있어요', wait: '기록 불러오는 중', auth: 'GitHub 연결이 끊겼어요. 다시 연결해 주세요' }[gist.state] || 'GitHub로 기록이 자동 동기화돼요';
  return '기록은 이 브라우저에만 저장돼요';
};

/* ---------- 문제 목록 ---------- */
const uTitle = id => (D.units.find(u => u.id === id) || {}).title || '';
const KIND = { ox: 'OX', card: '공식 카드', mc: '객관식', short: '단답형', essay: '서술형', blank: '공식 빈칸' };
const tagOf = it => it.no || KIND[it.kind];
const items = [];
D.ox.forEach(x => items.push(Object.assign({}, x, { kind: 'ox' })));
D.cards.forEach(x => items.push(Object.assign({}, x, { kind: 'card' })));
D.quiz.forEach(x => items.push(Object.assign({}, x, { kind: x.type })));
D.blanks.forEach(sh => {
  let k = 0;
  sh.parsed = sh.lines.map(line => {
    let type = 'p', s = line;
    if (s.startsWith('# ')) { type = 'h'; s = s.slice(2); } else if (s.startsWith('- ')) { type = 'li'; s = s.slice(2); }
    const parts = s.split(/\{\{(.+?)\}\}/g).map((t, i) => i % 2 ? { id: `${sh.id}-${k++}`, ans: t.split('|')[0], alts: t.split('|') } : t);
    return { type, parts };
  });
  sh.parsed.forEach((ln, li) => ln.parts.forEach(p => { if (typeof p === 'object') items.push({ id: p.id, kind: 'blank', unit: sh.unit, sheet: sh, line: li, ans: p.ans }); }));
});
/* 변형 문제(…-v68a)는 원래 문제(…-q68)를 접어서 같이 보여 준다 */
items.forEach(it => { const m = /^(.+)-v(\d+)[a-z]$/.exec(it.id || ''); if (m) it.base = D.quiz.find(q => q.id === `${m[1]}-q${m[2]}`); });
const byKind = k => items.filter(i => i.kind === k);
const wrongList = () => items.filter(i => { const r = rec(i.id); return r && (r.w || r.f); });

const textOf = it => it.kind === 'card' ? it.term : it.kind === 'blank' ? lineText(it.sheet.parsed[it.line], it.id) : it.q;
const ansOf = it => ({ ox: () => (it.a ? 'O' : 'X'), card: () => it.def, mc: () => `${NUM[it.a - 1]} ${it.choices[it.a - 1]}`, short: () => it.a.join(', '), essay: () => it.a, blank: () => it.ans })[it.kind]();
const tblHtml = t => `<div class="tbl"><table><thead><tr>${t[0].map(c => `<th>${md(c)}</th>`).join('')}</tr></thead><tbody>${t.slice(1).map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
/* 화법 지문: 한 번 펼친 지문은 같은 지문 문제로 넘어가도 펼친 채로 둔다 */
const psgOpen = new Set();
const spk = h => h.replace(/^([^\s:　][^:]{0,11}):\s/, '<b class="spk">$1</b> ');
const psgPart = x => typeof x === 'string' ? `<p>${spk(md(x))}</p>` : x.h ? `<p class="psg-h">${md(x.h)}</p>` : x.g ? `<div class="brk"><span class="brk-k">[${esc(x.g)}]</span>${x.parts.map(psgPart).join('')}</div>` : '';
const psgHtml = (id, open) => { const p = D.passages[id]; if (!p) return ''; return `<details class="psg" data-psg="${esc(id)}" ${open || psgOpen.has(id) ? 'open' : ''}><summary><span class="psg-k">지문</span><span class="psg-t"><b>${md(p.title)}</b><small>${esc(p.src)}</small></span>${I.chev}</summary><div class="psg-b">${p.lead ? `<p class="psg-lead">${md(p.lead)}</p>` : ''}${p.parts.map(psgPart).join('')}</div></details>`; };
const imgs = it => (Array.isArray(it.img) ? it.img : it.img ? [it.img] : []).map(f => `<img class="fig" src="img/${esc(f)}.png" alt="문제 그림" loading="lazy">`).join('');
const boxHtml = it => it.box ? `<div class="box"${it.bl ? ` data-l="${esc(it.bl)}"` : ''}>${md(it.box)}</div>` : '';
const baseHtml = b => `<details class="psg"><summary><span class="psg-k">원래 문제</span><span class="psg-t"><b>${esc(b.no || '')}</b><small>${esc(uTitle(b.unit))}</small></span>${I.chev}</summary><div class="psg-b"><p>${md(b.q)}</p>${imgs(b)}${b.tbl ? tblHtml(b.tbl) : ''}${boxHtml(b)}</div></details>`;
const extra = it => `${it.base ? baseHtml(it.base) : ''}${imgs(it)}${it.psg ? psgHtml(it.psg) : ''}${it.tbl ? tblHtml(it.tbl) : ''}${boxHtml(it)}`;
function lineText(ln, hideId) { return ln.parts.map(p => typeof p === 'string' ? p : p.id === hideId ? '(　　)' : p.ans).join(''); }

/* ---------- 화면 틀 ---------- */
let H = {};
let timerId = 0;
const SPLIT = matchMedia('(min-width:1000px) and (min-aspect-ratio:1/1)');
const wide = () => SPLIT.matches;
SPLIT.addEventListener('change', () => { if (H.redraw) H.redraw(); });
function render(html, cta = '', grey = false) {
  app.className = (grey ? 'grey' : '') + (html.includes('class="split"') ? ' two' : '');
  app.innerHTML = html;
  ctaEl.innerHTML = cta ? `<div>${cta}</div>` : '';
}
document.addEventListener('toggle', e => {
  const d = e.target;
  if (d.classList && d.classList.contains('psg')) d.open ? psgOpen.add(d.dataset.psg) : psgOpen.delete(d.dataset.psg);
}, true);
document.addEventListener('click', e => {
  const t = e.target.closest('[data-a]');
  if (!t || !H[t.dataset.a]) return;
  e.preventDefault();
  H[t.dataset.a](t.dataset.v, t);
});
const hd = (title, right = '') => `<header class="hd"><button class="ic" data-a="back" aria-label="뒤로">${I.back}</button><h1>${esc(title)}</h1>${right}</header>`;
const hdProg = (i, n) => `<header class="hd"><button class="ic" data-a="back" aria-label="뒤로">${I.back}</button><div class="prog"><i style="width:${n ? Math.round(i / n * 100) : 0}%"></i></div><span class="cnt">${Math.min(i + 1, n)}/${n}</span></header>`;
const goHome = () => { if (location.hash.length > 1) location.hash = ''; else route(); };
const top = () => window.scrollTo(0, 0);

/* ---------- 홈 ---------- */
function home() {
  H = {};
  let ok = 0, bad = 0;
  items.forEach(i => { const r = rec(i.id); if (r && r.n) r.ok ? ok++ : bad++; });
  const total = items.length, left = total - ok - bad, wn = wrongList().length;
  const [y, m, d] = (D.exam.date || '').split('-').map(Number);
  let title = '물리 시험 복습', when = '';
  if (y) {
    const ex = new Date(y, m - 1, d), t = new Date(); t.setHours(0, 0, 0, 0);
    const dd = Math.round((ex - t) / 864e5);
    title = dd > 0 ? `시험까지 <em>${dd}일</em><br>남았어요` : dd === 0 ? `오늘이<br><em>시험날</em>이에요` : '시험이 끝났어요';
    when = `${esc(D.exam.title || '시험')} · ${m}월 ${d}일 (${'일월화수목금토'[ex.getDay()]})`;
  }
  const pc = n => total ? (n / total * 100).toFixed(1) : 0;
  const mc = byKind('mc').length, sa = byKind('short').length + byKind('essay').length;
  const link = (href, icon, t, s) => `<a class="row" href="${href}" target="_blank" rel="noopener" style="--c:var(--blue);--s:var(--blueS);color:inherit;text-decoration:none"><span class="ico">${I[icon]}</span><span class="t"><b>${t}</b><span>${s}</span></span>${I.chev}</a>`;
  const row = (r, icon, t, s, badge = '', red = false) => `<button class="row" data-a="go" data-v="${r}" style="--c:var(${red ? '--red' : '--blue'});--s:var(${red ? '--redS' : '--blueS'})"><span class="ico">${I[icon]}</span><span class="t"><b>${t}</b><span>${s}</span></span>${badge}${I.chev}</button>`;
  render(`
    <div class="home-top"><p class="k">${when}</p><h1>${title}</h1></div>
    <div class="hgrid">
    <section class="card hg-stat">
      <p class="k" style="font-size:15px;color:var(--sub);font-weight:500">지금까지 푼 문제</p>
      <p class="stat-n">${ok + bad}<small>/ ${total}개</small></p>
      <div class="bar"><i style="width:${pc(ok)}%;background:var(--blue)"></i><i style="width:${pc(bad)}%;background:var(--red)"></i></div>
      <div class="legend"><span style="--c:var(--blue)">맞힘 ${ok}</span><span style="--c:var(--red)">틀림 ${bad}</span><span style="--c:var(--line)">안 푼 것 ${left}</span></div>
      <button class="sync" data-a="move"><span class="${(gist.state === 'auth' || gist.state === 'err' || sync.state === 'err') ? 'bad' : ''}">${syncText()}</span><b>${inClaude() ? '기록 옮기기' : gist.cfg ? '동기화 설정' : '자동 동기화 켜기'}</b></button>
    </section>
    <section class="card hg-study" style="padding:16px 12px 8px">
      <p class="ct" style="padding-left:8px">공부하기</p>
      ${row('notes', 'book', '개념 정리', `${D.units.length}개 단원`)}
      ${row('check', 'check', '개념 확인', `OX ${D.ox.length}개 · 공식 카드 ${D.cards.length}개`)}
      ${row('blanks', 'blank', '공식 빈칸', `${D.blanks.length}장 · 빈칸 ${byKind('blank').length}개`)}
      ${row('steps', 'stairs', '강조 문제 풀이', `한 단계씩 묻고 답하며 풀기 · ${D.quiz.filter(q => q.orig && STEPS[q.id]).length}문제`)}
      ${row('tips', 'bolt', '실전 팁', `이 말이 보이면 → 바로 이것 · ${tipCount()}개`)}
      ${row('quiz', 'list', '문제 풀기', `강조 문제 ${D.quiz.filter(q => q.orig).length}개 · 변형 문제 ${D.quiz.filter(q => !q.orig).length}개`)}
    </section>
    <section class="card" style="padding:16px 12px 8px">
      <p class="ct" style="padding-left:8px">점검하기</p>
      ${row('wrong', 'redo', '오답 노트', '틀린 문제와 헷갈림 표시한 문제', wn ? `<span class="badge">${wn}</span>` : '', true)}
      ${row('mock', 'timer', '모의고사', '시험처럼 한 번에 풀고 점수 보기')}
    </section>
    <section class="card" style="padding:16px 12px 8px;margin-bottom:12px">
      <p class="ct" style="padding-left:8px">종이로 공부하기</p>
      ${link('learn.html', 'book', '개념 학습지', '개념이 안 잡혔다면 여기부터 · A4 18쪽')}
      ${link('solve.html', 'stairs', '강조 문제 풀이 노트', '30문제 단계별 풀이와 생각 흐름, 실전 팁 · A4 34쪽')}
      ${link('print.html?orig', 'list', '강조 30문제 문제지', '선생님이 찝어 준 문제만 · 맨 뒤 빠른 정답 · A4 18쪽')}
      ${link('print.html', 'list', '문제 프린트', '강조 30문제와 변형 60문제 · A4 42쪽')}
    </section>
    </div>`, '', true);
  H.go = v => { location.hash = v; };
  H.move = async () => {
    const code = await exportCode();
    const tokenUrl = 'https://github.com/settings/tokens/new?scopes=gist&description=' + encodeURIComponent('물리 시험 복습 동기화');
    const gh = inClaude() ? '' : gist.cfg && gist.state !== 'auth' ? `
      <h3>자동 동기화 (GitHub)</h3>
      <p>${esc(syncText())}${gist.last ? ` · 마지막 ${new Date(gist.last).toTimeString().slice(0, 5)}` : ''}<br>다른 기기도 연결하려면 아래 연결 코드를 복사해서 그 기기의 같은 칸에 붙여 넣으세요. 이 코드는 비밀번호처럼 남에게 보내지 마세요.</p>
      <button class="btn sec sync-b" data-a="gcode">다른 기기용 연결 코드 복사</button>
      <div class="row2" style="margin-bottom:8px"><button class="btn sec" data-a="gnow">지금 맞추기</button><button class="btn sec" data-a="goff">연결 끊기</button></div>
      <hr class="sync-hr">` : `
      <h3>자동 동기화 켜기 (GitHub)</h3>
      ${gist.state === 'auth' ? '<p class="sync-msg">GitHub 토큰이 만료됐거나 지워졌어요. 새 토큰을 만들어 다시 연결해 주세요.</p>' : ''}<p>내 GitHub 계정의 비공개 Gist에 기록을 저장해서, 이 페이지를 여는 모든 기기가 자동으로 같은 기록을 써요. 처음 한 번만 하면 돼요.</p>
      <ol class="sync-steps">
        <li><a href="${tokenUrl}" target="_blank" rel="noopener">토큰 만들기 페이지</a>를 열어요. gist 권한만 체크돼 있어요.</li>
        <li>Expiration은 시험이 끝날 때까지(예: 30 days)로 두고, 맨 아래 <b>Generate token</b>을 눌러요.</li>
        <li><b>ghp_</b>로 시작하는 토큰을 복사해서 아래에 붙여 넣어요.</li>
      </ol>
      <p class="sync-k">토큰 또는 다른 기기의 연결 코드</p>
      <input class="sync-code" id="gh-in" placeholder="ghp_… 또는 KGL…" autocomplete="off" autocapitalize="off" spellcheck="false">
      <p class="sync-msg" id="gh-msg"></p>
      <button class="btn sync-b" data-a="gon">연결하기</button>
      <hr class="sync-hr">`;
    document.body.insertAdjacentHTML('beforeend', `<div class="dlg" role="dialog" aria-modal="true"><div>${gh}
      <h3>${inClaude() ? '기록 옮기기' : '기록 코드로 옮기기'}</h3>
      <p>${inClaude() ? '다른 주소(GitHub 페이지)로 기록을 옮길 때 써요. ' : 'Claude 링크와 기록을 주고받을 때 써요. '}여기 코드를 복사해서, 옮길 곳의 같은 칸에 붙여 넣으면 두 기록이 합쳐져요.</p>
      <p class="sync-k">이 기기의 기록 코드</p>
      <textarea class="sync-code" id="sync-out" readonly rows="3">${code}</textarea>
      <button class="btn sec sync-b" data-a="copy">코드 복사하기</button>
      <p class="sync-k">다른 곳의 코드 붙여 넣기</p>
      <textarea class="sync-code" id="sync-in" rows="3" placeholder="KG1로 시작하는 코드" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>
      <p class="sync-msg" id="sync-msg"></p>
      <div class="row2"><button class="btn sec" data-a="cancel">닫기</button><button class="btn" data-a="take">합치기</button></div>
    </div></div>`);
  };
  H.copy = async (v, b) => { b.textContent = await copyText(document.getElementById('sync-out').value) ? '복사했어요' : '코드를 길게 눌러 복사해 주세요'; };
  H.take = async () => {
    const msg = document.getElementById('sync-msg');
    try {
      const r = await importCode(document.getElementById('sync-in').value);
      const before = Object.keys(store.r).length;
      const changed = mergeIn(r);
      if (changed) { save(); pushAll(); }
      document.querySelector('.dlg')?.remove();
      route();
      toast(changed ? `기록을 합쳤어요 (${Object.keys(store.r).length - before}문항 새로 들어옴)` : '이미 같은 기록이에요');
    } catch (e) { msg.textContent = '코드를 읽지 못했어요. 끝까지 다 붙여 넣었는지 확인해 주세요.'; }
  };
  H.cancel = () => document.querySelector('.dlg')?.remove();
  H.gon = async (v, b) => {
    const msg = document.getElementById('gh-msg');
    b.disabled = true; b.textContent = '연결하는 중…'; msg.textContent = '';
    try {
      await gist.connect(document.getElementById('gh-in').value);
      document.querySelector('.dlg')?.remove(); home(); toast('GitHub 동기화를 켰어요');
    } catch (e) {
      b.disabled = false; b.textContent = '연결하기';
      msg.textContent = e.message === 'format' ? 'ghp_ 또는 KGL로 시작하는 값을 끝까지 붙여 넣어 주세요.' : e.auth || e.message === 'auth' ? '토큰이 맞지 않거나 gist 권한이 없어요. 토큰을 다시 만들어 주세요.' : '인터넷 연결을 확인하고 다시 눌러 주세요.';
    }
  };
  H.gcode = async (v, b) => {
    if (await copyText(gist.code())) { b.textContent = '복사했어요'; return; }
    b.insertAdjacentHTML('afterend', `<textarea class="sync-code" readonly rows="2" style="margin-bottom:8px">${esc(gist.code())}</textarea>`);
    b.textContent = '아래 코드를 길게 눌러 복사해 주세요';
  };
  H.gnow = async (v, b) => { b.textContent = '맞추는 중…'; await gist.round(true); document.querySelector('.dlg')?.remove(); home(); toast(gist.state === 'ok' ? '기록을 맞췄어요' : syncText()); };
  H.goff = () => { gist.disconnect(); document.querySelector('.dlg')?.remove(); home(); toast('이 기기의 GitHub 동기화를 껐어요. 기록은 그대로 남아 있어요'); };
}
const copyText = async t => {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
  const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
  ta.remove(); return ok;
};
const toast = t => { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2600); };

/* ---------- 단원 고르기 ---------- */
function picker({ title, sub, pool, seg, start, back }) {
  const units = D.units.filter(u => pool(u.id).length);
  let sel = new Set(units.map(u => u.id));
  const draw = () => {
    const n = units.filter(u => sel.has(u.id)).reduce((s, u) => s + pool(u.id).length, 0);
    render(`${hd('')}
      <p class="big">${title}</p>${sub ? `<p class="subt">${sub}</p>` : ''}
      ${seg ? seg.html() : ''}
      ${units.length ? `<p class="lbl">단원</p><div class="chips" style="padding-top:10px">${units.map(u => `<button class="chip ${sel.has(u.id) ? 'on' : ''}" data-a="chip" data-v="${esc(u.id)}" aria-pressed="${sel.has(u.id)}">${esc(u.title)}<small>${pool(u.id).length}</small></button>`).join('')}</div>`
        : '<div class="empty"><b>여기에 해당하는 문제가 없어요</b></div>'}`,
      `<button class="btn" data-a="start" ${n ? '' : 'disabled'}>${n}개 시작하기</button>`);
  };
  H = {
    back: back || goHome,
    chip: v => { sel.has(v) ? sel.delete(v) : sel.add(v); draw(); },
    seg: v => { seg.set(v); sel = new Set(units.filter(u => pool(u.id).length).map(u => u.id)); draw(); },
    start: () => start(items.filter(i => sel.has(i.unit) && pool(i.unit).includes(i))),
  };
  draw();
}
const segHtml = (opts, cur) => `<div class="seg" role="tablist">${opts.map(([v, t]) => `<button role="tab" class="${v === cur ? 'on' : ''}" data-a="seg" data-v="${v}" aria-selected="${v === cur}">${t}</button>`).join('')}</div>`;

/* ---------- 개념 정리 ---------- */
function notes() {
  render(`${hd('개념 정리')}<div style="padding:4px 12px">${D.units.map(u => `<button class="row" data-a="unit" data-v="${esc(u.id)}" style="padding-left:12px"><span class="t"><b>${esc(u.title)}</b><span>${esc(u.src || '')}</span></span>${I.chev}</button>`).join('') || '<div class="empty"><b>아직 정리가 없어요</b></div>'}</div>`);
  H = { back: goHome, unit: noteUnit };
}
function noteUnit(id) {
  const n = D.notes.find(x => x.unit === id) || { blocks: [] };
  const b = n.blocks.map(x =>
    x.h ? `<h2>${md(x.h)}</h2>` : x.p ? `<p>${md(x.p)}</p>` : x.list ? `<ul>${x.list.map(l => `<li>${md(l)}</li>`).join('')}</ul>` :
    x.ex ? `<div class="ex">${md(x.ex)}</div>` : x.warn ? `<div class="warn"><p class="k">헷갈리기 쉬워요</p>${md(x.warn)}</div>` :
    x.table ? tblHtml(x.table) : x.psg ? psgHtml(x.psg) : '').join('');
  const ox = items.filter(i => i.unit === id && (i.kind === 'ox' || i.kind === 'card'));
  render(`${hd(uTitle(id))}<article class="note pad">${b}</article>`, `${TIPS[id] ? '<button class="btn sec" data-a="tips">실전 팁</button>' : ''}${ox.length ? '<button class="btn" data-a="go">개념 확인하기</button>' : ''}`);
  H = { back: notes, go: () => session(shuffle(ox), { title: uTitle(id), back: () => noteUnit(id) }), tips: () => tips(id, { back: () => noteUnit(id) }) };
  top();
}

/* ---------- 개념 확인 / 문제 풀기 ---------- */
function check() {
  let mode = 'ox';
  picker({
    title: '어떤 걸로 확인할까요?', sub: 'OX는 바로 채점하고, 공식 카드는 직접 떠올려 보고 넘겨요.',
    seg: { html: () => segHtml([['ox', 'OX 퀴즈'], ['card', '공식 카드']], mode), set: v => { mode = v; } },
    pool: u => items.filter(i => i.unit === u && i.kind === mode),
    start: list => session(shuffle(list), { title: '개념 확인', back: check }),
  });
}
function quiz() {
  let mode = 'all';
  const ok = { all: () => true, orig: i => i.orig, vari: i => !i.orig };
  picker({
    title: '어느 단원을 풀까요?', sub: '쌤이 강조한 문제와, 같은 원리로 바꾼 변형 문제가 있어요. 고르면 바로 채점하고 해설을 보여 줘요.',
    seg: { html: () => segHtml([['all', '전체'], ['orig', '강조 문제'], ['vari', '변형 문제']], mode), set: v => { mode = v; } },
    pool: u => items.filter(i => i.unit === u && ['mc', 'short', 'essay'].includes(i.kind) && ok[mode](i)),
    start: list => session(shuffle(list), { title: '문제 풀기', back: quiz }),
  });
}

/* 한 문제씩 푸는 흐름 */
function session(list, { back, onEnd } = {}) {
  let i = 0, st = {};
  const results = [];
  const next = () => { i++; st = {}; i >= list.length ? result(list, results, { back, retry: w => session(w, { back }) }) : draw(); top(); };
  const finish = ok => { const it = list[i]; mark(it.id, ok); results.push({ it, ok }); st.done = true; st.ok = ok; };
  const fb = it => {
    const f = rec(it.id) && rec(it.id).f;
    return `<div class="fb"><p class="res ${st.ok ? '' : 'bad'}">${st.ok ? I.ok + '맞았어요' : I.no + '틀렸어요'}</p>
      ${it.kind === 'short' && !st.ok ? `<p class="exp">정답: <b>${esc(it.a.join(', '))}</b></p>` : ''}
      ${it.exp ? `<p class="exp">${md(it.exp)}</p>` : ''}${it.ex ? `<div class="ex">${md(it.ex)}</div>` : ''}
      ${it.kind === 'short' && !st.ok ? '<button class="linkb" data-a="override">내 답도 맞아요</button><br>' : ''}
      ${it.orig && STEPS[it.id] ? `<button class="btn sec stepb" data-a="steps">${I.stairs}단계별로 다시 풀어 보기</button>` : ''}
      <button class="flag ${f ? 'on' : ''}" data-a="flag">${I.flag}${f ? '헷갈림 표시함' : '헷갈림 표시'}</button></div>`;
  };
  const nextBtn = () => `<button class="btn" data-a="next">${i + 1 >= list.length ? '결과 보기' : '다음'}</button>`;
  function draw() {
    const it = list[i];
    const tag = `<p class="tag">${esc(uTitle(it.unit))} · ${esc(tagOf(it))}</p>`;
    let body = '', cta = '';
    if (it.kind === 'ox') {
      const c = v => !st.done ? '' : (v === it.a ? (st.pick === v ? 'on' : 'ans') : (st.pick === v ? 'bad' : ''));
      body = `${tag}<h2 class="q">${md(it.q)}</h2><div class="ox"><button class="${c(true)}" data-a="ox" data-v="1" ${st.done ? 'disabled' : ''}>O</button><button class="${c(false)}" data-a="ox" data-v="0" ${st.done ? 'disabled' : ''}>X</button></div>${st.done ? fb(it) : ''}`;
      cta = st.done ? nextBtn() : '';
    } else if (it.kind === 'mc') {
      const c = k => !st.done ? '' : k === it.a ? (st.pick === k ? 'on' : 'ans') : st.pick === k ? 'bad' : '';
      body = `${tag}<h2 class="q">${md(it.q)}</h2>${extra(it)}<!--R-->
        <div class="chs">${it.choices.map((ch, k) => `<button class="ch ${c(k + 1)}" data-a="mc" data-v="${k + 1}" ${st.done ? 'disabled' : ''}><span class="n">${NUM[k]}</span><span>${md(ch)}</span></button>`).join('')}</div>${st.done ? fb(it) : ''}`;
      cta = st.done ? nextBtn() : '';
    } else if (it.kind === 'short') {
      body = `${tag}<h2 class="q">${md(it.q)}</h2>${extra(it)}<!--R-->
        <input class="inp" id="sa" autocomplete="off" placeholder="답을 입력하세요" value="${esc(st.typed || '')}" ${st.done ? 'disabled' : ''} aria-label="답">${st.done ? fb(it) : ''}`;
      cta = st.done ? nextBtn() : '<button class="btn" data-a="sa">확인</button>';
    } else if (it.kind === 'essay') {
      body = `${tag}<h2 class="q">${md(it.q)}</h2>${extra(it)}<!--R-->
        <textarea class="ta" id="es" placeholder="답을 써 보세요. 안 써도 모범 답안은 볼 수 있어요." ${st.show ? 'disabled' : ''} aria-label="서술형 답">${esc(st.typed || '')}</textarea>
        ${st.show ? `<div class="fb"><div class="model"><p class="k">모범 답안</p>${md(it.a)}</div>${it.rubric ? `<p class="exp" style="margin-top:16px"><b>채점 기준</b>: 내 답에 다 들어 있나요?</p><ul class="rub">${it.rubric.map(r => `<li><span>${md(r)}</span></li>`).join('')}</ul>` : ''}</div>` : ''}`;
      cta = st.show ? '<button class="btn sec" data-a="self" data-v="0">빠진 게 있어요</button><button class="btn" data-a="self" data-v="1">다 맞았어요</button>' : '<button class="btn" data-a="show">모범 답안 보기</button>';
    } else if (it.kind === 'card' || it.kind === 'blank') {
      const card = it.kind === 'card';
      body = card
        ? `${tag}</div><button class="flash ${st.show ? 'flip' : ''}" data-a="show"><span class="term">${md(it.term)}</span>${st.show ? `<span class="def">${md(it.def)}</span>${it.ex ? `<span class="ex">${md(it.ex)}</span>` : ''}` : '<span class="hint">공식을 떠올려 보고 눌러 보세요</span>'}</button><div>`
        : `${tag}<p class="exp" style="margin-top:4px">${esc(it.sheet.title)}</p><div class="sheet" style="padding:16px 0 0"><p>${it.sheet.parsed[it.line].parts.map(p => typeof p === 'string' ? esc(p) : p.id === it.id ? `<span class="bl ${st.show ? 'cur' : ''}">${esc(p.ans)}</span>` : `<b>${esc(p.ans)}</b>`).join('')}</p></div>`;
      cta = st.show ? '<button class="btn sec" data-a="self" data-v="0">몰랐어요</button><button class="btn" data-a="self" data-v="1">알았어요</button>' : `<button class="btn" data-a="show">${card ? '뜻 보기' : '정답 보기'}</button>`;
    }
    const cut = body.indexOf('<!--R-->');
    render(`${hdProg(i, list.length)}${cut < 0 ? `<div class="pad">${body}</div>` : `<div class="split"><div class="split-l pad">${body.slice(0, cut)}</div><div class="split-r pad">${body.slice(cut + 8)}</div></div>`}`, cta);
    const inp = document.getElementById('sa');
    if (inp && !st.done) inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) H.sa(); });
  }
  H = {
    back: back || goHome,
    redraw: () => draw(),
    next,
    ox: v => { st.pick = v === '1'; finish(st.pick === list[i].a); draw(); },
    mc: v => { st.pick = +v; finish(st.pick === list[i].a); draw(); },
    sa: () => {
      const v = document.getElementById('sa').value.trim();
      if (!v) { document.getElementById('sa').focus(); return; }
      st.typed = v; finish(list[i].a.some(a => norm(a) === norm(v))); draw();
    },
    override: () => { const it = list[i]; mark(it.id, true); results[results.length - 1].ok = true; st.ok = true; draw(); },
    show: () => { const ta = document.getElementById('es'); if (ta) st.typed = ta.value; st.show = true; draw(); },
    self: v => { finish(v === '1'); next(); },
    flag: () => { toggleFlag(list[i].id); draw(); },
    steps: () => { const keep = H; walk(list[i].id, () => { H = keep; draw(); top(); }); },
  };
  if (!list.length) { render(`${hd('')}<div class="empty"><b>풀 문제가 없어요</b></div>`); return; }
  draw();
}

/* 결과 */
function result(list, results, { back, retry, exam = false, time = '' }) {
  const ok = results.filter(r => r.ok).length, n = results.length;
  const wrong = results.filter(r => !r.ok).map(r => r.it);
  const head = exam ? `<p class="subt" style="padding-top:20px">모의고사 결과${time ? ` · ${time}` : ''}</p><p class="score">${n ? Math.round(ok / n * 100) : 0}<small>점</small></p><p class="subt">${n}문제 중 ${ok}문제 맞혔어요</p>`
    : `<p class="big">${n}개 중 ${ok}개<br>맞혔어요</p><p class="subt">${wrong.length ? '틀린 문제는 오답 노트에 모아 뒀어요.' : '모두 맞혔어요.'}</p>`;
  const lst = (exam ? results : results.filter(r => !r.ok)).map(({ it, ok, mine }, k) => `<div class="li-q"><p class="k ${ok ? 'ok' : 'bad'}">${exam ? `${k + 1}번 · ` : ''}${ok ? '맞음' : '틀림'} · ${esc(tagOf(it))}${exam ? ` · 내 답 ${esc(mine)}` : ''}</p><p>${md(textOf(it))}</p><details><summary>정답과 해설</summary><p class="exp"><b>${md(ansOf(it))}</b>${it.exp ? '<br>' + md(it.exp) : ''}</p></details></div>`).join('');
  render(`${hd('')}${head}<div style="margin-top:24px;border-top:8px solid var(--fill)">${lst}</div>`,
    wrong.length ? `<button class="btn sec" data-a="home">처음으로</button><button class="btn" data-a="retry">틀린 ${wrong.length}개 다시</button>` : '<button class="btn" data-a="home">처음으로</button>');
  H = { back: back || goHome, home: goHome, retry: () => retry(shuffle(wrong)) };
  top();
}

/* ---------- 공식 빈칸 ---------- */
function blanks() {
  render(`${hd('공식 빈칸')}<p class="subt" style="padding-top:4px">빈칸을 눌러 답을 떠올린 뒤, 알았는지 표시해요.</p><div style="padding:12px 12px 0">${D.blanks.map(sh => {
    const ids = byKind('blank').filter(b => b.sheet === sh);
    const k = ids.filter(b => rec(b.id) && rec(b.id).ok).length;
    return `<button class="row" data-a="open" data-v="${esc(sh.id)}" style="padding-left:12px"><span class="t"><b>${esc(sh.title)}</b><span>${esc(uTitle(sh.unit))} · ${k}/${ids.length} 알았음</span></span>${I.chev}</button>`;
  }).join('') || '<div class="empty"><b>아직 빈칸이 없어요</b></div>'}</div>`);
  H = { back: goHome, open: v => sheet(D.blanks.find(s => s.id === v)) };
}
function sheet(sh) {
  const state = {};
  let cur = null;
  const all = byKind('blank').filter(b => b.sheet === sh);
  function draw() {
    const known = all.filter(b => state[b.id] === 'ok').length;
    const body = sh.parsed.map(ln => {
      const inner = ln.parts.map(p => typeof p === 'string' ? esc(p) : `<button class="bl ${p.id === cur ? 'cur' : state[p.id] || ''}" data-a="bl" data-v="${p.id}" aria-label="${state[p.id] || p.id === cur ? esc(p.ans) : '빈칸'}">${esc(p.ans)}</button>`).join('');
      return ln.type === 'h' ? `<h3>${inner}</h3>` : `<p class="${ln.type === 'li' ? 'li' : ''}">${inner}</p>`;
    }).join('');
    const left = all.filter(b => !state[b.id] && b.id !== cur).length;
    render(`${hd(sh.title, `<span class="cnt">${known}/${all.length}</span>`)}<div class="tools"><button data-a="all">모두 보기</button><button data-a="reset">다시 가리기</button></div><div class="sheet">${body}</div>`,
      cur ? `<p class="ask"><b>${esc(all.find(b => b.id === cur).ans)}</b>, 알고 있었나요?</p>` : '');
    if (cur) ctaEl.firstChild.insertAdjacentHTML('beforeend', '<button class="btn sec" data-a="know" data-v="0">몰랐어요</button><button class="btn" data-a="know" data-v="1">알았어요</button>');
    else if (left) ctaEl.innerHTML = '<div><button class="btn" data-a="nextb">다음 빈칸 보기</button></div>';
    else ctaEl.innerHTML = '<div><button class="btn" data-a="back">다 봤어요</button></div>';
    if (cur && ctaEl.firstChild) ctaEl.firstChild.style.flexWrap = 'wrap';
  }
  const reveal = id => { cur = id; draw(); const el = app.querySelector(`[data-v="${id}"]`); if (el) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  H = {
    back: blanks,
    bl: id => { if (state[id]) { delete state[id]; draw(); } else if (id !== cur) reveal(id); },
    nextb: () => { const b = all.find(b => !state[b.id]); if (b) reveal(b.id); },
    know: v => { mark(cur, v === '1'); state[cur] = v === '1' ? 'ok' : 'no'; cur = null; draw(); },
    all: () => { all.forEach(b => { if (!state[b.id]) state[b.id] = 'ok'; }); cur = null; draw(); },
    reset: () => { Object.keys(state).forEach(k => delete state[k]); cur = null; draw(); top(); },
  };
  draw(); top();
}

/* ---------- 오답 노트 ---------- */
function wrong() {
  const w = wrongList();
  render(`${hd('오답 노트')}${w.length ? `<p class="subt" style="padding:4px 24px 12px">다시 풀어서 맞히면 빠져요. 헷갈림 표시는 직접 풀어야 빠져요.</p>
    <div style="border-top:8px solid var(--fill)">${w.map(it => { const r = rec(it.id); return `<div class="li-q"><p class="k ${r.w ? 'bad' : ''}">${esc(uTitle(it.unit))} · ${esc(tagOf(it))}${r.w ? ' · 틀림' : ''}${r.f ? ' · 헷갈림' : ''}</p><p>${md(textOf(it))}</p><details><summary>정답 보기</summary><p class="exp"><b>${md(ansOf(it))}</b>${it.exp ? '<br>' + md(it.exp) : ''}</p></details>${r.f ? `<button class="flag on" data-a="unflag" data-v="${esc(it.id)}" style="margin-top:4px">${I.flag}헷갈림 표시 빼기</button>` : ''}</div>`; }).join('')}</div>`
    : '<div class="empty"><b>오답 노트가 비어 있어요</b>틀린 문제와 헷갈림 표시한 문제가 여기 모여요</div>'}`,
    w.length ? `<button class="btn" data-a="go">${w.length}개 다시 풀기</button>` : '');
  H = { back: goHome, go: () => session(shuffle(w), { back: wrong }), unflag: id => { toggleFlag(id); wrong(); } };
}

/* ---------- 모의고사 ---------- */
function mock() {
  let size = '10';
  picker({
    title: '모의고사를 볼게요', sub: '끝까지 다 풀고 제출하면 한꺼번에 채점해요. 강조 문제와 변형 문제가 섞여 나와요.',
    seg: { html: () => segHtml([['10', '10문제'], ['20', '20문제'], ['all', '전체']], size), set: v => { size = v; } },
    pool: u => items.filter(i => i.unit === u && (i.kind === 'mc' || i.kind === 'short')),
    start: list => { list = shuffle(list); if (size !== 'all') list = list.slice(0, +size); exam(list); },
  });
}
function exam(list) {
  const ans = {};
  const t0 = Date.now();
  const clock = () => { const s = Math.floor((Date.now() - t0) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const done = () => Object.keys(ans).filter(k => ans[k] !== '' && ans[k] != null).length;
  const cta = () => `<button class="btn" data-a="submit">제출하기 · ${done()}/${list.length}</button>`;
  render(`${hd('모의고사', `<span class="timer" id="tm">0:00</span>`)}${list.map((it, k) => `<section class="mq" id="mq${k}"><h2 class="q"><span class="no">${k + 1}.</span>${md(it.q)}</h2>${extra(it)}
    ${it.kind === 'mc' ? `<div class="chs">${it.choices.map((ch, j) => `<button class="ch" data-a="pick" data-v="${k}:${j + 1}"><span class="n">${NUM[j]}</span><span>${md(ch)}</span></button>`).join('')}</div>`
      : `<input class="inp" data-k="${k}" autocomplete="off" placeholder="답을 입력하세요" aria-label="${k + 1}번 답">`}</section>`).join('')}`, cta());
  app.querySelectorAll('.inp').forEach(el => el.addEventListener('input', () => { ans[el.dataset.k] = el.value.trim(); ctaEl.innerHTML = `<div>${cta()}</div>`; }));
  clearInterval(timerId);
  timerId = setInterval(() => { const el = document.getElementById('tm'); if (el) el.textContent = clock(); else clearInterval(timerId); }, 1000);
  const grade = () => {
    clearInterval(timerId);
    const time = clock();
    const res = list.map((it, k) => {
      const a = ans[k];
      const ok = it.kind === 'mc' ? a === it.a : !!a && it.a.some(x => norm(x) === norm(a));
      mark(it.id, ok);
      return { it, ok, mine: a == null || a === '' ? '안 풂' : it.kind === 'mc' ? NUM[a - 1] : a };
    });
    document.querySelector('.dlg')?.remove();
    result(list, res, { back: mock, exam: true, time, retry: w => session(w, { back: wrong }) });
  };
  H = {
    back: () => { clearInterval(timerId); mock(); },
    pick: v => {
      const [k, j] = v.split(':').map(Number);
      ans[k] = j;
      app.querySelectorAll(`#mq${k} .ch`).forEach((b, x) => b.classList.toggle('on', x + 1 === j));
      ctaEl.innerHTML = `<div>${cta()}</div>`;
    },
    submit: () => {
      const left = list.length - done();
      if (!left) return grade();
      document.body.insertAdjacentHTML('beforeend', `<div class="dlg" role="dialog" aria-modal="true"><div><h3>안 푼 문제가 ${left}개 있어요</h3><p>그대로 제출하면 안 푼 문제는 틀린 것으로 채점돼요.</p><div class="row2"><button class="btn sec" data-a="cancel">계속 풀기</button><button class="btn" data-a="force">제출하기</button></div></div></div>`);
    },
    cancel: () => document.querySelector('.dlg')?.remove(),
    force: grade,
  };
}

/* ---------- 강조 문제 풀이: 한 단계씩 먼저 묻고, 고르면 설명 ---------- */
function stepsList() {
  render(`${hd('강조 문제 풀이')}<p class="subt" style="padding-top:4px">쌤이 강조한 문제를 한 단계씩 물어보면서 풀어요. 바로 답을 보지 말고, 단계마다 먼저 생각한 다음 골라요.</p>
    ${D.units.map(u => {
      const qs = D.quiz.filter(q => q.unit === u.id && q.orig), ready = qs.filter(q => STEPS[q.id]);
      return `<p class="lbl">${esc(u.title)}</p><div style="padding:4px 12px 0">${ready.map(q => {
        const r = rec('S:' + q.id);
        return `<button class="row" data-a="open" data-v="${esc(q.id)}" style="padding-left:12px"><span class="t"><b>${esc(q.no)}</b><span>${esc(STEPS[q.id].title)}</span></span>${r ? `<span class="done-k ${r.ok ? '' : 'part'}">${r.ok ? '다 맞힘' : '풀어 봄'}</span>` : ''}${I.chev}</button>`;
      }).join('') || `<p class="soon">${qs.length}문제 · 단계별 풀이를 만들고 있어요</p>`}</div>`;
    }).join('')}<div style="height:24px"></div>`);
  H = { back: goHome, open: id => walk(id, stepsList) };
}
function walk(id, back) {
  const it = D.quiz.find(q => q.id === id), S = STEPS[id];
  const steps = S.steps.map(x => x.final ? Object.assign({ q: '그래서 정답은?' }, x, { o: it.choices, a: it.a - 1, num: true }) : x);
  const n = steps.length, key = 'q:' + id, pick = [];
  let i = 0, end = false;
  psgOpen.add(key);
  const asks = steps.filter(x => x.q).length;
  const good = () => steps.filter((x, k) => x.q && pick[k] === x.a).length;
  const opts = (x, k) => `<div class="chs">${x.o.map((o, j) => {
    const p = pick[k], c = p == null ? '' : j === x.a ? (p === j ? 'on' : 'ans') : p === j ? 'bad' : '';
    return `<button class="ch ${c}" data-a="pick" data-v="${j}" ${p != null ? 'disabled' : ''}>${x.num ? `<span class="n">${NUM[j]}</span>` : ''}<span>${md(o)}</span></button>`;
  }).join('')}</div>`;
  const why = (x, k) => {
    const ok = pick[k] === x.a, skip = pick[k] === -1;
    return `<div class="why ${ok ? '' : 'bad'}"><p class="res ${ok ? '' : 'bad'}">${ok ? I.ok + '맞았어요' : skip ? I.no + '같이 볼게요' : I.no + '아쉬워요'}</p>${ok ? '' : `<p class="exp">정답: <b>${md(x.o[x.a])}</b></p>`}${x.e ? `<p class="exp">${md(x.e)}</p>` : ''}</div>`;
  };
  const body = (x, k) => `${x.p ? `<p class="st-p">${md(x.p)}</p>` : ''}${x.q ? `<p class="st-q">${md(x.q)}</p>${opts(x, k)}${pick[k] != null ? why(x, k) : ''}` : ''}`;
  const card = (x, k) => {
    if (k === i && !end) return `<section class="st cur" id="st${k}"><p class="st-n">${k + 1}단계 · ${md(x.h)}</p>${body(x, k)}</section>`;
    const m = x.q ? (pick[k] === x.a ? '<span class="st-m">맞힘</span>' : '<span class="st-m bad">틀림</span>') : '';
    return `<details class="st" id="st${k}"><summary><span class="st-n">${k + 1}단계 · ${md(x.h)}</span>${m}${I.chev}</summary>${body(x, k)}</details>`;
  };
  const ids = D.quiz.filter(q => q.orig && STEPS[q.id]).map(q => q.id), nid = ids[ids.indexOf(id) + 1];
  function draw() {
    const prob = `<div class="pad"><p class="tag">${esc(uTitle(it.unit))} · ${esc(it.no)}</p><h2 class="st-title">${esc(S.title)}</h2></div>
      <div class="pq">${imgs(it)}<details class="psg" data-psg="${esc(key)}" ${wide() || psgOpen.has(key) ? 'open' : ''}><summary><span class="psg-k">문제</span><span class="psg-t"><b>문제 글과 보기</b><small>${psgOpen.has(key) ? '눌러서 접기' : '눌러서 다시 보기'}</small></span>${I.chev}</summary><div class="psg-b"><p>${md(it.q)}</p>${it.tbl ? tblHtml(it.tbl) : ''}${boxHtml(it)}<p class="pq-ch">${it.choices.map((c, j) => `${NUM[j]} ${md(c)}`).join('　')}</p></div></details></div>`;
    const last = end ? `<section class="st cur" id="stend"><p class="st-n">정리</p><p class="res" style="margin-top:6px">${I.ok}풀이 끝!</p><p class="exp">질문 ${asks}개 중 <b>${good()}개</b>를 바로 맞혔어요.${good() < asks ? ' 틀린 단계는 위에서 눌러 다시 볼 수 있어요.' : ''}</p><p class="st-q">이 문제에서 기억할 것</p><ul class="rub">${S.sum.map(x => `<li><span>${md(x)}</span></li>`).join('')}</ul>${S.tip ? `<div class="ex"><b>비슷한 문제가 나오면</b><br>${md(S.tip)}</div>` : ''}${TIPS[it.unit] ? `<button class="btn sec tipb" data-a="tips">${I.bolt}이 단원 실전 팁 보기</button>` : ''}</section>` : '';
    const x = steps[i];
    const cta = end ? `<button class="btn sec" data-a="again">다시 풀기</button><button class="btn" data-a="${nid ? 'nextq' : 'back'}">${nid ? '다음 문제' : '목록으로'}</button>`
      : x.q && pick[i] == null ? '<button class="btn sec" data-a="skip">잘 모르겠어요</button>'
      : `<button class="btn" data-a="next">${i + 1 < n ? '다음' : '정리 보기'}</button>`;
    render(`${hdProg(end ? n : i, n)}<div class="split"><div class="split-l">${prob}</div><div class="split-r"><div class="sts">${steps.slice(0, i + 1).map(card).join('')}${last}</div></div></div>`, cta);
  }
  const focus = sel => requestAnimationFrame(() => { const el = document.querySelector(sel); if (el) el.scrollIntoView({ behavior: 'smooth', block: sel === '.why' ? 'center' : 'start' }); });
  H = {
    back,
    redraw: () => draw(),
    pick: v => { if (pick[i] != null || end) return; pick[i] = +v; draw(); focus('.st.cur .why'); },
    skip: () => { pick[i] = -1; draw(); focus('.st.cur .why'); },
    next: () => {
      if (i === 0) psgOpen.delete(key);
      if (i + 1 < n) { i++; draw(); focus('#st' + i); return; }
      end = true;
      const o = store.r['S:' + id] || { n: 0 }; o.n++; o.ok = good() === asks; o.w = false; o.t = Date.now(); store.r['S:' + id] = o; save(); pushAll();
      draw(); focus('#stend');
    },
    again: () => walk(id, back),
    tips: () => { const keep = H; tips(it.unit, { back: () => { H = keep; draw(); focus('#stend'); } }); },
    nextq: () => walk(nid, back),
  };
  draw(); top();
}

/* ---------- 실전 팁 ---------- */
const TIPS = window.TIPS || {};
const tipCount = () => Object.values(TIPS).reduce((n, l) => n + l.length, 0);
const tipNo = (u, n) => `${u[0] === 't' ? '2단원' : '3단원'} ${n}`;
function tips(start = 'all', { back } = {}) {
  let unit = start, hide = false;
  const open = new Set();
  const us = D.units.filter(u => TIPS[u.id]);
  const card = (u, x, k) => {
    const key = u + ':' + k, shut = hide && !open.has(key);
    return `<button class="tip ${x.x ? 'no' : ''} ${shut ? 'shut' : ''}" data-a="tip" data-v="${key}" ${hide ? '' : 'tabindex="-1"'}>
      <span class="tip-s"><em>${x.x ? '이런 보기는' : '이게 보이면'}</em>${md(x.s)}</span>
      <span class="tip-t">${shut ? '<i>눌러서 확인</i>' : `${x.x ? I.no : I.bolt}<span>${md(x.t)}</span>`}</span>
      ${!shut && x.w ? `<span class="tip-w">${md(x.w)}</span>` : ''}${!shut && x.n ? `<span class="tip-n">${esc(tipNo(u, x.n))}</span>` : ''}</button>`;
  };
  function draw() {
    const show = us.filter(u => unit === 'all' || u.id === unit);
    render(`${hd('실전 팁')}<div class="pad"><p class="exp" style="margin-top:4px">문제에서 이 말이나 그림이 보이면, 바로 떠올릴 결론이에요. <b style="color:var(--red)">빨간 카드</b>는 보이면 틀린 보기예요.</p></div>
      <div class="chips tipchips" style="padding-top:16px">${[['all', '전체'], ...us.map(u => [u.id, u.title])].map(([v, t]) => `<button class="chip ${v === unit ? 'on' : ''}" data-a="u" data-v="${v}">${esc(t)}</button>`).join('')}</div>
      ${segHtml([['show', '결론 보기'], ['hide', '결론 가리고 맞히기']], hide ? 'hide' : 'show')}
      ${show.map(u => `<p class="lbl">${esc(u.title)}</p><div class="tips">${TIPS[u.id].map((x, k) => card(u.id, x, k)).join('')}</div>`).join('')}<div style="height:24px"></div>`, '', true);
  }
  H = {
    back: back || goHome,
    u: v => { unit = v; open.clear(); draw(); top(); },
    seg: v => { hide = v === 'hide'; open.clear(); draw(); },
    tip: v => { if (!hide) return; open.has(v) ? open.delete(v) : open.add(v); draw(); },
  };
  draw();
}

/* ---------- 길 찾기 ---------- */
const R = { notes, check, blanks, quiz, wrong, mock, steps: stepsList, tips: () => tips() };
function route() { clearInterval(timerId); document.querySelector('.dlg')?.remove(); (R[location.hash.slice(1)] || home)(); top(); }
addEventListener('hashchange', route);
const boot = d => { if (d && d.r && !Object.keys(store.r).length) { store = d; save(); } route(); };
if (window.claude?.hot?.snapshot) window.claude.hot.snapshot(() => store);
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {});
if (inClaude()) sync.start(); else gist.start();
}
