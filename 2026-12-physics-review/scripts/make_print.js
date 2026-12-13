// 인쇄용 페이지를 A4 PDF로 만든다 (다시 만들 수 있어서 결과 PDF는 저장소에 올리지 않는다)
//   node scripts/make_print.js         → site/print.html → output/역학과에너지-복습프린트.pdf
//   node scripts/make_print.js learn   → site/learn.html → output/역학과에너지-개념학습지.pdf
//   node scripts/make_print.js orig    → site/print.html?orig → output/역학과에너지-강조30문제-문제지.pdf (강조 문제만)
//   node scripts/make_print.js solve   → site/solve.html → output/역학과에너지-강조문제풀이노트.pdf
//     (풀이 노트는 두 번 만든다: 한 번 찍어 '문제 n/30'이 몇 쪽에 있는지 pdftotext로 찾고, 표에 쪽 번호를 넣어 다시 찍는다)
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const JOBS = { print: ['print.html', '역학과에너지-복습프린트.pdf'], learn: ['learn.html', '역학과에너지-개념학습지.pdf'], solve: ['solve.html', '역학과에너지-강조문제풀이노트.pdf'], orig: ['print.html?orig', '역학과에너지-강조30문제-문제지.pdf'] };
const [page, pdf] = JOBS[process.argv[2] || 'print'];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + path.join(root, 'site', page), { waitUntil: 'networkidle' });
  await p.evaluate(() => window.printReady);
  await p.evaluate(() => document.fonts.ready);
  const out = path.join(root, 'output', pdf);
  const make = () => p.pdf({
    path: out, format: 'A4', printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="width:100%;text-align:center;font-size:8px;color:#8b95a1"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
  });
  await make();
  if (await p.evaluate(() => typeof window.setPages === 'function')) {
    const txt = execFileSync('pdftotext', ['-layout', out, '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
    const pages = [];
    txt.split('\f').forEach((pg, i) => { for (const m of pg.matchAll(/문제 (\d+)\/\d+/g)) pages[m[1] - 1] ??= i + 1; });
    await p.evaluate(ps => window.setPages(ps), pages);
    await make();
  }
  await b.close();
  console.log(out);
})();
