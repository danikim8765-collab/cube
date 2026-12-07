/* 모의평가 그림. 선은 currentColor, 화살촉·빗금은 index.html의 전역 <defs>(#ah, #hatch)를 쓴다. */
window.FIG = (() => {
  const F = {};
  const f1 = v => (typeof v === 'number' ? +v.toFixed(1) : v);
  const sv = (w, h, body, label) =>
    `<svg class="fsvg" viewBox="0 0 ${w} ${h}" style="--w:${w}" role="img" aria-label="${label}">${body}</svg>`;
  const T = (x, y, t, a = 'middle', c = '') =>
    `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${a}"${c ? ` class="${c}"` : ''}>${t}</text>`;
  const L = (x1, y1, x2, y2, c = 'ln', arrow = '') =>
    `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" class="${c}"${arrow === 'e' ? ' marker-end="url(#ah)"' : ''}/>`;
  const P = (d, c = 'ln', arrow = '') =>
    `<path d="${d}" class="${c}"${arrow === 'e' ? ' marker-end="url(#ah)"' : ''}/>`;
  const R = (x, y, w, h, c = 'box', rx = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${c}"/>`;
  const boxT = (x, y, w, h, t, c = 'box', tc = '') => R(x, y, w, h, c) + T(x + w / 2, y + h / 2 + 5, t, 'middle', tc);
  const C = (cx, cy, r, c = 'box') => `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${r}" class="${c}"/>`;
  const E = (cx, cy, rx, ry, c = 'box') => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${rx}" ry="${ry}" class="${c}"/>`;
  // 축: 원점 (x0,y0), 오른쪽 끝 x1, 위쪽 끝 y1
  const AX = (x0, y0, x1, y1, xl, yl, zero = true) =>
    L(x0, y0, x1, y0, 'ln', 'e') + L(x0, y0, x0, y1, 'ln', 'e') +
    T(x0 + 8, y1 + 10, yl, 'start', 'sm') + T(x1, y0 + 34, xl, 'end', 'sm') + (zero ? T(x0 - 8, y0 + 16, '0', 'end', 'sm') : '');
  const smooth = (pts) => {
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  };
  const poly = (pts) => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
  const G = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s));
  const range = (a, b, st) => { const r = []; for (let v = a; v <= b + 1e-9; v += st) r.push(v); return r; };

  /* 1. 효소 유무에 따른 에너지 변화 (수치 포함) */
  F.q1 = () => {
    const y = v => 228 - v * 2.2;
    const guide = { 20: 70, 35: 300, 50: 220, 80: 220 };
    return sv(420, 270,
      AX(60, 228, 405, 16, '반응 진행', '에너지(kJ)') +
      Object.entries(guide).map(([v, x2]) => L(60, y(+v), x2, y(+v), 'ln thin dot') + L(55, y(+v), 60, y(+v), 'ln thin') + T(51, y(+v) + 5, v, 'end', 'sm')).join('') +
      P(`M70 ${y(20)} H140 C180 ${y(20)} 190 ${y(80)} 220 ${y(80)} C250 ${y(80)} 262 ${y(35)} 300 ${y(35)} H392`, 'ln thick') +
      P(`M140 ${y(20)} C180 ${y(20)} 197 ${y(50)} 220 ${y(50)} C243 ${y(50)} 262 ${y(35)} 300 ${y(35)}`, 'ln thick dash') +
      T(220, y(80) - 10, '(가)') + T(220, y(50) + 24, '(나)') +
      T(105, y(20) - 9, 'A + B', 'middle', 'sm') + T(346, y(35) - 9, 'C', 'middle', 'sm'),
      '반응 A+B→C의 에너지 변화. 반응물 20, 생성물 35, (가)의 꼭대기 80, (나)의 꼭대기 50 kJ');
  };

  /* 3. 투석 실험 장치 */
  F.q3 = () => sv(430, 200,
    P('M121 60 H279 V170 Q279 184 265 184 H135 Q121 184 121 170 Z', 'liqf') +
    P('M120 26 V170 Q120 186 136 186 H264 Q280 186 280 170 V26', 'ln thick') + L(120, 60, 280, 60, 'ln thin') +
    P('M178 24 Q168 44 170 64 V138 Q170 158 200 158 Q230 158 230 138 V64 Q232 44 222 24', 'bagf') +
    R(168, 14, 64, 11, 'box', 2) +
    T(200, 112, '㉠') + T(150, 150, '㉡') +
    L(232, 96, 300, 96, 'ln thin') + T(306, 92, '셀로판 주머니', 'start', 'xs') + T(306, 110, '(효소 X 용액)', 'start', 'xs') +
    L(124, 120, 92, 120, 'ln thin') + T(86, 124, '증류수', 'end', 'xs'),
    '증류수가 담긴 비커에 효소 X 용액이 든 셀로판 주머니를 담근 장치. 주머니 안 ㉠, 밖 ㉡');

  /* 4. 온도별 생성물의 양 */
  F.q4 = () => {
    const x = t => 60 + t * 32, y = v => 214 - v * 1.6;
    const A = t => 100 * (1 - Math.exp(-t / 1.1)), B = t => 100 * (1 - Math.exp(-t / 5)), Cc = t => 45 * (1 - Math.exp(-t / 0.5));
    const cur = (f, cls) => P(smooth(range(0, 10, 0.25).map(t => [x(t), y(f(t))])), cls);
    return sv(430, 256,
      AX(60, 214, 400, 20, '시간', '생성물의 양(상댓값)') +
      L(x(6), 214, x(6), 40, 'ln thin dash') + L(x(8), 214, x(8), 40, 'ln thin dash') + T(x(6), 232, 't₁', 'middle', 'it') + T(x(8), 232, 't₂', 'middle', 'it') +
      cur(A, 'ln thick') + cur(B, 'ln thick') + cur(Cc, 'ln thick') +
      T(x(10) + 10, y(A(10)) + 5, 'A', 'start') + T(x(10) + 10, y(B(10)) + 5, 'B', 'start') + T(x(10) + 10, y(Cc(10)) + 5, 'C', 'start'),
      '시간에 따른 생성물의 양. A는 빨리 최댓값, B는 천천히 증가, C는 초기에 빠르다가 최댓값의 약 45%에서 멈춤');
  };

  /* 8. TCA 회로 */
  F.q8 = () => {
    const cx = 236, cy = 148, r = 88, rad = a => a * Math.PI / 180;
    const pt = (a, rr = r) => [cx + rr * Math.cos(rad(a)), cy + rr * Math.sin(rad(a))];
    const arc = (a1, a2) => { const p1 = pt(a1), p2 = pt(a2); return P(`M${p1[0].toFixed(1)} ${p1[1].toFixed(1)} A${r} ${r} 0 0 1 ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`, 'ln', 'e'); };
    const node = (a, t) => { const p = pt(a); return C(p[0], p[1], 19) + T(p[0], p[1] + 6, t, 'middle', 'rom'); };
    const lab = (a, t) => { const p = pt(a, r - 30); return T(p[0], p[1] + 6, t, 'middle', 'rom'); };
    const ent = pt(-122);
    return sv(440, 270,
      arc(-74, -16) + arc(16, 74) + arc(106, 164) + arc(196, 254) +
      node(-90, 'A') + node(0, 'B') + node(90, 'C') + node(180, 'D') +
      lab(-45, 'Ⅰ') + lab(45, 'Ⅱ') + lab(135, 'Ⅲ') + lab(225, 'Ⅳ') +
      P(`M96 40 Q130 70 ${(ent[0] - 3).toFixed(1)} ${(ent[1] - 2).toFixed(1)}`, 'ln', 'e') + T(92, 30, '아세틸 CoA', 'middle', 'sm'),
      'TCA 회로: 아세틸 CoA가 D와 결합해 A가 되고 A→B(Ⅰ), B→C(Ⅱ), C→D(Ⅲ), D→A(Ⅳ)');
  };

  /* 9. 마이토콘드리아 현탁액의 O₂ 농도 */
  F.q9 = () => {
    const x = t => 60 + t * 44, y = v => 215 - v * 1.45;
    const pts = [[0, 100], [1.5, 97], [3, 88], [4.5, 58], [6, 52], [7.5, 10]];
    const add = [[1.5, '피루브산', 't₁'], [3, 'ADP+Pᵢ', 't₂'], [4.5, 'X', 't₃'], [6, 'Y', 't₄']];
    return sv(430, 256,
      AX(60, 215, 410, 20, '시간', 'O₂ 농도(상댓값)') +
      add.map(([t, s, n]) => L(x(t), 215, x(t), 68, 'ln thin dash') + T(x(t), 46, s, 'middle', 'xs') + L(x(t), 51, x(t), 63, 'ln thin', 'e') + T(x(t), 233, n, 'middle', 'it')).join('') +
      P(poly(pts.map(([t, v]) => [x(t), y(v)])), 'ln thick'),
      '시간에 따른 O₂ 농도. t₁ 피루브산, t₂ ADP와 Pᵢ, t₃ X, t₄ Y 첨가. 감소 기울기는 t₂~t₃에서 크고 t₃~t₄에서 작으며 t₄ 이후 가장 큼');
  };

  /* 12. 두 가지 발효 경로 */
  F.q12 = () => sv(500, 200,
    boxT(6, 86, 60, 30, '포도당') + L(66, 101, 126, 101, 'ln', 'e') + T(96, 90, '해당 과정', 'middle', 'xs') +
    boxT(128, 86, 76, 30, '피루브산') +
    L(206, 92, 318, 50, 'ln', 'e') + boxT(320, 30, 56, 30, 'X', 'box', 'it') + T(386, 51, '(가)', 'start') +
    T(250, 56, 'NADH → NAD⁺', 'middle', 'xs') +
    L(206, 110, 318, 150, 'ln', 'e') + boxT(320, 138, 56, 30, 'Y', 'box', 'it') +
    P('M262 130 Q258 150 246 166', 'ln thin', 'e') + T(240, 184, 'CO₂', 'middle', 'xs') +
    L(376, 153, 436, 153, 'ln', 'e') + boxT(438, 138, 56, 30, 'Z', 'box', 'it') + T(406, 132, 'NADH → NAD⁺', 'middle', 'xs') +
    T(466, 192, '(나)', 'middle'),
    '포도당이 해당 과정으로 피루브산이 된 뒤, (가)에서는 NADH를 써서 X로, (나)에서는 CO₂를 내고 Y가 된 뒤 NADH를 써서 Z가 됨');

  /* 13. 발효관 한 개 */
  F.q13 = () => {
    const x = 84, gas = 52;
    const c = `M${x} 42 V160 Q${x} 188 ${x + 28} 188 H${x + 58} Q${x + 86} 188 ${x + 86} 160 V140`;
    return sv(230, 204,
      `<path d="${c}" fill="none" stroke="currentColor" stroke-width="24" stroke-linecap="round"/>` +
      `<path d="${c}" fill="none" class="liqs" stroke-width="19" stroke-linecap="round"/>` +
      `<line x1="${x}" y1="42" x2="${x}" y2="${42 + gas}" class="gass" stroke-width="19" stroke-linecap="round"/>` + L(x - 9, 42 + gas, x + 9, 42 + gas, 'ln thin') +
      `<ellipse cx="${x + 86}" cy="114" rx="30" ry="28" class="liq2"/>` + `<line x1="${x + 86}" y1="150" x2="${x + 86}" y2="132" class="liqs" stroke-width="19"/>` +
      L(x + 76, 87, x + 76, 52, 'ln thick') + L(x + 96, 87, x + 96, 52, 'ln thick') +
      L(x - 14, 66, x - 30, 66, 'ln thin') + T(x - 34, 70, '맹관부', 'end', 'xs'),
      '발효관. 맹관부 위쪽에 기체가 모여 있음');
  };

  /* 14. TLC 결과 (눈금 포함) */
  F.q14 = () => {
    const y = d => 262 - d * 19, px = 160, pw = 70, sx = px + pw / 2;
    const spots = [[11.8, '㉠', 48], [6.0, '㉡', null], [5.0, '㉢', null], [2.7, '㉣', null]];
    const ticks = range(0, 12, 1).map(d => L(118, y(d), d % 2 ? 124 : 128, y(d), 'ln thin') + (d % 2 ? '' : T(110, y(d) + 5, d, 'end', 'xs'))).join('');
    return sv(340, 290,
      L(128, y(0), 128, y(12.6), 'ln thin') + ticks + T(110, y(12.6) - 4, '(cm)', 'end', 'xs') +
      R(px, 12, pw, 266, 'box', 2) +
      L(px, y(0), px + pw, y(0), 'ln thin dash') + L(px, y(12), px + pw, y(12), 'ln thin dash') +
      E(sx, y(0), 3, 3, 'dotf') +
      spots.map(([d, t, ly]) => E(sx, y(d), 15, 5.5, 'spot') + L(sx + 17, y(d), 252, ly ?? y(d), 'ln thin') + T(258, (ly ?? y(d)) + 5, t, 'start')).join('') +
      T(258, y(12) - 2, '용매 전선', 'start', 'xs') + T(258, y(0) + 5, '원점', 'start', 'xs'),
      '용매 전선 12 cm. 색소 ㉠ 11.8 cm, ㉡ 6.0 cm, ㉢ 5.0 cm, ㉣ 2.7 cm 위치');
  };

  /* 15. 흡수 스펙트럼 (가)와 작용 스펙트럼 (나) */
  F.q15 = () => {
    const x = l => 62 + (l - 400) * 1.2;
    const A = l => 1.0 * G(l, 430, 16) + .78 * G(l, 662, 11) + .12 * G(l, 470, 25) + .1 * G(l, 620, 20);
    const B = l => .95 * G(l, 455, 14) + .55 * G(l, 642, 10) + .1 * G(l, 600, 25) + .1 * G(l, 430, 15);
    const Cc = l => .62 * G(l, 425, 13) + .9 * G(l, 452, 14) + .8 * G(l, 482, 14);
    const act = l => .85 * G(l, 438, 30) + .55 * G(l, 485, 22) + .9 * G(l, 672, 17) + .2 * G(l, 580, 60) + .03;
    const panel = (y0, f, cls) => P(smooth(range(400, 700, 4).map(l => [x(l), y0 - f(l) * 112])), cls);
    const ticks = y0 => [400, 500, 600, 700].map(l => L(x(l), y0, x(l), y0 + 5, 'ln thin') + T(x(l), y0 + 20, l, 'middle', 'xs')).join('');
    return sv(440, 372,
      T(14, 26, '(가)', 'start') + AX(62, 152, 425, 22, '파장(nm)', '흡수율', false) + ticks(152) +
      panel(152, A, 'ln thick') + panel(152, B, 'ln thick dash') + panel(152, Cc, 'ln dot2') +
      T(x(662) + 6, 152 - .78 * 112 - 8, 'A') + T(x(642) - 8, 152 - .55 * 112 - 8, 'B') + T(x(486) + 14, 152 - .78 * 112, 'C', 'start') +
      T(14, 214, '(나)', 'start') + AX(62, 330, 425, 206, '파장(nm)', '광합성 속도', false) + ticks(330) +
      panel(330, act, 'ln thick'),
      '(가) 색소 A(430, 662 nm에서 흡수 최대), B(455, 642 nm), C(420~500 nm 넓게 흡수)의 흡수 스펙트럼. (나) 청자색과 적색에서 높고 녹색에서 낮은 작용 스펙트럼');
  };

  /* 17. 명반응 전자 흐름 */
  F.q17 = () => sv(490, 270,
    L(24, 250, 24, 16, 'ln', 'e') + T(32, 20, '에너지 수준', 'start', 'xs') +
    T(52, 236, 'H₂O', 'start', 'sm') + L(84, 228, 108, 214, 'ln thin', 'e') + T(52, 262, '½O₂ + 2H⁺', 'start', 'xs') +
    boxT(110, 198, 50, 26, '㉠') + L(135, 196, 135, 66, 'ln', 'e') + T(126, 140, '빛', 'end', 'sm') + C(135, 58, 6) +
    P('M141 60 L170 86 L200 110 L232 134 L262 156', 'ln thin', 'e') + [[170, 86], [200, 110], [232, 134]].map(([a, b]) => C(a, b, 5)).join('') +
    T(214, 84, '전자 전달계', 'start', 'xs') +
    boxT(264, 158, 50, 26, '㉡') + L(289, 156, 289, 48, 'ln', 'e') + T(280, 110, '빛', 'end', 'sm') + C(289, 40, 6) +
    P('M295 42 L330 66 L366 90', 'ln thin', 'e') + T(372, 96, 'NADP⁺ → NADPH', 'start', 'xs') +
    P('M300 48 C380 120 330 200 240 140', 'ln thin dash', 'e') + T(360, 170, '(가)', 'start'),
    '명반응의 전자 흐름: H₂O에서 나온 전자가 ㉠, 전자 전달계, ㉡을 거쳐 NADP⁺로. (가)는 ㉡에서 전자 전달계로 돌아가는 경로');

  /* 18. 야겐도르프 실험 */
  F.q18 = () => {
    const beaker = (x, cap1, cap2) =>
      P(`M${x + 1} 64 H${x + 139} V150 Q${x + 139} 164 ${x + 125} 164 H${x + 15} Q${x + 1} 164 ${x + 1} 150 Z`, 'liqf') +
      P(`M${x} 34 V150 Q${x} 166 ${x + 16} 166 H${x + 124} Q${x + 140} 166 ${x + 140} 150 V34`, 'ln thick') + L(x, 64, x + 140, 64, 'ln thin') +
      [[40, 96], [92, 88], [66, 132], [112, 130]].map(([a, b]) => E(x + a, b, 19, 9, 'sac')).join('') +
      T(x + 70, 22, '어두운 곳', 'middle', 'xs') + T(x + 70, 188, cap1, 'middle', 'sm') + T(x + 70, 206, cap2, 'middle', 'xs');
    return sv(480, 214,
      beaker(14, '(가) pH 4 용액', '타이라코이드') + beaker(250, '(나) pH 8 용액', 'ADP, Pᵢ 포함') +
      L(166, 112, 238, 112, 'ln', 'e') + T(202, 102, '옮김', 'middle', 'xs') +
      L(396, 112, 430, 112, 'ln', 'e') + T(454, 117, 'ATP', 'middle', 'sm'),
      '(가) 어두운 곳에서 타이라코이드를 pH 4 용액에 담금 → (나) 어두운 곳에서 ADP와 Pᵢ가 든 pH 8 용액으로 옮김 → ATP 생성');
  };

  /* 19. 빛·CO₂ 조건에 따른 RuBP와 3PG */
  F.q19 = () => {
    const y = v => 262 - v * 1.7, xs = [60, 170, 290, 400];
    const g1 = [[60, 40], [150, 40], [182, 60], [208, 80], [270, 85], [290, 85], [304, 70], [328, 36], [360, 22], [400, 16]];
    const g2 = [[60, 78], [150, 78], [182, 56], [208, 40], [270, 36], [290, 36], [304, 47], [328, 62], [360, 69], [400, 72]];
    const row = (yy, lab, vals) => T(52, yy + 16, lab, 'end', 'sm') + vals.map((v, i) => T((xs[i] + xs[i + 1]) / 2, yy + 16, v, 'middle', 'sm')).join('');
    return sv(440, 300,
      R(60, 6, 340, 44, 'box', 0) + L(60, 28, 400, 28, 'ln thin') + L(170, 6, 170, 50, 'ln thin') + L(290, 6, 290, 50, 'ln thin') +
      row(6, '빛', ['있음', '있음', '없음']) + row(28, 'CO₂', ['1 %', '0.003 %', '0.003 %']) +
      AX(60, 262, 410, 64, '시간', '농도(상댓값)') +
      L(170, 262, 170, 66, 'ln thin dash') + L(290, 262, 290, 66, 'ln thin dash') + T(170, 280, 't₁', 'middle', 'it') + T(290, 280, 't₂', 'middle', 'it') +
      P(smooth(g1.map(([a, v]) => [a, y(v)])), 'ln thick') + P(smooth(g2.map(([a, v]) => [a, y(v)])), 'ln thick dash') +
      T(408, y(16) + 5, '㉠', 'start') + T(408, y(72) + 5, '㉡', 'start'),
      't₁에 CO₂를 1 %에서 0.003 %로 낮추자 ㉠은 증가, ㉡은 감소. t₂에 빛을 끄자 ㉠은 감소, ㉡은 증가');
  };

  /* 20. 엽록체·마이토콘드리아 사이 물질 이동 */
  F.q20 = () => {
    const granum = (x, y) => [0, 6, 12].map(d => R(x, y + d, 22, 5, 'box', 2)).join('');
    return sv(470, 210,
      E(95, 102, 74, 46) + E(95, 102, 67, 39) + granum(50, 88) + granum(84, 76) + granum(118, 94) + T(26, 46, 'A') +
      E(378, 102, 66, 40) + P('M322 102 C332 74 342 74 342 102 C342 130 354 130 356 102 C358 74 370 74 372 102 C374 130 386 130 388 102 C390 74 402 74 404 102 C406 128 420 126 430 102', 'ln thin') + T(452, 58, 'B') +
      P('M150 66 Q236 24 318 72', 'ln', 'e') + T(236, 40, '㉠') +
      L(312, 96, 172, 96, 'ln', 'e') + T(242, 88, '㉢') +
      L(312, 112, 172, 112, 'ln', 'e') + T(242, 132, '㉣') +
      P('M112 146 Q124 178 170 178', 'ln', 'e') + T(108, 184, '㉡', 'end') +
      boxT(172, 163, 124, 30, '세포질(해당 과정)', 'box', 'xs') +
      P('M296 178 Q352 178 372 146', 'ln', 'e') + T(372, 196, '피루브산', 'start', 'xs'),
      'A에서 ㉠이 B로 바로 이동, A에서 ㉡이 세포질의 해당 과정을 거쳐 피루브산으로 B에 들어감, B에서 ㉢과 ㉣이 A로 이동');
  };

  return F;
})();
