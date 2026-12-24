// 소스 파일을 한 덩어리로 실행해서 시험에 필요한 이름만 꺼낸다
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const dir = path.join(import.meta.dirname, '../src');
const code = ['tracks.js', 'sim.js'].map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
export const G = vm.runInNewContext(`(function(){${code}
return {TRACK_DEFS,buildTrack,Race,COMPOUNDS,COMP_KEYS,wearGrip,limitAt,safeSpeed,HW,RUNOFF,VMAX,DEC,AID}})()`, { Math, Float64Array, Set, Object, console });
export const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// 사람 흉내: lag초 늦게 반응하고, 코너마다 제한 속도를 err만큼 잘못 읽는다. push가 1보다 크면 욕심을 낸다
export function driver({ start = 'M', stops = [['x']], push = 1, err = .03, lag = .12, react = .25, pitErr = .05 } = {}, r) {
  const q = []; let cur = false, seen = -1, e = 0, tick = 0;
  return { start, act(race, c, t) {
    const tr = race.track, out = {}; tick++;
    if (race.phase !== 'race' || race.time < react) return out;
    if (c.mode === 'pit') { const P = c.pit, want = stops[c.stops.length]?.[1] || 'H'; out.right = P.stage === 'in' && P.sel !== want && tick % 8 < 4; out.go = P.stage === 'stop' && !P.result && Math.abs(P.bar - P.zone) < pitErr && tick % 2 === 0; return out; }
    const k = tr.corners.findIndex(z => z.to > c.s); if (k !== seen) { seen = k; e = (r() + r() + r() - 1.5) * 2 * err; }
    const safe = G.safeSpeed(tr, c.s + c.v * lag, race.grip(c)) * push * (1 + e); q.push([t + lag, c.v < safe]); while (q.length && q[0][0] <= t) cur = q.shift()[1];
    out.go = cur; const n = stops[c.stops.length];
    out.pit = !!(n && c.lap >= n[0] && !c.box && tick % 20 < 5); out.drs = c.drs === 'ready' && tick % 10 < 5; out.ers = !c.ersOn && c.ers > .55 && safe > 600 && tick % 20 < 5; return out;
  } };
}
export function run(tr, laps, plans, { seed = 1, dt = 1 / 60, max = 700, opt = {} } = {}) {
  const r = rng(seed), D = plans.map((p, i) => p && driver(p, rng(seed * 97 + i))), race = new G.Race(tr, { laps, rand: r, start: plans.map(p => p?.start || 'M'), ...opt }), log = []; let t = 0;
  if (!plans[1]) race.cars[1].mode = 'cool';
  while (!race.over && t < max && !(!plans[1] && race.cars[0].finish !== null)) { race.step(dt, race.cars.map((c, i) => D[i] ? D[i].act(race, c, t) : {})); t += dt; for (const e of race.drain()) log.push({ ...e, at: race.time }); }
  return { race, log };
}
