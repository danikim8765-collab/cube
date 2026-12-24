// 실제 키 입력으로 조작, 멈춤, 동시 피트인, 재시작을 확인한다.  node test/keys.cjs [저장 폴더]
const { chromium } = require('playwright'); const path = require('path'); const out = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1366, height: 700 } }); let bad = 0;
  p.on('pageerror', e => { bad++; console.log('ERR', e.message, (e.stack || '').split('\n')[1]); });
  const ok = (n, v) => { if (!v) bad++; console.log(v ? '통과' : '실패', n); }, ev = f => p.evaluate(f), k = p.keyboard;
  await p.goto('file://' + path.join(__dirname, '../../index.html')); await p.waitForTimeout(400);
  const t0 = await ev(() => cfg.team.join()); await k.press('KeyD'); await k.press('ArrowRight'); await k.press('KeyS'); await k.press('ArrowUp'); await k.press('Digit2');
  ok('메뉴에서 두 사람이 팀, 타이어, 서킷 고르기', await ev(t => cfg.team.join() !== t && cfg.team[0] !== cfg.team[1] && cfg.tyre[0] === 'H' && cfg.tyre[1] === 'S' && cfg.track === 1, t0));
  await k.press('KeyM'); ok('M으로 소리 끄기', await ev(() => !cfg.sound)); await k.press('KeyM');
  await k.press('Enter'); await p.waitForFunction(() => G.race?.phase === 'lights', null, { timeout: 20000 });
  await p.waitForFunction(() => G.race.lights >= 1); await k.down('ArrowUp'); await p.waitForFunction(() => G.race.cars[1].jumped, null, { timeout: 5000 }).catch(() => { }); await k.up('ArrowUp');
  ok('소등 전 가속은 부정 출발(2P만)', await ev(() => G.race.cars[1].pen === 3 && G.race.cars[0].pen === 0));
  await p.waitForFunction(() => G.race.phase === 'race', null, { timeout: 25000 });
  await k.down('KeyW'); await k.down('ArrowUp'); await p.waitForFunction(() => G.race.cars.every(c => c.v > 120), null, { timeout: 15000 });
  ok('둘이 동시에 가속', true); ok('출발 반응 시간 기록', await ev(() => G.race.cars[0].react > 0));
  await k.up('ArrowUp'); await p.waitForFunction(() => G.race.cars[1].v < 60, null, { timeout: 15000 }); ok('떼면 멈춘다', true); await k.down('ArrowUp');
  await k.press('Space'); await k.press('Enter'); await p.waitForTimeout(150); ok('Space와 Enter로 ERS', await ev(() => G.race.cars.every(c => c.ersOn || c.ers < .5)));
  await k.press('KeyQ'); await k.press('Period'); await p.waitForTimeout(150); ok('Q와 .로 피트 예약', await ev(() => G.race.cars.every(c => c.box)));
  await k.press('Period'); await p.waitForTimeout(150); ok('다시 누르면 취소', await ev(() => G.race.cars[0].box && !G.race.cars[1].box));
  await k.press('KeyQ'); await p.waitForFunction(() => G.race.cars[0].falls > 0, null, { timeout: 40000 }); ok('계속 누르면 코너에서 탈선', true);
  await p.waitForFunction(() => G.race.cars[0].mode === 'off'); await p.waitForFunction(() => G.race.cars[0].mode === 'race', null, { timeout: 20000 }); ok('스턴이 풀리고 다시 달린다', true);
  await k.press('Escape'); await p.waitForTimeout(100); const a = await ev(() => G.race.time); await p.waitForTimeout(300); ok('Esc로 멈춤', a === await ev(() => G.race.time)); await p.screenshot({ path: out + '/k_pause.png' }); await k.press('Escape');
  await k.up('KeyW'); await k.up('ArrowUp');
  // 두 대를 피트 입구 앞에 세워 동시에 들여보낸다
await ev(() => { const r = G.race, tr = r.track; r.cars.forEach((c, i) => { const s = tr.pit.from - 60 - i * 70; Object.assign(c, { s, prog: s, oldProg: s, v: 150, box: true, lap: 1, mode: 'race', off: null, slide: 0 }); c.used = ['S']; c.tyre.comp = 'S'; }); });
  await k.down('KeyW'); await k.down('ArrowUp');
  await p.waitForFunction(() => G.race.cars.every(c => c.pit), null, { timeout: 15000 }); ok('동시 피트인', true);
  const s0 = await ev(() => G.race.cars.map(c => c.pit.sel).join()); await k.press('KeyD'); await k.press('ArrowLeft'); await p.waitForTimeout(120); ok('좌우 키로 타이어 고르기', s0 !== await ev(() => G.race.cars.map(c => c.pit?.sel).join()));
  await p.waitForFunction(() => G.race.cars.some(c => c.pit?.stage === 'stop' && c.pit.t > .3), null, { timeout: 15000 }); await p.screenshot({ path: out + '/k_twopits.png' });
  await p.waitForFunction(() => G.race.cars.every(c => !c.pit), null, { timeout: 40000 }); ok('아무것도 안 눌러도 출발한다(실수 처리)', await ev(() => G.race.cars.every(c => c.stops.length === 1 && c.stops[0].result === 'miss' && c.tyre.wear < .1)));
  await k.up('KeyW'); await k.up('ArrowUp');
  await k.press('Escape'); await p.click('#restart'); await p.waitForFunction(() => G.race.time === 0 && G.race.phase !== 'race', null, { timeout: 15000 }); ok('처음부터 다시', true);
  await p.waitForTimeout(300); await k.press('Escape'); await p.click('#tomenu'); ok('메뉴로', await ev(() => G.screen === 'menu' && !document.getElementById('menu').hidden));
  await p.click('#rulesb'); await p.waitForTimeout(100); await p.screenshot({ path: out + '/k_rules.png' }); await k.press('Escape'); ok('규칙 창 닫기', await ev(() => document.getElementById('rules').hidden));
  await p.setViewportSize({ width: 700, height: 900 }); await p.waitForTimeout(250); ok('좁은 창에서 가로로 안 넘침', await ev(() => document.getElementById('menu').scrollWidth <= innerWidth + 1)); await p.screenshot({ path: out + '/k_700.png' });
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(250); ok('휴대폰 폭', await ev(() => document.getElementById('menu').scrollWidth <= innerWidth + 1)); await p.screenshot({ path: out + '/k_390.png' });
  console.log(bad ? `실패 ${bad}` : '모두 통과'); await b.close(); process.exit(bad ? 1 : 0);
})();
