// 인쇄용 페이지를 A4 PDF로 만든다 (다시 만들 수 있어서 결과 PDF는 저장소에 올리지 않는다)
//   node scripts/make_print.js         → site/print.html → output/역학과에너지-복습프린트.pdf
//   node scripts/make_print.js learn   → site/learn.html → output/역학과에너지-개념학습지.pdf
const path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const JOBS = { print: ['print.html', '역학과에너지-복습프린트.pdf'], learn: ['learn.html', '역학과에너지-개념학습지.pdf'] };
const [page, pdf] = JOBS[process.argv[2] || 'print'];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + path.join(root, 'site', page), { waitUntil: 'networkidle' });
  await p.evaluate(() => window.printReady);
  await p.evaluate(() => document.fonts.ready);
  const out = path.join(root, 'output', pdf);
  await p.pdf({
    path: out, format: 'A4', printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="width:100%;text-align:center;font-size:8px;color:#8b95a1"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
  });
  await b.close();
  console.log(out);
})();
