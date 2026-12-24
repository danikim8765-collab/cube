// 화면 점검: node scripts/shots.js <저장 폴더>. 시범 모드로 레벨을 돌려 장면을 찍고 오류를 모은다.
const { chromium } = require('playwright'), path = require('path'), out = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), url = 'file://' + path.resolve(__dirname, '../index.html'), errs = [];
  const page = async (w, h, o = {}) => { const p = await b.newPage({ viewport: { width: w, height: h }, ...o }); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errs.push(m.text())); await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(900); return p; };
  await Promise.all([
    (async () => { const p = await page(1100, 640); await p.screenshot({ path: `${out}/menu.png` }); await p.click('#bSet'); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/settings.png` }); })(),
    (async () => { const p = await page(390, 780); await p.screenshot({ path: `${out}/phone.png` }); await p.click('#bPlay'); await p.waitForTimeout(4500); await p.screenshot({ path: `${out}/phone-play.png` }); })(),
  ]);
  const jobs = process.argv[3] === 'ship' ? [[0, 3], [1, 2], [2, 4], [3, 4], [4, 4]] : [[0, 1], [1, 1], [2, 0], [2, 3], [3, 1], [3, 5], [4, 1], [4, 3], [4, 7]]; // [곡, 섹션] 시범 플레이 장면을 세 탭이 나눠 찍는다
  await Promise.all([0, 1, 2].map(async () => { const p = await page(1000, 580); let q; while ((q = jobs.shift())) {
    await p.evaluate(([i, j]) => { document.querySelectorAll('.card')[i].click(); const L = __game.lev(i), c = L.cps.filter(c => c.t < L.secs[j].t0 + 9).pop(); __game.start({ demo: true, from: c }); }, q); await p.waitForTimeout(4200); await p.screenshot({ path: `${out}/play-${q[0]}-${q[1]}.png` }); await p.evaluate(() => { document.getElementById('bPause').click(); document.getElementById('bQuit').click(); }); } }));
  console.log(errs.length ? errs : '오류 없음'); await b.close();
})();
