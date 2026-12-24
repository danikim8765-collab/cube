// 실제 키 입력으로 브라우저에서 플레이한다: node scripts/play.js. 세 탭을 동시에 돌려 50초쯤 걸린다.
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), url = 'file://' + path.resolve(__dirname, '../index.html'); let bad = 0;
  const page = async name => { const c = await b.newContext({ viewport: { width: 520, height: 320 } }), p = await c.newPage(); p.on('pageerror', e => { bad++; console.log(name, '오류', e.message); }); await p.addInitScript(() => localStorage.setItem('kungjjak-dash-v1', JSON.stringify({ lite: true, vol: 0 }))); await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500); return p; };
  // 브라우저는 입력을 프레임 직전에 몰아서 전달하고 눌린 시각을 함께 준다. 봇도 똑같이 한다(jit: 흔들림 ms)
  const bot = (p, jit = 0) => p.evaluate(jit => { let k = 0, run = null; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(n => { feed(n); f(n); });
    function feed(n) { const { G, view, beatAt } = __game; if (view !== 'play' || !G || G.attract || G.demo) return; const I = G.L.inputs; if (G !== run) { run = G; k = 0; while (k < I.length && I[k].t < G.st.t - 1e-6) k++; } const spb = 60 / G.L.bpm, now = beatAt(n); let j = 0;
      while (k < I.length && I[k].t + (j = Math.sin(k * 7.3) * jit / 1000 / spb) <= now) { const e = new KeyboardEvent(I[k].d ? 'keydown' : 'keyup', { code: 'Space', bubbles: true }); Object.defineProperty(e, 'timeStamp', { value: n + (I[k].t + j - now) * spb * 1000 }); dispatchEvent(e); k++; } } }, jit);
  const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? '통과' : '실패', n, x); };
  // 긴 곡은 앞 절반과 뒤 절반을 나눠 동시에 돌린다
  const half = async (i, second, jit) => { const n = `키 입력 ${second ? '뒤' : '앞'} 절반(${i}번 곡, 흔들림 ${jit}ms)`, p = await page(n); await p.click(`.card[data-i="${i}"]`); await bot(p, jit);
    await p.evaluate(([i, s]) => { const L = __game.lev(i), c = L.cps.filter(c => c.t < L.end / 2).pop(); __game.start(s ? { from: c } : {}); }, [i, second]);
    const r = await p.waitForFunction(s => { const { G, view } = __game; if (G.st.dead) return '죽음 ' + G.st.t.toFixed(2) + ' ' + G.st.why + ' ' + G.st.mode; return s ? view === 'result' && '끝' : G.st.t > G.L.end / 2 && '끝'; }, second, { timeout: 70000, polling: 50 }).then(h => h.jsonValue()).catch(() => '시간 초과');
    ok(n, r === '끝', r + ' ' + await p.evaluate(() => { const e = __game.G.err || []; return `판정 ${e.length}개, 최대 콤보 ${__game.G.max}, 오차 ${Math.min(...e).toFixed(1)}~${Math.max(...e).toFixed(1)}ms`; })); if (second && process.argv[2]) await p.screenshot({ path: `${process.argv[2]}/result.png` }); };
  const flow = async () => { const p = await page('흐름'); const g = f => p.evaluate(f);
    await p.click('#bPlay'); await p.waitForFunction(() => __game.G.attempt >= 2, null, { timeout: 15000 }); ok('가만히 있으면 죽고 다시 시작', true);
    await p.keyboard.press('Escape'); ok('일시정지', await g(() => __game.view) === 'pause'); const b0 = await g(() => __game.G.beat); await p.waitForTimeout(400); ok('멈춘 동안 안 움직임', b0 === await g(() => __game.G.beat));
    await p.click('#bResume'); await p.waitForTimeout(1700); ok('이어서', await g(() => __game.view) === 'play');
    await p.keyboard.press('Escape'); await p.click('#bMode'); await bot(p); await p.waitForFunction(() => __game.G.practice && __game.G.st.t > 14, null, { timeout: 15000 });
    await g(() => { __game.G.st.dead = true; __game.G.deadAt = performance.now(); }); await p.waitForTimeout(1300); const f = await g(() => __game.G.from && __game.G.from.t); ok('연습은 체크포인트에서 다시', f > 5, f + '박'); const t0 = await g(() => __game.G.st.t); await p.waitForTimeout(4000); ok('체크포인트 뒤로 계속 생존', await g(() => !__game.G.st.dead && __game.G.st.t) > t0 + 5);
    await p.keyboard.press('Escape'); await p.click('#bQuit'); ok('메뉴로', await g(() => __game.view) === 'menu'); };
  await Promise.all([half(4, false, 12), half(4, true, 0), flow()]); console.log(bad ? '문제 있음' : '전부 통과'); await b.close(); process.exit(bad ? 1 : 0);
})();
