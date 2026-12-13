{
const D = Object.assign({ units: [], notes: [], ox: [], cards: [], blanks: [], quiz: [], passages: {}, exam: { date: '' } }, window.DATA || {});
const app = document.getElementById('app');
const ctaEl = document.getElementById('cta');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = s => esc(s).replace(/_{4,}([^_]*?)_{4,}/g, '<span class="bk">$1</span>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/__(.+?)__/g, '<u>$1</u>').replace(/\n/g, '<br>');
const NUM = ['①', '②', '③', '④', '⑤', '⑥'];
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
  doc: sv('<path d="M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20z"/><path d="M14 3.5V8h4M9 12h6M9 16h4"/>'),
  timer: sv('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/>'),
};

/* ---------- 기록 (브라우저에 저장, Claude에서 열면 계정으로 동기화) ---------- */
const KEY = 'kgr-v1';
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
const GKEY = 'kgr-gist', GDESC = '국어 기말 복습 기록 (kgr-sync)', GFILE = 'kgr-progress.json';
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
const KIND = { ox: 'OX', card: '용어 카드', mc: '객관식', short: '단답형', essay: '서술형', blank: '생쪽 빈칸', cx: '선지 O·X' };
/* 생쪽 원본: 생각쪽지에 실린 그대로의 발문·보기·선지로 바꿔 끼운다 (data/ws.js) */
Object.entries(D.wsOverride || {}).forEach(([id, o]) => {
  const q = D.quiz.find(x => x.id === id);
  if (!q) return;
  if (o.blocks) { delete q.box; delete q.bl; delete q.tbl; }
  Object.assign(q, o);
});
D.sheets = D.sheets || [];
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
const byKind = k => items.filter(i => i.kind === k);
const wrongList = () => items.filter(i => { const r = rec(i.id); return r && (r.w || r.f); });

const textOf = it => it.kind === 'card' ? it.term : it.kind === 'blank' ? lineText(it.sheet.parsed[it.line], it.id) : it.kind === 'cx' ? `${it.base.ws || ''} ${NUM[it.k - 1]} ${it.base.choices[it.k - 1]}` : it.q;
const ansOf = it => ({ ox: () => (it.a ? 'O' : 'X'), card: () => it.def, mc: () => `${NUM[it.a - 1]} ${it.choices[it.a - 1]}`, short: () => it.a.join(', '), essay: () => it.a, blank: () => it.ans, cx: () => `${it.a ? 'O' : 'X'} · ${it.a ? it.yes : it.no} 선지` })[it.kind]();
const tblHtml = t => `<div class="tbl${t[0].length >= 5 ? ' wide' : ''}"><table><thead><tr>${t[0].map(c => `<th>${md(c)}</th>`).join('')}</tr></thead><tbody>${t.slice(1).map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
/* 화법 지문: 한 번 펼친 지문은 같은 지문 문제로 넘어가도 펼친 채로 둔다 */
const psgOpen = new Set(), psgShut = new Set();
/* 패드 가로처럼 넓은 화면: 지문·보기를 왼쪽에, 문제와 선지를 오른쪽에 둔다 */
const wideQ = matchMedia('(min-width: 1000px) and (min-height: 560px)');
const spk = h => h.replace(/^([^\s:　][^:]{0,11}):\s/, '<b class="spk">$1</b> ');
const psgPart = x => typeof x === 'string' ? `<p>${spk(md(x))}</p>` : x.h ? `<p class="psg-h">${md(x.h)}</p>` : x.g ? `<div class="brk"><span class="brk-k">[${esc(x.g)}]</span>${x.parts.map(psgPart).join('')}</div>` : '';
const psgHtml = (id, open) => { const p = D.passages[id]; if (!p) return ''; return `<details class="psg" data-psg="${esc(id)}" ${open || psgOpen.has(id) || (wideQ.matches && !psgShut.has(id)) ? 'open' : ''}><summary><span class="psg-k">지문</span><span class="psg-t"><b>${md(p.title)}</b><small>${esc(p.src)}</small></span>${I.chev}</summary><div class="psg-b">${p.lead ? `<p class="psg-lead">${md(p.lead)}</p>` : ''}${p.parts.map(psgPart).join('')}</div></details>`; };
const boxSeg = x => typeof x === 'string' ? `<p>${md(x)}</p>` : x.tbl ? tblHtml(x.tbl) : '';
const blockHtml = b => b.box ? `<div class="box${b.l === '' ? ' nol' : ''}"${b.l ? ` data-l="${esc(b.l)}"` : ''}>${b.box.map(boxSeg).join('')}</div>`
  : b.tbl ? tblHtml(b.tbl) : b.p ? `<p class="bp">${md(b.p)}</p>` : '';
const extra = it => it.blocks ? `${it.psg ? psgHtml(it.psg) : ''}${it.blocks.map(blockHtml).join('')}` : `${it.psg ? psgHtml(it.psg) : ''}${it.box ? `<div class="box"${it.bl ? ` data-l="${esc(it.bl)}"` : ''}>${md(it.box)}</div>` : ''}${it.tbl ? tblHtml(it.tbl) : ''}`;
const memoHtml = it => it.memo && it.memo.length ? `<details class="memo"><summary>생쪽에 적은 필기 보기</summary><ul>${it.memo.map(m => `<li>${md(m)}</li>`).join('')}</ul></details>` : '';
const qa = (head, x, body) => `<div class="qa${x ? ' hasx' : ''}"><div class="qh">${head}</div>${x ? `<div class="qx">${x}</div>` : ''}<div class="qc">${body}</div></div>`;
function lineText(ln, hideId) { return ln.parts.map(p => typeof p === 'string' ? p : p.id === hideId ? '(　　)' : p.ans).join(''); }

/* ---------- 화면 틀 ---------- */
let H = {};
let timerId = 0;
function render(html, cta = '', grey = false) {
  app.className = grey ? 'grey' : '';
  app.innerHTML = html;
  ctaEl.innerHTML = cta ? `<div>${cta}</div>` : '';
}
document.addEventListener('toggle', e => {
  const d = e.target;
  if (d.classList && d.classList.contains('psg')) { const id = d.dataset.psg; if (d.open) { psgOpen.add(id); psgShut.delete(id); } else { psgOpen.delete(id); psgShut.add(id); } }
}, true);
document.addEventListener('click', e => {
  const t = e.target.closest('[data-a]');
  if (!t || !H[t.dataset.a]) return;
  e.preventDefault();
  H[t.dataset.a](t.dataset.v, t);
});
const hd = (title, right = '') => `<header class="hd"><button class="ic" data-a="back" aria-label="뒤로">${I.back}</button><h1>${esc(title)}</h1>${right}</header>`;
/* 진행 막대: 막대 길이가 숫자 자리수에 따라 늘었다 줄었다 하지 않게 숫자 칸 너비를 묶음 크기로 고정하고,
   채워진 정도는 '푼 개수 / 전체'로 맞춘다. 화면을 다시 그려도 이전 길이에서 이어서 늘어난다. */
let progLast = 0;
const hdProg = (done, cur, n) => { const p = n ? done / n * 100 : 0, from = progLast; progLast = p; const w = String(n).length * 2 + 1;
  return `<header class="hd"><button class="ic" data-a="back" aria-label="뒤로">${I.back}</button><div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${done}"><i style="width:${from}%" data-p="${p}"></i></div><span class="cnt" style="min-width:calc(${w}ch + 20px);text-align:right">${Math.min(cur + 1, n)}/${n}</span></header>`; };
const progGo = () => { const el = app.querySelector('.prog i[data-p]'); if (el) requestAnimationFrame(() => requestAnimationFrame(() => { el.style.width = el.dataset.p + '%'; })); };
const goHome = () => { if (location.hash.length > 1) location.hash = ''; else route(); };
const top = () => window.scrollTo(0, 0);

/* ---------- 홈 ---------- */
function home() {
  H = {};
  let ok = 0, bad = 0;
  items.forEach(i => { const r = rec(i.id); if (r && r.n) r.ok ? ok++ : bad++; });
  const total = items.length, left = total - ok - bad, wn = wrongList().length;
  const [y, m, d] = (D.exam.date || '').split('-').map(Number);
  let title = '국어 기말 복습', when = '';
  if (y) {
    const ex = new Date(y, m - 1, d), t = new Date(); t.setHours(0, 0, 0, 0);
    const dd = Math.round((ex - t) / 864e5);
    title = dd > 0 ? `기말까지 <em>${dd}일</em> <span class="l2">남았어요</span>` : dd === 0 ? `오늘이 <span class="l2"><em>시험날</em>이에요</span>` : '시험이 끝났어요';
    when = `${esc(D.exam.title || '시험')} · ${m}월 ${d}일 (${'일월화수목금토'[ex.getDay()]})`;
  }
  const pc = n => total ? (n / total * 100).toFixed(1) : 0;
  const mc = byKind('mc').length, sa = byKind('short').length + byKind('essay').length;
  const row = (r, icon, t, s, badge = '', red = false) => `<button class="row" data-a="go" data-v="${r}" style="--c:var(${red ? '--red' : '--blue'});--s:var(${red ? '--redS' : '--blueS'})"><span class="ico">${I[icon]}</span><span class="t"><b>${t}</b><span>${s}</span></span>${badge}${I.chev}</button>`;
  render(`
    <div class="hm"><div class="home-top"><p class="k">${when}</p><h1>${title}</h1></div>
    ${D.sample ? '<p class="sample">지금 보이는 문제는 화면 확인용 예시예요. 생각쪽지가 들어오면 실제 내용으로 바뀌어요.</p>' : ''}
    <section class="card st">
      <p class="k" style="font-size:15px;color:var(--sub);font-weight:500">지금까지 푼 문제</p>
      <p class="stat-n">${ok + bad}<small>/ ${total}개</small></p>
      <div class="bar"><i style="width:${pc(ok)}%;background:var(--blue)"></i><i style="width:${pc(bad)}%;background:var(--red)"></i></div>
      <div class="legend"><span style="--c:var(--blue)">맞힘 ${ok}</span><span style="--c:var(--red)">틀림 ${bad}</span><span style="--c:var(--line)">안 푼 것 ${left}</span></div>
      <button class="sync" data-a="move"><span class="${(gist.state === 'auth' || gist.state === 'err' || sync.state === 'err') ? 'bad' : ''}">${syncText()}</span><b>${inClaude() ? '기록 옮기기' : gist.cfg ? '동기화 설정' : '자동 동기화 켜기'}</b></button>
    </section>
    <section class="card sd" style="padding:16px 12px 8px">
      <p class="ct" style="padding-left:8px">공부하기</p>
      ${row('notes', 'book', '개념 정리', `${D.units.length}개 단원`)}
      ${row('check', 'check', '개념 확인', `OX ${D.ox.length}개 · 용어 카드 ${D.cards.length}개`)}
      ${row('blanks', 'blank', '생쪽 빈칸', `${D.blanks.length}장 · 빈칸 ${byKind('blank').length}개`)}
      ${row('quiz', 'list', '문제 풀기', `객관식 ${mc}개 · 단답·서술형 ${sa}개`)}
      ${D.sheets.length ? row('sheets', 'doc', '생쪽 원본', `${D.sheets.length}장 · 생쪽과 화법 교재 그대로`) : ''}
    </section>
    <section class="card ck" style="padding:16px 12px 8px;margin-bottom:12px">
      <p class="ct" style="padding-left:8px">점검하기</p>
      ${row('wrong', 'redo', '오답 노트', '틀린 문제와 헷갈림 표시한 문제', wn ? `<span class="badge">${wn}</span>` : '', true)}
      ${row('mock', 'timer', '모의고사', '시험처럼 한 번에 풀고 점수 보기')}
    </section></div>
    ${window.APP_VERSION ? `<p class="ver">${esc(APP_VERSION.v)} · ${esc(APP_VERSION.at)} 업데이트</p>` : ''}`, '', true);
  H.go = v => { location.hash = v; };
  H.move = async () => {
    const code = await exportCode();
    const tokenUrl = 'https://github.com/settings/tokens/new?scopes=gist&description=' + encodeURIComponent('국어 기말 복습 동기화');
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
        : '<div class="empty"><b>아직 문제가 없어요</b>생각쪽지가 들어오면 채워져요</div>'}`,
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
/* 단원별 개념 확인(OX·용어 카드) 진행: 푼 것 / 전체 */
const ckStat = u => {
  const l = items.filter(i => i.unit === u && (i.kind === 'ox' || i.kind === 'card'));
  return { n: l.length, d: l.filter(i => { const r = rec(i.id); return r && r.n; }).length };
};
const ckBadge = u => {
  const { n, d } = ckStat(u);
  return n ? `<span class="up" aria-label="개념 확인 ${n}개 중 ${d}개 함"><i style="--p:${Math.round(d / n * 100)}%"></i><b>${d}/${n}</b></span>` : '';
};
function notes() {
  render(`${hd('개념 정리', '<span class="cnt">개념 확인</span>')}<div style="padding:4px 12px">${D.units.map(u => `<button class="row" data-a="unit" data-v="${esc(u.id)}" style="padding-left:12px"><span class="t"><b>${esc(u.title)}</b><span>${esc(u.src || '')}</span></span>${ckBadge(u.id)}${I.chev}</button>`).join('') || '<div class="empty"><b>아직 정리가 없어요</b></div>'}</div>`);
  H = { back: goHome, unit: noteUnit };
}
function noteUnit(id) {
  const n = D.notes.find(x => x.unit === id) || { blocks: [] };
  const b = n.blocks.map(x =>
    x.h ? `<h2>${md(x.h)}</h2>` : x.p ? `<p>${md(x.p)}</p>` : x.list ? `<ul>${x.list.map(l => `<li>${md(l)}</li>`).join('')}</ul>` :
    x.ex ? `<div class="ex">${md(x.ex)}</div>` : x.warn ? `<div class="warn"><p class="k">헷갈리기 쉬워요</p>${md(x.warn)}</div>` :
    x.table ? tblHtml(x.table) : x.psg ? psgHtml(x.psg) : '').join('');
  const ox = items.filter(i => i.unit === id && (i.kind === 'ox' || i.kind === 'card'));
  render(`${hd(uTitle(id))}<article class="note pad">${b}</article>`, ox.length ? `<button class="btn" data-a="go">이 단원 개념 확인하기</button>` : '');
  H = { back: notes, go: () => session(shuffle(ox), { title: uTitle(id), back: () => noteUnit(id), key: `unit:${id}` }) };
  top();
}

/* ---------- 개념 확인 / 문제 풀기 ---------- */
function check() {
  let mode = 'ox';
  picker({
    title: '어떤 걸로 확인할까요?', sub: 'OX는 바로 채점하고, 용어 카드는 직접 떠올려 보고 넘겨요.',
    seg: { html: () => segHtml([['ox', 'OX 퀴즈'], ['card', '용어 카드']], mode), set: v => { mode = v; } },
    pool: u => items.filter(i => i.unit === u && i.kind === mode),
    start: list => session(shuffle(list), { title: '개념 확인', back: check, key: `check:${mode}:${unitsOf(list)}` }),
  });
}
function quiz() {
  let mode = 'all';
  const ok = { all: ['mc', 'short', 'essay'], mc: ['mc'], wr: ['short', 'essay'] };
  picker({
    title: '어느 단원을 풀까요?', sub: '고르면 바로 채점하고 해설을 보여 줘요.',
    seg: { html: () => segHtml([['all', '전체'], ['mc', '객관식'], ['wr', '단답·서술형']], mode), set: v => { mode = v; } },
    pool: u => items.filter(i => i.unit === u && ok[mode].includes(i.kind)),
    start: list => session(shuffle(list), { title: '문제 풀기', back: quiz, key: `quiz:${mode}:${unitsOf(list)}` }),
  });
}

/* 한 문제씩 푸는 흐름 */
/* 하다 만 묶음: 같은 묶음(key)을 다시 열면 이어서 할지 처음부터 할지 고른다. 이 기기에만 저장한다. */
const RKEY = 'kgr-resume';
const resume = {
  all() { try { return JSON.parse(localStorage.getItem(RKEY)) || {}; } catch (e) { return {}; } },
  get(k) { return this.all()[k]; },
  set(k, v) { const a = this.all(); a[k] = v; try { localStorage.setItem(RKEY, JSON.stringify(a)); } catch (e) {} },
  del(k) { const a = this.all(); if (!(k in a)) return; delete a[k]; try { localStorage.setItem(RKEY, JSON.stringify(a)); } catch (e) {} },
};
const unitsOf = list => [...new Set(list.map(it => it.unit))].join(',');
function session(list, opts = {}) {
  const { back, ws = false, key } = opts;
  const sv = key && !opts.go ? resume.get(key) : null;
  const close = () => document.querySelector('.dlg')?.remove();
  const ask = (msg, cont, fresh) => {
    close();
    document.body.insertAdjacentHTML('beforeend', `<div class="dlg" role="dialog" aria-modal="true"><div><h3>지난번에 하던 게 있어요</h3><p>${msg}</p><div class="row2"><button class="btn sec" data-a="fresh">처음부터</button><button class="btn" data-a="cont">이어서 하기</button></div></div></div>`);
    H = { cont: () => { close(); cont(); }, fresh: () => { close(); if (key) resume.del(key); fresh(); } };
  };
  /* 먼저 기록으로 판단한다: 이 묶음에서 한 번도 안 푼 것이 남아 있으면 그것만 이어서 푼다.
     목록 화면의 진행 막대와 같은 기준이고, 기록은 기기끼리 동기화되므로 다른 기기에서 한 것도 이어진다.
     다 한 번씩 푼 뒤 두 번째로 돌다가 멈춘 경우에만 저장된 위치로 이어 간다. */
  if (key && !opts.go) {
    const left = list.filter(it => { const r = rec(it.id); return !(r && r.n); });
    if (left.length && left.length < list.length) {
      /* 이어서 하면 한 것까지 그대로 이어받는다: 진행 막대는 한 개수부터, 결과는 묶음 전체로 */
      const done = list.filter(it => !left.includes(it));
      ask(`${list.length}개 중 ${done.length}개 했어요. 이어서 하면 남은 ${left.length}개부터 풀어요.`,
        () => session([...done, ...left], Object.assign({}, opts, { go: true, i0: done.length, res0: done.map(it => ({ it, ok: !!rec(it.id).ok })) })),
        () => session(list, Object.assign({}, opts, { go: true })));
      return;
    }
  }
  if (sv && sv.i > 0 && sv.i < sv.ids.length) {
    const byId = new Map(list.map(it => [it.id, it]));
    const kept = sv.ids.filter(id => byId.has(id)), seen = new Set(kept);
    const l2 = [...kept.map(id => byId.get(id)), ...list.filter(it => !seen.has(it.id))];
    const i2 = sv.ids.slice(0, sv.i).filter(id => byId.has(id)).length;
    const res = sv.res.filter(([id]) => byId.has(id)).map(([id, ok]) => ({ it: byId.get(id), ok }));
    ask(`${l2.length}개 중 ${i2}개까지 했어요.${res.length ? ` 그중 ${res.filter(r => r.ok).length}개 맞혔어요.` : ''}`,
      () => session(l2, Object.assign({}, opts, { go: true, i0: i2, res0: res })), () => session(list, Object.assign({}, opts, { go: true })));
    return;
  }
  let i = opts.i0 || 0, st = {};
  progLast = list.length ? (opts.i0 || 0) / list.length * 100 : 0;
  const results = (opts.res0 || []).slice();
  const save = () => { if (key) resume.set(key, { ids: list.map(x => x.id), i: i + 1, res: results.map(r => [r.it.id, r.ok]), t: Date.now() }); };
  const next = () => { i++; st = {}; if (i >= list.length) { if (key) resume.del(key); result(list, results, { back, retry: w => session(w, { back, ws }) }); } else draw(); top(); };
  const finish = ok => { const it = list[i]; mark(it.id, ok); results.push({ it, ok }); st.done = true; st.ok = ok; save(); };
  const fb = it => {
    const f = rec(it.id) && rec(it.id).f;
    return `<div class="fb"><p class="res ${st.ok ? '' : 'bad'}">${st.ok ? I.ok + '맞았어요' : I.no + '틀렸어요'}</p>
      ${it.kind === 'short' && !st.ok ? `<p class="exp">정답: <b>${esc(it.a.join(', '))}</b></p>` : ''}
      ${it.exp ? `<p class="exp">${md(it.exp)}</p>` : ''}${it.ex ? `<div class="ex">${md(it.ex)}</div>` : ''}
      ${memoHtml(it)}
      ${it.kind === 'short' && !st.ok ? '<button class="linkb" data-a="override">내 답도 맞아요</button><br>' : ''}
      <button class="flag ${f ? 'on' : ''}" data-a="flag">${I.flag}${f ? '헷갈림 표시함' : '헷갈림 표시'}</button></div>`;
  };
  const nextBtn = () => `<button class="btn" data-a="next">${i + 1 >= list.length ? '결과 보기' : '다음'}</button>`;
  function draw() {
    const it = list[i];
    const tag = ws && it.ws ? `<p class="tag">${esc(it.ws)}${it.src ? `<small>${esc(it.src)}</small>` : ''}</p>` : `<p class="tag">${esc(uTitle(it.unit))} · ${KIND[it.kind]}</p>`;
    let body = '', cta = '';
    if (it.kind === 'ox') {
      const c = v => !st.done ? '' : (v === it.a ? (st.pick === v ? 'on' : 'ans') : (st.pick === v ? 'bad' : ''));
      body = `${tag}<h2 class="q">${md(it.q)}</h2><div class="ox"><button class="${c(true)}" data-a="ox" data-v="1" ${st.done ? 'disabled' : ''}>O</button><button class="${c(false)}" data-a="ox" data-v="0" ${st.done ? 'disabled' : ''}>X</button></div>${st.done ? fb(it) : ''}`;
      cta = st.done ? nextBtn() : '';
    } else if (it.kind === 'cx') {
      const b = it.base, c = v => !st.done ? '' : (v === it.a ? (st.pick === v ? 'on' : 'ans') : (st.pick === v ? 'bad' : ''));
      const right = b.choices[b.a - 1];
      /* 해설과 필기에서 이 선지 번호가 나오는 문장만 뽑아 먼저 보여 준다 */
      const head = (b.exp || '').split(/[①-⑤]/)[0].trim(), cut = x => x.replace(/(\.)\s*\(?\d{4}.*$/, '$1').trim();
      const why = [...(it.k === b.a && head ? [['', head]] : []), ...[b.exp || '', ...(b.memo || [])].flatMap(cxChunks).filter(([n, t]) => n.length < 3 && n.includes(NUM[it.k - 1]) && !/^[①-⑤]+에 표시/.test(t))].map(x => cut(x[1])).filter(Boolean);
      body = qa(`<p class="tag">${esc(b.ws || uTitle(b.unit))}${b.src ? `<small>${esc(b.src)}</small>` : ''}</p><h2 class="q cx-q">${md(b.q)}</h2>`, extra(b),
        `<div class="cx-c"><span class="n">${NUM[it.k - 1]}</span><span>${md(b.choices[it.k - 1])}</span></div>
        <p class="cx-ask">${it.yes} 선지일까요?</p>
        <div class="ox"><button class="${c(true)}" data-a="ox" data-v="1" ${st.done ? 'disabled' : ''}>O</button><button class="${c(false)}" data-a="ox" data-v="0" ${st.done ? 'disabled' : ''}>X</button></div>
        ${st.done ? `<div class="fb"><p class="res ${st.ok ? '' : 'bad'}">${st.ok ? I.ok + '맞았어요' : I.no + '틀렸어요'}</p>
          <p class="exp"><b>${it.a ? it.yes : it.no} 선지예요.</b> ${it.k === b.a ? `이 문제의 정답(${it.neg ? it.no : it.yes} 것)이에요.` : `이 문제의 정답은 ${NUM[b.a - 1]}이에요.`}</p>
          ${why.length ? `<div class="ex cx-why"><p class="k">이 선지 관련 해설·필기</p>${why.map(w => `<p>${md(w)}</p>`).join('')}</div>` : ''}
          ${it.k !== b.a && !it.neg ? `<div class="ex"><p class="k">정답 선지</p><b>${NUM[b.a - 1]}</b> ${md(right)}</div>` : ''}
          ${b.exp ? `<p class="exp">${md(b.exp)}</p>` : ''}${memoHtml(b)}</div>` : ''}`);
      cta = st.done ? nextBtn() : '';
    } else if (it.kind === 'mc') {
      const c = k => !st.done ? '' : k === it.a ? (st.pick === k ? 'on' : 'ans') : st.pick === k ? 'bad' : '';
      body = qa(`${tag}<h2 class="q">${md(it.q)}</h2>`, extra(it),
        `<div class="chs">${it.choices.map((ch, k) => `<button class="ch ${c(k + 1)}" data-a="mc" data-v="${k + 1}" ${st.done ? 'disabled' : ''}><span class="n">${NUM[k]}</span><span>${md(ch)}</span></button>`).join('')}</div>${st.done ? fb(it) : ''}`);
      cta = st.done ? nextBtn() : '';
    } else if (it.kind === 'short') {
      body = qa(`${tag}<h2 class="q">${md(it.q)}</h2>`, extra(it),
        `<input class="inp" id="sa" autocomplete="off" placeholder="답을 입력하세요" value="${esc(st.typed || '')}" ${st.done ? 'disabled' : ''} aria-label="답">${st.done ? fb(it) : ''}`);
      cta = st.done ? nextBtn() : '<button class="btn" data-a="sa">확인</button>';
    } else if (it.kind === 'essay') {
      body = qa(`${tag}<h2 class="q">${md(it.q)}</h2>`, extra(it),
        `<textarea class="ta" id="es" placeholder="답을 써 보세요. 안 써도 모범 답안은 볼 수 있어요." ${st.show ? 'disabled' : ''} aria-label="서술형 답">${esc(st.typed || '')}</textarea>
        ${st.show ? `<div class="fb"><div class="model"><p class="k">모범 답안</p>${md(it.a)}</div>${it.rubric ? `<p class="exp" style="margin-top:16px"><b>채점 기준</b>: 내 답에 다 들어 있나요?</p><ul class="rub">${it.rubric.map(r => `<li>${md(r)}</li>`).join('')}</ul>` : ''}${memoHtml(it)}</div>` : ''}`);
      cta = st.show ? '<button class="btn sec" data-a="self" data-v="0">빠진 게 있어요</button><button class="btn" data-a="self" data-v="1">다 맞았어요</button>' : '<button class="btn" data-a="show">모범 답안 보기</button>';
    } else if (it.kind === 'card' || it.kind === 'blank') {
      const card = it.kind === 'card';
      body = card
        ? `${tag}</div><button class="flash ${st.show ? 'flip' : ''}" data-a="show"><span class="term">${esc(it.term)}</span>${st.show ? `<span class="def">${md(it.def)}</span>${it.ex ? `<span class="ex">${md(it.ex)}</span>` : ''}` : '<span class="hint">무슨 뜻인지 떠올려 보고 눌러 보세요</span>'}</button><div>`
        : `${tag}<p class="exp" style="margin-top:4px">${esc(it.sheet.title)}</p><div class="sheet" style="padding:16px 0 0"><p>${it.sheet.parsed[it.line].parts.map(p => typeof p === 'string' ? esc(p) : p.id === it.id ? `<span class="bl ${st.show ? 'cur' : ''}">${esc(p.ans)}</span>` : `<b>${esc(p.ans)}</b>`).join('')}</p></div>`;
      cta = st.show ? '<button class="btn sec" data-a="self" data-v="0">몰랐어요</button><button class="btn" data-a="self" data-v="1">알았어요</button>' : `<button class="btn" data-a="show">${card ? '뜻 보기' : '정답 보기'}</button>`;
    }
    render(`${hdProg(i + (st.done ? 1 : 0), i, list.length)}<div class="pad">${body}</div>`, cta);
    progGo();
    const inp = document.getElementById('sa');
    if (inp && !st.done) inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) H.sa(); });
  }
  H = {
    back: back || goHome,
    next,
    ox: v => { st.pick = v === '1'; finish(st.pick === list[i].a); draw(); },
    mc: v => { st.pick = +v; finish(st.pick === list[i].a); draw(); },
    sa: () => {
      const v = document.getElementById('sa').value.trim();
      if (!v) { document.getElementById('sa').focus(); return; }
      st.typed = v; finish(list[i].a.some(a => norm(a) === norm(v))); draw();
    },
    override: () => { const it = list[i]; mark(it.id, true); results[results.length - 1].ok = true; st.ok = true; save(); draw(); },
    show: () => { const ta = document.getElementById('es'); if (ta) st.typed = ta.value; st.show = true; draw(); },
    self: v => { finish(v === '1'); next(); },
    flag: () => { toggleFlag(list[i].id); draw(); },
  };
  if (!list.length) { render(`${hd('')}<div class="empty"><b>풀 문제가 없어요</b></div>`); return; }
  draw(); top();
}

/* 결과 */
function result(list, results, { back, retry, exam = false, time = '' }) {
  const ok = results.filter(r => r.ok).length, n = results.length;
  const wrong = results.filter(r => !r.ok).map(r => r.it);
  const head = exam ? `<p class="subt" style="padding-top:20px">모의고사 결과${time ? ` · ${time}` : ''}</p><p class="score">${n ? Math.round(ok / n * 100) : 0}<small>점</small></p><p class="subt">${n}문제 중 ${ok}문제 맞혔어요</p>`
    : `<p class="big">${n}개 중 ${ok}개<br>맞혔어요</p><p class="subt">${wrong.length ? '틀린 문제는 오답 노트에 모아 뒀어요.' : '모두 맞혔어요.'}</p>`;
  const lst = (exam ? results : results.filter(r => !r.ok)).map(({ it, ok, mine }, k) => `<div class="li-q"><p class="k ${ok ? 'ok' : 'bad'}">${exam ? `${k + 1}번 · ` : ''}${ok ? '맞음' : '틀림'} · ${KIND[it.kind]}${exam ? ` · 내 답 ${esc(mine)}` : ''}</p><p>${md(textOf(it))}</p><details><summary>정답과 해설</summary><p class="exp"><b>${md(ansOf(it))}</b>${it.exp ? '<br>' + md(it.exp) : ''}</p></details></div>`).join('');
  render(`${hd('')}${head}<div style="margin-top:24px;border-top:8px solid var(--fill)">${lst}</div>`,
    wrong.length ? `<button class="btn sec" data-a="home">처음으로</button><button class="btn" data-a="retry">틀린 ${wrong.length}개 다시</button>` : '<button class="btn" data-a="home">처음으로</button>');
  H = { back: back || goHome, home: goHome, retry: () => retry(shuffle(wrong)) };
  top();
}

/* ---------- 생쪽 빈칸 ---------- */
function blanks() {
  render(`${hd('생쪽 빈칸')}<p class="subt" style="padding-top:4px">빈칸을 눌러 답을 떠올린 뒤, 알았는지 표시해요.</p><div style="padding:12px 12px 0">${D.blanks.map(sh => {
    const ids = byKind('blank').filter(b => b.sheet === sh);
    const k = ids.filter(b => rec(b.id) && rec(b.id).ok).length;
    return `<button class="row" data-a="open" data-v="${esc(sh.id)}" style="padding-left:12px"><span class="t"><b>${esc(sh.title)}</b><span>${esc(uTitle(sh.unit))} · ${k}/${ids.length} 알았음</span></span>${I.chev}</button>`;
  }).join('') || '<div class="empty"><b>아직 생쪽이 없어요</b></div>'}</div>`);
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

/* ---------- 생쪽 원본 ---------- */
const sheetItems = sh => sh.items.map(id => items.find(i => i.id === id)).filter(Boolean);
/* 선지 O·X: 생쪽 객관식의 선지 하나하나를 맞는 말인지 따로 판단한다.
   '적절하지 않은 것'을 묻는 문제는 정답 선지만 X, '적절한 것'을 묻는 문제는 정답 선지만 O. */
/* 해설·필기 문장을 선지 번호가 나올 때마다 끊어 [번호들, 조각]으로 나눈다 */
const cxChunks = t => { const at = [...t.matchAll(/[①-⑤]+/g)]; return at.map((m, j) => [m[0], t.slice(m.index, j + 1 < at.length ? at[j + 1].index : t.length).replace(/[\s,(·/]+$/, '')]); };
const cxWord = q => /반영/.test(q) ? ['반영된', '반영되지 않은'] : /나타나/.test(q) ? ['나타난', '나타나지 않은'] : /옳/.test(q) ? ['옳은', '옳지 않은'] : ['적절한', '적절하지 않은'];
const cxItems = sh => sheetItems(sh).filter(it => it.kind === 'mc').flatMap(it => {
  const t = it.q.replace(/__/g, ''), neg = /않은|않는|옳지|잘못/.test(t), [yes, no] = cxWord(t);
  return it.choices.map((c, j) => ({ id: `${it.id}~${j + 1}`, kind: 'cx', unit: it.unit, base: it, k: j + 1, neg, a: neg ? j + 1 !== it.a : j + 1 === it.a, yes, no, word: yes }));
});
function sheets() {
  render(`${hd('생쪽 원본', '<span class="cnt">푼 문제</span>')}<p class="subt" style="padding-top:4px">생각쪽지와 화법 교재에 실린 순서 그대로 풀어요.</p><div style="padding:4px 12px 0">${D.sheets.map((sh, k) => {
    const g = sh.g && (k === 0 || D.sheets[k - 1].g !== sh.g) ? `<p class="sh-g">${esc(sh.g)}</p>` : '';
    const l = sheetItems(sh), d = l.filter(i => { const r = rec(i.id); return r && r.n; }).length;
    return `${g}<button class="row" data-a="open" data-v="${esc(sh.id)}" style="padding-left:12px"><span class="t"><b>${esc(sh.title)}</b><span>${esc(sh.sub || '')}</span></span><span class="up" aria-label="${l.length}문제 중 ${d}문제 풂"><i style="--p:${l.length ? Math.round(d / l.length * 100) : 0}%"></i><b>${d}/${l.length}</b></span>${I.chev}</button>`;
  }).join('')}</div>`);
  H = { back: goHome, open: v => sheetMenu(D.sheets.find(s => s.id === v)) };
}
function sheetMenu(sh) {
  const l = sheetItems(sh), cx = cxItems(sh);
  const done = a => a.filter(i => { const r = rec(i.id); return r && r.n; }).length;
  const left = k => { const r = resume.get(k); return r && r.i > 0 && r.i < r.ids.length ? ` · <em class="rs">${r.i}번째까지 함</em>` : ''; };
  const opt = (a, t, d, n, k) => `<button class="row" data-a="${a}" style="padding-left:12px"><span class="t"><b>${t}</b><span>${d}${left(`${a === 'orig' ? 'ws' : 'cx'}:${sh.id}`)}</span></span><span class="up" aria-label="${n}개 중 ${k}개 함"><i style="--p:${n ? Math.round(k / n * 100) : 0}%"></i><b>${k}/${n}</b></span>${I.chev}</button>`;
  render(`${hd('')}<p class="big">${esc(sh.title)}</p><p class="subt">${esc(sh.sub || '')}</p><div style="padding:20px 12px 0">
    ${opt('orig', '원본 그대로 풀기', '실린 순서대로 한 문제씩', l.length, done(l))}
    ${cx.length ? opt('cx', '선지 하나씩 O·X', '선지마다 맞는 말인지 판단해요. 시험에서 선지만 바꿔 나올 때 대비', cx.length, done(cx)) : ''}</div>`);
  H = { back: sheets, orig: () => session(l, { back: () => sheetMenu(sh), ws: true, key: `ws:${sh.id}` }), cx: () => session(cx, { back: () => sheetMenu(sh), ws: true, key: `cx:${sh.id}` }) };
}

/* ---------- 오답 노트 ---------- */
function wrong() {
  const w = wrongList();
  render(`${hd('오답 노트')}${w.length ? `<p class="subt" style="padding:4px 24px 12px">다시 풀어서 맞히면 빠져요. 헷갈림 표시는 직접 풀어야 빠져요.</p>
    <div style="border-top:8px solid var(--fill)">${w.map(it => { const r = rec(it.id); return `<div class="li-q"><p class="k ${r.w ? 'bad' : ''}">${esc(uTitle(it.unit))} · ${KIND[it.kind]}${r.w ? ' · 틀림' : ''}${r.f ? ' · 헷갈림' : ''}</p><p>${md(textOf(it))}</p><details><summary>정답 보기</summary><p class="exp"><b>${md(ansOf(it))}</b>${it.exp ? '<br>' + md(it.exp) : ''}</p></details>${r.f ? `<button class="flag on" data-a="unflag" data-v="${esc(it.id)}" style="margin-top:4px">${I.flag}헷갈림 표시 빼기</button>` : ''}</div>`; }).join('')}</div>`
    : '<div class="empty"><b>오답 노트가 비어 있어요</b>틀린 문제와 헷갈림 표시한 문제가 여기 모여요</div>'}`,
    w.length ? `<button class="btn" data-a="go">${w.length}개 다시 풀기</button>` : '');
  H = { back: goHome, go: () => session(shuffle(w), { back: wrong }), unflag: id => { toggleFlag(id); wrong(); } };
}

/* ---------- 모의고사 ---------- */
function mock() {
  let size = '10';
  picker({
    title: '모의고사를 볼게요', sub: '끝까지 다 풀고 제출하면 한꺼번에 채점해요. 객관식과 단답형이 나와요.',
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
  render(`${hd('모의고사', `<span class="timer" id="tm">0:00</span>`)}${list.map((it, k) => `<section class="mq" id="mq${k}">${qa(`<h2 class="q"><span class="no">${k + 1}.</span>${md(it.q)}</h2>`, extra(it),
    it.kind === 'mc' ? `<div class="chs">${it.choices.map((ch, j) => `<button class="ch" data-a="pick" data-v="${k}:${j + 1}"><span class="n">${NUM[j]}</span><span>${md(ch)}</span></button>`).join('')}</div>`
      : `<input class="inp" data-k="${k}" autocomplete="off" placeholder="답을 입력하세요" aria-label="${k + 1}번 답">`)}</section>`).join('')}`, cta());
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

/* ---------- 길 찾기 ---------- */
const R = { notes, check, blanks, quiz, sheets, wrong, mock };
function route() { clearInterval(timerId); document.querySelector('.dlg')?.remove(); (R[location.hash.slice(1)] || home)(); top(); }
addEventListener('hashchange', route);
const boot = d => { if (d && d.r && !Object.keys(store.r).length) { store = d; save(); } route(); };
if (window.claude?.hot?.snapshot) window.claude.hot.snapshot(() => store);
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {});
if (inClaude()) sync.start(); else gist.start();
// 앱 설치·오프라인용 (GitHub 페이지에서만)
if (!inClaude() && location.protocol === 'https:' && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
