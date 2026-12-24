// 연습 모드 체크포인트 만들기(Z), 지우기(X) 확인: node scripts/marks.js [사진 폴더]
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), url = 'file://' + path.resolve(__dirname, '../index.html'); let bad = 0;
  const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? '통과' : '실패', n, x); };
  const open = async () => { const p = await (await b.newContext({ viewport: { width: 800, height: 460 } })).newPage(); p.on('pageerror', e => { bad++; console.log('오류', e.message); }); await p.addInitScript(() => { localStorage.setItem('kungjjak-dash-v1', '{"vol":0}'); Object.defineProperty(AudioContext.prototype, 'outputLatency', { get: () => .12 }); const f = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (at, o) { if (this.buffer.duration > 30) window.S = { at, o }; return f.apply(this, arguments); }; }); await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(400); return p; };
  const at = (p, t) => p.waitForFunction(t => __game.view === 'play' && !__game.G.attract && __game.G.st.t >= t && !__game.G.wait, t, { polling: 20 }), T = p => p.evaluate(() => __game.G.marks.map(c => c.t));
  const die = async p => { const g = await p.evaluateHandle(() => __game.G); await p.evaluate(() => { __game.G.st.dead = true; __game.G.deadAt = performance.now(); }); await p.waitForFunction(g => __game.G !== g, g); return p.evaluate(() => __game.G.from && __game.G.from.t); };
  await Promise.all([
    (async () => { const p = await open(); await p.click('#bPractice'); await at(p, 1); await p.keyboard.press('z'); await at(p, 2.2); await p.keyboard.press('z'); let m = await T(p); ok('Z로 두 개 만들기', m.length === 2, m.join(', '));
      if (process.argv[2]) await p.screenshot({ path: `${process.argv[2]}/marks.png` });
      await at(p, 2.9); ok('죽으면 마지막 체크포인트에서', await die(p) === m[1]);
      const r = await p.evaluate(() => new Promise(done => { const g = __game.G, t0 = performance.now(); g.st.dead = true; g.deadAt = t0; const f = () => { const G = __game.G; if (G !== g && G.st.t > G.from.t) { const spb = 60 / G.L.bpm; return done({ ms: performance.now() - t0, off: (S.o - (G.b0 * spb + S.at - G.a0)) * 1000, lead: (S.at - G.a0) * 1000 }); } requestAnimationFrame(f); }; f(); }));
      ok('죽고 다시 움직이기까지 0.35초 안', r.ms < 350, r.ms.toFixed(0) + 'ms'); ok('소리 지연 120ms여도 박자 일치', Math.abs(r.off) < 1 && r.lead > 120, JSON.stringify(r)); await p.keyboard.press('x'); ok('X로 마지막 것 지우기', (await T(p)).join() === String(m[0])); ok('그다음은 앞 체크포인트에서', await die(p) === m[0]);
      await p.keyboard.press('x'); ok('모두 지우면 처음부터', (await T(p)).length === 0 && await die(p) === null); await at(p, .5); await p.click('#bMark'); ok('화면 버튼으로 만들기', (await T(p)).length === 1); const f = await p.evaluate(() => __game.G.st.ground); ok('화면 버튼은 점프가 아님', f); await p.click('#bUnmark'); ok('화면 버튼으로 지우기', (await T(p)).length === 0);
      await p.keyboard.press('Escape'); await p.click('#bMode'); await at(p, 1); await p.keyboard.press('z'); ok('실전에서는 안 만들어짐', (await T(p)).length === 0 && !await p.isVisible('#marks')); })(),
    (async () => { const p = await open(); // 공중과 화살 구간에서도 그 상태 그대로 돌아온다
      await p.evaluate(() => { const L = __game.lev(1); document.querySelectorAll('.card')[1].click(); __game.start({ practice: true, from: L.cps.filter(c => c.mode === 'wave')[0] }); }); await p.waitForFunction(() => __game.view === 'play' && !__game.G.wait && __game.G.st.t > __game.G.b0);
      await p.keyboard.down('Space'); await p.waitForTimeout(120); await p.keyboard.press('z'); const c = await p.evaluate(() => { const m = __game.G.marks[0]; return m && { t: m.t, y: m.y, mode: m.mode }; }); ok('화살 구간에서 만들기', c && c.mode === 'wave', JSON.stringify(c)); const t = await die(p); const s = await p.evaluate(() => ({ y: __game.G.from.y, h: __game.G.st.held, d: __game.G.st.y - __game.G.from.y - (__game.G.st.t - __game.G.from.t) * __game.G.L.secs[__game.G.st.sec].sl })); ok('같은 높이, 누른 상태 유지', c && t === c.t && s.y === c.y && s.h && Math.abs(s.d) < 1e-6, JSON.stringify(s)); await p.keyboard.up('Space'); ok('떼면 풀림', !await p.evaluate(() => __game.G.held.size)); })(),
  ]);
  console.log(bad ? '문제 있음' : '전부 통과'); await b.close(); process.exitCode = bad ? 1 : 0;
})();
