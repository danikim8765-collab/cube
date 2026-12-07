/* 시험지 스타일 그림. 모든 그림은 currentColor 선으로 그리고, 화살촉·빗금은 index.html의 전역 <defs>를 쓴다. */
window.FIG = (() => {
  const F = {};
  const sv = (w, h, body, label) =>
    `<svg class="fsvg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
  const T = (x, y, t, a = 'middle', c = '') =>
    `<text x="${x}" y="${y}" text-anchor="${a}"${c ? ` class="${c}"` : ''}>${t}</text>`;
  const L = (x1, y1, x2, y2, c = 'ln', arrow = '') =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${c}"${arrow === 'e' ? ' marker-end="url(#ah)"' : arrow === 'b' ? ' marker-start="url(#ahs)" marker-end="url(#ah)"' : ''}/>`;
  const P = (d, c = 'ln', arrow = '') =>
    `<path d="${d}" class="${c}"${arrow === 'e' ? ' marker-end="url(#ah)"' : ''}/>`;
  const R = (x, y, w, h, c = 'box', rx = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${c}"/>`;
  const boxT = (x, y, w, h, t, c = 'box') => R(x, y, w, h, c) + T(x + w / 2, y + h / 2 + 5, t);
  // 축: 원점 (x0,y0), 오른쪽 끝 x1, 위쪽 끝 y1
  const AX = (x0, y0, x1, y1, xl, yl) =>
    L(x0, y0, x1, y0, 'ln', 'e') + L(x0, y0, x0, y1, 'ln', 'e') +
    T(x0 + 8, y1 + 10, yl, 'start', 'sm') + T(x1, y0 + 34, xl, 'end', 'sm') + T(x0 - 8, y0 + 16, '0', 'end', 'sm');
  // 점들을 지나는 매끄러운 곡선 (Catmull-Rom → 베지어)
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

  /* ───────── 효소 ───────── */
  F.E1 = () => sv(420, 276,
    AX(50, 235, 405, 18, '반응 진행', '에너지') +
    P('M60 150 H130 C170 150 180 50 210 50 C240 50 250 200 290 200 H390', 'ln thick') +
    P('M130 150 C170 150 185 105 210 105 C235 105 250 200 290 200', 'ln thick dash') +
    L(95, 50, 205, 50, 'ln thin dot') + L(118, 105, 205, 105, 'ln thin dot') + L(130, 150, 356, 150, 'ln thin dot') +
    L(100, 147, 100, 53, 'ln thin', 'b') + L(122, 147, 122, 108, 'ln thin', 'b') + L(350, 153, 350, 197, 'ln thin', 'b') +
    T(92, 104, 'a', 'end', 'it') + T(129, 133, 'b', 'start', 'it') + T(358, 181, 'c', 'start', 'it') +
    T(210, 40, '(가)') + T(210, 130, '(나)') + T(95, 171, '반응물', 'middle', 'sm') + T(340, 220, '생성물', 'middle', 'sm'),
    '반응 진행에 따른 에너지 변화 그래프 (가)와 (나)');

  F.E2 = () => {
    const x = e => 50 + e * 340, g = e => e * Math.exp(-e / 0.18), gm = 0.18 * Math.exp(-1);
    const y = e => 200 - 150 * g(e) / gm;
    const pts = range(0, 1, 0.02).map(e => [x(e), y(e)]);
    const tail = range(0.75, 1, 0.02).map(e => [x(e), y(e)]);
    const hatch = poly([[x(0.75), 200], ...tail, [x(1), 200]]) + ' Z';
    return sv(420, 236,
      `<path d="${hatch}" fill="url(#hatch)" stroke="none"/>` +
      AX(50, 200, 405, 16, '분자의 운동 에너지', '분자 수') + P(smooth(pts), 'ln thick') +
      L(x(0.5), 200, x(0.5), 44, 'ln dash') + L(x(0.75), 200, x(0.75), 44, 'ln dash') +
      T(x(0.5), 36, 'A') + T(x(0.75), 36, 'B'),
      '분자 수-에너지 분포 곡선과 활성화에너지 A, B');
  };

  const enzyme = (ox, oy = 0) => P(`M${ox} ${80 + oy} H${ox + 25} L${ox + 40} ${100 + oy} L${ox + 55} ${80 + oy} H${ox + 80} V${140 + oy} H${ox} Z`, 'ln thick enz');
  const subst = (ox, oy) => P(`M${ox} ${oy + 20} L${ox + 15} ${oy + 40} L${ox + 30} ${oy + 20} V${oy} H${ox} Z`, 'ln sub');
  F.E3 = () => sv(470, 172,
    enzyme(10) + subst(35, 20) + T(50, 162, '㉠') + T(80, 34, '㉡', 'start') +
    L(105, 105, 148, 105, 'ln', 'e') +
    enzyme(165) + subst(190, 60) + T(205, 162, '㉢') +
    L(262, 105, 305, 105, 'ln', 'e') +
    enzyme(320) + P('M330 40 L345 60 V20 H330 Z', 'ln sub') + P('M382 60 L397 40 V20 H382 Z', 'ln sub') + T(364, 36, '㉣') + T(360, 162, '㉠'),
    '효소 ㉠, 기질 ㉡, 효소·기질 복합체 ㉢, 생성물 ㉣의 반응 과정');

  F.E5 = () => {
    const x = t => 50 + t * 3.75, y = v => 205 - v * 170;
    const A = [[0, .04], [10, .12], [20, .27], [30, .5], [37, .75], [42, .62], [47, .28], [51, .06], [54, 0]];
    const B = [[0, .01], [20, .06], [40, .2], [55, .45], [65, .72], [73, .95], [78, .82], [83, .38], [88, .02]];
    const tk = [0, 20, 40, 60, 80].map(t => L(x(t), 205, x(t), 210, 'ln thin') + (t ? T(x(t), 226, t, 'middle', 'sm') : '')).join('');
    return sv(420, 246, AX(50, 205, 405, 14, '온도(°C)', '반응 속도') + tk +
      P(smooth(A.map(p => [x(p[0]), y(p[1])])), 'ln thick') + P(smooth(B.map(p => [x(p[0]), y(p[1])])), 'ln thick dash') +
      T(x(37), y(.75) - 10, 'A') + T(x(73), y(.95) - 10, 'B'), '온도에 따른 효소 A와 B의 반응 속도');
  };

  F.E6 = () => {
    const x = p => 50 + p * 28.3, y = v => 200 - v * 160;
    const cur = (m, s, h, cls) => P(smooth(range(Math.max(0, m - 3 * s), Math.min(12, m + 3 * s), 0.2).map(p => [x(p), y(h * G(p, m, s))])), cls);
    const tk = [0, 2, 4, 6, 8, 10, 12].map(p => L(x(p), 200, x(p), 205, 'ln thin') + (p ? T(x(p), 221, p, 'middle', 'sm') : '')).join('');
    return sv(420, 236, AX(50, 200, 405, 18, 'pH', '반응 속도') + tk +
      cur(2, .9, .9, 'ln thick') + cur(6.8, 1, .8, 'ln thick dash') + cur(8.2, .9, 1, 'ln thick') +
      T(x(2), y(.9) - 10, 'A') + T(x(6.1), y(.8) - 8, 'B') + T(x(8.7), y(1) - 8, 'C'),
      'pH에 따른 효소 A, B, C의 반응 속도');
  };

  F.E7 = () => {
    const x = s => 50 + s * 32, y = v => 200 - v * 72;
    const cur = (V) => smooth(range(0, 10, .25).map(s => [x(s), y(V * s / (1.2 + s))]));
    return sv(420, 236, AX(50, 200, 400, 16, '기질 농도', '반응 속도') +
      P(cur(2), 'ln thick') + P(cur(1), 'ln thick dash') +
      T(x(10) + 6, y(2 * 10 / 11.2) + 5, '(가)', 'start') + T(x(10) + 6, y(10 / 11.2) + 5, '(나)', 'start') +
      L(x(1), 200, x(1), y(2 / 2.2) - 6, 'ln thin dot') + L(x(8), 200, x(8), y(16 / 9.2) - 6, 'ln thin dot') +
      T(x(1), 220, 'S₁', 'middle', 'sm') + T(x(8), 220, 'S₂', 'middle', 'sm'),
      '기질 농도에 따른 반응 속도 (가), (나)');
  };

  F.E8 = () => {
    let S = 4, ES = 0, P_ = 0; const E0 = 1.2, k1 = 1.5, km = .1, k2 = .6, dt = .01, T_ = 10;
    const data = [];
    for (let t = 0; t <= T_ + 1e-9; t += dt) {
      data.push([t, S, P_, ES, E0 - ES]);
      const E = E0 - ES, f = k1 * E * S, r = km * ES, c = k2 * ES;
      S += (-f + r) * dt; ES += (f - r - c) * dt; P_ += c * dt;
    }
    const x = t => 50 + t * 33, y = c => 210 - c * 40;
    const pick = i => data.filter((_, j) => j % 10 === 0).map(d => [x(d[0]), y(d[i])]);
    const at = t => data[Math.round(t / dt)];
    const esPeak = data.reduce((m, d) => d[3] > m[3] ? d : m);
    return sv(420, 246, AX(50, 210, 405, 14, '시간', '농도') +
      P(poly(pick(1)), 'ln thick') + P(poly(pick(2)), 'ln thick dash') + P(poly(pick(3)), 'ln dot2') + P(poly(pick(4)), 'ln thin') +
      T(x(.55) + 8, y(at(.55)[1]) - 4, '㉠', 'start') + T(x(9.2), y(at(9.2)[2]) - 10, '㉡') +
      T(x(esPeak[0] + 1.6), y(esPeak[3]) - 8, '㉢') + T(x(esPeak[0] + 1.6), y(at(esPeak[0] + 1.6)[4]) - 7, '㉣'),
      '시간에 따른 물질 ㉠~㉣의 농도 변화');
  };

  F.E9 = () => {
    const x = s => 50 + s * 32, y = v => 200 - v * 150;
    const cur = (V, K) => smooth(range(0, 10, .25).map(s => [x(s), y(V * s / (K + s))]));
    return sv(420, 236, AX(50, 200, 400, 16, '기질 농도', '반응 속도') +
      L(50, y(1), 370, y(1), 'ln thin dot') + T(56, y(1) - 6, '최대 반응 속도', 'start', 'sm') +
      P(cur(1, .8), 'ln thick') + P(cur(1, 4), 'ln thick dash') + P(cur(.55, .8), 'ln thick') +
      T(x(10) + 6, y(10 / 10.8) + 5, 'A', 'start') + T(x(10) + 6, y(10 / 14) + 5, 'B', 'start') + T(x(10) + 6, y(.55 * 10 / 10.8) + 5, 'C', 'start'),
      '억제제 조건 A, B, C에서 기질 농도에 따른 반응 속도');
  };

  F.E10 = () => {
    const enzA = ox => P(`M${ox} 70 H${ox + 35} L${ox + 55} 96 L${ox + 75} 70 H${ox + 110} V150 H${ox} Z`, 'ln thick enz');
    const enzB = ox => P(`M${ox} 70 H${ox + 30} Q${ox + 55} 82 ${ox + 80} 70 H${ox + 110} V98 A14 14 0 0 0 ${ox + 110} 126 V150 H${ox} Z`, 'ln thick enz');
    const sub = (ox, oy) => P(`M${ox} ${oy + 26} L${ox + 20} ${oy + 52} L${ox + 40} ${oy + 26} V${oy} H${ox} Z`, 'ln sub');
    return sv(470, 196,
      enzA(20) + P('M55 70 L75 96 L95 70 V52 H55 Z', 'ln inh') + T(110, 48, '억제제', 'start', 'sm') + L(108, 44, 92, 58, 'ln thin') +
      sub(150, 18) + T(170, 92, '기질', 'middle', 'sm') + T(75, 182, '(가)') +
      enzB(260) + `<circle cx="384" cy="112" r="13" class="ln inh"/>` + T(404, 152, '억제제', 'start', 'sm') + L(402, 145, 390, 124, 'ln thin') +
      sub(296, 8) + T(316, 82 - 22, '', 'middle', 'sm') + T(430, 38, '기질', 'start', 'sm') + L(428, 34, 338, 24, 'ln thin') + T(315, 182, '(나)'),
      '억제제가 효소에 결합한 모습 (가)와 (나)');
  };

  /* ───────── 세포호흡 ───────── */
  F.R3 = () => sv(520, 176,
    boxT(6, 22, 76, 34, '포도당') + boxT(140, 22, 84, 34, '피루브산') + boxT(282, 22, 70, 34, 'X') + boxT(412, 22, 76, 34, 'CO₂') +
    L(82, 39, 138, 39, 'ln', 'e') + L(224, 39, 280, 39, 'ln', 'e') + L(352, 39, 410, 39, 'ln', 'e') +
    T(110, 30, 'Ⅰ') + T(252, 30, 'Ⅱ') + T(381, 30, 'Ⅲ') + T(381, 74, 'TCA 회로', 'middle', 'sm') +
    L(110, 44, 190, 116, 'ln thin dash', 'e') + L(252, 44, 222, 116, 'ln thin dash', 'e') + L(381, 80, 262, 116, 'ln thin dash', 'e') +
    boxT(150, 118, 130, 34, 'NADH · FADH₂') + L(280, 135, 400, 135, 'ln', 'e') + T(340, 127, 'Ⅳ') + boxT(402, 118, 76, 34, 'H₂O') +
    T(340, 166, 'O₂', 'middle', 'sm') + L(340, 156, 340, 140, 'ln thin', 'e'),
    '세포호흡 과정 Ⅰ~Ⅳ의 흐름');

  F.R4 = () => sv(520, 160,
    boxT(6, 52, 92, 34, '포도당 (C₆)') + boxT(196, 52, 128, 34, '과당 2인산 (C₆)') + boxT(420, 52, 96, 34, '2 피루브산') +
    L(98, 69, 194, 69, 'ln', 'e') + L(324, 69, 418, 69, 'ln', 'e') + T(146, 44, 'Ⅰ') + T(371, 44, 'Ⅱ') +
    T(146, 108, 'ATP → ADP', 'middle', 'sm') + T(371, 108, 'ADP → ATP', 'middle', 'sm') + T(371, 130, 'NAD⁺ → NADH', 'middle', 'sm'),
    '해당 과정의 두 단계 Ⅰ과 Ⅱ');

  F.R5 = () => {
    const cx = 220, cy = 152, r = 96, pt = (a, rr = r) => [cx + rr * Math.cos(a * Math.PI / 180), cy + rr * Math.sin(a * Math.PI / 180)];
    const arc = (a1, a2) => { const p1 = pt(a1), p2 = pt(a2); return P(`M${p1[0].toFixed(1)} ${p1[1].toFixed(1)} A${r} ${r} 0 0 1 ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`, 'ln', 'e'); };
    const node = (a, t, w) => { const p = pt(a); return R(p[0] - w / 2, p[1] - 14, w, 28, 'box') + T(p[0], p[1] + 5, t); };
    const lab = (a, t) => { const p = pt(a, r + 26); return T(p[0], p[1] + 5, t, 'middle', 'rom'); };
    const ac = pt(240, r);
    return sv(440, 304,
      arc(-78, -42) + arc(-18, 18) + arc(42, 78) + arc(102, 138) + arc(162, 198) + arc(222, 258) +
      node(-90, 'A', 48) + node(-30, 'B', 48) + node(30, 'C', 48) + node(90, '푸마르산', 82) + node(150, '말산', 60) + node(210, '옥살아세트산', 104) +
      lab(-60, 'Ⅰ') + lab(0, 'Ⅱ') + lab(60, 'Ⅲ') + lab(180, 'Ⅳ') +
      T(46, 24, '아세틸 CoA', 'start', 'sm') + P(`M92 32 Q ${ac[0] - 20} ${ac[1] - 40} ${(ac[0] + 4).toFixed(1)} ${(ac[1] - 2).toFixed(1)}`, 'ln thin', 'e'),
      'TCA 회로의 물질 A, B, C와 과정 Ⅰ~Ⅳ');
  };

  F.R6 = () => {
    const cpx = x => R(x, 84, 46, 72, 'box', 10);
    const hUp = x => L(x, 176, x, 62, 'ln thin', 'e') + T(x + 6, 58, 'H⁺', 'start', 'sm');
    return sv(480, 252,
      R(10, 102, 460, 36, 'mem', 0) + T(18, 34, '(가)', 'start') + T(18, 232, '(나)', 'start') +
      cpx(70) + cpx(150) + cpx(230) + hUp(93) + hUp(173) + hUp(253) +
      R(356, 92, 30, 56, 'box', 6) + `<circle cx="371" cy="176" r="22" class="box"/>` + T(371, 181, 'X') +
      L(371, 56, 371, 150, 'ln thin', 'e') + T(380, 56, 'H⁺', 'start', 'sm') + T(371, 222, 'ADP + Pᵢ → ATP', 'middle', 'sm') +
      T(20, 202, 'NADH', 'start', 'sm') + P('M60 192 Q 100 168 160 172 T 270 176', 'ln thin dash', 'e') +
      T(250, 214, '½O₂ + 2H⁺ → H₂O', 'middle', 'sm') + T(462, 124, '내막', 'end', 'sm'),
      '마이토콘드리아 내막의 전자전달계와 ATP 합성효소 X, 양쪽 공간 (가)와 (나)');
  };

  F.R7 = () => {
    const beaker = (x, lab) => P(`M${x} 52 V150 Q${x} 160 ${x + 10} 160 H${x + 80} Q${x + 90} 160 ${x + 90} 150 V52`, 'ln thick') +
      R(x + 2, 80, 86, 78, 'liq', 0) + [[22, 104], [52, 122], [36, 140], [64, 98]].map(([a, b]) => `<ellipse cx="${x + a}" cy="${b}" rx="12" ry="7" class="ln thin mito"/>`).join('') + T(x + 45, 182, lab, 'middle', 'sm');
    const gx = 318, gy = 160;
    return sv(480, 196,
      beaker(14, 'pH 9 용액') + L(114, 110, 162, 110, 'ln', 'e') + T(138, 100, '옮김', 'middle', 'sm') +
      beaker(170, 'pH 7 용액 + ADP, Pᵢ') +
      AX(gx, gy, 470, 30, '시간', 'ATP 농도') + P(`M${gx} ${gy - 2} H${gx + 40} C${gx + 70} ${gy - 2} ${gx + 80} 60 ${gx + 140} 56`, 'ln thick') +
      L(gx + 40, gy, gx + 40, 50, 'ln thin dot') + T(gx + 40, gy + 18, '옮김', 'middle', 'xs'),
      '마이토콘드리아를 pH 9 용액에서 pH 7 용액으로 옮긴 실험과 ATP 농도 변화');
  };

  /* ───────── 발효 ───────── */
  F.F2 = () => sv(510, 230,
    boxT(6, 98, 72, 34, '포도당') + L(78, 115, 146, 115, 'ln', 'e') + T(112, 106, '해당 과정', 'middle', 'sm') + T(112, 152, '2NAD⁺ → 2NADH', 'middle', 'xs') + T(112, 168, '2ATP 생성', 'middle', 'xs') +
    boxT(148, 98, 96, 34, '2 피루브산') +
    L(244, 106, 330, 46, 'ln', 'e') + T(278, 58, '(가)', 'end') + T(300, 92, '2NADH → 2NAD⁺', 'start', 'xs') + boxT(332, 26, 70, 34, '2 X') +
    L(244, 124, 300, 180, 'ln', 'e') + T(258, 178, '(나)', 'end') + boxT(302, 170, 70, 34, '2 Y') + L(337, 170, 337, 136, 'ln thin', 'e') + T(337, 128, '2CO₂', 'middle', 'xs') +
    L(372, 187, 426, 187, 'ln', 'e') + T(399, 222, '2NADH → 2NAD⁺', 'middle', 'xs') + boxT(428, 170, 74, 34, '2 Z'),
    '발효 경로 (가)와 (나), 물질 X, Y, Z');

  F.F3 = () => {
    const tube = (x, gas, lab) => {
      const c = `M${x} 42 V160 Q${x} 188 ${x + 28} 188 H${x + 58} Q${x + 86} 188 ${x + 86} 160 V140`;
      return `<path d="${c}" fill="none" stroke="currentColor" stroke-width="24" stroke-linecap="round"/>` +
        `<path d="${c}" fill="none" class="liqs" stroke-width="19" stroke-linecap="round"/>` +
        (gas ? `<line x1="${x}" y1="42" x2="${x}" y2="${42 + gas}" class="gass" stroke-width="19" stroke-linecap="round"/>` + L(x - 9, 42 + gas, x + 9, 42 + gas, 'ln thin') : '') +
        `<ellipse cx="${x + 86}" cy="114" rx="30" ry="28" class="liq2"/>` + L(x + 86, 150, x + 86, 132, 'liqs', '').replace('/>', ' stroke-width="19"/>') +
        L(x + 76, 87, x + 76, 52, 'ln thick') + L(x + 96, 87, x + 96, 52, 'ln thick') +
        (gas ? T(x - 16, 46 + gas / 2, '기체', 'end', 'xs') : '') + T(x + 43, 220, lab);
    };
    return sv(480, 230, tube(40, 0, 'A') + tube(200, 64, 'B') + tube(360, 0, 'C'), '발효관 A, B, C의 맹관부에 모인 기체');
  };

  /* ───────── 광합성 ───────── */
  F.P3 = () => {
    const x = l => 50 + (l - 400) * 1.2, y = v => 195 - v * 160;
    const cur = (f, cls) => P(smooth(range(400, 700, 5).map(l => [x(l), y(f(l))])), cls);
    const a = l => .98 * G(l, 430, 16) + .75 * G(l, 662, 12) + .06 * G(l, 600, 40);
    const b = l => .9 * G(l, 455, 15) + .55 * G(l, 642, 12) + .04 * G(l, 600, 40);
    const c = l => .82 * G(l, 478, 24) + .5 * G(l, 440, 18);
    const tk = [400, 500, 600, 700].map(l => L(x(l), 195, x(l), 200, 'ln thin') + T(x(l), 232, l, 'middle', 'sm')).join('') + T(x(700) + 22, 232, '(nm)', 'start', 'sm');
    return sv(460, 244, `<rect x="${x(400)}" y="200" width="${x(700) - x(400)}" height="12" fill="url(#spec)"/>` +
      AX(50, 195, 440, 14, '', '빛 흡수율').replace(/<text[^>]*>0<\/text>/, '') + tk +
      cur(a, 'ln thick') + cur(b, 'ln thick dash') + cur(c, 'ln dot2') +
      T(x(662), y(.75) - 9, '㉠') + T(x(638), y(.55) - 9, '㉡') + T(x(500) + 12, y(c(500)) - 4, '㉢', 'start'),
      '색소 ㉠, ㉡, ㉢의 흡수스펙트럼');
  };

  F.P3b = () => {
    const x = l => 50 + (l - 400) * 1.2, y = v => 140 - v * 110;
    const act = l => (0.24 + .76 * G(l, 438, 26) + .66 * G(l, 676, 20)) * (l > 690 ? Math.exp(-(l - 690) / 14) : 1);
    let s = 7, dots = '';
    const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let l = 402; l <= 698; l += 3) {
      const n = Math.round(act(l) * 4.2);
      for (let k = 0; k < n; k++) {
        const up = rnd() < .5, d = 6 + rnd() * 16;
        dots += `<circle cx="${(x(l) + (rnd() - .5) * 3).toFixed(1)}" cy="${(up ? 176 - d : 194 + d).toFixed(1)}" r="1.9" class="dotf"/>`;
      }
    }
    const tk = [400, 500, 600, 700].map(l => T(x(l), 254, l, 'middle', 'sm')).join('');
    return sv(460, 262,
      AX(50, 140, 440, 12, '', '광합성 속도').replace(/<text[^>]*>0<\/text>/, '') + P(smooth(range(400, 700, 5).map(l => [x(l), y(act(l))])), 'ln thick') +
      `<rect x="${x(400)}" y="178" width="${x(700) - x(400)}" height="14" rx="7" class="box"/>` + dots +
      `<rect x="${x(400)}" y="222" width="${x(700) - x(400)}" height="12" fill="url(#spec)"/>` + tk + T(x(700) + 22, 254, '(nm)', 'start', 'sm') +
      T(x(700) + 6, 189, '해캄', 'start', 'xs'),
      '작용스펙트럼과 엥겔만 실험의 산소세균 분포');
  };

  F.P4 = () => sv(260, 300,
    R(70, 18, 120, 262, 'box', 2) + L(70, 40, 190, 40, 'ln dash') + L(70, 260, 190, 260, 'ln thin') +
    T(196, 44, '용매 전선', 'start', 'xs') + T(196, 264, '원점', 'start', 'xs') +
    [[.96, 'A'], [.5, 'B'], [.41, 'C'], [.22, 'D']].map(([rf, n]) => { const yy = 260 - 220 * rf; return `<ellipse cx="130" cy="${yy}" rx="20" ry="5" class="spot"/>` + T(60, yy + 5, n, 'end'); }).join('') +
    `<circle cx="130" cy="260" r="4" class="dotf"/>`,
    'TLC 결과: 색소 A~D와 용매 전선');

  F.P5 = () => sv(460, 212,
    AX(50, 172, 448, 14, '시간', '광합성 속도') + L(180, 172, 180, 58, 'ln thin dot') + L(310, 172, 310, 58, 'ln thin dot') +
    T(115, 76, 'Ⅰ', 'middle', 'rom') + T(245, 76, 'Ⅱ', 'middle', 'rom') + T(375, 76, 'Ⅲ', 'middle', 'rom') +
    T(115, 98, '빛 ✕ · CO₂ ○', 'middle', 'xs') + T(245, 98, '빛 ○ · CO₂ ✕', 'middle', 'xs') + T(375, 98, '빛 ✕ · CO₂ ○', 'middle', 'xs') +
    P('M52 169 H310 C314 169 314 116 320 116 C330 116 350 169 400 169 H440', 'ln thick'),
    '벤슨의 실험: 구간 Ⅰ~Ⅲ의 조건과 광합성 속도');

  F.P6 = () => {
    const flask = (x, lab, t1, t2, out) => P(`M${x + 34} 40 V70 L${x + 6} 130 Q${x} 146 ${x + 16} 146 H${x + 84} Q${x + 100} 146 ${x + 94} 130 L${x + 66} 70 V40`, 'ln thick') +
      `<path d="M${x + 16} 112 L${x + 84} 112 L${x + 94} 130 Q${x + 100} 146 ${x + 84} 146 H${x + 16} Q${x} 146 ${x + 6} 130 Z" class="liq"/>` +
      T(x + 50, 132, t1, 'middle', 'xs') + T(x + 120, 120, t2, 'start', 'xs') +
      L(x + 50, 36, x + 50, 10, 'ln thin', 'e') + T(x + 60, 18, out, 'start', 'sm') + T(x + 50, 172, lab);
    return sv(470, 180, flask(20, '(가)', 'H₂¹⁸O', 'CO₂ 공급', '㉠') + flask(250, '(나)', 'H₂O', 'C¹⁸O₂ 공급', '㉡') +
      T(235, 60, '클로렐라 + 빛', 'middle', 'xs'), '루벤의 실험 (가)와 (나), 발생 기체 ㉠과 ㉡');
  };

  F.P8 = () => sv(490, 270,
    L(24, 250, 24, 16, 'ln', 'e') + T(32, 20, '에너지 수준', 'start', 'xs') +
    T(52, 236, 'H₂O', 'start', 'sm') + L(84, 228, 108, 214, 'ln thin', 'e') + T(52, 262, '½O₂ + 2H⁺', 'start', 'xs') +
    boxT(110, 198, 50, 26, '㉠') + L(135, 196, 135, 66, 'ln', 'e') + T(126, 140, '빛', 'end', 'sm') + `<circle cx="135" cy="58" r="6" class="box"/>` +
    P('M141 60 L170 86 L200 110 L232 134 L262 156', 'ln thin', 'e') + [[170, 86], [200, 110], [232, 134]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5" class="box"/>`).join('') +
    T(214, 84, '전자전달계', 'start', 'xs') + L(200, 116, 206, 150, 'ln thin', 'e') + T(200, 166, 'ATP', 'middle', 'xs') +
    boxT(264, 158, 50, 26, '㉡') + L(289, 156, 289, 48, 'ln', 'e') + T(280, 110, '빛', 'end', 'sm') + `<circle cx="289" cy="40" r="6" class="box"/>` +
    P('M295 42 L330 66 L366 90', 'ln thin', 'e') + T(372, 96, 'NADP⁺ → NADPH', 'start', 'xs') +
    P('M300 48 C380 120 330 200 240 140', 'ln thin dash', 'e') + T(360, 170, '(가)', 'start'),
    '명반응의 전자 흐름: 반응 중심 ㉠, ㉡과 경로 (가)');

  F.P9 = () => {
    const cpx = (x, w, t) => R(x, 86, w, 74, 'box', 10) + T(x + w / 2, 128, t, 'middle', 'xs');
    return sv(480, 252,
      R(10, 104, 460, 38, 'mem', 0) + T(18, 32, '(가)', 'start') + T(18, 238, '(나)', 'start') +
      cpx(58, 60, '광계Ⅱ') + cpx(160, 44, '운반체') + cpx(246, 60, '광계Ⅰ') +
      L(72, 40, 82, 82, 'ln thin', 'e') + L(232, 44, 250, 84, 'ln thin', 'e') + T(66, 36, '빛', 'end', 'xs') + T(228, 40, '빛', 'end', 'xs') +
      T(88, 204, 'H₂O → ½O₂ + 2H⁺', 'middle', 'xs') + L(182, 60, 182, 184, 'ln thin', 'e') + T(190, 64, 'H⁺', 'start', 'xs') +
      P('M118 150 Q140 170 160 150', 'ln thin dash', 'e') + P('M204 150 Q225 170 246 150', 'ln thin dash', 'e') + P('M284 86 Q286 64 300 54', 'ln thin dash', 'e') +
      T(304, 50, 'NADP⁺ → NADPH', 'start', 'xs') +
      R(398, 96, 28, 54, 'box', 6) + `<circle cx="412" cy="72" r="20" class="box"/>` + L(412, 200, 412, 98, 'ln thin', 'e') + T(420, 204, 'H⁺', 'start', 'xs') +
      T(412, 24, 'ADP + Pᵢ → ATP', 'middle', 'xs'),
      '타이라코이드 막의 명반응과 양쪽 공간 (가)와 (나)');
  };

  F.P10 = () => {
    const cx = 230, cy = 150, r = 92, pt = (a, rr = r) => [cx + rr * Math.cos(a * Math.PI / 180), cy + rr * Math.sin(a * Math.PI / 180)];
    const arc = (a1, a2) => { const p1 = pt(a1), p2 = pt(a2); return P(`M${p1[0].toFixed(1)} ${p1[1].toFixed(1)} A${r} ${r} 0 0 1 ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`, 'ln', 'e'); };
    const node = (a, t) => { const p = pt(a); return R(p[0] - 30, p[1] - 15, 60, 30, 'box') + T(p[0], p[1] + 5, t); };
    const lab = (a, t, rr = r + 24) => { const p = pt(a, rr); return T(p[0], p[1] + 5, t, 'middle', 'rom'); };
    const inP = pt(-30);
    return sv(460, 304,
      arc(-68, 8) + arc(52, 128) + arc(172, 248) + node(-90, '3 X') + node(30, '6 Y') + node(150, '6 Z') +
      lab(-30, 'Ⅰ', r - 22) + lab(90, 'Ⅱ', r - 22) + lab(210, 'Ⅲ', r - 22) +
      L(410, 40, inP[0] + 6, inP[1] - 6, 'ln thin', 'e') + T(412, 36, '3CO₂', 'start', 'sm') +
      T(318, 268, 'ATP ㉠분자 사용', 'start', 'xs') + T(318, 286, 'NADPH ㉡분자 사용', 'start', 'xs') + T(52, 66, 'ATP ㉢분자 사용', 'start', 'xs') +
      L(pt(150)[0] - 30, pt(150)[1] + 10, 60, 262, 'ln thin', 'e') + T(16, 282, 'Z 1분자 → 포도당 합성', 'start', 'xs'),
      '캘빈회로: 물질 X, Y, Z와 과정 Ⅰ~Ⅲ (CO₂ 3분자 기준)');
  };

  F.P11 = () => {
    const sheet = (x, title, spots) => R(x, 30, 170, 150, 'box', 2) + T(x + 85, 20, title, 'middle', 'sm') + `<circle cx="${x + 14}" cy="166" r="3" class="dotf"/>` +
      spots.map(([a, b, n, big]) => `<ellipse cx="${x + a}" cy="${b}" rx="${big ? 11 : 9}" ry="${big ? 8 : 6}" class="spot2"/>` + (n ? T(x + a + 14, b + 4, n, 'start', 'xs') : '')).join('');
    return sv(460, 204,
      sheet(20, '¹⁴CO₂ 공급 3초', [[60, 120, 'X', 1]]) +
      sheet(260, '¹⁴CO₂ 공급 30초', [[60, 120, 'X', 1], [44, 70, 'PGAL'], [110, 56, '설탕'], [120, 110, '아미노산'], [96, 146, '']]) +
      T(105, 198, '용매 A →', 'middle', 'xs') + T(345, 198, '용매 A →', 'middle', 'xs'),
      '캘빈의 실험: 3초와 30초 뒤 방사성 물질의 위치');
  };

  F.P12 = () => sv(430, 234,
    AX(50, 190, 420, 14, '시간', '물질의 양') + L(200, 190, 200, 40, 'ln thin dot') + T(200, 32, '빛 차단', 'middle', 'xs') +
    P('M52 120 H200 C232 120 240 66 370 62', 'ln thick') + P('M52 96 H200 C232 96 240 166 370 170', 'ln thick dash') +
    T(376, 66, '㉠', 'start') + T(376, 174, '㉡', 'start'),
    '빛을 차단한 뒤 물질 ㉠과 ㉡의 양 변화');

  /* ───────── 사진 (위키미디어 커먼즈) ───────── */
  const credit = {
    mito: 'Louisa Howard, 퍼블릭 도메인',
    chloro: 'and3k · caper437, CC BY-SA 3.0',
    yeast: 'Mogana Das Murtey · Patchamuthu Ramasamy, CC BY 3.0',
    lacto: 'Mogana Das Murtey · Patchamuthu Ramasamy, CC BY-SA 3.0',
    tlc: 'RIT RAJARSHI, CC BY 4.0 (일부 잘라냄)',
    moss: 'Kristian Peters, CC BY-SA 3.0',
  };
  const src = {
    mito: 'https://commons.wikimedia.org/wiki/File:Mitochondria,_mammalian_lung_-_TEM.jpg',
    chloro: 'https://commons.wikimedia.org/wiki/File:Chloroplast_in_leaf_of_Anemone_sp_TEM_12000x.png',
    yeast: 'https://commons.wikimedia.org/wiki/File:Saccharomyces_cerevisiae_SEM.jpg',
    lacto: 'https://commons.wikimedia.org/wiki/File:Lactobacillus_acidophilus_SEM.jpg',
    tlc: 'https://commons.wikimedia.org/wiki/File:Thin-Layer-Chromatography-of-Fresh-Leaf.jpg',
    moss: 'https://commons.wikimedia.org/wiki/File:Plagiomnium_affine_laminazellen.jpeg',
  };
  const cr = k => `<a href="${src[k]}" target="_blank" rel="noopener">사진: ${credit[k]}, 위키미디어 커먼즈</a>`;
  // 사진 위 표지: [라벨, 라벨 위치 x, y, 가리키는 점 x, y]
  const mark = (w, h, ms) => `<svg class="ov" viewBox="0 0 ${w} ${h}" aria-hidden="true">` + ms.map(([t, lx, ly, px, py]) =>
    (px != null ? `<line x1="${lx}" y1="${ly}" x2="${px}" y2="${py}" class="mk-lb"/><line x1="${lx}" y1="${ly}" x2="${px}" y2="${py}" class="mk-l"/><circle cx="${px}" cy="${py}" r="5" class="mk-d"/>` : '') +
    `<circle cx="${lx}" cy="${ly}" r="17" class="mk-c"/><text x="${lx}" y="${ly + 6}" text-anchor="middle" class="mk-t">${t}</text>`).join('') + '</svg>';
  const photo = (k, w, h, ms, alt) => `<div class="ph"><div class="pw"><img src="img/${k}.jpg" width="${w}" height="${h}" alt="${alt}" loading="lazy">${ms ? mark(w, h, ms) : ''}</div></div>`;

  F.PH_mito = () => photo('mito', 640, 480, [['㉠', 250, 400, 172, 292], ['㉡', 60, 140, 100, 238], ['㉢', 300, 120, 300, 300]], '마이토콘드리아 투과전자현미경 사진') + `<p class="cr">${cr('mito')}</p>`;
  F.PH_chloro = () => photo('chloro', 680, 516, [['A', 560, 410, 440, 275], ['B', 120, 210, 300, 268]], '엽록체 투과전자현미경 사진') + `<p class="cr">${cr('chloro')}</p>`;
  F.PH_tlc = () => photo('tlc', 360, 403, [['A', 318, 40, 245, 62], ['B', 330, 120, 258, 172], ['C', 330, 250, 262, 212]], '시금치 잎 색소의 TLC 결과 사진') + `<p class="cr">${cr('tlc')}</p>`;
  F.PH_moss = () => photo('moss', 640, 480, [['X', 470, 440, 409, 377]], '이끼 잎 세포의 광학현미경 사진') + `<p class="cr">${cr('moss')}</p>`;
  F.PH_micro = () => `<div class="pair"><div>${photo('yeast', 720, 465, null, '효모 주사전자현미경 사진')}<p class="pl">(가) 5 μm 막대</p></div><div>${photo('lacto', 720, 477, null, '젖산균 주사전자현미경 사진')}<p class="pl">(나) 0.5 μm 막대</p></div></div><p class="cr">${cr('yeast')} · ${cr('lacto')}</p>`;

  return F;
})();
