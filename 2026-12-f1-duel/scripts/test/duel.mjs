import { G } from './load.mjs'; import { run, rng } from './bots.mjs';
const { TRACK_DEFS, buildTrack } = G;
const strat = [['M', .42, 'H'], ['H', .55, 'M'], ['S', .3, 'H'], ['H', .66, 'S'], ['S', .4, 'M'], ['M', .56, 'S']];
const mk = (r, laps, skill) => { const s = strat[Math.floor(r() * strat.length)]; return { start: s[0], stops: [[Math.max(1, Math.round(laps * s[1] + (r() - .5) * 2)), s[2]]], skill, pitErr: r() < .5 ? .05 : .16 }; };
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
const only = process.argv[2], N = +(process.argv[3] || 14), lv = process.argv[4];
for (const d of TRACK_DEFS.filter(d => !only || d.id === only)) {
  const tr = buildTrack(d), laps = d.laps[4];
  for (const [lab, s0, s1] of [['동급', .97, .97], ['1P 약간 우세', .97, .95], ['1P 크게 우세', .97, .91]]) {
    if (lv && !lab.includes(lv)) continue;
    const w = [0, 0], lc = [], gap = [], bump = [], drs = [], wall = []; let stuck = 0, late = 0;
    for (let k = 0; k < N; k++) {
      const r = rng(k * 77 + 5), { race, log } = run(tr, laps, [mk(r, laps, s0), mk(r, laps, s1)], { seed: k + 1, dt: 1 / 60 });
      if (!race.over) { stuck++; continue; }
      w[race.winner]++; lc.push(race.leadChanges); gap.push(Math.abs(race.cars[0].total - race.cars[1].total));
      bump.push(log.filter(e => e.type === 'bump').length); wall.push(log.filter(e => e.type === 'wall').length);
      drs.push(log.filter(e => e.type === 'drsOpen').length);
      if (log.some(e => e.type === 'lead' && e.at > race.firstFinish * .75)) late++;
    }
    console.log(d.name, lab, '승', w.join(':'), '선두교체', avg(lc).toFixed(1), '차이', avg(gap).toFixed(1) + 's', '접전(<2s)', gap.filter(g => g < 2).length, '후반역전', late, 'DRS', avg(drs).toFixed(1), '접촉', avg(bump).toFixed(1), '벽', avg(wall).toFixed(1), '미완주', stuck);
  }
}
