// 화투 50장을 SVG로 그려 img/hwatu.webp 한 장(8칸 x 7줄)으로 굽는다.
// 실행: node scripts/cards.js  (Playwright와 Chromium 필요)
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const R = '#d3152c', K = '#1c1a22', Y = '#f7c325', B = '#2c3f9e', N = '#1d4a38', W = '#fffaf0', PK = '#f27a98', V = '#6a3fa0', BR = '#8a4a22';
const g = (t, s) => `<g transform="${t}">${s}</g>`, at = (x, y, s = 1, r = 0) => `translate(${x} ${y}) rotate(${r}) scale(${s})`;
const p = (d, f, st = '') => `<path d="${d}" fill="${f}" ${st}/>`, ln = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const c = (x, y, r, f, st = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${st}/>`, e = (x, y, a, b, f, r = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" transform="rotate(${r} ${x} ${y})"/>`;
const ring = (n, f, off = 0) => Array.from({length: n}, (_, i) => `<g transform="rotate(${i * 360 / n + off})">${f}</g>`).join('');
const bg = f => `<rect width="100" height="163" fill="${f}"/>`;
const many = (f, a) => a.map(q => f(...q)).join('');

// ---- 식물 ----
const pine = (x, y, s = 1, r = 0) => g(at(x, y, s, r), p('M-20 3Q-22-17 0-18 22-17 20 3 10 8 0 5-10 8-20 3z', N) + [-64, -38, -13, 13, 38, 64].map(a => ln('M0-1V-13', '#8fc3a0', 1.3).replace('<path', `<path transform="rotate(${a})"`)).join('') + c(0, 1, 2.6, R));
const plum = (x, y, s = 1, f = R) => g(at(x, y, s), ring(5, c(0, -6.2, 5.2, f)) + ring(5, ln('M0-2V-6', Y, 1)) + c(0, 0, 2.4, Y));
const cherry = (x, y, s = 1, r = 0) => g(at(x, y, s, r), ring(5, p('M0 0Q-7-5-4.5-11L0-9 4.5-11Q7-5 0 0', PK, `stroke="${W}" stroke-width=".7"`)) + ring(5, ln('M0-1V-5', R, .9)) + c(0, 0, 1.7, R));
const wist = (x, y, h, f, s = 1) => { // 싸리: 줄기에 잎이 짝으로 달린다
  let o = ln(`M0 0Q5 ${h / 2} 0 ${h}`, f === R ? K : K, 1.6);
  for (let i = 0; i < h / 11; i++) { const yy = 6 + i * 11, xx = 5 * Math.sin(yy / h * 3); o += e(xx - 6, yy + 2, 6, 3.4, f, 35) + e(xx + 6, yy + 2, 6, 3.4, f, -35); }
  return g(at(x, y, s), o + e(0, h + 3, 3.2, 5.5, f));
};
const blade = (x, y, h, l, w = 5, f = N) => p(`M${x - w / 2} ${y}Q${x + l * .2} ${y - h * .6} ${x + l} ${y - h}Q${x + l * .5 + w} ${y - h * .5} ${x + w / 2} ${y}z`, f);
const iris = (x, y, s = 1, f = V) => g(at(x, y, s), p('M0 2Q-17-4-15 12-7 15 0 2 7 15 15 12 17-4 0 2z', f) + p('M0 3Q-9-9 0-18 9-9 0 3z', f) + p('M-3 4Q-7 10-10 10M3 4Q7 10 10 10', 'none', `stroke="${Y}" stroke-width="2.4" stroke-linecap="round"`) + p('M0 1Q-4 12 0 17 4 12 0 1z', R));
const leaf = (x, y, s, r, f = N) => g(at(x, y, s, r), p('M0 0Q-13-9-8-21L-3-18 0-28 3-18 8-21Q13-9 0 0z', f) + ln('M0-1V-22', '#8fc3a0', .9));
const peony = (x, y, s = 1) => g(at(x, y, s), ring(8, e(0, -13, 8.5, 9, R)) + ring(8, e(0, -10, 6, 7.5, PK), 22) + ring(6, e(0, -6, 4.5, 6, R)) + ring(5, c(0, -2.4, 1.6, Y)));
const mum = (x, y, s = 1, f = Y, f2 = R) => g(at(x, y, s), ring(16, e(0, -11.5, 2.7, 6.5, f)) + ring(12, e(0, -6.5, 2.2, 4.8, W), 11) + ring(12, e(0, -6, 1.5, 4.2, f), 11) + c(0, 0, 3.4, f2));
const maple = (x, y, s = 1, r = 0, f = R) => g(at(x, y, s, r), [[-104, 11], [-54, 16], [0, 19], [54, 16], [104, 11]].map(([a, l]) => `<g transform="rotate(${a})">${p(`M0 3L-4.6 ${-l * .45} -2.6 ${-l * .5} 0 ${-l} 2.6 ${-l * .5} 4.6 ${-l * .45}z`, f)}</g>`).join('') + ln('M0 0V13', f === Y ? BR : f, 1.7) + ln('M0 0V-12M0 0L-8-6M0 0L8-6', f === Y ? R : Y, .8));
const paul = (x, y, s = 1, f = K) => g(at(x, y, s), p('M0 16Q-9 17-13 8-28 12-29-3-22-5-21-14-9-15-6-7-7-19 0-25 7-19 6-7 9-15 21-14 22-5 29-3 28 12 13 8 9 17 0 16z', f) + ln('M0 14V-17M0 4L-20-4M0 4L20-4', f === K ? '#8d8896' : W, 1.1));
const spike = (x, y, s = 1, f = R) => g(at(x, y, s), ln('M0 0V-30', K, 1.5) + [[0, -33, 3.4], [-4.5, -27, 3.4], [4.5, -27, 3.4], [-5, -19, 3.8], [5, -19, 3.8], [-5, -11, 4], [5, -11, 4]].map(q => c(q[0], q[1], q[2], f)).join(''));
const willow = (x, y, h, k = 1) => { let o = ln(`M0 0Q${6 * k} ${h / 2} 0 ${h}`, N, 1.6); for (let i = 1; i < h / 8; i++) { const yy = i * 8, xx = 6 * k * Math.sin(yy / h * 3.1) * .5 * 1.1; o += e(xx + (i % 2 ? 3.4 : -3.4), yy, 1.7, 5, N, i % 2 ? -32 : 32); } return g(at(x, y), o); };
const hill = (y, f = K, grass = true) => p(`M0 163V${y + 24}Q22 ${y - 6} 58 ${y}T100 ${y + 12}V163z`, f) + (grass ? [[12, 26], [26, 14], [42, 14], [60, 12], [78, 22], [34, 34], [66, 36], [88, 38], [16, 46]].map(([x, d]) => ln(`M${x - 5} ${y + d}q3-3 4-9M${x} ${y + d}V${y + d - 11}M${x + 5} ${y + d}q-3-3-4-9`, '#8d8896', 1.1)).join('') : '');
const cloud = (x, y, s = 1, f = R) => g(at(x, y, s), p('M-30 0q0-9 10-8 3-9 13-6 8-8 16 0 13-3 13 7 10 0 8 7z', f));

// ---- 띠와 글자 ----
const txt = (x, y, t, s, f) => `<text x="${x}" y="${y}" font-family="Yeon Sung" font-size="${s}" fill="${f}" text-anchor="middle">${t}</text>`;
const band = (f, t, x = 50, y = 84) => g(at(x, y, 1, 9), `<rect x="-13" y="-52" width="26" height="104" fill="${f}" stroke="${W}" stroke-width="2.4"/>` + `<path d="M-9-48V48M9-48V48" stroke="${W}" stroke-width=".9" opacity=".6"/>` + (t ? txt(0, -8, t[0], 25, W) + txt(0, 24, t[1], 25, W) : ''));
const gwang = (x, y) => c(x, y, 13, R, `stroke="${W}" stroke-width="2.2"`) + txt(x, y + 7, '광', 20, W);
const twin = (x, y) => c(x, y, 11.5, Y, `stroke="${K}" stroke-width="1.8"`) + txt(x, y + 6, '쌍', 16.5, K);

// ---- 동물과 물건 ----
const crane = g(at(52, 100, 1.12), ln('M-4 26L-7 47M4 26L6 47M-7 47h-5M6 47h5', K, 2.2) + p('M-26 8Q-14-14 10-6 26 0 20 16 8 30-12 26-24 22-26 8z', W, `stroke="${K}" stroke-width="1.6"`) + p('M-26 6Q-36 12-36 26-24 27-12 24-24 18-26 6z', K) + ln('M-14 4q10 12 26 12M-16 11q9 9 22 11', K, 1.3) + p('M12-4Q28-14 17-30 13-38 21-43 31-44 29-34 34-18 22 4z', W, `stroke="${K}" stroke-width="1.6"`) + p('M18-31q-4-8 4-12 7-1 8 5-6 1-12 7z', R) + p('M29-40L46-36 29-34z', Y, `stroke="${K}" stroke-width="1"`) + c(26, -37.5, 1.3, K) + ln('M22-28q6 10 2 22', K, 3.5));
const bird = (x, y, s, f, f2, r = 0) => g(at(x, y, s, r), p('M-31 14L-14 4Q-8-12 8-13 14-20 22-15L31-13 22-9Q22 8 4 12-10 15-31 14z', f) + p('M-22 12Q-6 14 5-6-14-8-22 12z', f2) + p('M22-15L32-12.6 22-9.5z', Y) + c(17, -12.5, 1.6, W) + c(17.3, -12.5, .9, K) + ln('M2 12v6M8 10v7', K, 1.4));
const goose = (x, y, s, r = 0) => g(at(x, y, s, r), p('M-24-10Q-8-12 0 0 4-14 20-20 18-6 9 3L21 7 9 9Q-3 13-11 7L-18 9-13 3Q-19-3-24-10z', K) + ln('M-18-8Q-6-6 0 3M16-15Q9-8 4 3', W, 1.2));
const butter = (x, y, s, r, f) => g(at(x, y, s, r), p('M0 0Q-6-22-22-17-24-2 0 2-18 2-14 14-4 16 0 3 4 16 14 14 18 2 0 2 24-2 22-17 6-22 0 0z', f, `stroke="${K}" stroke-width="1.5"`) + c(-13, -9, 3.4, W) + c(13, -9, 3.4, W) + ln('M0 9V-6M0-6Q-3-13-7-15M0-6Q3-13 7-15', K, 2));
const boar = g(at(50, 122, 1.2), p('M-34 6Q-32-16-8-18 14-22 24-8L36 2 33 9 22 10Q18 16 14 14L13 23H6L5 15H-14L-16 23H-23L-24 14Q-33 14-34 6z', K) + ln('M-26-8l-4-6M-18-14l-3-7M-9-18l-2-7M1-19l0-7M10-18l2-6', K, 2.6) + p('M12-12L17-21 21-10z', R) + c(24, -3, 1.7, Y) + p('M29 8Q35 5 33-1 28 1 26 8z', W) + ln('M-34 4q-7-3-5-9', K, 2) + ln('M-22-2q10-7 24-5M-20 5q12-5 22-2', '#8d8896', 1.3));
const deer = g(at(48, 112, 1.12), ln('M-17 16L-19 41M-9 18L-10 41M13 16L11 41M19 14L21 41', BR, 4) + p('M-27 4Q-22-9-4-6L10-8Q14-22 11-32L23-34 33-26 31-21 23-21Q26-4 22 12 8 22-14 20-26 18-27 4z', '#d9862b') + p('M-27 3q-6-4-6-10 7 0 9 5z', W) + p('M11-31L1-35 9-26z', '#d9862b') + many((x, y) => c(x, y, 1.9, W), [[-16, 2], [-7, 8], [2, 1], [11, 6], [-17, 12], [4, 13], [17, -6], [18, 3]]) + ln('M15-33Q9-43 12-53M12-42L4-47M20-33Q25-43 22-53M23-43L31-48', BR, 2.4) + c(24.5, -28.5, 1.4, K) + c(32, -24.5, 1.7, K));
const phoenix = g(at(50, 60, 1.08), p('M-8 48Q-34 40-36 14-30 20-26 18-34 4-28-12-22-2-17-2-20-18-10-30-8-18-3-14L6 6z', Y) + p('M-6 46Q-24 32-22 10-16 16-12 14-16 2-10-8L8 14z', R) + p('M-10 50Q18 46 20 18 20 6 12-2 4-16 14-26 25-32 31-22L42-16 30-13Q26-10 29 0 40 24 20 44 6 58-10 50z', W, `stroke="${K}" stroke-width="1.6"`) + p('M31-22L43-15.5 30-13.5z', Y, `stroke="${K}" stroke-width="1"`) + p('M14-27Q10-40 0-42 2-34 8-30M19-30Q19-43 11-49 9-39 14-32M24-30Q29-40 25-48 18-42 20-32', R) + c(23, -21, 2, K) + ln('M16 4q5 4 11 2M16 14q6 5 13 2M13 24q7 6 14 3M7 34q7 6 15 3', B, 2) + p('M27-12q4 5 0 9-4-4 0-9', R));
const swallow = g(at(52, 74, 1.2, -12), p('M-36-22Q-14-20-2-6 8-26 34-34 28-10 14 2L24 10 12 11Q2 18-10 10L-32 30-22 10-40 12-16 0Q-24-14-36-22z', K) + p('M14 2L24 10 12 11Q6 14 0 13 6 4 14 2z', R) + p('M24 10L32 14 21 13z', Y) + c(17, 7.5, 1.3, W) + ln('M-28-18Q-12-14-4-2M28-28Q18-14 8-2', '#7f8fd6', 1.6));
const man = g(at(46, 92, 1), p('M-18 58L-21 12Q-20-6-2-8 16-6 18 12L22 58z', R) + p('M-20 34L-21 12Q-20-6-2-8L3 58H-18z', B) + p('M-22 8L-10 2-6 34-24 36z', V) + ln('M-14 58v6h-8M12 58v6h9', K, 3) + p('M-6-6h9v-6h-9z', '#f0c49b') + e(-1, -18, 9, 10.5, '#f6d2ad') + p('M-11-20Q-10-31-1-31 9-31 9-19L4-24-6-23z', K) + p('M-6-30h11l-2-11h-8z', K) + ln('M1-17h3M-6-17h2M-3-11q2 1 5 0', K, 1.3) + ln('M18 18V-48', BR, 2.6) + p('M-30-34Q-22-60 18-62 52-60 60-36 48-42 40-35 30-42 19-35 8-42-3-35-14-42-30-34z', Y, `stroke="${K}" stroke-width="1.8"`) + ln('M18-62L-3-35M18-62L19-35M18-62L40-35', K, 1.3) + c(18, 16, 4, '#f6d2ad'));
const frog = g(at(80, 148, .85), p('M-13 5Q-15-8-3-9 1-15 6-9 15-7 13 5z', '#3d9a4a') + c(3, -10, 2.7, Y) + c(3.4, -10, 1.3, K) + ln('M-12 5h-6M12 5h6', '#3d9a4a', 3.4));
const cup = g(at(50, 104, 1.12), p('M-32-12H32Q28 14 8 17V24H16V29H-16V24H-8V17Q-28 14-32-12z', R) + e(0, -12, 32, 7.5, '#8f0d1e') + e(0, -11.4, 27, 5, Y) + txt(0, 11, '수', 20, W));
const moonS = (x, y, r, f) => c(x, y, r, f);

// ---- 낱장: [카드 id 순서] ----
const pineSet = (v) => ln(v ? 'M100 128Q66 112 54 70T14 22' : 'M0 132Q34 116 46 78T88 26', BR, 6) + many(pine, v ? [[24, 34, 1.05], [66, 62, 1.1], [30, 84, 1.1], [76, 112, 1.15], [34, 134, 1.2], [78, 24, .9]] : [[76, 36, 1.05], [32, 62, 1.1], [70, 88, 1.1], [24, 112, 1.15], [70, 138, 1.2], [24, 24, .9]]);
const plumSet = v => ln(v ? 'M96 163Q70 120 74 84T40 14M72 100Q40 96 22 66M76 70Q88 52 84 30' : 'M8 163Q34 120 28 84T62 14M30 104Q60 98 80 68M27 72Q14 54 18 32', K, 5) + many(plum, v ? [[42, 26, 1.15], [76, 52, 1.2], [24, 66, 1.25], [66, 92, 1.1], [34, 112, 1.1], [80, 130, 1.25], [84, 24, .8]] : [[60, 28, 1.15], [22, 50, 1.2], [78, 68, 1.25], [34, 90, 1.1], [68, 112, 1.1], [20, 130, 1.25], [17, 24, .8]]);
const cherSet = v => ln(v ? 'M0 60Q40 66 100 30M30 63Q44 100 88 124' : 'M100 60Q60 66 0 30M70 63Q56 100 12 124', K, 4.5) + many((x, y, s, r) => cherry(v ? x : 100 - x, y, s, r), [[22, 38, 1.4, 10], [52, 30, 1.5, 40], [82, 38, 1.4, 5], [36, 66, 1.5, 60], [68, 62, 1.45, 20], [22, 94, 1.35, 0], [54, 96, 1.55, 30], [82, 92, 1.3, 70], [36, 128, 1.4, 12], [70, 130, 1.55, 50]]);
const wisSet = (v, f = K) => ln('M0 14Q50 4 100 16', BR, 5) + many((x, y, h) => wist(x, y, h, f, 1.12), v ? [[18, 12, 92], [42, 10, 62], [64, 12, 104], [86, 14, 74]] : [[14, 12, 70], [37, 10, 106], [60, 12, 66], [83, 14, 96]]);
const irisSet = v => many(blade, v ? [[24, 163, 104, -14, 9], [36, 163, 128, 6, 10], [56, 163, 118, -8, 10], [68, 163, 132, 16, 10], [84, 163, 92, 10, 9]] : [[14, 163, 92, -6, 9], [32, 163, 130, -12, 10], [46, 163, 116, 10, 10], [64, 163, 134, 2, 10], [80, 163, 104, 14, 9]]) + many(iris, v ? [[30, 58, 1.35], [70, 44, 1.35], [54, 98, 1.45]] : [[34, 42, 1.35], [72, 64, 1.45], [30, 104, 1.35]]);
const peoSet = v => many(leaf, v ? [[30, 72, 1.5, -60], [70, 66, 1.5, 50], [40, 120, 1.6, -100], [74, 110, 1.6, 110], [50, 38, 1.2, 10]] : [[36, 58, 1.5, -70], [74, 72, 1.5, 70], [28, 116, 1.6, -130], [68, 124, 1.6, 95], [62, 34, 1.2, 20]]) + (v ? peony(38, 58, 1.4) + peony(62, 112, 1.55) : peony(64, 54, 1.4) + peony(38, 108, 1.6));
const clover = v => { const o = (x, h, l) => { let s = ln(`M${x} 163Q${x + l} ${163 - h * .5} ${x + l * .6} ${163 - h}`, K, 1.9); for (let i = 1; i < h / 13; i++) { const t = i * 13 / h, yy = 163 - h * t, xx = x + l * 2 * t * (1 - t) + l * .6 * t * t; s += e(xx - 6, yy, 6.2, 3.6, R, 30) + e(xx + 6, yy, 6.2, 3.6, R, -30); } return s + e(x + l * .6, 163 - h - 4, 3.6, 5.6, R); }; return (v ? [[16, 118, 6], [38, 140, -10], [60, 112, 12], [80, 134, 4]] : [[18, 136, -6], [40, 110, 10], [62, 140, 4], [84, 114, -8]]).map(a => o(...a)).join(''); };
const mumSet = v => many(leaf, v ? [[30, 88, 1.4, -70], [70, 80, 1.4, 60], [44, 140, 1.5, -80], [72, 134, 1.5, 80]] : [[32, 80, 1.4, -60], [70, 90, 1.4, 70], [30, 136, 1.5, -80], [60, 142, 1.5, 80]]) + (v ? mum(34, 44, 1.45) + mum(68, 72, 1.5, R, Y) + mum(38, 116, 1.6) : mum(66, 42, 1.45) + mum(32, 72, 1.5, R, Y) + mum(64, 114, 1.6));
const mapSet = v => ln(v ? 'M0 26Q50 40 100 14M46 32Q60 90 40 150' : 'M100 26Q50 40 0 14M54 32Q40 90 60 150', BR, 4) + many((x, y, s, r, f) => maple(v ? x : 100 - x, y, s, v ? r : -r, f), [[24, 36, 1.3, -20, R], [58, 40, 1.35, 15, Y], [84, 34, 1.1, 30, R], [30, 78, 1.35, -35, Y], [68, 82, 1.45, 20, R], [30, 122, 1.45, -15, R], [70, 128, 1.35, 40, Y]]);
const paulSet = (f, sp, v) => many(paul, [[30, 128, 1.05, f], [72, 124, 1.05, f], [50, 144, 1.15, f]]) + many((x, y, s) => spike(x, y, s, sp), v ? [[50, 106, 1.7], [22, 100, 1.25], [79, 98, 1.25]] : [[28, 104, 1.5], [54, 100, 1.75], [80, 102, 1.35]]);
const rain = n => many((x, h, k) => willow(x, -2, h, k), n);

const cards = [
  bg(W) + c(66, 44, 27, R) + pine(20, 36, 1.1) + pine(14, 74, 1) + ln('M0 158Q50 148 100 158', N, 8) + crane + gwang(18, 143),
  bg(W) + pineSet(0) + band(R, '홍단'), bg(W) + pineSet(0), bg(W) + pineSet(1),
  bg(W) + cloud(66, 26, 1.1, R) + plumSet(0) + bird(56, 78, 1.25, '#6d9a2c', Y), bg(W) + plumSet(1) + band(R, '홍단'), bg(W) + plumSet(0), bg(W) + plumSet(1),
  bg(W) + many(cherry, [[14, 18, 1.5, 0], [42, 14, 1.5, 30], [70, 20, 1.5, 12], [92, 12, 1.3, 40], [28, 42, 1.5, 50], [58, 44, 1.5, 5], [86, 46, 1.45, 22], [10, 58, 1.2, 10], [42, 66, 1.3, 18], [72, 66, 1.2, 30]]) + p('M0 82Q50 100 100 82V163H0z', R) + p('M0 98Q50 116 100 98V113Q50 131 0 113z', W) + p('M0 130Q50 148 100 130V141Q50 159 0 141z', B) + many((x, y) => c(x, y, 5, V, `stroke="${W}" stroke-width="1.6"`), [[24, 112], [50, 116], [76, 112]]) + gwang(82, 143),
  bg(W) + cherSet(0) + band(R, '홍단'), bg(W) + cherSet(0), bg(W) + cherSet(1),
  bg(W) + c(70, 104, 20, R) + cloud(34, 136, .9, Y) + wisSet(0) + bird(48, 112, 1.25, '#7a6a55', Y, -14), bg(W) + wisSet(1) + band(R, '초단'), bg(W) + wisSet(0), bg(W) + wisSet(1),
  bg(W) + irisSet(0) + p('M0 118L44 104 54 112 100 96V110L56 126 44 118 0 132z', Y, `stroke="${K}" stroke-width="1.8"`) + ln('M20 126v26M50 121v31M82 116v36', BR, 4) + ln('M0 154q12-5 25 0t25 0 25 0 25 0', B, 2.6), bg(W) + irisSet(1) + band(R, '초단'), bg(W) + irisSet(0), bg(W) + irisSet(1),
  bg(W) + leaf(34, 110, 1.6, -70) + leaf(76, 112, 1.6, 60) + leaf(50, 140, 1.5, 120) + peony(52, 116, 1.75) + butter(34, 40, 1.15, -18, Y) + butter(74, 62, .85, 24, PK), bg(W) + peoSet(0) + band(B, '청단'), bg(W) + peoSet(0), bg(W) + peoSet(1),
  bg(W) + clover(0) + e(50, 146, 60, 10, Y) + boar, bg(W) + clover(1) + band(R, '초단'), bg(W) + clover(0), bg(W) + clover(1),
  bg(R) + c(52, 56, 35, W) + hill(98) + gwang(82, 143), bg(W) + p('M0 0H100V34Q50 50 0 34z', B) + many(goose, [[30, 44, 1.05, -4], [66, 64, 1.1, 4], [34, 84, 1, 0]]) + hill(108), bg(W) + hill(74), bg(W) + hill(92),
  bg(W) + mum(26, 34, 1.4) + mum(72, 40, 1.5, R, Y) + leaf(48, 66, 1.2, 0) + mum(20, 74, 1.1) + ln('M0 152q12-5 25 0t25 0 25 0 25 0M0 143q12-5 25 0t25 0 25 0 25 0', B, 2.4) + cup, bg(W) + mumSet(0) + band(B, '청단'), bg(W) + mumSet(0), bg(W) + mumSet(1),
  bg(W) + many(maple, [[18, 24, 1.3, -15, R], [48, 22, 1.2, 20, Y], [84, 22, 1.3, 10, R], [16, 60, 1.15, -30, Y], [90, 98, 1.05, 30, R]]) + p('M0 163V152Q50 140 100 152V163z', N) + deer, bg(W) + mapSet(0) + band(B, '청단'), bg(W) + mapSet(0), bg(W) + mapSet(1),
  bg(W) + many(paul, [[26, 128, 1.1], [76, 126, 1.1], [50, 146, 1.2]]) + phoenix + gwang(18, 143), bg(Y) + paulSet(R, V, 1) + twin(82, 20), bg(W) + paulSet(K, R, 1), bg(W) + paulSet(K, V, 0),
  bg(W) + p('M0 163V146Q40 132 100 150V163z', B) + man + rain([[10, 92, 1], [90, 70, -1], [97, 104, -1]]) + frog + gwang(17, 145), bg(W) + rain([[12, 128, 1], [32, 74, 1], [72, 58, -1], [90, 120, -1]]) + p('M0 0H100V12Q50 22 0 12z', K) + g(at(0, 14), swallow), bg(W) + p('M0 0H100V12Q50 22 0 12z', K) + rain([[12, 134, 1], [30, 98, 1], [52, 140, -1], [72, 104, 1], [90, 136, -1]]) + band(R), bg(R) + p('M0 0H100V46Q76 62 50 48T0 58z', K) + rain([[14, 88, 1], [88, 80, -1]]) + p('M58 30L30 84H48L34 126 78 68H57L74 30z', Y, `stroke="${K}" stroke-width="2"`) + p('M0 163V136Q30 122 54 136T100 132V163z', K) + twin(82, 143),
  bg(Y) + peony(50, 50, 1.6) + leaf(24, 78, 1.1, -110) + leaf(76, 78, 1.1, 110) + txt(50, 118, '보너스', 27, K) + txt(50, 146, '쌍피', 30, R),
  bg(PK) + mum(50, 50, 2, Y, R) + leaf(24, 80, 1.1, -110) + leaf(76, 80, 1.1, 110) + txt(50, 118, '보너스', 27, K) + txt(50, 146, '쌍피', 30, W)
];

(async () => {
  const tw = 220, th = 358, inner = cards.map((s, i) => `<svg x="${i % 8 * tw}" y="${(i >> 3) * th}" width="${tw}" height="${th}" viewBox="0 0 100 163" preserveAspectRatio="none"><rect width="100" height="163" fill="#fffdf8"/><clipPath id="q"><rect x="4.5" y="4.5" width="91" height="154" rx="3"/></clipPath><g clip-path="url(#q)">${s}</g></svg>`).join('');
  const b = await chromium.launch(), pg = await b.newPage({viewport: {width: tw * 8, height: th * 7}});
  await pg.setContent(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Yeon+Sung&display=block"><style>*{margin:0}</style><svg width="${tw * 8}" height="${th * 7}">${inner}</svg>`, {waitUntil: 'networkidle'});
  const okFont = await pg.evaluate(async () => { await document.fonts.load('20px "Yeon Sung"', '광홍단'); return document.fonts.check('20px "Yeon Sung"', '광'); });
  if (!okFont) console.warn('글꼴을 못 받아 기본 글꼴로 그렸다');
  const png = (await pg.screenshot()).toString('base64');
  const webp = await pg.evaluate(async d => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .88).split(',')[1]; }, png);
  fs.writeFileSync(path.join(__dirname, '../img/hwatu.webp'), Buffer.from(webp, 'base64'));
  if (process.argv[2]) fs.writeFileSync(process.argv[2], Buffer.from(png, 'base64'));
  await b.close(); console.log(cards.length + '장', Math.round(webp.length * .75 / 1024) + 'KB');
})();
