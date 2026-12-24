/* 레벨 = 섹션 목록. ch: 한 마디 16칸 채보(x 탭, p 자동 발판), wv: 화살 모드 꺾는 간격(16분음표 단위)
   win: 허용 오차(±ms). mu: 섹션 편곡(d 드럼, b 베이스, a 아르페지오, l 리드, p 패드, e 세기)
   gap: 로켓이 지나갈 틈(길 가운데에서 장애물까지), every: 장애물 간격(박), zaps: 바닥과 천장에 가시가 깔리는 구간(마디)
   pal: [하늘 위, 하늘 아래, 땅, 테두리, 가시, 포인트] */
(function (root) {
const C = {
  coral: ['#ff5c4d', '#ffc23d', '#0b4f5c', '#fff3c4', '#062a33', '#19e0c3'], sky: ['#12a5c9', '#b6f0d0', '#d93a2b', '#fff6d8', '#5a0f12', '#ffd21f'],
  peach: ['#ff8a3c', '#ff4f79', '#3a1259', '#ffe14a', '#1d0733', '#5cf2ff'], lime: ['#00a88f', '#e9f24a', '#13355e', '#ffffff', '#081b36', '#ff4d6d'],
  tent: ['#d6203a', '#ff8d3a', '#fff1d6', '#7a0a1f', '#4a0616', '#17d3c9'], mint: ['#0a8f94', '#7fe8c4', '#5b1033', '#ffd84d', '#2b0418', '#ff3d6e'], royal: ['#1e3fd8', '#28c3f2', '#ffcf2e', '#fff8df', '#8a1430', '#ff5b3a'],
  volt: ['#ffd400', '#ff8f00', '#17131f', '#ffffff', '#c4003f', '#0059ff'], magenta: ['#e4006d', '#ff6a3d', '#1b0f3a', '#ffe600', '#0c0620', '#2ff3ff'], cyan: ['#00b7ff', '#0047d6', '#0d0d1f', '#ffe600', '#05050f', '#ff2e63'],
  dusk: ['#141b5c', '#ff5a36', '#070b2b', '#ff9d2e', '#ffd9a0', '#36e0ff'], sign: ['#083a6b', '#00c2b2', '#061226', '#ff3a6a', '#ffb3c4', '#ffe53b'], sodium: ['#8a1c00', '#ffab1a', '#1a0700', '#ffe9a8', '#fff1cc', '#00d0ff'],
  blood: ['#5a0010', '#e8112d', '#12000a', '#ffffff', '#ffd0d0', '#ffd000'], bone: ['#f4ece0', '#ff9d8c', '#c40022', '#1a0008', '#1a0008', '#0033ff'], void: ['#0c0008', '#7a0022', '#ff1f3d', '#ffffff', '#ffffff', '#ffe100'], toxic: ['#003b46', '#00e08a', '#07060f', '#f6ff3d', '#f6ff3d', '#ff2d95'],
};
const X4 = 'x...x...x...x...';
const levels = [
{ id: 'mallang', name: '말랑 스텝', diff: '쉬움', stars: 1, bpm: 120, win: 105, seed: 11, scene: 0, root: 60, scale: 'major', prog: [0, 4, 5, 3], guide: true, secs: [
  { m: 'cube', bars: 4, lead: 4, sp: 1, flat: 1, pit: 0, pal: C.coral, ch: ['................', 'x.......x.......', 'x.......x.......', 'x.......x...x...'], mu: { d: 'soft', b: 'long', l: 'bell', p: 1, e: .5 } },
  { m: 'cube', bars: 8, sp: 1, pit: .25, hi: 3, pal: C.coral, ch: ['x...x...x.......', 'x...x...x...x...', 'x...x...x.......', 'x.......x...x...'], mu: { d: 'four', b: 'off', l: 'bell', p: 1, a: 1, e: .75 } },
  { m: 'ball', bars: 6, fall: .5, pal: C.sky, ch: ['x.......x.......', 'x.......x...x...', 'x...x...x.......'], mu: { d: 'four', b: 'off', l: 'square', a: 1, e: .8 } },
  { m: 'ship', bars: 6, gap: 2.3, every: 4, zaps: [[3.2, 4.4]], pal: C.lime, mu: { d: 'half', b: 'long', p: 1, a: 1, l: 'bell', e: .6 } },
  { m: 'cube', bars: 8, sp: 1, pit: .3, hi: 4, pal: C.peach, ch: ['x...x...x...x...', 'x...x...p.......', 'x...x...x...x...', 'x...x...x.......'], mu: { d: 'four', b: 'off', l: 'saw', p: 1, a: 1, e: 1 } },
  { m: 'cube', bars: 4, sp: 1, hi: 3, pal: C.coral, ch: [X4, 'x...x...p.......', X4, 'x...............'], mu: { d: 'four', b: 'off', l: 'saw', p: 1, a: 1, e: 1 } },
] },
{ id: 'carousel', name: '회전목마', diff: '보통', stars: 2, bpm: 130, win: 82, seed: 24, scene: 1, root: 55, scale: 'harm', prog: [0, 3, 4, 0], secs: [
  { m: 'cube', bars: 4, lead: 4, pit: 0, sp: 2, pal: C.tent, ch: ['................', 'x...x...x.......', X4, 'x...x...x.......'], mu: { d: 'soft', b: 'off', l: 'square', a: 1, e: .6 } },
  { m: 'cube', bars: 8, pit: .35, pal: C.tent, ch: [X4, 'x...x.x.....x...', X4, 'x...p.......x...'], mu: { d: 'four', b: 'off', l: 'square', a: 1, p: 1, e: .85 } },
  { m: 'ship', bars: 8, gap: 2.05, zaps: [[2.8, 4.2]], pal: C.mint, mu: { d: 'half', b: 'long', l: 'bell', p: 1, a: 1, e: .65 } },
  { m: 'ball', bars: 8, fall: .42, pal: C.royal, ch: ['x...x...x...x...', 'x...x...x.......', 'x...x...x...x...', 'x.......x...x...'], mu: { d: 'four', b: 'eight', l: 'saw', a: 1, e: .95 } },
  { m: 'wave', bars: 4, s: 4.6, pal: C.mint, wv: [4, 4, 4, 4, 4, 4, 2, 2, 4], mu: { d: 'half', b: 'long', l: 'square', p: 1, e: .7 } },
  { m: 'cube', bars: 8, pit: .4, pal: C.tent, ch: ['x...x...x..x....', 'x...x.x.....x...', X4, 'p.....x.....x...'], mu: { d: 'four', b: 'off', l: 'saw', a: 1, p: 1, e: 1 } },
] },
{ id: 'market', name: '번개 시장', diff: '어려움', stars: 3, bpm: 145, win: 62, seed: 37, scene: 2, root: 52, scale: 'minor', prog: [0, 5, 2, 6], secs: [
  { m: 'cube', bars: 4, lead: 4, pal: C.volt, ch: ['................', 'x...x...x...x...', 'x...x.x.....x...', 'x...x...x.......'], mu: { d: 'soft', b: 'eight', l: 'square', e: .7 } },
  { m: 'cube', bars: 8, pit: .4, pal: C.volt, ch: ['x...x.x.....x...', X4, 'x..x....x..x....', 'x...x...x.x.....'], mu: { d: 'four', b: 'eight', l: 'saw', a: 1, e: .95 } },
  { m: 'ball', bars: 8, fall: .36, dense: 1, pal: C.magenta, ch: ['x...x...x.x.x...', 'x...x...x...x...', 'x.x.x...x.x.x...', 'x...x...x.......'], mu: { d: 'four', b: 'off', l: 'square', a: 1, p: 1, e: .95 } },
  { m: 'wave', bars: 8, s: 4.8, pal: C.cyan, wv: [4, 4, 2, 2, 2, 2, 4, 4, 4, 4], mu: { d: 'break', b: 'long', l: 'saw', p: 1, e: .85 } },
  { m: 'ship', bars: 8, gap: 1.85, zaps: [[2.3, 4.2], [5.8, 6.8]], pal: C.magenta, mu: { d: 'half', b: 'long', l: 'bell', p: 1, a: 1, e: .65 } },
  { m: 'cube', bars: 8, pit: .5, pal: C.volt, ch: ['x..x....x..x....', 'x.x.x.....x.....', X4, 'x...x.x.x.......'], mu: { d: 'four', b: 'eight', l: 'saw', a: 1, p: 1, e: 1 } },
] },
{ id: 'midnight', name: '심야 폭주', diff: '매우 어려움', stars: 4, bpm: 160, win: 47, seed: 53, scene: 3, root: 54, scale: 'minor', prog: [0, 0, 5, 4], secs: [
  { m: 'cube', bars: 4, lead: 4, s: 5, air: .88, pal: C.dusk, ch: ['................', X4, 'x...x.x.....x...', X4], mu: { d: 'soft', b: 'eight', l: 'saw', e: .7 } },
  { m: 'cube', bars: 8, s: 5, air: .88, pit: .45, pal: C.dusk, ch: ['x..x....x...x...', 'x.x.x.....x.....', 'x...x..x....x...', 'x.x.x.x.....x...'], mu: { d: 'four', b: 'eight', l: 'saw', a: 1, e: 1 } },
  { m: 'wave', bars: 8, s: 4.8, pal: C.sign, wv: [2, 2, 2, 2, 4, 4, 2, 2, 2, 2, 2, 2, 4, 4], mu: { d: 'break', b: 'eight', l: 'square', a: 1, e: .95 } },
  { m: 'ball', bars: 8, fall: .38, dense: 1, pal: C.sodium, ch: ['x.x.x...x.x.x...', 'x..x..x...x.x...', 'x.x.x.x.x...x...', 'x..x..x..x..x...'], mu: { d: 'four', b: 'off', l: 'saw', a: 1, p: 1, e: 1 } },
  { m: 'ship', bars: 8, gap: 1.7, zaps: [[1.8, 3.7], [5.3, 7.2]], pal: C.sign, mu: { d: 'half', b: 'long', l: 'bell', p: 1, a: 1, e: .7 } },
  { m: 'cube', bars: 8, s: 5, air: .88, pit: .5, pal: C.dusk, ch: ['p..x..x.....x...', 'x.x.x.x.....x...', 'x..x..x.....x...', 'x...x...x.x.x...'], mu: { d: 'four', b: 'eight', l: 'saw', a: 1, p: 1, e: 1 } },
  { m: 'wave', bars: 6, s: 5, pal: C.sodium, wv: [2, 2, 2, 2, 1, 1, 1, 1, 2, 2], mu: { d: 'four', b: 'eight', l: 'saw', a: 1, p: 1, e: 1 } },
] },
{ id: 'heart', name: '심장 파열', diff: '극악', stars: 5, bpm: 176, win: 34, seed: 71, scene: 4, root: 50, scale: 'phryg', prog: [0, 1, 0, 6], secs: [
  { m: 'cube', bars: 4, lead: 4, s: 4.7, air: 1.3, pal: C.blood, ch: ['................', 'x.....x.....x...', '....x.....x.....', 'x.....x.........'], mu: { d: 'soft', b: 'eight', l: 'saw', p: 1, e: .7 } },
  { m: 'cube', bars: 8, s: 4.7, air: 1.3, pit: .4, pal: C.blood, ch: ['x.....x.....x...', '....x...x.......', 'x..x..x.......x.', '......x...x.....'], mu: { d: 'dnb', b: 'reese', l: 'saw', a: 1, e: 1 } },
  { m: 'wave', bars: 8, s: 4.6, pal: C.toxic, wv: [2, 2, 1, 1, 2, 2, 2, 1, 1, 2], mu: { d: 'dnb', b: 'reese', l: 'square', a: 1, e: 1 } },
  { m: 'ball', bars: 8, s: 4.7, fall: .4, dense: 1, pal: C.bone, ch: ['x..x..x..x..x...', 'x.x.x.x...x.x...', 'x..x..x.x.x.x...', 'x.x..x.x..x.x...'], mu: { d: 'dnb', b: 'eight', l: 'saw', a: 1, p: 1, e: 1 } },
  { m: 'ship', bars: 8, s: 4.7, gap: 1.6, zaps: [[1.3, 3.7], [4.8, 7.2]], pal: C.blood, mu: { d: 'half', b: 'long', l: 'bell', p: 1, e: .7 } },
  { m: 'cube', bars: 8, s: 4.8, air: .92, pit: .5, pal: C.void, ch: ['x...x...x...x...', 'x..x..x.....x...', 'x.x.x.x.x...x...', 'p.....x..x......'], mu: { d: 'dnb', b: 'reese', l: 'saw', a: 1, p: 1, e: 1 } },
  { m: 'ball', bars: 4, s: 4.7, fall: .4, dense: 1, pal: C.bone, ch: ['x.x.x.x.x.x.x...', 'x..x..x..x..x...'], mu: { d: 'four', b: 'eight', l: 'saw', a: 1, p: 1, e: 1 } },
  { m: 'wave', bars: 8, s: 4.8, pal: C.void, wv: [2, 2, 1, 1, 1, 1, 2, 2, 1, 1, 1, 1], mu: { d: 'dnb', b: 'reese', l: 'saw', a: 1, p: 1, e: 1 } },
] },
];
if (typeof module !== 'undefined') module.exports = levels; else root.LEVELS = levels;
})(typeof window !== 'undefined' ? window : globalThis);
