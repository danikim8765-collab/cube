// 실제 페이지 시험: 키보드, 터치, 저장, 이어하기, 모든 챕터와 두 탑 완주. 사용법: node scripts/play-test.mjs [스크린샷 폴더]
import { createRequire } from 'module'; import path from 'path'; import { fileURLToPath } from 'url'; import { solve, replay } from './check.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), url = 'file://' + root + '/index.html', out = process.argv[2];
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? '통과' : '실패', n, x); };
const b = await chromium.launch(), errs = [], watch = p => p.on('pageerror', e => errs.push(e.message));
const p = await b.newPage({ viewport: { width: 1000, height: 640 } }); watch(p);
await p.goto(url); await p.waitForTimeout(600); if (out) await p.screenshot({ path: out + '/title.png' });
ok('하드 모드 잠김', await p.locator('#ch5').isDisabled());
await p.click('#ch0'); await p.waitForTimeout(200); await p.keyboard.down('ArrowRight'); await p.keyboard.down('Space'); await p.waitForTimeout(350);
const chg = await p.evaluate('me.chg'); await p.keyboard.up('Space'); await p.waitForTimeout(120);
ok('키보드로 모아 점프', chg > 10 && await p.evaluate('me.jumps===1 && me.vx>1'), '모으기 ' + chg);
await p.keyboard.press('Space'); await p.waitForTimeout(60); ok('공중 물 분사', await p.evaluate('me.sk===0')); await p.keyboard.up('ArrowRight'); await p.waitForTimeout(1500);
const at = await p.evaluate('[me.x, me.jumps]'); await p.keyboard.press('Escape'); await p.waitForTimeout(80); ok('일시정지', await p.locator('#pause').isVisible()); if (out) await p.screenshot({ path: out + '/pause.png' });
await p.reload(); await p.waitForTimeout(300); await p.click('#t-go'); await p.waitForTimeout(80); const at2 = await p.evaluate('[me.x, me.jumps]'); ok('새로 고침 후 이어하기', Math.abs(at[0] - at2[0]) < 1 && at[1] === at2[1], JSON.stringify([at, at2]));
for (const c of [0, 1, 2, 3, 4, 6, 7, 8, 9]) {
  await p.evaluate(c => play(c), c); await p.keyboard.down('ArrowRight'); await p.keyboard.down('Space'); await p.waitForTimeout(700); await p.keyboard.up('Space'); await p.waitForTimeout(80);
  const v0 = await p.evaluate('me.vx'); await p.keyboard.up('ArrowRight'); await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(480); const v = await p.evaluate('[me.vx, me.gr]'); await p.keyboard.up('ArrowLeft');
  ok('공중 방향 전환 ' + (c + 1) + '챕터', v0 > 1 && v[0] < -1 && v[1] < 0, v0.toFixed(1) + ' → ' + v[0].toFixed(1));
}
const wall = await p.evaluate(() => { play(1); me.gr = -1; me.x = 300; me.y = -540; me.vx = 2; const go = (i, n) => { for (let k = 0; k < n; k++) step(world, me, { l: 0, r: 1, j: 0, jp: 0, sp: 0, ...i }, []); }; go({}, 8); const c = me.cling > 0; go({ j: 1, jp: 1 }, 1); go({ j: 1 }, 25); go({}, 15); return [c, me.vx]; });
ok('벽 쪽을 누른 채 벽 점프', wall[0] && wall[1] < -1.5, JSON.stringify(wall));
// ---- 떨어질 때 시야: 넓어져서 아래 발판이 보이고, 착지하면 돌아온다. 평범한 점프에서는 그대로 ----
const cam = await p.evaluate(() => {
  const air = (m, x, h) => { play(m); held.clear(); me.gr = -1; me.x = x; me.y = me.from = -h; me.vy = 0; camY = camGoal(); };
  const below = () => { const f = me.y + PH, end = camY + (VH - pad) / zoom; return world.plats.filter(q => q.y > f && q.y < end).length; };
  const go = n => { for (let i = 0; i < n; i++) { [inp.l, inp.r, inp.j, inp.jp, inp.sp] = [0, 0, 0, 0, 0]; update(); } };
  air(1, 150, 1500); const b0 = below(); go(40); const z = zoom, b1 = below(), room = camY + (VH - pad) / zoom - me.y; let k = 0; while (me.gr < 0 && k++ < 900) go(1); go(150); const back = zoom;
  play(0); let low = 1; const s = (j, jp) => { [inp.l, inp.r, inp.j, inp.jp, inp.sp] = [0, 0, j, jp, 0]; update(); low = Math.min(low, zoom); }; s(1, 1); for (let i = 0; i < 38; i++) s(1, 0); for (let i = 0; i < 90; i++) s(0, 0);
  return { z, b0, b1, room, back, low, jumped: me.jumps };
});
ok('떨어지면 넓게 보인다', cam.z < .75 && cam.b1 > cam.b0 && cam.room > 220, `배율 ${cam.z.toFixed(2)}, 아래 발판 ${cam.b0}개 → ${cam.b1}개, 아래로 ${Math.round(cam.room)}px`);
ok('착지하면 원래 크기', cam.back === 1); ok('평범한 점프는 그대로', cam.low === 1 && cam.jumped === 1);
// ---- 새 기술 ----
const sk = await p.evaluate(() => {
  const I = (o = {}) => ({ l: 0, r: 0, j: 0, jp: 0, sp: 0, ...o }), at = (m, x, h, vy = 0) => { play(m); me.gr = -1; me.x = x; me.y = me.from = me.slamY = -h; me.vy = vy; }, go = (i, n = 1) => { for (let k = 0; k < n; k++) step(world, me, I(i), []); };
  at(6, 90, 200); go({ j: 1, jp: 1 }); const hook = !!me.rope; go({ j: 1, r: 1 }, 30); const held1 = !!me.rope; go(); const off = !me.rope && me.vy < -2;
  play(7); const x0 = me.x, y0 = me.y; go({ j: 1, jp: 1 }); go({ j: 1 }, 38); go({ r: 1 }, 40); const away = Math.hypot(me.x - x0, me.y - y0); go({ jp: 1, j: 1 }); const back = Math.abs(me.x - x0) < 1 && me.y === y0 && me.rw > 0;
  at(8, 60, 740); const y1 = me.y; go({ r: 1, j: 1, jp: 1 }); go({ r: 1, j: 1 }, 30); const plane = me.x > 130 && Math.abs(me.y - y1) < 3;
  const bounce = h => { at(9, 280, h); go({ j: 1, jp: 1 }); for (let k = 0; k < 200 && me.vy >= 0; k++) go(); return -me.vy; };
  return { hook, held1, off, away, back, plane, lo: bounce(20), hi: bounce(100) };
});
ok('갈고리: 걸고 매달리고 놓기', sk.hook && sk.held1 && sk.off); ok('되감기: 뛴 자리로', sk.away > 30 && sk.back); ok('종이비행기: 수평 비행', sk.plane); ok('내려찍기: 높을수록 높이 튄다', sk.hi > sk.lo && sk.lo > 4, `${sk.lo.toFixed(1)} < ${sk.hi.toFixed(1)}`);
for (const m of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
  const r = replay(solve(m)).rec.map(i => [i.l, i.r, i.j, i.jp, i.sp].map(Number).join('')).join(' ');
  await p.evaluate(() => title()); if (m === 5) ok('다섯 챕터 완주 후 하드 모드 열림', await p.locator('#ch5').isEnabled()); if (m === 10) ok('새 챕터 완주 후 두 번째 탑 열림', await p.locator('#ch10').isEnabled());
  await p.click('#ch' + m);
  const done = await p.evaluate(([m, r]) => { play(m); for (const s of r.split(' ')) { [inp.l, inp.r, inp.j, inp.jp, inp.sp] = [...s].map(Number); if (state !== 'play') break; update(); } return state === 'clear'; }, [m, r]);
  await p.waitForTimeout(1600); ok('페이지에서 완주 ' + m, done && await p.locator('#clear').isVisible(), await p.locator('#c-rec').innerText()); if (out && (m === 3 || m === 1)) await p.screenshot({ path: `${out}/clear${m}.png` });
}
for (const [n, vp] of [['phone', { width: 390, height: 844 }], ['land', { width: 844, height: 390 }], ['small', { width: 360, height: 640 }]]) {
  const c = await b.newContext({ viewport: vp, deviceScaleFactor: 3, hasTouch: true, isMobile: true }), q = await c.newPage(); watch(q); await q.goto(url); await q.waitForTimeout(500);
  if (out) await q.screenshot({ path: `${out}/${n}-title.png` });
  await q.evaluate(() => play(2)); await q.waitForTimeout(200); const cdp = await c.newCDPSession(q), mid = async s => { const e = await q.locator(s).boundingBox(); return { x: e.x + e.width / 2, y: e.y + e.height / 2 }; };
  const R = await mid('[data-b=r]'), J = await mid('[data-b=j]');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...R, id: 1 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...R, id: 1 }, { ...J, id: 2 }] }); await q.waitForTimeout(400);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ ...J, id: 2 }] }); await q.waitForTimeout(150); const v = await q.evaluate('[me.jumps, me.vx, inp.r]'); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  ok('두 손가락 터치 ' + n, v[0] === 1 && v[1] > 1 && v[2] === 1, JSON.stringify(v)); if (out) await q.screenshot({ path: `${out}/${n}.png` });
  ok('가로 넘침 없음 ' + n, await q.evaluate('document.documentElement.scrollWidth <= innerWidth')); await c.close();
}
if (out) { await p.evaluate(() => { play(5); const n = world.plats.findIndex(q => q.y === -world.tops[0]); me.gr = n; me.x = 95; me.y = world.plats[n].y - PH; me.from = me.y; camY = camGoal() - 50; $('banner').classList.remove('on'); }); await p.waitForTimeout(120); await p.screenshot({ path: out + '/tower.png' }); }
const fps = await p.evaluate(() => { play(5); const t = performance.now(); for (let i = 0; i < 120; i++) { update(); render(); } return (performance.now() - t) / 120; }); ok('한 프레임 계산 시간', fps < 12, fps.toFixed(1) + 'ms');
ok('오류 없음', !errs.length, errs.join(' / ')); await b.close(); process.exit(bad ? 1 : 0);
