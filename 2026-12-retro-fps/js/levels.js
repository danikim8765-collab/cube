'use strict';
// 층 설계. 한 칸 = 1m, y는 아래로 증가. 처음엔 전부 벽이고 room()으로 파낸다.
const Levels = (() => {
  function builder(W, H, base) {
    const L = { W, H, cells: [], ents: [], lamps: [], doors: [], movers: [], switches: [], ...base };
    for (let i = 0; i < W * H; i++) L.cells.push({ s: 1, tw: null });
    const at = (x, y) => L.cells[y * W + x];
    const api = {
      L, at,
      room(x, y, w, h, o = {}) {
        for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
          if (i < 1 || j < 1 || i >= W - 1 || j >= H - 1) throw new Error(`room out of bounds ${x},${y},${w},${h}`);
          const c = at(i, j), n = { s: 0, f: 0, c: 2.4, w: 'concrete', ft: 'fSlab', ct: 'cRib', l: .3, sky: 0, liq: null, tw: null };
          Object.assign(c, c.s ? n : {}, o, { s: 0 });
        }
      },
      solid(x, y, w, h, tw) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const c = at(i, j); c.s = 1; c.tw = tw; c.rect = [x, y, w, h]; } },
      stairs(x, y, w, h, dir, f0, f1, o = {}) { // dir 쪽으로 갈수록 f1에 가까워진다
        const n = dir === 'N' || dir === 'S' ? h : w;
        for (let i = 0; i < n; i++) { const f = f0 + (f1 - f0) * (i + 1) / n, q = { ...o, f }; if (dir === 'E') api.room(x + i, y, 1, h, q); if (dir === 'W') api.room(x + w - 1 - i, y, 1, h, q); if (dir === 'S') api.room(x, y + i, w, 1, q); if (dir === 'N') api.room(x, y + h - 1 - i, w, 1, q); }
      },
      door(x, y, o = {}) {
        const f = o.f || 0; api.room(x, y, 1, 1, { f, c: f + 1.6, w: o.secret ? o.w : 'copper', ft: 'fPlate', ct: 'cRib', l: .3 });
        const d = { x, y, open: 0, want: 0, t: 0, key: o.key || null, tag: o.tag || null, secret: !!o.secret, tex: o.secret ? o.w : o.key === 'keyP' ? 'doorP' : o.key === 'keyM' ? 'doorM' : o.tag ? 'doorT' : 'door' };
        at(x, y).door = d; L.doors.push(d);
      },
      lamp(x, y, col = [1, .92, .72], r = 7) { L.lamps.push({ x, y, col, r }); },
      e(type, ...pos) { for (const p of pos) L.ents.push({ type, x: p[0] + .5, y: p[1] + .5, ...(p[2] || {}) }); },
      sw(x, y, tag, msg) { const c = at(x, y); c.s = 1; c.sw = { x, y, tag, on: 0, msg }; L.switches.push(c.sw); },
      exit(x, y) { const c = at(x, y); c.s = 1; c.tw = 'exit'; c.exit = 1; },
      mover(tag, x, y, w, h, from, to, mode) { const cells = []; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const c = at(i, j); c.f = from; c.mv = 1; cells.push([i, j]); } L.movers.push({ tag, cells, from, to, mode, pos: 0, want: 0, t: 0 }); },
      start(x, y, a) { L.start = { x: x + .5, y: y + .5, a }; },
      done() { for (const d of L.doors) d.ns = !!(at(d.x - 1, d.y).s && at(d.x + 1, d.y).s); return L; },
    };
    return api;
  }
  const N = -Math.PI / 2, CO = [1, .42, .36], MI = [.4, 1, .85], WA = [1, .85, .6];

  function gate() {
    const b = builder(48, 50, { name: '갑문', sub: '1구역', sky: 0, fog: [.05, .16, .18], song: 0, intro: '갑문이 뒤에서 잠겼다. 위로 올라가는 길뿐이다.' });
    const tile = { w: 'tile', ft: 'fTile', c: 2.2 };
    b.room(4, 38, 8, 7, { ...tile, l: .34 }); b.room(5, 43, 2, 2, { f: -.3, liq: 'water' });
    b.door(8, 37); b.room(7, 30, 3, 7, { w: 'pipes', ft: 'fGrate', c: 2 });
    // 유리 돔 광장
    b.room(4, 16, 14, 14, { w: 'copper', ft: 'fSlab', c: 4, l: .36 }); b.room(7, 19, 8, 8, { sky: 1, l: .55 });
    b.room(8, 20, 6, 6, { f: -.3, liq: 'water' }); b.room(10, 22, 2, 2, { f: .1, liq: null, ft: 'fPlate' });
    for (const [x, y] of [[6, 18], [15, 18], [6, 27], [15, 27]]) b.solid(x, y, 1, 1, 'coral');
    for (const [x, y] of [[3, 19], [3, 26], [18, 26], [6, 15], [14, 15]]) b.at(x, y).tw = 'port';
    b.stairs(18, 20, 6, 3, 'E', 0, 1.5, { w: 'tile', ft: 'fPlate', c: 3.4 });
    b.room(24, 16, 10, 10, { f: 1.5, c: 4, w: 'tile', ft: 'fTile', l: .3 }); b.room(29, 17, 3, 3, { f: 1.75, ft: 'fPlate', w: 'rust' });
    b.solid(27, 22, 1, 2, 'pipes'); b.solid(31, 22, 1, 2, 'pipes'); for (const y of [18, 21, 24]) b.at(34, y).tw = 'port';
    b.door(29, 15, { f: 1.5, tag: 'amb', }); b.room(27, 12, 5, 3, { f: 1.5, c: 3.4, w: 'coral', l: .2 });
    b.door(28, 26, { f: 1.5 }); b.room(25, 27, 8, 6, { f: 1.5, c: 3.6, w: 'rust', ft: 'fGrate', l: .26 }); b.solid(29, 31, 1, 1, 'crate'); b.solid(30, 31, 1, 1, 'crate'); b.solid(26, 28, 1, 1, 'crate');
    b.door(24, 30, { f: 1.5, secret: 1, w: 'rust' }); b.room(19, 29, 5, 3, { f: 1.5, c: 3, w: 'coral', l: .3, secret: 1 });
    b.door(13, 30, { secret: 1, w: 'copper' }); b.room(12, 31, 4, 4, { w: 'pipes', c: 2, l: .3, secret: 2 });
    // 펌프실
    b.door(10, 15, { key: 'keyP' }); b.room(9, 10, 3, 5, { w: 'pipes', ft: 'fGrate', c: 2.2 });
    b.room(3, 2, 18, 8, { w: 'rust', ft: 'fPlate', c: 3.4, l: .22 }); b.room(3, 5, 18, 2, { f: -.3, liq: 'brine', l: .4 });
    b.mover('br', 11, 5, 2, 2, -.3, 0, 'once'); for (const x of [6, 17]) b.solid(x, 8, 1, 1, 'pipes'); for (const x of [6, 13]) b.solid(x, 3, 1, 1, 'pipes');
    b.sw(21, 8, 'br', '다리가 올라오고 출구 문이 열렸다');
    b.door(21, 3, { tag: 'br' }); b.room(22, 1, 7, 6, { w: 'white', ft: 'fTile', c: 2.6, l: .4 }); b.exit(29, 3);
    b.lamp(8, 41, WA); b.lamp(5, 43.5, MI, 4); b.lamp(8.5, 33, WA, 5); b.lamp(5, 22.5, CO, 6); b.lamp(16.5, 23, WA, 6); b.lamp(11, 17, MI, 6); b.lamp(11, 28.5, WA, 6);
    b.lamp(21, 21.5, WA, 5); b.lamp(26, 18, WA); b.lamp(30.5, 18.5, [1, .5, .65], 5); b.lamp(32, 24.5, MI, 5); b.lamp(29, 29.5, CO, 6); b.lamp(29.5, 13.5, CO, 5); b.lamp(21.5, 30.5, MI, 5); b.lamp(14, 33, MI, 4);
    b.lamp(10.5, 12, WA, 5); b.lamp(5, 6, CO, 7); b.lamp(12, 6, CO, 7); b.lamp(18.5, 6, CO, 7); b.lamp(25, 3.5, MI, 7);
    b.start(8, 43, N);
    b.e('rivets', [10, 40], [5, 40], [7, 32], [16, 28], [25, 24], [32, 24], [4, 8], [19, 8]); b.e('hp', [5, 38], [4, 28], [17, 17], [24, 17], [9, 11], [4, 3], [23, 2]); b.e('hpBig', [32, 32], [14, 33]);
    b.e('armor', [20, 30]); b.e('shard', [10, 23], [11, 23], [10, 22], [11, 22]); b.e('wSteam', [31, 28]); b.e('steam', [26, 32], [12, 31], [15, 34], [11, 10], [5, 2], [24, 5]); b.e('keyP', [30, 18, { trig: 'amb' }]);
    b.e('plant', [4, 16], [17, 29], [4, 29], [33, 16], [28, 12], [3, 9], [20, 2], [22, 6]); b.e('tank', [16, 16], [25, 32], [33, 25], [15, 8], [9, 3]);
    b.e('crab', [8, 31], [5, 20], [16, 22], [30, 24], [28, 13], [30, 13], [31, 14], [12, 32]); b.e('lamp', [11, 17], [16, 26, { hard: 1 }], [26, 19], [32, 21], [30, 29], [8, 8], [16, 3], [8, 2]);
    b.e('jelly', [15, 6], [6, 6], [11, 23, { hard: 1 }]); b.e('conch', [26, 3]);
    return b.done();
  }

  function turbine() {
    const b = builder(56, 52, { name: '터빈 홀', sub: '2구역', sky: 0, fog: [.12, .1, .1], song: 1, intro: '터빈이 아직 돈다. 누가 돌리는 거지?' });
    b.room(22, 45, 6, 5, { w: 'white', ft: 'fTile', c: 2.4, l: .4 }); b.door(24, 44);
    b.room(12, 20, 26, 24, { w: 'rust', ft: 'fPlate', c: 5, l: .22 });
    b.room(19, 26, 12, 12, { f: -.3, liq: 'brine', l: .42, sky: 1 }); b.solid(21, 28, 8, 8, 'turb');
    b.room(12, 20, 26, 3, { f: 1.5, ft: 'fGrate', w: 'copper' }); b.stairs(12, 23, 2, 6, 'N', 0, 1.5, { w: 'copper', ft: 'fPlate' });
    b.mover('lift', 35, 23, 3, 3, 0, 1.5, 'lift'); for (let y = 23; y < 26; y++) for (let x = 35; x < 38; x++) b.at(x, y).ft = 'fGrate';
    for (const [x, y] of [[15, 30], [15, 36], [34, 30], [34, 36], [19, 41], [30, 41]]) b.solid(x, y, 1, 1, 'pipes');
    for (const y of [26, 33, 39]) { b.at(11, y).tw = 'port'; b.at(38, y + 1).tw = 'port'; }
    // 산호 온실
    b.door(11, 36); b.room(1, 28, 10, 14, { w: 'copper', ft: 'fSand', c: 4, sky: 1, l: .5 }); b.room(3, 31, 2, 8, { f: .3, ft: 'coral' }); b.room(7, 31, 2, 8, { f: .3, ft: 'coral' }); b.solid(3, 34, 2, 2, 'coral'); b.solid(7, 34, 2, 2, 'coral');
    // 축전실
    b.door(38, 30); b.room(39, 22, 14, 16, { w: 'pipes', ft: 'fGrate', c: 2.8, l: .2 });
    for (const [x, y, w, h] of [[42, 24, 1, 5], [42, 31, 1, 5], [45, 22, 1, 4], [45, 28, 1, 4], [45, 34, 1, 4], [48, 24, 1, 5], [48, 31, 1, 5]]) b.solid(x, y, w, h, 'copper');
    b.sw(53, 36, 'vault', '어딘가에서 금고 문이 열렸다'); b.door(38, 41, { tag: 'vault' }); b.room(39, 40, 8, 4, { w: 'white', ft: 'fTile', c: 2.4, l: .4 });
    // 관제실 → 배수로
    b.door(17, 19, { f: 1.5, key: 'keyM' }); b.room(12, 8, 12, 11, { f: 1.5, c: 4.2, w: 'tile', ft: 'fTile', l: .28 }); b.room(16, 9, 5, 4, { f: 1.75, ft: 'fPlate', w: 'rust' }); b.room(17, 9, 3, 3, { f: 2, ft: 'fPlate', w: 'rust' }); b.solid(14, 14, 1, 2, 'pipes'); b.solid(21, 14, 1, 2, 'pipes'); for (const x of [14, 18, 21]) b.at(x, 7).tw = 'port';
    b.door(24, 12, { f: 1.5, secret: 1, w: 'tile' }); b.room(25, 11, 2, 4, { f: 1.5, c: 3.2, w: 'coral', l: .35, secret: 1 });
    b.door(11, 14, { f: 1.5, tag: 'amb2' }); b.room(6, 12, 5, 5, { f: 1.5, c: 3.4, w: 'coral', l: .2 });
    b.door(32, 19, { f: 1.5, key: 'keyP' }); b.room(28, 5, 14, 14, { f: 1.5, c: 5, w: 'rock', ft: 'fSlab', l: .24, sky: 1 }); b.room(31, 8, 8, 7, { f: 1.2, liq: 'brine', l: .4 }); b.room(33, 5, 3, 14, { f: 1.5, liq: null, ft: 'fPlate' }); b.exit(34, 4);
    b.lamp(25, 47, WA); b.lamp(25, 41, WA, 7); b.lamp(14, 33, WA, 8); b.lamp(36, 33, WA, 8); b.lamp(20, 27, CO, 9); b.lamp(30, 27, CO, 9); b.lamp(20, 37, CO, 9); b.lamp(30, 37, CO, 9); b.lamp(18, 21.5, MI, 7); b.lamp(28, 21.5, MI, 7); b.lamp(36, 22, MI, 6);
    b.lamp(6, 30, [.6, 1, .9], 9); b.lamp(6, 39, CO, 8); b.lamp(41, 26, MI, 6); b.lamp(44, 30, WA, 6); b.lamp(47, 26, CO, 6); b.lamp(47, 34, MI, 6); b.lamp(51, 24, WA, 7); b.lamp(51, 35, CO, 6); b.lamp(41, 36, WA, 6); b.lamp(43, 42, MI, 6);
    b.lamp(18, 10, [1, .5, .65], 6); b.lamp(14, 17, WA, 7); b.lamp(22, 17, WA, 7); b.lamp(8.5, 14.5, CO, 5); b.lamp(26, 13, MI, 5); b.lamp(30, 7, MI, 8); b.lamp(40, 7, MI, 8); b.lamp(35, 12, CO, 8); b.lamp(30, 17, WA, 7); b.lamp(40, 17, WA, 7);
    b.start(24, 48, N);
    b.e('rivets', [22, 45], [27, 45], [13, 42], [36, 42], [13, 21], [1, 41], [40, 23], [52, 37], [13, 18], [29, 18], [41, 18]); b.e('steam', [27, 49], [17, 41], [10, 28], [39, 37], [46, 23], [45, 43], [23, 9], [41, 6], [25, 14]);
    b.e('cells', [50, 23], [52, 26], [43, 33], [46, 42], [12, 9], [28, 6], [22, 21], [36, 21], [26, 11]); b.e('hp', [16, 24], [32, 42], [1, 28], [47, 37], [23, 18], [28, 14], [41, 14], [31, 21]); b.e('hpBig', [40, 43], [12, 18], [25, 13], [29, 5]); b.e('armor', [43, 40], [26, 14]);
    b.e('wArc', [51, 23]); b.e('wSteam', [22, 49]); b.e('keyM', [5, 29, { trig: 'none' }]); b.e('keyP', [18, 10, { trig: 'amb2' }]);
    b.e('plant', [1, 33], [10, 40], [2, 41], [5, 41], [10, 30], [3, 32], [8, 32], [8, 38], [39, 22], [23, 8], [28, 18], [41, 5], [6, 12]); b.e('tank', [17, 28], [33, 40], [32, 26], [43, 22], [52, 32], [20, 16], [29, 10], [40, 12]);
    b.e('crab', [20, 40], [30, 24], [5, 34], [6, 38], [9, 33], [43, 27], [47, 30], [7, 13], [8, 15], [37, 18, { hard: 1 }]); b.e('lamp', [16, 26], [33, 27], [26, 24], [22, 21], [6, 31], [40, 34], [50, 30], [46, 33], [15, 12], [21, 10], [29, 8], [40, 10]);
    b.e('jelly', [20, 27], [29, 36], [2, 36], [34, 9], [37, 12], [9, 13], [32, 13, { hard: 1 }]); b.e('conch', [34, 22], [14, 40], [51, 27], [18, 14], [31, 6], [38, 6], [44, 42, { hard: 1 }]);
    return b.done();
  }

  function heart() {
    const b = builder(52, 64, { name: '등대', sub: '3구역', sky: 1, fog: [.13, .13, .2], song: 2, intro: '수면 위다. 저 빛만 되찾으면 배가 온다.' });
    b.room(23, 57, 6, 5, { w: 'tile', ft: 'fTile', c: 2.2, l: .4 }); b.door(25, 56); b.stairs(24, 50, 4, 6, 'N', 0, 1.5, { w: 'rock', ft: 'fSlab', c: 4 });
    const out = { f: 1.5, c: 6, sky: 1, w: 'rock', ft: 'fSand', l: .42 };
    b.room(10, 32, 32, 18, out); b.room(14, 36, 6, 5, { f: 1.2, liq: 'water' }); b.room(31, 42, 7, 4, { f: 1.2, liq: 'water' });
    for (const [x, y, w, h] of [[12, 44, 2, 2], [21, 42, 1, 2], [29, 38, 2, 1], [37, 35, 2, 2], [22, 35, 1, 1], [33, 34, 1, 1], [17, 47, 2, 1], [35, 47, 1, 1]]) b.solid(x, y, w, h, 'rock');
    for (let x = 22; x < 30; x++) b.at(x, 31).tw = 'white';
    b.door(9, 40, { f: 1.5 }); b.room(1, 35, 8, 11, { f: 1.5, c: 4, w: 'crate', ft: 'fPlate', l: .24 }); b.room(3, 38, 4, 5, { f: 1.2, liq: 'water', l: .3 }); b.at(4, 34).tw = 'port';
    b.door(42, 40, { f: 1.5 }); b.room(43, 34, 8, 12, { f: 1.5, c: 4, w: 'pipes', ft: 'fGrate', l: .2 }); b.solid(46, 38, 2, 3, 'turb'); b.solid(45, 35, 1, 1, 'copper'); b.solid(48, 43, 1, 1, 'copper');
    b.door(40, 31, { f: 1.5, secret: 1, w: 'rock' }); b.room(37, 28, 6, 3, { f: 1.5, c: 3.4, w: 'coral', l: .35, secret: 1 });
    b.door(25, 31, { f: 1.5, key: 'keyP' }); b.room(22, 26, 8, 5, { f: 1.5, c: 4.4, w: 'white', ft: 'fTile', l: .4 }); b.door(25, 25, { f: 1.5, key: 'keyM' });
    // 결전장: 밀물이 들어오면 네 귀퉁이 단상으로 피해야 한다
    b.room(14, 2, 24, 23, { f: 1.2, c: 8, sky: 1, w: 'white', ft: 'fSlab', l: .38, tide: 1 }); b.room(23, 21, 6, 4, { f: 1.5, ft: 'fPlate', tide: 0 });
    for (const [x, y] of [[16, 4], [33, 4], [16, 18], [33, 18]]) b.room(x, y, 3, 3, { f: 1.5, ft: 'fPlate', tide: 0 });
    for (const [x, y] of [[14, 2], [37, 2], [14, 24], [37, 24], [20, 7], [31, 7], [20, 16], [31, 16]]) b.solid(x, y, 1, 1, 'coral');
    b.lamp(26, 59, WA); b.lamp(26, 53, MI, 6); b.lamp(26, 47, WA, 8); b.lamp(12, 34, [.6, .7, 1], 9); b.lamp(39, 47, [.6, .7, 1], 9); b.lamp(26, 34, WA, 8); b.lamp(11.5, 40.5, CO, 6); b.lamp(40.5, 40.5, MI, 6);
    b.lamp(5, 37, WA, 7); b.lamp(5, 44, CO, 6); b.lamp(44.5, 40, MI, 7); b.lamp(49.5, 36, CO, 6); b.lamp(49.5, 44, WA, 6); b.lamp(39.5, 29.5, MI, 5); b.lamp(26, 28, WA, 7); b.lamp(26, 22, WA, 8); b.lamp(17.5, 5.5, MI, 8); b.lamp(34.5, 5.5, MI, 8); b.lamp(17.5, 19.5, MI, 8); b.lamp(34.5, 19.5, MI, 8); b.lamp(26, 10, CO, 11);
    b.start(25, 60, N);
    b.e('rivets', [23, 57], [28, 57], [11, 48], [40, 48], [1, 45], [50, 34], [22, 30], [29, 30], [17, 5], [34, 19]); b.e('steam', [23, 61], [40, 33], [2, 36], [43, 45], [22, 26], [38, 28], [34, 5], [17, 19]); b.e('cells', [28, 61], [11, 33], [43, 34], [29, 26], [42, 28], [16, 4], [35, 4], [16, 20], [35, 20], [50, 45]);
    b.e('hp', [24, 58], [27, 58], [20, 49], [41, 41], [8, 45], [50, 40], [23, 22], [28, 22]); b.e('hpBig', [1, 35], [45, 45], [25, 28], [18, 6], [33, 6], [18, 18], [33, 18]); b.e('armor', [26, 28], [40, 29]); b.e('wSteam', [24, 60]); b.e('wArc', [27, 60]);
    b.e('keyP', [2, 44]); b.e('keyM', [49, 38]); b.e('post', [23, 48], [28, 48], [23, 33], [28, 33], [12, 40], [39, 39]);
    b.e('plant', [10, 32], [41, 49], [41, 32], [10, 49], [8, 35], [50, 41], [37, 30]); b.e('tank', [18, 43], [33, 38], [8, 37], [44, 37], [27, 40], [36, 49]);
    b.e('crab', [20, 45], [32, 46], [15, 39], [38, 40], [2, 40], [49, 42], [25, 36, { hard: 1 }]); b.e('lamp', [14, 48], [36, 39], [24, 38], [6, 36], [44, 36], [33, 32], [27, 29, { hard: 1 }]); b.e('jelly', [17, 38], [34, 44], [5, 40], [26, 42], [30, 33]); b.e('conch', [22, 33], [30, 35], [39, 34], [5, 45], [49, 45]);
    b.e('boss', [25.5, 10]);
    return b.done();
  }
  return { list: [gate, turbine, heart] };
})();
