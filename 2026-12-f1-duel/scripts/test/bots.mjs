// 자동 운전사로 레이스를 돌려 랩 타임, 타이어 전략, 역전 횟수를 잰다.
import { G } from './load.mjs';
const { TRACK_DEFS, buildTrack, Race, autopilot, COMPOUNDS, wearGrip } = G;
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const NO = { up: false, down: false, left: false, right: false, ers: false, drs: false, pit: false };

// plan: { start:'S', stops:[[랩, 타이어], ...] }, skill: 코너 속도 배율, ers: 부스터 사용 여부
export function run(track, laps, plans, { seed = 1, dt = 1 / 120, max = 600, solo = false, opt = {} } = {}) {
  const r = rng(seed), race = new Race(track, { laps, rand: r, start: plans.map(p => p.start), ...opt });
  const rt = 0.18 + r() * 0.2, st = plans.map(() => ({ react: opt.sameStart ? rt : 0.18 + r() * 0.2, line: 0, lt: 0, pitT: 0 })), log = [];
  if (solo) { race.cars[1].mode = 'cool'; race.cars[1].x = -999; }
  let t = 0;
  while (!race.over && t < max) {
    const inp = race.cars.map((c, i) => {
      const p = plans[i], q = st[i], o = race.other(c);
      if (solo && i === 1) return NO;
      if (race.phase !== 'race') return NO;
      if (race.time < q.react) return NO;
      if (c.mode === 'pit') {
        const tgt = p.stops[c.stops.length]?.[1] || 'M', P = c.pit;
        const out = { ...NO }; q.tick = !q.tick;
        if (P.stage === 'in' && P.sel !== tgt && q.tick) out.right = true;
        if (P.stage === 'stop' && !P.result && Math.abs(P.bar - P.zone) < (p.pitErr ?? 0.03)) out.ers = true;
        return out;
      }
      // 앞차가 가까우면 옆으로 비켜 추월
      const rel = o.prog - c.prog, m = rel - Math.round(rel / track.L) * track.L;
      let want = 0; if (m > -48 && m < 110 && o.mode !== 'pit') { if (!q.side) q.side = o.d > 0 ? -1 : 1; want = 21 * q.side; } else q.side = 0;
      q.line += (want - q.line) * 0.04;
      const g = COMPOUNDS[c.tyre.comp].grip * wearGrip(c.tyre.wear);
      const a = autopilot(track, c, (p.skill || 0.97) + (r() - 0.5) * 0.02, q.line, g);
      const next = p.stops[c.stops.length];
      a.pit = !!(next && c.lap >= next[0] && !c.box && !c.prev.pit);
      a.drs = c.drs === 'ready' && !c.prev.drs;
      a.ers = p.ers !== false && !c.ersOn && c.ers > 0.5 && Math.abs(track.kAt(c.s + 120)) < 1 / 900 && !c.prev.ers;
      return a;
    });
    race.step(dt, inp); t += dt;
    for (const e of race.drain()) log.push({ ...e, at: race.time });
    if (solo && race.cars[0].finish !== null) break;
  }
  return { race, log };
}

if (import.meta.main) {
  for (const d of TRACK_DEFS.filter(d => !process.argv[2] || d.id === process.argv[2])) {
    const tr = buildTrack(d), laps = d.laps[4];
    console.log(`\n== ${d.name} (${laps}랩, ${tr.L | 0}px)`);
    const res = [];
    const F = f => Math.round(laps * f) ;
    for (const [n, start, stops] of [
      ['M-H', 'M', [[F(.42), 'H']]], ['H-M', 'H', [[F(.55), 'M']]], ['S-H', 'S', [[F(.3), 'H']]], ['H-S', 'H', [[F(.66), 'S']]],
      ['S-M', 'S', [[F(.4), 'M']]], ['M-S', 'M', [[F(.58), 'S']]],
      ['S-M-S', 'S', [[F(.3), 'M'], [F(.7), 'S']]], ['S-S-M', 'S', [[F(.3), 'S'], [F(.6), 'M']]], ['S-H-S', 'S', [[F(.24), 'H'], [F(.74), 'S']]], ['무교체 M', 'M', []],
    ]) {
      const { race, log } = run(tr, laps, [{ start, stops }, { start: 'M', stops: [] }], { solo: true, dt: 1 / 90 });
      const c = race.cars[0]; res.push([n, c.total ?? 999, c, log]);
    }
    res.sort((a, b) => a[1] - b[1]);
    for (const [n, t, c] of res) console.log(n.padEnd(8), t.toFixed(1), 'best', c.best?.toFixed(2), 'lane', c.stops.map(s => s.lane?.toFixed(1)).join(','));
  }
}
