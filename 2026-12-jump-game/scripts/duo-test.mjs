// 2P 시험: 서로 주고받는 규칙, 두 사람 동시 키 입력, 터치, 화면 분할, 옛 저장 이어받기. 사용법: node scripts/duo-test.mjs [스크린샷 폴더]
import { createRequire } from 'module'; import path from 'path'; import { fileURLToPath } from 'url'; import { G } from './check.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = 'file://' + path.join(path.dirname(fileURLToPath(import.meta.url)), '..') + '/index.html', out = process.argv[2];
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? '통과' : '실패', n, x); };
// ---- 규칙 ----
const N = () => ({ l: 0, r: 0, j: 0, jp: 0, sp: 0, a: 0, b: 0 }), w = G.makeWorld(0, true);
const two = (x0 = 100, x1 = 116) => [x0, x1].map((x, n) => ({ ...G.newPlayer(x, -G.PH), who: n, face: n ? -1 : 1 })), ev = [[], []];
const run = (ps, n, a = {}, b = {}) => { for (let k = 0; k < n; k++) G.step2(w, ps, [{ ...N(), ...a }, { ...N(), ...b }], ev); };
let ps = two(); run(ps, 1, { a: 1 }); ok('밀치면 날아간다', ps[1].vx > 2 && ps[1].gr < 0, 'vx ' + ps[1].vx.toFixed(1)); run(ps, 60); ok('밀친 거리', ps[1].x - 116 > 20, Math.round(ps[1].x - 116) + 'px');
ps = two(); run(ps, 1, {}, { j: 1, jp: 1 }); run(ps, 10, {}, { j: 1 }); run(ps, 1, { a: 1 }, { j: 1 }); ok('밀치면 모으기가 끊긴다', ps[1].chg === 0);
ps = two(60, 200); run(ps, 1, { a: 1 }); ok('멀면 안 밀린다', ps[1].gr >= 0);
ps = two(); run(ps, 1, { b: 1 }); ok('업기', ps[1].ride === 1); run(ps, 30, { r: 1 }); ok('업힌 채 함께 움직인다', ps[1].x === ps[0].x && ps[0].x > 120 && ps[1].y === ps[0].y - G.PH);
run(ps, 1, { a: 1 }); ok('던지기', !ps[1].ride && ps[1].vy < -5); let hi = 0; for (let k = 0; k < 60; k++) { run(ps, 1); hi = Math.min(hi, ps[1].y); } ok('던진 높이', -hi > 80, Math.round(-hi) + 'px');
ps = two(); run(ps, 1, { b: 1 }); run(ps, 1, {}, { j: 1, jp: 1 }); run(ps, 20, {}, { j: 1 }); run(ps, 1); ok('업힌 사람이 뛰어내린다', !ps[1].ride && ps[1].vy < -2);
ps = two(); run(ps, 1, { b: 1 }); run(ps, 1, { b: 1 }); ok('내려놓기', !ps[1].ride);
ps = two(100, 100); ps[1].y = -80; ps[1].gr = -1; ps[1].from = -80; run(ps, 40); ok('머리 위에 올라탄다', ps[1].ride === 1);
ps = two(100, 130); run(ps, 40, { r: 1 }); ok('걸어서 밀어낸다', ps[1].x > 131 && ps[1].x - ps[0].x >= 10, ps.map(p => Math.round(p.x)).join(' '));
ps = two(); ps[0].slow = 50; run(ps, 20); ok('느려진 시간을 함께 쓴다', ps[0].t === ps[1].t && ps[0].t < 5);
{ // 아무 키나 눌러도 벽 속에 끼거나 값이 깨지지 않는지: 맵마다 임의 입력
  let seed = 3, stuck = 0, nan = 0; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const m of G.CHS) for (let t = 0; t < 9; t++) {
    const W2 = G.makeWorld(m, true), q = [0, 1].map(n => ({ ...G.newPlayer(110 + n * 60, -G.PH), who: G.CHS[(t + n * 4) % 9] })), h = [N(), N()], at = 2 + (r() * (W2.plats.length - 3) | 0), a = W2.plats[at]; if (G.isSolid(a)) q.forEach((p, n) => { p.x = a.x + n * 10; p.y = a.y - G.PH; p.gr = at; });
    let inside = 0; for (let k = 0; k < 1800; k++) { h.forEach(i => { if (r() < .06) { i.l = +(r() < .4); i.r = +(!i.l && r() < .6); } const j = r() < .05 ? 1 - i.j : i.j; i.jp = +(j && !i.j); i.j = j; i.a = +(r() < .02); i.b = +(r() < .02); }); G.step2(W2, q, h, [[], []]);
      for (const p of q) { if (!Number.isFinite(p.x + p.y + p.vx + p.vy) || p.x < 0 || p.x > G.W - G.PW || p.y > 1) nan++; const deep = W2.plats.some(s => G.isSolid(s) && p.x + G.PW > s.x + 2 && p.x < s.x + s.w - 2 && p.y + G.PH > s.y + 3 && p.y < s.y + s.h - 3); inside = deep ? inside + 1 : 0; if (inside > 20) { stuck++; inside = -1e9; } } }
  }
  ok('임의 입력 81판(14만 틱)', !stuck && !nan, `끼임 ${stuck}, 이상값 ${nan}`);
}
// ---- 페이지 ----
const b = await chromium.launch(), errs = []; const watch = p => p.on('pageerror', e => errs.push(e.message));
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); watch(p); await p.goto(url); await p.waitForTimeout(500);
if (out) await p.screenshot({ path: out + '/d-title.png' }); await p.click('#duo-go'); await p.click('#pk0-1'); await p.click('#pk1-4'); await p.click('#pm4'); await p.waitForTimeout(150); if (out) await p.screenshot({ path: out + '/d-pick.png' }); await p.click('#k-go'); await p.waitForTimeout(300);
ok('고른 캐릭터와 맵', JSON.stringify(await p.evaluate('[duo.ps[0].who, duo.ps[1].who, world.mode, world.duo]')) === '[1,4,4,true]'); if (out) await p.screenshot({ path: out + '/d-start.png' });
await p.keyboard.down('KeyD'); await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(150); ok('두 사람 동시 이동', await p.evaluate('inp.r === 1 && inp2.l === 1 && duo.ps[0].x > 118 && duo.ps[1].x < 190')); await p.keyboard.up('KeyD'); await p.keyboard.up('ArrowLeft');
await p.evaluate(() => { duo.ps[0].x = 120; duo.ps[1].x = 138; duo.ps[0].face = 1; duo.ps[0].cd = 0; }); await p.keyboard.press('KeyF'); await p.waitForTimeout(60); ok('F로 밀치기', await p.evaluate('duo.ps[1].safe > 0')); await p.waitForTimeout(1300);
await p.evaluate(() => { duo.ps[1].x = 200; duo.ps[0].x = 185; duo.ps[1].face = -1; duo.ps[1].cd = 0; }); await p.keyboard.press('Slash'); await p.waitForTimeout(60); ok('/로 밀치기', await p.evaluate('duo.ps[0].safe > 0'));
const place = (m, n, who, lift) => p.evaluate(([m, n, who, lift]) => { pick.map = m; pick.who = who; playDuo(); $('banner').classList.remove('on'); const q = world.plats[n]; duo.ps.forEach((p, i) => { if (i && lift === 0) return; p.x = q.x + 4 + i * 14; p.y = q.y - PH; p.gr = n; p.from = p.y; }); if (lift) { duo.ps[1].x = duo.ps[0].x + 12; inp.b = 1; } for (const v of duo.views) { me = v.me; v.camY = camGoal(); } }, [m, n, who, lift]);
await place(4, 10, [3, 4], 1); await p.waitForTimeout(150); if (out) await p.screenshot({ path: out + '/d-lift.png' }); await place(1, 12, [0, 2], 0); await p.waitForTimeout(150); if (out) await p.screenshot({ path: out + '/d-far.png' });
const zz = await p.evaluate(() => { pick.map = 1; pick.who = [6, 9]; playDuo(); const o = duo.ps[1]; o.gr = -1; o.x = 150; o.y = o.from = -1500; o.vy = 0; duo.views[1].camY = -1700; for (let i = 0; i < 40; i++) updateDuo(); return duo.views.map(v => v.zoom); }); ok('떨어지는 쪽 화면만 넓어진다', zz[0] === 1 && zz[1] < .8, zz.map(z => z.toFixed(2)).join(' ')); await p.waitForTimeout(30); if (out) await p.screenshot({ path: out + '/d-fall.png' });
await p.evaluate(() => { const q = world.plats[world.goal]; const o = duo.ps[1]; o.x = q.x + 20; o.y = q.y - PH - 6; o.gr = -1; o.vy = 1; }); await p.waitForTimeout(1700); ok('2P 승리 화면', (await p.locator('#c-name').innerText()) === '2P 승리!', await p.locator('#c-rec').innerText()); if (out) await p.screenshot({ path: out + '/d-win.png' });
await p.click('#c-again'); ok('캐릭터·맵 바꾸기', await p.locator('#pick').isVisible()); await p.click('#k-back'); await p.click('#ch0'); await p.waitForTimeout(100); ok('혼자 하기로 돌아가면 한 화면', await p.evaluate('duo === null && VW === TW && !document.body.classList.contains("duo")'));
await p.evaluate(() => localStorage.setItem('dasi-wiro-1', JSON.stringify({ best: { 0: { t: 100, j: 1, f: 0 }, 1: { t: 1, j: 1, f: 0 }, 2: { t: 1, j: 1, f: 0 }, 3: { t: 1, j: 1, f: 0 }, 4: { t: 9, j: 1, f: 0 } }, run: { v: 1, mode: 0, x: 60, y: -66, gr: 1, t: 0, tick: 50, jumps: 3, falls: 1 }, music: true, sfx: true }))); await p.reload(); await p.waitForTimeout(300);
ok('옛 저장 이어받기', await p.evaluate('save.best[0].t === 100 && !save.best[4] && save.oldTower.t === 9 && save.open && save.run.jumps === 3') && await p.locator('#ch5').isEnabled());
for (const [n, vp] of [['port', { width: 390, height: 844 }], ['land', { width: 844, height: 390 }]]) {
  const c = await b.newContext({ viewport: vp, deviceScaleFactor: 3, hasTouch: true, isMobile: true }), q = await c.newPage(); watch(q); await q.goto(url); await q.waitForTimeout(400); await q.tap('#duo-go'); await q.waitForTimeout(100); if (out) await q.screenshot({ path: `${out}/d-${n}-pick.png` }); await q.tap('#k-go'); await q.waitForTimeout(250);
  const cdp = await c.newCDPSession(q), mid = async (s, id) => { const e = await q.locator(s).boundingBox(); return { x: e.x + e.width / 2, y: e.y + e.height / 2, id }; }, A = await mid('[data-b=r0]', 1), B = await mid('[data-b=j1]', 2);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [A] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [A, B] }); await q.waitForTimeout(250);
  ok('폰에서 두 사람 동시 터치 ' + n, await q.evaluate('inp.r === 1 && duo.ps[1].chg > 5')); await q.evaluate(() => $('banner').classList.remove('on')); await q.waitForTimeout(450); if (out) await q.screenshot({ path: `${out}/d-${n}.png` }); await c.close();
}
ok('오류 없음', !errs.length, errs.join(' / ')); await b.close(); process.exit(bad ? 1 : 0);
