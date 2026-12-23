// 진짜 브라우저에서 빌드된 index.html을 자동 운전으로 완주시키고, 고비마다 화면을 찍는다.
//   node test/browser.cjs [서킷 0~2] [저장 폴더] [팀1,팀2] [가로x세로]
const { chromium } = require('playwright'); const path = require('path');
const [, , tk = '0', out = '/tmp', tm = 'jebi,dongbaek', size = '1440x780'] = process.argv; const [w, h] = size.split('x').map(Number);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: w, height: h } }); let err = 0;
  p.on('pageerror', e => { err++; console.log('ERR', e.message, (e.stack || '').split('\n')[1]); });
  await p.addInitScript(([k, t]) => localStorage.setItem('matsu-gp', JSON.stringify({ team: t.split(','), tyre: ['M', 'S'], track: +k, len: 3 })), [tk, tm]);
  await p.goto('file://' + path.join(__dirname, '../../index.html')); await p.waitForTimeout(500);
  const shot = n => p.screenshot({ path: `${out}/r${tk}_${n}.png` });
  await p.keyboard.press('Enter'); await p.waitForFunction(() => G.screen === 'race');
  // 시뮬레이션을 빨리 감는다
  await p.evaluate(() => {
    G.paused = true; let tick = 0; G.ff = (cond, max = 60) => {
      const r = G.race; for (let k = 0; k < max * 120; k++) {
        if (cond(r)) return true; tick++;
        const inp = r.cars.map((c, i) => {
          if (r.phase !== 'race') return {}; const q = c.pit, o = r.cars[1 - i];
          if (q) return { right: q.stage === 'in' && q.sel !== 'H' && tick % 20 < 9, ers: q.stage === 'stop' && !q.result && (G.want[i] === 'miss' ? Math.abs(q.bar - q.zone) > .25 && q.t > .5 : Math.abs(q.bar - q.zone) < .04) };
          const m = o.prog - c.prog, near = m > -50 && m < 110 ? (i ? 20 : -20) : 0;
          const a = autopilot(r.track, c, i ? .955 : .97, near, r.grip(c)); a.ers = !c.ersOn && c.ers > .6 && tick % 40 < 5; a.drs = c.drs === 'ready' && tick % 10 < 5; a.pit = !c.box && c.stops.length === 0 && c.lap >= (i ? 4 : 5) && tick % 30 < 5; return a;
        });
        r.step(1 / 120, inp); view.fx(r, 1 / 120); const ev = r.drain(); ev.forEach(e => { if (e.type === 'pitIn') r.cars[e.car].pit.kind = G.kind[e.car]; onEvent(e); }); if (k % 6 === 0) { G.now += .05; view.draw(r, .05, G.now); } hudFast(r);
      } return false;
    };
    window.hudFast = () => { }; G.want = ['perfect', 'miss']; G.kind = [0, 1]; G.show = () => { hud(.03); hud(.03); view.draw(G.race, .03, G.now); };
  });
  const to = async (n, f, max) => { const ok = await p.evaluate(([s, m]) => { const v = G.ff(eval(s), m); for (let i = 0; i < 6; i++) G.show(); return v; }, [f, max]); if (!ok) { err++; console.log('도달 실패', n); } await shot(n); };
  await to('1race', 'r=>r.time>9.5');
  await to('2pitin', 'r=>r.cars.some(c=>c.pit&&c.pit.stage==="in"&&c.pit.u>330)', 120);
  await to('3bar', 'r=>r.cars.some(c=>c.pit&&c.pit.stage==="stop"&&c.pit.t>.45)');
  await to('4miss', 'r=>r.cars[1].pit&&r.cars[1].pit.result&&r.cars[1].pit.t>2.0');
  await to('5drs', 'r=>r.cars.some(c=>c.drs==="open")||r.cars.some(c=>c.ersOn&&c.lap>6)', 90);
  await to('6end', 'r=>r.over', 300);
  await p.evaluate(() => { showResult(); }); await p.waitForTimeout(200); await shot('7result');
  console.log('서킷', tk, '오류', err, await p.evaluate(() => JSON.stringify({ t: G.race.cars.map(c => +c.total.toFixed(1)), stops: G.race.cars.map(c => c.stops.map(s => s.result)), lead: G.race.leadChanges })));
  await b.close(); process.exit(err ? 1 : 0);
})();
