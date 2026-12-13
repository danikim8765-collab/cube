// site/print.html 을 A4 PDF로 만든다: node scripts/make_print.js
// 결과: output/역학과에너지-복습프린트.pdf (다시 만들 수 있어서 저장소에는 올리지 않는다)
const path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + path.join(root, 'site/print.html'), { waitUntil: 'networkidle' });
  await p.evaluate(() => window.printReady);
  await p.evaluate(() => document.fonts.ready);
  const out = path.join(root, 'output/역학과에너지-복습프린트.pdf');
  await p.pdf({
    path: out, format: 'A4', printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="width:100%;text-align:center;font-size:8px;color:#8b95a1"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
  });
  await b.close();
  console.log(out);
})();
