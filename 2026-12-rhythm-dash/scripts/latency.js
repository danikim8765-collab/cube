// 누른 뒤 캐릭터가 반응하기까지 걸리는 시간을 잰다: node scripts/latency.js (두 조건을 동시에, 20초쯤)
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), url = 'file://' + path.resolve(__dirname, '../index.html'); let bad = 0;
  const go = async (name, rough) => {
    const p = await (await b.newContext({ viewport: { width: 520, height: 320 } })).newPage(); p.on('pageerror', e => { bad++; console.log(e.message); });
    await p.addInitScript(rough => { localStorage.setItem('kungjjak-dash-v1', JSON.stringify({ lite: true, vol: 0 }));
      if (rough) { // 실제 기기처럼: 소리 시계는 20ms씩 끊겨 오르고, 소리 지연 보고값은 수시로 바뀐다
        const D = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime').get; Object.defineProperty(AudioContext.prototype, 'currentTime', { get() { return Math.floor(D.call(this) / .02) * .02; } });
        Object.defineProperty(AudioContext.prototype, 'outputLatency', { get() { return .06 + .05 * Math.sin(Math.floor(performance.now() / 180) * 2.1); } }); } }, rough);
    await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500); await p.click('#bPlay'); await p.waitForFunction(() => __game.view === 'play');
    await p.evaluate(() => { const T = window.T = { d: [], back: 0, stall: 0, n: 0, big: 0, fr: [] }; let t0 = 0, lb = -9, ln = 0, g = null; addEventListener('keydown', e => { if (e.code === 'Space') { t0 = e.timeStamp; T.w = (T.w || []).concat(performance.now() - t0); T.in = true; Promise.resolve().then(() => setTimeout(() => T.in = false)); } }, true); const fx = __game.R.fx; __game.R.fx = (k, ...a) => { if (k === 'jump' && t0) { T.d.push(performance.now() - t0); T.h = (T.h || 0) + (T.in ? 1 : 0); t0 = 0; } fx(k, ...a); };
      const f = n => { requestAnimationFrame(f); const G = __game.G; if (__game.view !== 'play' || G.st.dead || G.beat < .2) { lb = -9; return; } const b = __game.beatAt(n); if (g === G && lb > -9) { T.n++; const step = (b - lb) * 60000 / G.L.bpm, real = n - ln; T.fr.push(real); if (step < 0) T.back++; if (Math.abs(step - real) > 8) T.big++; } g = G; lb = b; ln = n; }; requestAnimationFrame(f); });
    for (let r = 0; r < 5; r++) { await p.keyboard.press('KeyR'); await p.waitForFunction(() => __game.G.st.t > .3 && __game.G.st.t < 1.5); for (let k = 0; k < 3; k++) { await p.keyboard.down('Space'); await p.waitForTimeout(60); await p.keyboard.up('Space'); await p.waitForTimeout(430 + k * 7); } }
    const T = await p.evaluate(() => T), s = T.d.sort((a, b) => a - b), q = u => s[Math.floor((s.length - 1) * u)].toFixed(1), fr = T.fr.sort((a, b) => a - b);
    console.log(`${name}: 반응 중앙값 ${q(.5)}ms, 상위 10% ${q(.9)}ms, 최대 ${q(1)}ms (${s.length}번, 누른 즉시 반영 ${T.h || 0}번, 브라우저가 입력을 전달하는 데 ${T.w.sort((a, b) => a - b)[T.w.length >> 1].toFixed(1)}ms) | 시계가 거꾸로 간 프레임 ${T.back}, 8ms 넘게 튄 프레임 ${T.big} / ${T.n} | 프레임 ${fr[fr.length >> 1].toFixed(1)}ms`);
    if (T.back || T.big > T.n * .02 || +q(.9) > 40) bad++;
  };
  await Promise.all([go('이상적인 기기', false), go('거친 기기', true)]); console.log(bad ? '문제 있음' : '통과'); await b.close(); process.exitCode = bad ? 1 : 0;
})();
