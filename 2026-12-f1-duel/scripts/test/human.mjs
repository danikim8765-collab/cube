// 사람 흉내: 0.1~0.2초 늦게 반응하고, 초당 8번쯤 판단하고, 필요한 만큼만 톡톡 누른다. 목표선도 흔들린다.
import { G } from './load.mjs'; import { rng } from './bots.mjs';
const { TRACK_DEFS, buildTrack, Race, VMAX } = G;
const only = process.argv[2], LAT = 640, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
for (const assist of [true, false]) for (const d of TRACK_DEFS.filter(d => !only || d.id === only)) for (const [lab, noise, late, lag] of [['숙련', 12, 0, .10], ['보통', 20, 14, .15], ['처음', 28, 34, .2]]) {
  const tr = buildTrack(d), laps = 7, r = rng(9), race = new Race(tr, { laps, rand: r, start: ['H', 'M'], assist }), c = race.cars[0]; race.cars[1].mode = 'cool';
  let q = [], off = 0, wall = 0, n = 0, line = 0, next = 0, t = 0, L = 0, R = 0, br = false, gas = true;
  while (c.finish === null && t < 260) {
    if (t >= next) {
      next = t + .12; line = line * .8 + (r() - .5) * noise;
      // 반응 시간만큼 앞을 내다본다(사람도 이 정도는 예측한다)
      const v = Math.max(20, c.v), f = lag + .02, yr = c.steer * Math.min(LAT * .95 / v, v / 26), a = c.a + yr * f, x = c.x + Math.cos(c.a) * v * f, y = c.y + Math.sin(c.a) * v * f;
      const s = c.s + v * f, P = tr.at(s + 30 + v * .2, line), err = wrap(Math.atan2(P.y - y, P.x - x) - a), hold = Math.min(.14, Math.abs(err) / (Math.min(LAT / v, 5)) * .85);
      let b = false; for (let k = 0; k < 300; k += 12) { const K = Math.abs(tr.kAt(s + k - late)); if (K > 1 / 700 && v * v > LAT * .93 * .97 / K + 2 * 480 * Math.max(0, k)) b = true; }
      q.push([t + lag * (.8 + r() * .4), { dir: Math.sign(err), hold: Math.abs(err) < .035 ? 0 : hold, b }]);
    }
    while (q.length && q[0][0] <= t) { const k = q.shift()[1]; L = k.dir < 0 ? t + k.hold : 0; R = k.dir > 0 ? t + k.hold : 0; br = k.b; }
    race.step(1 / 120, [race.phase === 'race' ? { up: !br, down: br, left: t < L, right: t < R } : {}, {}]); t += 1 / 120; if (race.phase === 'race') { n++; if (c.off) off++; }
    for (const e of race.drain()) if (e.type === 'wall' && e.car === 0) wall++;
  }
  console.log(assist ? '보조O' : '보조X', d.name, lab, '랩', c.laps.map(x => x.toFixed(1)).join(' '), '| 이탈', (off / n * 100).toFixed(1) + '%', '벽', wall);
}
