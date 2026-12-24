// 그림: 전부 코드로 찍는 도트. 외부 이미지는 없다.
const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
function disc(c, x, y, r, col) { for (let i = -r; i <= r; i++) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - i * i + r * 0.6))); R(c, x - w, y + i, 2 * w + 1, 1, col); } }
function line(c, x0, y0, x1, y1, col, w = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) R(c, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, w, col); }
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
function mix(stops, f) { f = Math.max(0, Math.min(0.9999, f)) * (stops.length - 1); const a = stops[f | 0], b = stops[(f | 0) + 1], k = f % 1; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k))})`; }

const SKY = [
  ['#060a20', '#0a1c3a', '#0c3d5c', '#157486', '#6fcfbd'],
  ['#d0607a', '#7c3f86', '#3a357f', '#1e2560', '#0d1238'],
  ['#26121f', '#43202f', '#69352f', '#97602f', '#e8b45a'],
  ['#2a1813', '#3c4a2a', '#5fa58a', '#6fb4d8', '#3b479c', '#0c0a2a'],
  ['#8c2a1c', '#5a1c2a', '#3b2140', '#4d3f70', '#a56f93', '#ffc39a'],
  null,
  ['#274a72', '#2f7f94', '#5fb8ae', '#bfe0b0', '#ffd98f', '#ff9f7a'],
  ['#0c0a10', '#211d28', '#3b3742', '#6a6670', '#a8a4a6'],
  ['#e58f8a', '#f2b98c', '#f0dba0', '#a9d8b8', '#8cc4e0', '#b3a2e0'],
  ['#0e1a38', '#1c3a66', '#2f6f9c', '#7cc0d8', '#e4f6f2'],
].map(a => a && a.map(hex));

// ---- 주인공 ----
const SPR = [
  { cut: [9, 12, 4, 7], pal: { k: '#160f2a', o: '#ea6a4e', O: '#a93a4d', w: '#f5c850', c: '#123a4c', C: '#2f8f98', W: '#ffffff', g: '#6c7da3', y: '#fff6ae', r: '#7d2a44' }, px: `
.......yy
.......kk
....kkkkkkkk
...koooooooOk
..kooooooooOOk
..koowwwwwooOk
..kowccccCwoOk
..kowcWWcCwoOk
..kowcWccCwoOk
..koowwwwwooOk
kkkooooooooOOkkk
kggkoooooooOkggk
kggkrrrrrrrrkggk
.kk.koooooOk.kk
....kkkkkkkk
....kgk..kgk
...kgggkkgggk
...kkkkkkkkkk` },
  { cut: [13, 4, 10, 12], pal: { k: '#1c1230', w: '#fff4e4', o: '#f0954a', g: '#7fd06a', G: '#3f9a56', t: '#d9694f', T: '#a5433f', p: '#f27b93' }, px: `
.....gg...gg
......gGgGg
.....kkkGkkk
.....kttttTk
......kttTk
..kk..kkkkk.kk
..kwkkwwwwkkok
..kwwwwwwwwook
..kwwwwwwwwook
..kwwkwwwwkwwk
..kwwkwwwwkwwk
..kwwwwwpwwwwk
...kkwwwwwwkk..k
...kwwwwwoook.ko
...kwwwwooookkok
...kwwkwwwkwwkk
...kwk.kkk.kwk
...kkk.....kkk` },
  { cut: [13, 11, 2, 14], pal: { k: '#1d0f1c', v: '#3f8f8a', V: '#2a6268', h: '#8a4a34', s: '#ffe3cf', p: '#f08a86', w: '#fff7e6', y: '#f3c34f' }, px: `
.....kkkkkkk
....kvvvvvvVk
...kvvvvvvvvVk
...kwwwwwwwwwk
...khhssssshhk
...khsssssssk
...khsksssksk
...khsksssksk
...khpsssspsk
yy..kssssssk
y.y..kkkkkk
.yykkwwwwwwk
.yyykvvyvvVk
y.y.kvvyvvVk
yy.kvvvvvvvVk
...kwwwwwwwwk
....kskkksk
....kkk.kkk` },
  { cut: [11, 7, 12, 3], pal: { k: '#23110f', n: '#e0a865', N: '#a86a42', g: '#8fdc6c', G: '#3f9d58', p: '#f58d7a', b: '#7a4a38' }, px: `
....gg....gg
...gGGg..gGGg
....gGGggGGg
......gGGg
.....kkggkk
....knnnnnNk
...knnnnnnnNk
..knnnnnnnnNNk
..knnkknnkknNk
..knnkknnkknNk
..knpnnnnnnpNk
..knnnnkknnnNk
...knnnnnnnNk
....kNNNNNNk
.....kkkkkk
.....kb..bk
....kbb..bbk
....kkk..kkk` },
  { cut: [6, 11, 2, 10], pal: { k: '#1a0f22', g: '#4f6fa8', G: '#30467a', h: '#9cc0e8', y: '#ffdf8a', f: '#ff9a3c', F: '#fff3c0', p: '#ff6a5a' }, px: `
......kkkk
.....k....k
.....k....k
....kkkkkkkk
...khgggggGGk
...kkkkkkkkkk
...kyyyffyyyk
..kyyyffffyyyk
..kyyffFFffyyk
..kyfkFFFFkfyk
..kyfkFFFFkfyk
..kyfpFkkFpfyk
...kyffFFffyk
...kkkkkkkkkk
..khgggggggGGk
..kkkkkkkkkkkk
....kk....kk
...kkk....kkk` },
  null,
  { cut: [6, 10, 2, 13], pal: { k: '#1c1638', o: '#b06ae0', O: '#7a42b4', b: '#24557a', B: '#163a5a', y: '#ffd84f', w: '#ffffff', p: '#ff9ac0', s: '#e4ecf4' }, px: `
....kkkkkkk
...kbbbbbBBk
..kbbbyybbBBk
..kbbbyybbBBk
.kkkkkkkkkkkkk
..kooooooooOk
.kooooooooooOk
.kowwooowwooOk
.kowkooowkooOk.k
.kooooooooooOkks
.koppokkoppoOk.s
..kooooooooOk..s
..koooooooOOkkss
.kooooooooooOkk
.kokookookooOk
kok.kok.kok.kok
kk..kk..kk...kk
.....k...k` },
  { cut: [9, 11, 2, 12], pal: { k: '#0c0a12', w: '#f0ece4', g: '#8d8996', G: '#5a5664', W: '#ffffff', y: '#ffe9a0', r: '#e0344a' }, px: `
..kkkk..kkkk
.kwwwwkkwwwwk
.kwkkwkkwkkwk
.kwkkwkkwkkwk
.kwwwwkkwwwwk
..kkkk..kkkk
.kkkkkkkkkkkk
.kggggggggGGk
.kgWWggWWgGGkkk
.kgWkggWkgGGkyyk
.kgWkggWkgGGkyyk
.kgggggggggGkkk
.kggrrrrrggGk
.kgggrrrgggGk
.kGGGGGGGGGGk
.kkkkkkkkkkkk
...kk....kk
..krrk..krrk` },
  { cut: [10, 12, 9, 11], pal: { k: '#4a3a6a', w: '#ffffff', W: '#c9d4f4', p: '#ff8fa0', r: '#ff6a7a' }, px: `
..........kkkk
.kk......kwkwwk
.kwk.....kwwwrrr
.kwwk....kwWkrr
.kwwwk...kwWk
..kwwwk..kwWk
..kwwwwk.kwWk
...kwwwWkkwWk
kk.kwwwwWkwWk
kwkkwwwwwWwWk
kwwkwwwwwwwWk
.kwwwwwwwwwWk
.kWwpwwwwwWk
..kWWwwwwWWk
...kkWWWWkk
.....kkkk
.....k..k
....kk.kk` },
  { cut: [8, 12, 9, 13], pal: { k: '#3a1c24', c: '#9a4a24', C: '#6d2f1c', y: '#ffd76a', Y: '#e8a63f', r: '#ff4f64', R: '#ffb0b8', p: '#ff9a7a', g: '#5fae5a' }, px: `
.......gg
......kkkg
.....krRrk
.....krrrk
....kkkkkkkk
...kccccccCCk
...kcccccccCk
..kccyccyyccCk
..kyyyyyyyyyYk
..kykkyyykkyYk
..kykkyyykkyYk
.kyyyyyyyyyyyYk
.kypyyykkyyypYk
.kyyyyyyyyyyyYk
kyyyyyyyyyyyyYYk
kYYYYYYYYYYYYYYk
.kkkkkkkkkkkkkk
...kkk....kkk` },
];
SPR.forEach(s => { if (!s) return; s.rows = s.px.trim().split('\n').map(r => r.padEnd(16, '.')); s.rows[0] = (s.px.split('\n')[1] || '').padEnd(16, '.'); s.cache = {}; });
// 자세: 줄을 빼면 웅크리고, 줄을 더하면 길어진다. 도트가 뭉개지지 않는다.
function spriteOf(ch, pose, face) {
  const s = SPR[ch], key = pose + face; if (s.cache[key]) return s.cache[key];
  let rows = s.rows.slice();
  const m = /^c(\d)/.exec(pose); if (m) { const cut = new Set(s.cut.slice(0, +m[1])); rows = rows.filter((_, i) => !cut.has(i)); }
  if (pose === 'up') rows.splice(s.cut[0], 0, rows[s.cut[0]]);
  if (pose === 'w1' || pose === 'w2') { const a = pose === 'w1'; rows = rows.map((r, i) => i < 16 ? r : a ? (i === 17 ? '................' : r.slice(0, 8) + '........') : (i === 17 ? '................' : '........' + r.slice(8))); rows[17] = a ? '........' + s.rows[17].slice(8) : s.rows[17].slice(0, 8) + '........'; rows[16] = s.rows[16]; }
  const c = cv(16, rows.length), g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch2, x) => { if (ch2 !== '.') R(g, face > 0 ? x : 15 - x, y, 1, 1, s.pal[ch2] || '#f0f'); }));
  let out = c;
  if (pose === 'lie') { out = cv(rows.length, 16); const q = out.getContext('2d'); q.translate(rows.length, 0); q.rotate(Math.PI / 2); q.drawImage(c, 0, 0); }
  return s.cache[key] = out;
}

// ---- 톱니바퀴 ----
const gearCache = {};
function gear(r, teeth, col, hi, fr) {
  const key = [r, teeth, col, fr].join(); if (gearCache[key]) return gearCache[key];
  const c = cv(2 * r + 1, 2 * r + 1), g = c.getContext('2d'), rot = fr / 8 * 6.2832 / teeth;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.hypot(x, y), a = Math.atan2(y, x) + rot, out = Math.cos(a * teeth) > 0 ? r : r * 0.82;
    if (d > out || d < r * 0.2) continue;
    if (d > r * 0.36 && d < r * 0.62 && Math.abs(Math.sin(a * 2)) > 0.38) continue;
    R(g, x + r, y + r, 1, 1, d > out - 1.6 && x + y < 0 ? hi : col);
  }
  return gearCache[key] = c;
}

// ---- 발판 ----
function drawPlat(q, n) {
  const w = q.w, h = q.h, pad = 8, c = cv(w + pad * 2, h + 34), g = c.getContext('2d'), r = rng(n * 77 + 5); g.translate(pad, 10);
  const speck = (col, k, y0 = 3) => { for (let i = 0; i < w * h * k; i++) R(g, r() * (w - 2), y0 + r() * (h - y0 - 1), r() < .4 ? 2 : 1, 1, col); };
  const block = (dark, base, lip, hi) => { R(g, 0, 0, w, h, dark); R(g, 1, 1, w - 2, h - 2, base); R(g, 0, 0, w, 3, lip); R(g, 1, 0, w - 2, 1, hi); };
  const u = -q.y;
  if (q.duo) { for (let x = 0; x < w; x++) R(g, x, 0, 1, 6, (x >> 2) % 2 ? '#ff8f7a' : '#fff6e6'); R(g, 0, 0, w, 1, '#ffffff'); R(g, 0, 6, w, 2, '#160f2a'); R(g, 0, 0, 1, 8, '#160f2a'); R(g, w - 1, 0, 1, 8, '#160f2a'); }
  else if (q.ch === 0) {
    if (q.k === 'i') { block('#0d3b34', '#1f7a56', '#4fd08a', '#c6ffd0'); for (let x = 2; x < w - 2; x += 4) { const l = 4 + r() * 12; R(g, x, h, 2, l, '#1f7a56'); R(g, x, h, 1, l - 2, '#3aa873'); } for (let x = 5; x < w - 6; x += 11) R(g, x, 5, 5, 1, '#8ff0b4'); }
    else if (n >= 8 && n <= 13) { block('#2a1a26', '#7a4a3c', '#c98a58', '#f0c288'); R(g, 1, 7, w - 2, 1, '#54303a'); for (let x = 7; x < w; x += 15) { R(g, x, 3, 1, h - 4, '#54303a'); R(g, x + 3, 5, 1, 1, '#f0c288'); } R(g, 3, h, 3, 5, '#54303a'); R(g, w - 7, h, 3, 9, '#54303a'); }
    else { block('#101a38', '#35557a', '#86b4c4', '#d6f2ea'); speck('#27426a', .06); speck('#5a84a4', .03); for (let i = 0; i < w / 26; i++) { const x = 3 + r() * (w - 10), col = ['#ff7d7d', '#ffb35c', '#c986e8'][r() * 3 | 0]; R(g, x + 1, -5, 1, 5, col); R(g, x - 1, -4, 1, 2, col); R(g, x, -2, 3, 1, col); R(g, x + 3, -6, 1, 4, col); } }
  } else if (q.ch === 1) {
    if (q.k === 'l') { R(g, 0, 0, w, 2, '#fff4e4'); R(g, 0, 2, w, 1, '#8d86b8'); R(g, 0, -6, 2, 16, '#aab0d8'); R(g, w - 2, -6, 2, 16, '#aab0d8'); let x = 5; while (x < w - 12) { const cw = 7 + (r() * 5 | 0), ch = 9 + (r() * 9 | 0), col = ['#ff8e8e', '#7fd8e0', '#ffe08a', '#c7a4ff', '#ffffff'][r() * 5 | 0]; R(g, x, 3, cw, ch, col); R(g, x + cw - 2, 3, 2, ch, 'rgba(30,20,70,.28)'); R(g, x + 1, 1, 1, 3, '#e05a6a'); R(g, x + cw - 2, 1, 1, 3, '#e05a6a'); x += cw + 3; } }
    else if (h > 60) { block('#251d4c', '#6f6aa8', '#c5c8f2', '#ffffff'); for (let y = 8; y < h; y += 14) { R(g, 1, y, w - 2, 2, '#4c4784'); R(g, 2, y, 2, 1, '#c5c8f2'); } }
    else if (n % 4 === 3 && w < 48 && !q.floor) { h; R(g, 0, 0, w, h + 8, '#2a2450'); R(g, 1, 1, w - 2, h + 6, '#d5daf0'); R(g, 0, 0, w, 2, '#ffffff'); disc(g, w * .38 | 0, 10, 6, '#7780ac'); disc(g, w * .38 | 0, 10, 5, '#39406e'); R(g, (w * .38 | 0) - 5, 10, 11, 1, '#aab0d8'); R(g, w * .38 | 0, 5, 1, 11, '#aab0d8'); for (let y = 5; y < 16; y += 3) R(g, w * .68, y, w * .24, 1, '#8d95c0'); }
    else { block('#251d4c', '#8a6f9e', '#e8c9c4', '#fff4e4'); for (let y = 4; y < h - 1; y += 4) for (let x = (y / 4 % 2) * 5; x < w - 1; x += 10) R(g, x, y, 1, 3, '#64508a'); if (!q.floor) R(g, 1, h - 2, w - 2, 1, '#4d3a74'); if (r() < .5 && !q.floor) { const x = w - 9; R(g, x, -4, 6, 4, '#d9694f'); R(g, x + 1, -8, 1, 4, '#7fd06a'); R(g, x + 3, -10, 1, 6, '#7fd06a'); R(g, x + 4, -7, 2, 1, '#ff9ab0'); } }
  } else if (q.ch === 2) {
    if (q.k === 'c') { R(g, 0, 0, w, h, '#1d0f1c'); R(g, 2, 2, w - 4, h - 4, '#6d3b34'); R(g, 1, 0, w - 2, 1, '#ffe09a'); }
    else if (q.k === 'm' || q.k === 'p') { R(g, 0, 0, w, h, '#1d0f1c'); R(g, 1, 1, w - 2, h - 2, '#3f8f8a'); R(g, 0, 0, w, 2, '#b8f0d8'); R(g, 1, h - 2, w - 2, 1, '#2a6268'); for (const x of [3, w - 5]) R(g, x, 3, 2, 2, '#f3c34f'); }
    else { block('#1d0f1c', '#9a5a34', '#f3c34f', '#fff0b8'); R(g, 1, h - 3, w - 2, 1, '#6d3b34'); for (let x = 4; x < w - 3; x += 9) { R(g, x, 5, 2, 2, '#f3c34f'); R(g, x, 7, 2, 1, '#6d3b34'); } }
  } else if (q.ch === 6) { // 부두 널빤지와 화물 상자
    if (q.k === 'm') { R(g, 0, 0, w, h, '#1c1638'); R(g, 1, 1, w - 2, h - 2, '#d99a4f'); R(g, 0, 0, w, 2, '#ffe6a8'); for (let x = 6; x < w - 4; x += 9) R(g, x, 2, 1, h - 3, '#8a5530'); }
    else { block('#1c2a4a', '#a8693f', '#f2c07a', '#fff2cc'); for (let x = 9; x < w - 2; x += 10) R(g, x, 3, 1, h - 4, '#6f4030'); R(g, 1, h - 3, w - 2, 1, '#7f4a34'); if (!q.floor) for (const x of [4, w - 7]) { R(g, x, h, 3, 6, '#1c2a4a'); R(g, x + 1, h, 1, 5, '#f4f0e0'); } if (n % 3 === 0 && !q.floor) { const x = w - 13; R(g, x, -8, 9, 8, '#1c2a4a'); R(g, x + 1, -7, 7, 6, '#3f9a94'); R(g, x + 1, -5, 7, 1, '#9fe8d4'); } }
  } else if (q.ch === 7) {
    if (q.k === 'c') { R(g, 0, 0, w, h, '#0c0a12'); R(g, 1, 1, w - 2, h - 2, '#3b3742'); R(g, 1, 0, w - 2, 1, '#f0ece4'); }
    else if (q.k === 'm') { R(g, 0, 0, w, h, '#0c0a12'); R(g, 1, 1, w - 2, h - 2, '#b8283c'); R(g, 0, 0, w, 2, '#ffb0a8'); R(g, 1, h - 2, w - 2, 1, '#701a30'); }
    else { block('#0c0a12', '#4a4650', '#d8d4cc', '#ffffff'); for (let x = 3; x < w - 4; x += 7) R(g, x, 6, 4, 3, '#1a1720'); if (!q.floor) R(g, 1, h - 2, w - 2, 1, '#b8283c'); }
  } else if (q.ch === 8) { // 두꺼운 종이를 접은 턱
    if (q.k === 'k') { R(g, 0, 0, w, 5, '#5a4a7a'); R(g, 1, 0, w - 2, 4, '#fff6c8'); for (let x = 1; x < w - 2; x += 6) R(g, x, 4, 3, 3, '#f2a0b8'); R(g, 1, 0, w - 2, 1, '#ffffff'); }
    else if (q.k === 'm') { R(g, 0, 0, w, h, '#5a4a7a'); R(g, 1, 1, w - 2, h - 2, '#7f8fe0'); R(g, 0, 0, w, 2, '#ffffff'); }
    else { const col = ['#f07a86', '#5fae9c', '#e8a04a', '#6f9ad8'][n % 4]; block('#5a4a7a', col, '#ffffff', '#ffffff'); R(g, 1, 7, w - 2, 1, 'rgba(40,20,80,.22)'); for (let x = 4; x < w - 3; x += 8) R(g, x, 9, 4, 1, 'rgba(255,255,255,.65)'); if (!q.floor && n % 3 === 1) { const x = 6; for (let i = 0; i < 7; i++) R(g, x - i / 2, -8 + i, i + 1, 1, '#4f9a78'); R(g, x, -1, 1, 1, '#5a4a7a'); } }
  } else if (q.ch === 9) {
    if (q.k === 'l') { R(g, 1, 0, w - 2, 8, '#7a1a4a'); R(g, 0, 1, w, 6, '#7a1a4a'); R(g, 1, 1, w - 2, 6, '#ff5f9a'); R(g, 2, 1, w - 4, 2, '#ffc0dc'); for (let x = 5; x < w - 5; x += 9) R(g, x, 4, 2, 2, '#ff9ac4'); }
    else if (q.k === 'k') { R(g, 0, 0, w, h, '#6d3a1c'); R(g, 1, 1, w - 2, h - 2, '#e0a050'); R(g, 0, 0, w, 2, '#ffe0a0'); for (let x = 4; x < w - 3; x += 7) R(g, x, 3 + (x % 2), 2, 2, '#6d3a1c'); }
    else if (q.k === 'i') { block('#1c3a66', '#8fd4ec', '#ffffff', '#ffffff'); for (let x = 3; x < w - 3; x += 6) R(g, x, h, 2, 3 + r() * 7 | 0, '#d4f4fa'); }
    else { block('#16305a', '#5f9cc4', '#d8f2f8', '#ffffff'); R(g, 2, 5, w - 4, 1, '#9fd0e4'); if (!q.floor) { const x = 3 + r() * (w - 16) | 0, t = n % 4; if (t === 0) { R(g, x, -7, 9, 7, '#fff4e0'); R(g, x + 1, -8, 7, 1, '#fff4e0'); R(g, x + 7, -6, 2, 6, '#e0c8a8'); } if (t === 1) { disc(g, x + 5, -4, 4, '#e8404a'); R(g, x + 5, -10, 1, 3, '#4f7a3a'); R(g, x + 3, -6, 2, 2, '#ffb0a8'); } if (t === 2) { R(g, x, -5, 11, 5, '#ffd24a'); R(g, x, -5, 11, 1, '#fff0a0'); R(g, x + 3, -3, 2, 2, '#d89a24'); R(g, x + 7, -2, 2, 1, '#d89a24'); } } }
  } else if (q.ch === 4) {
    if (q.k === 'i') { block('#120a20', '#33264f', '#8f7cc4', '#f0e6ff'); for (let x = 4; x < w - 8; x += 12) { line(g, x, 8, x + 5, 3, '#7a66b0'); R(g, x + 7, 5, 2, 1, '#c9b8f4'); } }
    else if (q.k === 'k') { R(g, 0, 0, w, h, '#2a0f16'); R(g, 1, 1, w - 2, h - 2, '#c8452a'); R(g, 0, 0, w, 2, '#ffd27a'); for (let x = 3; x < w - 3; x += 5) R(g, x, 2, 1 + (r() * 2 | 0), h - 3, '#ff8f3f'); for (let x = 6; x < w - 4; x += 9) R(g, x, 0, 2, h, '#2a0f16'); }
    else if (q.k === 'm') { R(g, 0, 0, w, h, '#1c1026'); R(g, 1, 1, w - 2, h - 2, '#8a7f96'); R(g, 0, 0, w, 2, '#efe6ea'); for (let x = 4; x < w - 3; x += 6) R(g, x, 4, 2, 1, '#5a5068'); R(g, 3, h, w - 6, 2, '#ff8f3f'); }
    else { block('#160c1c', '#4a3a50', '#b8a4ae', '#fff0e4'); speck('#33263c', .07); for (let i = 0; i < w / 18; i++) { const x = 3 + r() * (w - 9); R(g, x, 5, 2, 3, '#ff7a35'); R(g, x + 2, 7, 2, 2, '#ffb84f'); R(g, x + 1, 9, 1, h - 10, '#c8452a'); } }
  } else {
    if (q.k === 'k') { R(g, 0, 0, w, 3, '#7a3f1e'); for (let x = 0; x < w; x++) { const e = Math.min(x, w - 1 - x), t = Math.min(7, 2 + e * .7) | 0; R(g, x, 0, 1, t, x % 6 === 3 ? '#d9822f' : '#f2ab3e'); } R(g, 1, 0, w - 2, 1, '#ffe48a'); R(g, 3, 3, w - 6, 1, '#b8601f'); }
    else if (q.k === 'o' && u < 1500) { for (let x = 0; x < w; x++) { const e = Math.min(x, w - 1 - x), t = Math.min(8, 2 + e * .8) | 0; R(g, x, 0, 1, t, x % 6 === 3 ? '#2f8a4e' : '#4fb862'); } R(g, 1, 0, w - 2, 1, '#d4ff9a'); R(g, 3, 3, w - 6, 1, '#23683f'); }
    else if (q.k === 'o') { R(g, 0, 1, w, 6, '#c3d2ff'); R(g, 1, 0, w - 2, 1, '#fff'); for (let x = 2; x < w - 5; x += 7) { disc(g, x + 3, 2, 3, '#ffffff'); } R(g, 2, 7, w - 4, 1, '#8d9be0'); }
    else if (u > 1700 && !q.floor) { block('#1a1040', '#6a56b8', '#b9a6ff', '#ffffff'); speck('#4a3a92', .07); for (let i = 0; i < w / 14; i++) { const x = 3 + r() * (w - 8); R(g, x, h, 3, 3, '#6a56b8'); R(g, x + 1, h + 3, 1, 4, '#b9a6ff'); } }
    else { block('#24120f', '#855038', '#a8d65a', '#eaff9c'); speck('#643728', .07, 4); speck('#a86e4a', .03, 4); for (let x = 1; x < w - 2; x += 3 + (r() * 4 | 0)) R(g, x, 3, 2, 1 + r() * 3 | 0, '#6fae4a'); }
  }
  if (q.goal) { // 꼭대기 표시
    const x = (w >> 1);
    if (q.ch === 0) { disc(g, x, -4, 4, '#ff6a5e'); R(g, x - 4, -5, 9, 2, '#fff'); R(g, x, -10, 1, 3, '#160f2a'); }
    if (q.ch === 1) { R(g, x - 7, -2, 15, 2, '#d9694f'); R(g, x - 6, -3, 13, 1, '#ffb08a'); }
    if (q.ch === 2) { R(g, x - 1, -8, 3, 8, '#f3c34f'); disc(g, x, -8, 2, '#fff0b8'); R(g, x - 5, -6, 11, 2, '#c98a2f'); }
    if (q.ch === 3) { R(g, x, -8, 1, 8, '#8fdc6c'); R(g, x - 3, -10, 7, 3, '#ffd0f0'); R(g, x - 1, -10, 3, 5, '#fff'); }
    if (q.ch === 4) { R(g, x - 7, -3, 15, 3, '#4f6fa8'); R(g, x - 7, -3, 15, 1, '#9cc0e8'); R(g, x - 5, -6, 2, 3, '#4f6fa8'); R(g, x + 4, -6, 2, 3, '#4f6fa8'); }
  }
  if (q.goal && q.ch > 5) { const x = w >> 1;
    if (q.ch === 6) { R(g, x, -10, 1, 10, '#1c2a4a'); R(g, x + 1, -10, 7, 5, '#ff6a7a'); R(g, x + 1, -8, 7, 1, '#fff'); }
    if (q.ch === 7) { R(g, x - 6, -9, 13, 9, '#0c0a12'); R(g, x - 5, -8, 11, 7, '#fff6dc'); R(g, x - 2, -6, 2, 3, '#e0344a'); R(g, x, -5, 2, 1, '#e0344a'); }
    if (q.ch === 8) { for (let i = 0; i < 5; i++) { R(g, x - i, -9 + i, 2 * i + 1, 1, '#ffd84f'); R(g, x - i, -1 - i, 2 * i + 1, 1, '#ffd84f'); } }
    if (q.ch === 9) { R(g, x - 7, -2, 15, 2, '#ffffff'); R(g, x - 5, -3, 11, 1, '#b8d8f0'); } }
  return { c, ox: -pad, oy: -10 };
}
// 간판은 켜짐/꺼짐이 있어 따로 그린다
function drawSign(q, n, on) {
  if (q.ch === 7) { // 필름 한 컷
    const c = cv(q.w + 8, 26), g = c.getContext('2d'), w = q.w; g.translate(4, 4);
    if (on) { R(g, -2, -2, w + 4, 14, 'rgba(255,246,220,.22)'); R(g, 0, 0, w, 10, '#0c0a12'); R(g, 1, 2, w - 2, 6, '#fff6dc'); R(g, 0, 0, w, 1, '#ffffff'); for (let x = 2; x < w - 2; x += 5) { R(g, x, 1, 2, 1, '#8d8996'); R(g, x, 8, 2, 1, '#8d8996'); } for (let x = 12; x < w - 4; x += 12) R(g, x, 2, 1, 6, '#0c0a12'); }
    else { for (let x = 0; x < w; x += 6) { R(g, x, 0, 3, 1, '#8d8996'); R(g, x, 9, 3, 1, '#5a5664'); } }
    return { c, ox: -4, oy: -4 };
  }
  const c = cv(q.w + 8, 26), g = c.getContext('2d'), r = rng(n * 31); g.translate(4, 4); const col = ['#ff5fa2', '#5fe3ff', '#ffd84f', '#8dff9a'][n % 4], w = q.w;
  if (on) { R(g, -2, -2, w + 4, 14, col + '44'); R(g, 0, 0, w, 10, '#1a1240'); R(g, 0, 0, w, 2, '#fff'); R(g, 0, 8, w, 2, col); R(g, 0, 2, 2, 8, col); R(g, w - 2, 2, 2, 8, col); }
  else { for (let x = 0; x < w; x += 6) { R(g, x, 0, 3, 1, '#7d78b4'); R(g, x, 9, 3, 1, '#5a5590'); } }
  for (let x = 5; x < w - 6; x += 6) { const k = r() * 4 | 0, t = on ? col : '#4a4580'; R(g, x, 4, 4, 1, t); if (k & 1) R(g, x, 4, 1, 3, t); if (k & 2) R(g, x + 3, 4, 1, 3, t); if (k !== 3) R(g, x, 6, 4, 1, t); }
  return { c, ox: -4, oy: -4 };
}

// ---- 양옆 벽 ----
const wallCache = {};
function wallTile(ch) {
  if (wallCache[ch]) return wallCache[ch];
  const c = cv(64, 128), g = c.getContext('2d'), r = rng(ch * 99 + 3);
  if (ch === 0) { R(g, 0, 0, 64, 128, '#0c1531'); for (let i = 0; i < 60; i++) { const w = 6 + r() * 14 | 0; R(g, r() * 64, r() * 128, w, 3, ['#14234a', '#101b3d', '#1b2f5a'][i % 3]); } }
  if (ch === 1) { R(g, 0, 0, 64, 128, '#241a4a'); for (let y = 0; y < 128; y += 8) { R(g, 0, y, 64, 1, '#1a1238'); for (let x = (y / 8 % 2) * 8; x < 64; x += 16) { R(g, x, y, 1, 8, '#1a1238'); if (r() < .3) R(g, x + 2, y + 2, 12, 5, '#33265e'); } } }
  if (ch === 2) { R(g, 0, 0, 64, 128, '#2a1420'); for (let y = 0; y < 128; y += 32) { R(g, 0, y, 64, 2, '#180a14'); R(g, 0, y + 2, 64, 1, '#6d3b34'); for (let x = 6; x < 64; x += 20) { R(g, x, y + 14, 4, 4, '#8a5030'); R(g, x, y + 14, 3, 1, '#f3c34f'); } } }
  if (ch === 3) { R(g, 0, 0, 64, 128, '#241311'); for (let x = 0; x < 64; x += 4) { let y = 0; while (y < 128) { const l = 10 + r() * 30 | 0; R(g, x + (r() < .3 ? 1 : 0), y, 2, l, ['#3a2019', '#2d1815', '#4a2b20'][r() * 3 | 0]); y += l + 3; } } }
  if (ch === 4) { R(g, 0, 0, 64, 128, '#1b1024'); for (let x = 0; x < 64; x += 8) { let y = r() * 20 | 0; while (y < 128) { const l = 18 + r() * 26 | 0; R(g, x, y, 7, l, ['#2a1a34', '#231530', '#34213c'][r() * 3 | 0]); if (r() < .22) R(g, x + 7, y, 1, l, '#a83a26'); y += l + 2; } } }
  if (ch === 6) { R(g, 0, 0, 64, 128, '#1d3a5c'); for (let x = 0; x < 64; x += 16) { R(g, x, 0, 1, 128, '#132a46'); for (let y = (x / 16 % 2) * 32; y < 128; y += 64) { R(g, x, y, 16, 1, '#132a46'); R(g, x + 7, y + 6, 2, 2, '#4f8aa0'); } if (r() < .5) R(g, x + 3, r() * 90, 9, 20, '#23486c'); } }
  if (ch === 7) { R(g, 0, 0, 64, 128, '#5a1226'); for (let x = 0; x < 64; x += 8) { R(g, x, 0, 3, 128, '#7a1a30'); R(g, x + 3, 0, 1, 128, '#a02a3e'); R(g, x + 6, 0, 2, 128, '#3a0a1c'); } }
  if (ch === 8) { R(g, 0, 0, 64, 128, '#7a6aa8'); for (let i = 0; i < 40; i++) R(g, r() * 64, r() * 128, 2, 1, ['#8d7ebc', '#6a5a98'][i % 2]); for (let y = 0; y < 128; y += 32) { R(g, 0, y, 64, 1, '#a89ad0'); R(g, 0, y + 1, 64, 1, '#5a4a88'); } }
  if (ch === 9) { R(g, 0, 0, 64, 128, '#b4d4e4'); for (let y = 0; y < 128; y += 16) { R(g, 0, y, 64, 1, '#8fb8d0'); R(g, 0, y + 1, 64, 1, '#e4f4f8'); } for (let i = 0; i < 24; i++) R(g, r() * 64, r() * 128, 1, 1, '#ffffff'); }
  return wallCache[ch] = c;
}
const WALL_EDGE = ['#4f7f9c', '#a996d6', '#f3c34f', '#8fae52', '#ff8f4a', '', '#ffd98f', '#ffb0a8', '#ffffff', '#ffffff'];

// ---- 먼 배경: 챕터 높이에 맞춰 한 번 그려 두고 천천히 움직인다 ----
function buildLayers(ch, VW, VH, top) {
  return [0.28, 0.55].map((f, d) => {
    const LH = VH + Math.ceil(top * f) + 80, c = cv(VW, LH), g = c.getContext('2d'), r = rng(ch * 13 + d + 1), mid = VW / 2, Y = u => LH - u * top * f - VH * 0.45;
    const rows = fn => { for (let y = 0; y < LH; y += 2) fn(y, 1 - y / LH); };
    if (ch === 0) {
      let a = 30, b = 30; const lim = d ? 58 : 100;
      rows((y, u) => { a += (r() - .5) * 7; b += (r() - .5) * 7; a = Math.max(6, Math.min(lim * (1.1 - u * .8), a)); b = Math.max(6, Math.min(lim * (1.1 - u * .8), b)); R(g, 0, y, mid - 160 + a, 2, d ? 'rgba(4,8,28,.5)' : 'rgba(6,14,40,.35)'); R(g, mid + 160 - b, y, VW, 2, d ? 'rgba(4,8,28,.5)' : 'rgba(6,14,40,.35)'); });
      if (!d) {
        const x = mid - 90, y = Y(.27) | 0; // 가라앉은 배
        for (let i = 0; i < 46; i++) R(g, x + i * .7 + 6, y + i, 170 - i * 1.7, 1, 'rgba(3,8,26,.62)');
        R(g, x + 48, y - 74, 4, 76, 'rgba(3,8,26,.62)'); R(g, x + 110, y - 52, 4, 54, 'rgba(3,8,26,.62)'); line(g, x + 50, y - 70, x + 112, y - 48, 'rgba(3,8,26,.5)'); R(g, x + 26, y - 54, 48, 3, 'rgba(3,8,26,.62)');
        for (let i = 0; i < 5; i++) disc(g, x + 38 + i * 24, y + 14, 3, 'rgba(120,220,210,.16)');
        const wx = mid - 60, wy = Y(.66) | 0; // 고래
        for (let i = 0; i < 130; i++) { const t = Math.sin(i / 130 * 3.14) ** .6; R(g, wx + i, wy - t * 20, 1, t * 32 | 0, 'rgba(5,40,66,.42)'); }
        for (let i = 0; i < 22; i++) { R(g, wx + 128 + i, wy - 6 - i * .8, 1, 5, 'rgba(5,40,66,.42)'); R(g, wx + 128 + i, wy - 2 + i * .5, 1, 5, 'rgba(5,40,66,.42)'); } R(g, wx + 22, wy - 1, 3, 2, 'rgba(190,240,230,.4)');
      } else for (let i = 0; i < 26; i++) { const x = mid - 160 + r() * 320, y0 = LH - r() * LH * .85, l = 50 + r() * 110; for (let k = 0; k < l; k += 2) { const s = Math.sin(k * .07 + i) * 5; R(g, x + s, y0 - k, 2, 2, 'rgba(12,70,66,.45)'); if (k % 12 === 0) R(g, x + s + (k % 24 ? 2 : -4), y0 - k, 4, 2, 'rgba(20,96,80,.45)'); } }
    } else if (ch === 1) {
      if (!d) {
        for (let i = 0; i < 130; i++) R(g, r() * VW, r() * LH * .55, 1, r() < .1 ? 2 : 1, `rgba(255,244,228,${.25 + r() * .6})`);
        const mx = mid + 62, my = Y(1) - VH * .2 | 0; disc(g, mx, my, 27, 'rgba(255,240,200,.10)'); disc(g, mx, my, 20, '#ffeec2'); disc(g, mx - 6, my - 4, 4, '#ecd3a0'); disc(g, mx + 7, my + 7, 3, '#ecd3a0'); disc(g, mx + 4, my - 9, 2, '#ecd3a0');
        for (let pass = 0; pass < 2; pass++) for (let x = -10; x < VW; x += 24 + r() * 16) { const w = 22 + r() * 22 | 0, h = VH * (.5 + r() * .5) * (pass ? .8 : 1.25) | 0; R(g, x, LH - h, w, h, pass ? 'rgba(38,20,66,.85)' : 'rgba(84,42,100,.6)'); if (r() < .5) R(g, x + w / 2, LH - h - 9, 1, 9, 'rgba(38,20,66,.85)'); for (let y = LH - h + 5; y < LH; y += 7) for (let k = 4; k < w - 4; k += 6) if (r() < .3) R(g, x + k, y, 2, 3, r() < .75 ? '#ffc76b' : '#9adfff'); }
      } else {
        const x0 = mid - 128; const roof = Y(1) + 16 | 0; R(g, x0, roof, 256, LH, 'rgba(28,18,62,.52)'); R(g, x0 - 4, roof, 264, 5, 'rgba(230,200,220,.45)'); R(g, x0 + 24, roof - 30, 30, 22, 'rgba(28,18,62,.7)'); R(g, x0 + 28, roof - 8, 3, 8, 'rgba(28,18,62,.7)'); R(g, x0 + 47, roof - 8, 3, 8, 'rgba(28,18,62,.7)'); R(g, x0 + 206, roof - 46, 2, 46, 'rgba(28,18,62,.8)'); for (let k = 0; k < 4; k++) R(g, x0 + 196 + k * 2, roof - 42 + k * 7, 22 - k * 4, 1, 'rgba(28,18,62,.8)');
        for (let y = LH - 52, fl = 0; y > roof + 14; y -= 56, fl++) { R(g, x0, y + 40, 256, 3, 'rgba(120,96,160,.35)'); for (let k = 0; k < 4; k++) { const x = x0 + 14 + k * 62, on = r() < .42, col = ['#ffd58a', '#ffb878', '#a8e4ff'][r() * 3 | 0]; R(g, x, y, 40, 28, 'rgba(14,9,40,.6)'); if (on) { g.globalAlpha = .5; R(g, x + 2, y + 2, 36, 24, col); g.globalAlpha = 1; R(g, x + 2, y + 2, 5, 24, 'rgba(150,70,110,.45)'); R(g, x + 33, y + 2, 5, 24, 'rgba(150,70,110,.45)'); if (r() < .4) { disc(g, x + 20, y + 14, 3, 'rgba(40,20,60,.6)'); R(g, x + 16, y + 18, 9, 8, 'rgba(40,20,60,.6)'); } } R(g, x + 19, y + 1, 2, 26, 'rgba(20,12,50,.75)'); for (let b = 0; b < 40; b += 5) R(g, x + b, y + 28, 1, 9, 'rgba(150,130,190,.35)'); R(g, x - 1, y + 28, 42, 1, 'rgba(180,160,214,.45)'); } }
      }
    } else if (ch === 2) {
      if (!d) {
        for (let y = 0; y < LH; y += 12) for (let x = (y / 12 % 2) * 12; x < VW; x += 24) { R(g, x, y, 23, 11, `rgba(${r() < .5 ? '255,190,130' : '10,4,14'},${.03 + r() * .06})`); }
        for (let y = LH - VH * .8; y > 40; y -= 190) { const x = mid + (r() < .5 ? -96 : 44); for (let i = 0; i < 84; i++) { const w = i < 24 ? Math.sqrt(Math.max(0, 576 - (24 - i) ** 2)) | 0 : 24; R(g, x + 26 - w, y + i, w * 2, 1, 'rgba(255,214,130,.34)'); } R(g, x + 25, y, 3, 84, 'rgba(40,18,28,.8)'); R(g, x + 2, y + 40, 48, 3, 'rgba(40,18,28,.8)'); for (let i = 0; i < 110; i += 2) R(g, x + 4 - i * .5, y + 86 + i, 46, 2, `rgba(255,214,130,${.09 * (1 - i / 110)})`); }
        const x = mid, y = Y(1.0) + 6 | 0; disc(g, x, y, 62, '#7a3f2c'); disc(g, x, y, 57, '#ffe9b0'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; disc(g, x + Math.cos(a) * 47, y + Math.sin(a) * 47, i % 3 ? 1 : 3, '#7a3f2c'); } line(g, x, y, x - 12, y - 30, '#43202f', 3); line(g, x, y, x + 32, y - 16, '#43202f', 2);
      } else for (let i = 0; i < LH / 70; i++) { const rr = 16 + r() * 30 | 0, gx = mid - 150 + r() * 300, gy = r() * LH; g.globalAlpha = .4; g.drawImage(gear(rr, 8 + (rr / 5 | 0), '#2a1420', '#8a5030', 0), gx - rr | 0, gy - rr | 0); g.globalAlpha = 1; if (r() < .6) for (let y = 0; y < 120; y += 5) R(g, gx, gy + rr + y, 2, 3, 'rgba(30,12,22,.55)'); }
    } else if (ch === 6) {
      if (!d) {
        const sy = Y(.9) | 0; disc(g, mid - 70, sy, 34, 'rgba(255,244,200,.3)'); disc(g, mid - 70, sy, 25, '#fff2c4');
        for (let i = 0; i < 46; i++) { const u = r(), x = r() * VW, y = Y(u); for (let k = 0; k < 7; k++) disc(g, x + k * 10, y - Math.sin(k / 6 * 3.14) * 9, 6 + r() * 8 | 0, `rgba(255,255,255,${.1 + u * .14})`); R(g, x - 5, y + 4, 72, 5, `rgba(255,255,255,${.1 + u * .12})`); }
        for (const [ax, u, k] of [[mid - 40, .24, 1], [mid + 70, .5, .7], [mid - 90, .7, .55]]) { const y = Y(u) | 0, L = 70 * k; for (let i = -L; i <= L; i++) { const t = Math.sqrt(1 - (i / L) ** 2); R(g, ax + i, y - t * 22 * k, 1, t * 44 * k | 0, i % 18 < 9 ? 'rgba(36,70,110,.6)' : 'rgba(200,92,92,.5)'); } R(g, ax - 22 * k, y + 28 * k, 44 * k, 10 * k, 'rgba(30,50,84,.7)'); for (const o of [-16, 14]) R(g, ax + o * k, y + 18 * k, 1, 12 * k, 'rgba(30,50,84,.7)'); R(g, ax - L - 6 * k, y - 14 * k, 12 * k, 28 * k, 'rgba(30,50,84,.6)'); }
      } else for (const sx of [mid - 138, mid + 118]) { R(g, sx, 0, 10, LH, 'rgba(24,44,78,.5)'); R(g, sx, 0, 2, LH, 'rgba(255,220,160,.25)'); for (let y = LH - 60; y > 0; y -= 150) { const s = sx < mid ? 1 : -1; for (let k = 0; k < 60; k++) R(g, sx + 5 + s * k, y - k * .35, 2, 4, 'rgba(24,44,78,.5)'); R(g, sx + 5 + s * 58, y - 20, 1, 40, 'rgba(24,44,78,.5)'); R(g, sx + 5 + s * 58 - 5, y + 20, 11, 9, 'rgba(24,44,78,.5)'); for (let k = 0; k < 9; k++) { const c = ['#ff8a7a', '#ffe08a', '#8fe0c8'][k % 3]; g.globalAlpha = .55; for (let j = 0; j < 5; j++) R(g, sx + s * (16 + k * 26) + j / 2, y + 40 + Math.sin(k / 8 * 3.14) * 16 + j, 5 - j, 1, c); g.globalAlpha = 1; } } }
    } else if (ch === 7) {
      if (!d) {
        for (let x = 0; x < VW; x += 22) { R(g, x, 0, 1, LH, 'rgba(255,255,255,.05)'); R(g, x + 1, 0, 6, LH, 'rgba(0,0,0,.12)'); }
        for (let y = LH - 130, i = 0; y > 30; y -= 180, i++) { const x = mid + (i % 2 ? -110 : 12); R(g, x - 4, y - 4, 106, 74, 'rgba(0,0,0,.6)'); R(g, x, y, 98, 66, 'rgba(240,236,228,.34)'); const k = i % 4, c = 'rgba(14,10,20,.5)'; // 스크린마다 다른 무성 영화 장면
          if (k === 0) { disc(g, x + 70, y + 18, 10, 'rgba(255,255,255,.4)'); for (let j = 0; j < 40; j++) R(g, x + 10 + j, y + 66 - Math.sin(j / 40 * 3.14) * 34, 1, 34 * Math.sin(j / 40 * 3.14) | 0, c); }
          if (k === 1) { R(g, x + 10, y + 46, 78, 3, c); R(g, x + 26, y + 26, 40, 14, c); R(g, x + 56, y + 16, 7, 12, c); disc(g, x + 34, y + 43, 5, c); disc(g, x + 58, y + 43, 5, c); for (let j = 0; j < 4; j++) disc(g, x + 54 - j * 10, y + 11 - j, 3 + j, 'rgba(255,255,255,.22)'); }
          if (k === 2) { disc(g, x + 49, y + 33, 24, c); disc(g, x + 49, y + 33, 20, 'rgba(240,236,228,.4)'); R(g, x + 47, y + 20, 5, 26, c); }
          if (k === 3) { for (let j = 0; j < 7; j++) { const t = 50 - (j * 7 % 4) * 8; R(g, x + 6 + j * 13, y + t, 11, 66 - t, c); } }
          R(g, x - 4, y + 66, 106, 4, 'rgba(0,0,0,.6)'); }
        for (let i = 0; i < 90; i++) R(g, r() * VW, r() * LH, 1, 3 + r() * 12, 'rgba(255,255,255,.10)');
      } else {
        rows(y => { for (const s of [-1, 1]) { const e = 40 + Math.sin(y * .012 + s) * 14; for (let k = 0; k < e; k += 6) R(g, mid + s * (160 - k) - 3, y, 6, 2, k % 12 ? 'rgba(150,28,52,.5)' : 'rgba(84,12,34,.55)'); } });
        for (let y = LH - 12, n = 0; n < 3; n++, y -= 16) for (let x = mid - 160 + n * 8; x < mid + 160; x += 20) { R(g, x, y, 15, 14, 'rgba(120,22,44,.8)'); R(g, x + 1, y - 2, 13, 3, 'rgba(180,44,64,.8)'); }
      }
    } else if (ch === 8) {
      if (!d) {
        const hill = (y0, a, col) => { let x = -4; while (x < VW) { const h = a * (.6 + .4 * Math.sin(x * .021 + y0) + .22 * Math.sin(x * .07)); R(g, x, y0 - h, 2, h + 60, col); R(g, x, y0 - h - 2, 2, 2, 'rgba(255,255,255,.75)'); x += 2; } };
        for (let u = 0, i = 0; u < .62; u += .1, i++) hill(Y(u) + 40, 46, ['rgba(214,96,110,.34)', 'rgba(232,150,84,.34)', 'rgba(120,170,120,.36)', 'rgba(80,160,160,.32)'][i % 4]);
        for (let i = 0; i < 15; i++) { const x = r() * VW, y = Y(.45 + r() * .5); R(g, x + 14, 0, 1, y, 'rgba(255,255,255,.28)'); for (let k = 0; k < 4; k++) disc(g, x + k * 9, y, 7 + (k % 2) * 3, 'rgba(255,255,255,.55)'); R(g, x - 7, y + 7, 42, 2, 'rgba(120,110,180,.25)'); }
        const my = Y(.95) | 0; disc(g, mid + 64, my, 24, '#fff4b8'); disc(g, mid + 74, my - 6, 20, '#b0a4e0'); R(g, mid + 52, 0, 1, my - 18, 'rgba(255,255,255,.6)');
      } else for (let i = 0; i < LH / 38; i++) { const y = LH - i * 38 - 10, s = i % 2 ? 1 : -1, x = mid + s * (96 + r() * 40), c = ['rgba(64,140,110,.5)', 'rgba(220,110,130,.42)', 'rgba(90,120,200,.42)'][i % 3], t = r(); // 접었다 세운 종이 나무와 집
        if (t < .6) { for (let k = 0; k < 3; k++) for (let j = 0; j < 14; j++) R(g, x - j, y - 40 + k * 10 + j, 2 * j + 1, 1, c); R(g, x - 1, y, 3, 8, 'rgba(90,74,122,.5)'); R(g, x, y - 40, 1, 40, 'rgba(255,255,255,.4)'); }
        else { R(g, x - 13, y - 18, 27, 26, c); for (let j = 0; j < 16; j++) R(g, x - j, y - 34 + j, 2 * j + 1, 1, 'rgba(255,255,255,.5)'); R(g, x - 4, y - 8, 8, 16, 'rgba(90,74,122,.45)'); } }
    } else if (ch === 9) {
      if (!d) {
        for (let y = 0; y < LH; y += 2) { const k = 1 - y / LH; R(g, mid - 60 - k * 90, y, 120 + k * 180, 2, `rgba(255,252,230,${.16 * k * k})`); }
        for (let y = LH - 70, i = 0; y > 30; y -= 92, i++) { R(g, mid - 160, y, 320, 3, 'rgba(240,252,255,.45)'); R(g, mid - 160, y + 3, 320, 2, 'rgba(12,34,70,.3)'); let x = mid - 152; while (x < mid + 130) { const w = 14 + r() * 20 | 0, h = 20 + r() * 44 | 0, c = ['rgba(200,70,80,.42)', 'rgba(240,190,90,.42)', 'rgba(90,170,110,.42)', 'rgba(240,250,255,.42)', 'rgba(150,90,170,.42)'][r() * 5 | 0], t = r();
          if (t < .35) { R(g, x, y - h, w, h, c); R(g, x + 2, y - h - 4, w - 4, 4, 'rgba(250,250,255,.5)'); R(g, x + 2, y - h * .65, w - 4, h * .32 | 0, 'rgba(255,255,255,.35)'); } else if (t < .6) { R(g, x + w * .3, y - h - 12, w * .4 | 0, 14, c); R(g, x, y - h, w, h, c); R(g, x + 2, y - h + 3, 2, h - 6, 'rgba(255,255,255,.4)'); } else if (t < .85) { const q = w / 2 | 0; disc(g, x + q, y - q, q, c); R(g, x + q - 3, y - q - 4, 3, 3, 'rgba(255,255,255,.4)'); } x += w + 8 + r() * 26; } }
      } else { rows(y => { for (const s of [-1, 1]) { const e = 8 + Math.abs(Math.sin(y * .03 + s) * 9 + Math.sin(y * .11) * 4); R(g, s < 0 ? mid - 160 : mid + 160 - e, y, e, 2, 'rgba(240,252,255,.4)'); } }); for (let i = 0; i < 70; i++) { const x = mid - 156 + r() * 312, y = r() * LH; R(g, x, y - 2, 1, 5, 'rgba(255,255,255,.4)'); R(g, x - 2, y, 5, 1, 'rgba(255,255,255,.4)'); } }
    } else if (ch === 4) {
      if (!d) {
        const sy = Y(.97) | 0; disc(g, mid + 54, sy, 30, 'rgba(255,240,200,.25)'); disc(g, mid + 54, sy, 22, '#fff0c0'); // 분화구 위로 뜨는 해
        for (let i = 0; i < 34; i++) { const x = r() * VW, y = Y(.55 + r() * .45); for (let k = 0; k < 5; k++) disc(g, x + k * 10, y + Math.sin(k * 1.7) * 3, 5 + r() * 7 | 0, 'rgba(90,60,96,.2)'); }
        for (const [px, u, s] of [[mid - 120, .5, 1.5], [mid + 110, .66, 1.9], [mid - 20, .3, 1.2]]) { const y0 = Y(u) | 0; for (let y = y0; y < LH; y += 2) { const hw = 14 + (y - y0) * s * .42; R(g, px - hw, y, hw * 2, 2, 'rgba(24,12,34,.42)'); R(g, px - hw, y, 5, 2, 'rgba(255,170,120,.14)'); } R(g, px - 12, y0, 24, 3, 'rgba(255,140,70,.8)'); let lx = px; for (let y = y0; y < y0 + 150; y += 2) { lx += (r() - .5) * 4; R(g, lx, y, 4, 2, `rgba(255,120,50,${.6 * (1 - (y - y0) / 150)})`); } }
        for (let y = LH - VH * .7; y < LH; y += 2) R(g, 0, y, VW, 2, `rgba(255,96,40,${.28 * (y - LH + VH * .7) / VH})`);
      } else {
        let x = mid - 170; while (x < mid + 170) { const w = 12 + r() * 12 | 0, e = Math.abs(x - mid) / 170, h = LH * (.08 + .74 * e * e + r() * .12) | 0; R(g, x, LH - h, w - 1, h, 'rgba(26,12,34,.62)'); R(g, x, LH - h, w - 1, 2, 'rgba(220,150,130,.4)'); R(g, x, LH - h, 2, h, 'rgba(160,96,110,.22)'); for (let y = LH - h + 20 + r() * 40; y < LH; y += 34 + r() * 40) R(g, x, y, w - 1, 1, 'rgba(10,4,16,.6)'); if (r() < .3) for (let y = LH - h * .7; y < LH; y += 3) R(g, x + w - 2, y, 1, 3, `rgba(255,120,50,${.25 + r() * .4})`); x += w; }
      }
    } else {
      if (!d) {
        for (let i = 0; i < 260; i++) { const y = r() ** 1.8 * LH * .5; R(g, r() * VW, y, r() < .12 ? 2 : 1, r() < .12 ? 2 : 1, `rgba(255,255,255,${(1 - y / LH / .5) * .9})`); }
        const px = mid - 84, py = Y(.93) | 0; disc(g, px, py, 24, '#f08aa8'); disc(g, px + 3, py + 4, 20, '#c45f9a'); for (let i = 0; i < 260; i++) { const a = i / 260 * 6.283, x = Math.cos(a) * 42, y = Math.sin(a) * 8; if (y > 0 || Math.abs(x) > 24) R(g, px + x, py + y + x * .2, 2, 2, '#ffe0a8'); } disc(g, mid + 104, Y(.8) | 0, 9, '#9fd8ff'); disc(g, mid + 107, Y(.8) + 2 | 0, 6, '#6aa6e8');
        for (let i = 0; i < 20; i++) { const x = r() * VW, y = Y(.4 + r() * .3); for (let k = 0; k < 5; k++) disc(g, x + k * 9, y + Math.sin(k * 2) * 3, 6 + r() * 5 | 0, 'rgba(255,255,255,.2)'); }
        for (let i = 0; i < 50; i++) R(g, r() * VW, LH - r() * VH * .8, 4 + r() * 14, 2 + r() * 4, r() < .5 ? 'rgba(130,80,50,.35)' : 'rgba(12,5,5,.3)');
      } else {
        let wob = 0; rows((y, u) => { wob += (r() - .5) * 2; wob *= .97; const w = 74 * (1 - u) ** .7 + 14, x = mid + wob + Math.sin(u * 9) * 20; R(g, x - w / 2, y, w, 2, 'rgba(52,26,24,.55)'); R(g, x - w / 2, y, w * .22, 2, 'rgba(190,120,80,.22)'); if (r() < .5) R(g, x - w / 2 + r() * w * .9, y, 2, 2, 'rgba(20,8,10,.4)'); });
        for (let i = 0; i < 46; i++) { const u = .2 + r() * .62, y = LH * (1 - u), s = r() < .5 ? -1 : 1, x = mid + s * (40 + r() * 100); line(g, mid + s * 14, y + 24, x, y, 'rgba(52,26,24,.5)', 3); const col = u < .5 ? 'rgba(40,110,64,.42)' : 'rgba(70,90,150,.32)'; for (let k = 0; k < 5; k++) disc(g, x + (r() - .5) * 34, y + (r() - .5) * 18, 6 + r() * 7 | 0, col); }
      }
    }
    return { c, f, LH };
  });
}
