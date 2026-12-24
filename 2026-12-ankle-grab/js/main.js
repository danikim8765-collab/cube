// 메뉴, 입력, 라운드 진행
(function (G) {
  'use strict';
  const $ = s => document.querySelector(s), ui = $('#ui'), cv = $('#cv'), AU = G.audio, T = G.TEAM, ACT = ['l', 'r', 'j', 'h', 's'];
  const store = { get(k, d) { try { const v = localStorage.getItem('ankle.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('ankle.' + k, JSON.stringify(v)); } catch (e) { /* 저장이 막힌 환경 */ } } };
  const DEF = JSON.parse(JSON.stringify(G.KEYS));
  { const k = store.get('keys', null); if (Array.isArray(k) && k.length === 2 && k.every(o => o && ACT.every(a => typeof o[a] === 'string'))) G.KEYS = k; }
  const LB = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: '스페이스', Slash: '/ ?', Period: '.', Comma: ',', Semicolon: ';', Quote: "'", Enter: '엔터', ShiftRight: '오른쪽 시프트', ShiftLeft: '왼쪽 시프트', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`', Tab: '탭', Backspace: '지우기', ControlLeft: '왼쪽 컨트롤', ControlRight: '오른쪽 컨트롤', AltLeft: '왼쪽 알트', AltRight: '오른쪽 알트' };
  G.keyLabel = c => LB[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, '숫자판 ');

  const R = new G.Renderer(cv), st = { screen: '', chars: store.get('chars', [0, 2]), map: -1, wins: [0, 0], round: 0, tot: null, w: null, mode: '', t: 0, banner: null, slow: 0, feed: [] };
  if (!Array.isArray(st.chars) || st.chars.some(c => !(c >= 0 && c < G.CHARS.length))) st.chars = [0, 2];
  AU.mute(store.get('mute', false));
  G.app = { st, R, down: new Set(), show, startRound, startMatch };
  const down = G.app.down;

  function fit() { const k = Math.min(innerWidth / 1280, innerHeight / 720); ui.style.transform = `scale(${k})`; R.resize(); }
  addEventListener('resize', fit);

  // ── 화면 전환 ──
  let nav = null, tick = null;
  function show(html, o) { ui.innerHTML = html; nav = o && o.key || null; tick = o && o.tick || null; for (const b of ui.querySelectorAll('[data-a]')) b.onclick = () => { AU.init(); AU.play('ok'); o.act(b.dataset.a, b); }; }
  const thumb = (c, ci, team, ex, z) => { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.scale(z, z); return g; };

  function title() {
    st.screen = 'title'; st.mode = ''; st.w = null; AU.song('menu'); cv.style.visibility = 'hidden';
    show(`<div class="title"><div class="half r"></div><div class="half b"></div><div class="rip"></div><canvas class="show" width="1920" height="1080"></canvas>
      <h1 class="sticker">발목잡기</h1><p class="sub"><span>먼저 골에 가면 이긴다. 그러니까 못 가게 해라.</span></p>
      <div class="menu"><button data-a="play">둘이서 시작</button><button data-a="how">하는 법</button><button data-a="keys">키 설정</button><button data-a="full">전체 화면</button><button data-a="mute">${AU.muted ? '소리 켜기' : '소리 끄기'}</button></div></div>`, {
      act: menuAct, key: (a) => { if (a.k === 'j' || a.k === 'ok') pick(); },
      tick(t) { // 두 팀이 서로 발목을 잡고 노는 장면
        const g = ui.querySelector('.show').getContext('2d'); g.setTransform(1.5, 0, 0, 1.5, 0, 0); g.clearRect(0, 0, 1280, 720); const Z = 4.1, y = 566, u = t % 6;
        g.fillStyle = 'rgba(42,24,48,.25)'; for (const x of [170, 420, 860, 1110]) { g.beginPath(); g.ellipse(x, y + 4, 74, 11, 0, 0, 7); g.fill(); }
        const D = (ci, tm, x, yy, o) => G.drawChar(g, ci, tm, Object.assign({ x, y: yy, face: 1, scale: Z, t }, o));
        D(5, 0, 170, y, { face: 1, ex: 'grin', sy: 1 + Math.sin(t * 4) * 0.02 });
        D(1, 0, 420, y, { face: 1, ex: 'grin', arms: 'up', sy: 1 + Math.sin(t * 8) * 0.02 });
        D(2, 1, 440, y - 150, { face: -1, ex: 'held', rot: Math.PI / 2 + Math.sin(t * 22) * 0.14, scale: 3.1 });
        D(6, 1, 860, y, { face: -1, ex: u < 3 ? 'n' : 'grin' }); D(3, 1, 1110, y + Math.sin(t * 2) * 8 - 8, { face: -1, ex: 'win' });
        G.gfx.put(g, G.ART.bomb, 985, y - 44 - Math.abs(Math.sin(t * 3)) * 60, 3, 3, Math.sin(t * 3) * 0.6);
      }
    });
  }
  function menuAct(a, b) {
    if (a === 'play') pick(); else if (a === 'how') how(); else if (a === 'keys') keys(); else if (a === 'home') title();
    else if (a === 'full') { try { const r = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (r && r.catch) r.catch(() => { b.textContent = 'F11을 눌러 주세요'; }); } catch (e) { b.textContent = 'F11을 눌러 주세요'; } }
    else if (a === 'mute') { AU.mute(!AU.muted); store.set('mute', AU.muted); b.textContent = AU.muted ? '소리 켜기' : '소리 끄기'; }
  }

  const STAT = [['속도', c => (c.run - 200) / 75], ['점프', c => (c.jump + (c.dbl ? 90 : 0) - 600) / 160], ['던지기', c => c.thr / 1.55], ['탈출', c => c.esc / 1.25], ['버티기', c => c.mass / c.kb / 1.95]];
  function pick() {
    st.screen = 'pick'; cv.style.visibility = 'hidden'; const ready = [false, false], hop = [0, 0], K = i => G.KEYS[i];
    const side = i => `<div class="side p${i + 1}"><div class="who fat">${T[i].name}</div><canvas width="600" height="600"></canvas><div class="info"></div><div class="desc"></div><div class="pick"><kbd>${G.keyLabel(K(i).l)}</kbd><kbd>${G.keyLabel(K(i).r)}</kbd> 고르기 <button class="go" data-a="go${i}"></button></div></div>`;
    show(`<div><div class="half r"></div><div class="half b"></div>${side(0)}${side(1)}<div class="roster">${G.CHARS.map((c, i) => `<div data-c="${i}"><canvas width="168" height="164"></canvas></div>`).join('')}</div><div class="back"><button data-a="back">뒤로</button></div></div>`, {
      act(a) { if (a === 'back') title(); else set(+a[2], 0, 1); },
      key(a) { if (a.k === 'esc') return title(); if (a.i < 0) { if (a.k === 'ok') { set(0, 0, 1, true); set(1, 0, 1, true); } return; } if (a.k === 'l') set(a.i, -1); if (a.k === 'r') set(a.i, 1); if (a.k === 'j' || a.k === 'h') set(a.i, 0, 1); },
      tick(t) { ui.querySelectorAll('.side canvas').forEach((c, i) => { const g = thumb(c, 0, 0, 0, 1); g.fillStyle = 'rgba(42,24,48,.25)'; g.beginPath(); g.ellipse(300, 530, 150, 22, 0, 0, 7); g.fill(); hop[i] = Math.max(0, hop[i] - 0.05); const h = Math.sin(hop[i] * Math.PI); G.drawChar(g, st.chars[i], i, { x: 300, y: 526 - h * 60, face: i ? -1 : 1, scale: 8, t, ex: ready[i] ? 'win' : 'n', run: 0, sy: 1 + h * 0.1, sx: 1 - h * 0.08 }); }); }
    });
    ui.querySelectorAll('.roster canvas').forEach((c, i) => { const g = thumb(c, 0, 0, 0, 1); G.gfx.put(g, G.charThumb(i, 0, 'n'), 84, 140, 2.5); });
    function set(i, d, go, force) {
      if (d) { if (ready[i]) return; st.chars[i] = (st.chars[i] + d + G.CHARS.length) % G.CHARS.length; hop[i] = 1; AU.play('ui'); } if (go) { ready[i] = force || !ready[i]; hop[i] = 1; AU.play('ok'); }
      draw(); store.set('chars', st.chars); if (ready[0] && ready[1]) setTimeout(() => { if (st.screen === 'pick' && ready[0] && ready[1]) maps(); }, 350);
    }
    function draw() {
      ui.querySelectorAll('.side').forEach((el, i) => { const c = G.CHARS[st.chars[i]]; el.classList.toggle('ready', ready[i]); el.querySelector('.info').innerHTML = `<h2>${c.name}</h2><div class="role">${c.role}</div>` + STAT.map(([n, f]) => `<div class="bar"><span>${n}</span><i><b style="width:${Math.round(Math.max(0.08, Math.min(1, f(c))) * 100)}%"></b></i></div>`).join(''); el.querySelector('.desc').innerHTML = `<b>${c.skillName}</b><br>${c.good}.<br>${c.bad}.`; el.querySelector('.go').innerHTML = ready[i] ? '준비 끝' : `${G.keyLabel(K(i).j)} 준비`; });
      ui.querySelectorAll('.roster div').forEach((el, i) => { el.className = (st.chars[0] === i ? 'a ' : '') + (st.chars[1] === i ? 'b' : ''); });
    }
    draw();
  }

  const cards = {};
  function maps() {
    st.screen = 'maps'; const L = G.LEVELS, NM = L.length; let cur = st.map < 0 ? NM : st.map;
    show(`<div class="sheet"><h2>어디서 싸울까?</h2><p class="hint">아무나 방향키로 고르고 점프 키로 결정</p><div class="maps">${L.map((l, i) => `<button data-a="m${i}"><canvas width="540" height="300"></canvas><b>${l.name}</b><small>${l.desc}</small></button>`).join('')}<button data-a="m${NM}"><span class="rnd fat">?</span><b>랜덤</b><small>판마다 새 맵이 걸린다</small></button></div><div class="foot"><button data-a="back">캐릭터 다시 고르기</button></div></div>`, {
      act(a) { if (a === 'back') pick(); else go(+a[1]); },
      key(a) { if (a.k === 'esc') return pick(); const o = cur; if (a.k === 'l') cur = (cur + NM) % (NM + 1); if (a.k === 'r') cur = (cur + 1) % (NM + 1); if (a.k === 'h') cur = cur + 5 <= NM ? cur + 5 : cur % 5; if (a.k === 'j' || a.k === 'ok') return go(cur); if (o !== cur) { AU.play('ui'); mark(); } }
    });
    const bs = [...ui.querySelectorAll('.maps button')]; const mark = () => bs.forEach((b, i) => b.classList.toggle('on', i === cur)); mark(); bs.forEach((b, i) => { b.onmouseenter = () => { cur = i; mark(); }; });
    bs.slice(0, NM).forEach((b, i) => { const c = b.querySelector('canvas'); const d = () => c.getContext('2d').drawImage(cards[i] || (cards[i] = G.Renderer.card(L[i], 1080, 600, [0.26, 0.66, 0.11, 0.42, 0.2, 0.36, 0.12, 0.09][i])), 0, 0, 540, 300); if (cards[i]) d(); else setTimeout(() => { if (st.screen === 'maps') d(); }, 30 + i * 20); });
    function go(m) { st.map = m === NM ? -1 : m; startMatch(); }
  }

  function how() {
    st.screen = 'how'; const li = (id, n, d) => `<li><canvas width="100" height="100" data-i="${id}"></canvas><span><b>${n}</b><br>${d}</span></li>`, K = G.KEYS.map(k => { const o = {}; for (const a in k) o[a] = G.keyLabel(k[a]); return o; });
    show(`<div class="sheet"><h2>하는 법</h2><div class="how"><div><h3>기본</h3><ul><li class="t">먼저 골문에 들어가면 한 판 승. 두 판 먼저 이기면 끝.</li><li class="t">죽으면 마지막으로 지나온 깃발에서 바로 부활한다.</li><li class="t"><span><b>손 (${K[0].h} / ${K[1].h})</b><br>상대, 폭탄, 몬스터를 잡고 한 번 더 누르면 던진다. 점프 키를 누른 채 던지면 위로 간다. 레버와 버튼도 이 키다.</span></li><li class="t"><span><b>기술 (${K[0].s} / ${K[1].s})</b><br>아이템이 있으면 아이템, 없으면 캐릭터 기술.</span></li><li class="t"><span><b>잡혔다면</b><br>아무 키나 연타하면 빠져나온다.</span></li><li class="t">머리를 밟으면 잠깐 굳고, 몸으로 막고 밀 수 있다.</li>${li('sw_on', 'ON/OFF 스위치', '머리로 받거나 뭘 던져 맞히면 온 맵의 블록이 바뀐다. 이것도 ' + G.USES + '번씩.')}</ul></div>
      <div><h3>맵에 있는 것</h3><ul>${li('station', '원격 버튼', '멀리 있는 상대 앞에 함정이나 바위를 터뜨린다. 버튼 하나에 한 사람당 ' + G.USES + '번뿐.')}${li('lever', '레버', '근처 다리를 없애거나 바위를 떨어뜨린다.')}${li('bomb', '폭탄', '잡으면 심지가 탄다. 2.6초 안에 던져라.')}${li('mon', '몬스터', '닿으면 죽는다. 뒤에서 잡거나 밟은 뒤 잡아서 던진다.')}${li('cannon', '사람 대포', '내가 타면 앞으로, 상대를 던져 넣으면 뒤로 쏜다.')}${li('rock', '바위', '떨어진 뒤 뒤쪽으로 굴러간다.')}</ul></div>
      <div><h3>상자에서 나오는 것</h3><ul>${Object.keys(G.ITEMS).map(k => li('item.' + k, G.ITEMS[k].name, G.ITEMS[k].tip + '.')).join('')}</ul></div></div><div class="foot"><button data-a="home">뒤로</button><button data-a="play">캐릭터 고르기</button></div></div>`, { act: menuAct, key(a) { if (a.k === 'esc') title(); else if (a.k === 'j' || a.k === 'ok') pick(); } });
    ui.querySelectorAll('[data-i]').forEach(c => { const p = c.dataset.i.split('.'), s = p[1] ? G.ART.item[p[1]] : G.ART[p[0]], g = c.getContext('2d'), z = Math.min(100 / s.w, 100 / s.h) * 1.12; g.translate(50, 50); g.scale(z, z); g.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h); });
  }

  let waiting = null;
  function keys() {
    st.screen = 'keys'; waiting = null; const N = { l: '왼쪽', r: '오른쪽', j: '점프', h: '손 (잡기, 던지기, 레버)', s: '기술, 아이템' };
    show(`<div class="sheet"><h2>키 설정</h2><p class="hint">바꿀 칸을 누르고 새 키를 누르세요</p><div class="keys">${[0, 1].map(i => `<section><h3>${T[i].name}</h3>${ACT.map(a => `<div class="row"><span>${N[a]}</span><button data-a="${i}${a}">${G.keyLabel(G.KEYS[i][a])}</button></div>`).join('')}</section>`).join('')}</div><p class="note">둘이 동시에 키를 눌러 보세요. 눌린 칸이 초록색이 됩니다. 안 켜지는 조합이 있으면 노트북 키보드가 못 받는 것이니 그 키를 다른 자리로 옮기면 됩니다.</p><div class="foot"><button data-a="home">뒤로</button><button data-a="reset">처음 설정으로</button></div></div>`, {
      act(a, b) { if (a === 'home') title(); else if (a === 'reset') { G.KEYS = JSON.parse(JSON.stringify(DEF)); store.set('keys', G.KEYS); keys(); } else { ui.querySelectorAll('.wait').forEach(x => x.classList.remove('wait')); waiting = a; b.classList.add('wait'); b.textContent = '새 키 누르기'; b.blur(); } },
      key(a) { if (a.k === 'esc') title(); }, tick() { ui.querySelectorAll('.row button').forEach(b => b.classList.toggle('down', !waiting && down.has(G.KEYS[+b.dataset.a[0]][b.dataset.a[1]]))); }
    });
  }
  function rebind(code) { const i = +waiting[0], a = waiting[1]; if (code !== 'Escape') { for (let q = 0; q < 2; q++) for (const b of ACT) if (G.KEYS[q][b] === code) G.KEYS[q][b] = G.KEYS[i][a]; G.KEYS[i][a] = code; store.set('keys', G.KEYS); } keys(); }

  // ── 경기 ──
  function startMatch() { st.wins = [0, 0]; st.round = 0; st.bag = []; st.tot = [0, 1].map(() => ({ deaths: 0, near: 0, kills: 0, throws: 0, traps: 0, lost: 0 })); nextRound(); }
  function nextRound() { let m = st.map; if (m < 0) { if (!st.bag.length) st.bag = G.LEVELS.map((_, i) => i).sort(() => Math.random() - 0.5); m = st.bag.pop(); } startRound(m); }
  function startRound(m, o) {
    st.round++; st.cur = m; const l = G.LEVELS[m]; st.w = new G.World(l, st.chars, (Math.random() * 1e9) | 0, { swapSide: st.round % 2 === 0 });
    R.setWorld(st.w); R.camera(0, true); st.screen = 'game'; st.mode = 'intro'; st.t = 0; st.banner = null; st.slow = 0; st.feed = []; st.acc = 0; cv.style.visibility = 'visible'; AU.song(l.theme);
    const pad = i => { const k = G.KEYS[i], L = a => `<kbd>${G.keyLabel(k[a])}</kbd>`; return `<div class="pad p${i + 1}"><div>${L('l')}${L('r')} 이동 ${L('j')} 점프</div><div>${L('h')} 잡기, 던지기, 레버</div><div>${L('s')} ${G.CHARS[st.chars[i]].skill ? G.CHARS[st.chars[i]].skillName + ', ' : ''}아이템</div></div>`; };
    show(`<div class="intro"><div class="plate"><div class="name fat sticker">${l.name}</div><div class="tip">${l.tip}</div></div><div class="n fat"></div>${pad(0)}${pad(1)}</div>`, { act() {}, key(a) { if (a.k === 'esc') pause(); } }); st.n = -1; if (o && o.skip) { st.t = 9; }
  }
  const JOSA = { spike: '가시에 콕', saw: '톱날에 슥삭', lava: '용암에 퐁당', fire: '불기둥에 화르륵', mon: '몬스터한테 냠', rock: '바위에 쿵', bomb: '폭탄에 펑', void: '바닥 없는 곳으로', stomp: '거인 발에 납작' };
  const josa = (s, a, b) => s + ((s.charCodeAt(s.length - 1) - 44032) % 28 ? a : b);
  function events() {
    for (const e of st.w.ev) {
      R.onEvent(e); AU.play(e.e, e);
      if (e.e === 'die') {
        const p = st.w.players[e.i], c = G.CHARS[p.ci].name, by = e.by >= 0 && e.by !== e.i; st.feed.push({ s: `${T[e.i].name} ${JOSA[e.why] || '꽥'}`, c: T[e.i].light, by: by ? e.by : -1, t: 2.6 }); if (st.feed.length > 3) st.feed.shift();
        if (e.near) { const bk = e.ck ? '깃발부터 다시' : '처음부터 다시', m = Math.max(1, Math.round(e.left / 32)); st.banner = { s: `골까지 ${m}m 남기고!`, sub: by ? `${josa(G.CHARS[st.w.players[e.by].ci].name, '이', '가')} ${josa(c, '을', '를')} 보냈다. ${bk}` : `${c}, ${bk}`, t: 2.6, T: 2.6, c: T[e.i].light }; st.slow = 0.9; AU.play('near'); }
        else if (e.lose > 25 * 32) R.text(`-${Math.round(e.lose / 32)}m`, e.x, e.y - 30, '#fff', 30);
      } else if (e.e === 'betray') st.banner = { s: '배신의 시간!', sub: '이제 혼자 가도 된다', t: 2.4, T: 2.4, c: '#ffd447' };
      else if (e.e === 'onoff') st.w.players.forEach(p => { if (!(p.dead > 0)) R.text(e.on ? 'ON!' : 'OFF!', p.x + 11, p.y - 34, e.on ? '#ffab4a' : '#b79bff', 26); });
      else if (e.e === 'flip') R.text('뒤집혔다!', e.x, e.y, '#ffd447', 26);
    }
  }
  const inp = i => { const k = G.KEYS[i], o = {}; for (const a of ACT) o[a] = down.has(k[a]); return o; };
  const NO = { l: false, r: false, j: false, h: false, s: false };
  function finish() {
    const w = st.w; st.mode = 'over'; st.t = 0; st.wins[w.win]++; w.players.forEach((p, i) => { for (const k in st.tot[i]) st.tot[i][k] += p[k]; }); st.banner = { s: `${T[w.win].name} 골인!`, sub: `${G.CHARS[st.chars[w.win]].name} 승리`, t: 2.2, T: 2.2, c: T[w.win].light };
  }
  function result() {
    const win = st.w.win, end = st.wins[win] >= 2; st.mode = 'result'; const a = st.tot[0], b = st.tot[1], row = (n, f) => `<tr><th>${n}</th><td>${f(a)}</td><td>${f(b)}</td></tr>`;
    const tb = `<table><tr><th></th><td class="cr">홍팀</td><td class="cb">청팀</td></tr>${row('죽은 횟수', p => p.deaths)}${row('골 직전에 죽음', p => p.near)}${row('상대를 보낸 횟수', p => p.kills)}${row('던진 횟수', p => p.throws)}${row('함정 작동', p => p.traps)}${row('날린 거리', p => Math.round(p.lost / 32) + 'm')}</table>`;
    show(`<div class="shade"><div class="card pop"><canvas class="w" width="380" height="368"></canvas><h2 class="${win ? 'cb' : 'cr'}">${T[win].name} ${end ? '최종 승리' : '한 판 승'}</h2><div class="score"><span class="cr">${st.wins[0]}</span> : <span class="cb">${st.wins[1]}</span></div>${tb}<div class="btns">${end ? '<button data-a="again">한 번 더</button><button data-a="maps">맵 바꾸기</button><button data-a="pick">캐릭터 바꾸기</button>' : `<button data-a="next">다음 판 (${G.keyLabel(G.KEYS[0].j)} / ${G.keyLabel(G.KEYS[1].j)})</button><button data-a="home">그만하기</button>`}</div></div></div>`, {
      act: go, key(k) { if (st.t < 0.7) return; if (k.k === 'j' || k.k === 'ok') go(end ? 'again' : 'next'); if (k.k === 'esc') title(); }
    });
    const c = ui.querySelector('canvas.w'), g = c.getContext('2d'); G.gfx.put(g, G.charThumb(st.chars[win], win, 'win'), 190, 320, 5.3); if (end) AU.play('win');
    function go(x) { if (x === 'next') nextRound(); else if (x === 'again') startMatch(); else if (x === 'maps') maps(); else if (x === 'pick') pick(); else title(); }
  }
  function pause() {
    if (st.screen !== 'game' || st.mode === 'pause' || st.mode === 'result' || st.mode === 'over') return; const back = st.mode; st.mode = 'pause'; const html = ui.innerHTML, on = nav; down.clear();
    show(`<div class="shade"><div class="card pop"><h2>잠깐 멈춤</h2><div class="btns"><button data-a="go">계속하기</button><button data-a="re">이 판 다시</button><button data-a="maps">맵 바꾸기</button><button data-a="mute">${AU.muted ? '소리 켜기' : '소리 끄기'}</button><button data-a="home">처음으로</button></div></div></div>`, {
      act(a, b) { if (a === 'go') res(); else if (a === 're') { st.round--; startRound(st.cur); } else if (a === 'maps') maps(); else menuAct(a, b); }, key(a) { if (a.k === 'esc' || a.k === 'ok') res(); }
    });
    function res() { ui.innerHTML = back === 'play' ? '' : html; nav = on; tick = null; st.mode = back; }
  }

  // ── 매 프레임 ──
  let prev = performance.now(), clock = 0;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.05, (now - prev) / 1000); prev = now; clock += dt; AU.music(); if (tick) tick(clock);
    if (st.screen === 'game' && st.w) {
      st.t += dt; const run = st.mode === 'play' || st.mode === 'over';
      if (st.mode === 'intro') { const n = Math.floor((st.t - 1.5) / 0.6); if (n !== st.n && n >= 0) { st.n = n; if (n < 3) { const el = ui.querySelector('.n'); if (el) { el.innerHTML = `<span class="pop" style="display:inline-block">${3 - n}</span>`; } AU.play('count'); } else { st.mode = 'play'; ui.innerHTML = ''; AU.play('go'); st.banner = { s: '출발!', t: 0.8, T: 0.8, c: '#ffd447' }; } } }
      if (run) {
        st.slow = Math.max(0, st.slow - dt); st.acc += dt * (st.slow > 0 ? 0.3 : st.mode === 'over' && st.t < 0.8 ? 0.35 : 1);
        while (st.acc >= G.DT) { st.acc -= G.DT; if (st.mode === 'play') { st.w.step([inp(0), inp(1)]); events(); if (st.w.win >= 0) { finish(); break; } } }
        if (st.mode === 'over' && st.t > 2.3) result();
      }
      if (st.mode !== 'pause') { R.camera(dt); R.update(st.slow > 0 ? dt * 0.4 : dt); }
      R.draw({ wins: st.wins }); top(dt);
    }
  }
  function top(dt) {
    const g = R.ctx, VW = R.VW; let y = 118; if (st.mode === 'pause') dt = 0;
    for (const f of st.feed) { f.t -= dt; if (f.t <= 0 || (st.banner && st.banner.sub)) continue; g.globalAlpha = Math.min(1, f.t * 2); R.label(g, f.by >= 0 ? `${f.s} (${T[f.by].name} 짓)` : f.s, VW / 2, y, f.c, 21); g.globalAlpha = 1; y += 28; } st.feed = st.feed.filter(f => f.t > 0);
    const b = st.banner; if (!b) return; b.t -= dt; if (b.t <= 0) { st.banner = null; return; } const k = b.T - b.t, s = k < 0.16 ? 0.4 + k / 0.16 * 0.75 : k < 0.26 ? 1.15 - (k - 0.16) * 1.5 : 1; g.save(); g.translate(VW / 2, G.VH * 0.36); g.scale(s, s); g.globalAlpha = Math.min(1, b.t * 4);
    g.textAlign = 'center'; g.lineJoin = 'round'; g.font = "84px 'Bagel Fat One','Jua',sans-serif"; const wd = g.measureText(b.s).width, q = Math.min(1, (VW - 60) / wd); g.scale(q, q); g.lineWidth = 26; g.strokeStyle = '#2a1830'; g.strokeText(b.s, 0, 0); g.lineWidth = 14; g.strokeStyle = '#fff'; g.strokeText(b.s, 0, 0); g.fillStyle = '#2a1830'; g.fillText(b.s, 0, 0); if (b.sub) R.label(g, b.sub, 0, 52, b.c, 32); g.restore();
  }

  // ── 입력 ──
  addEventListener('keydown', e => {
    const c = e.code; if (!c || e.metaKey || (e.altKey && c === 'F4') || /^F\d+$/.test(c)) return; AU.init();
    if (waiting && st.screen === 'keys') { e.preventDefault(); if (!e.repeat) rebind(c); return; }
    let who = -1, act = null; for (let i = 0; i < 2; i++) for (const a of ACT) if (G.KEYS[i][a] === c) { who = i; act = a; }
    if (act || /^(Arrow|Space|Slash|Quote|Tab|Backspace)/.test(c)) { if (c !== 'Tab' || act || st.mode === 'play') e.preventDefault(); } down.add(c); if (e.repeat) return;
    if (c === 'KeyM' && !act) { AU.mute(!AU.muted); store.set('mute', AU.muted); }
    if (c === 'Escape' && st.screen === 'game' && st.mode === 'play') { pause(); return; }
    if (!nav) return; const f = document.activeElement; if ((c === 'Enter' || c === 'Space') && !act && f && f.tagName === 'BUTTON' && ui.contains(f)) return;
    if (act) nav({ i: who, k: act }); else if (c === 'Escape') nav({ i: -1, k: 'esc' }); else if (c === 'Enter' || c === 'Space') nav({ i: -1, k: 'ok' });
  });
  addEventListener('keyup', e => { down.delete(e.code); });
  addEventListener('blur', () => { down.clear(); if (st.mode === 'play') pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { down.clear(); if (st.mode === 'play') pause(); } });
  addEventListener('contextmenu', e => { if (st.screen === 'game') e.preventDefault(); });

  fit(); const go = () => { title(); requestAnimationFrame(frame); };
  if (document.fonts && document.fonts.load) Promise.race([Promise.all([document.fonts.load("40px 'Bagel Fat One'", '발'), document.fonts.load("20px 'Gowun Dodum'", '발')]), new Promise(r => setTimeout(r, 1500))]).then(go, go); else go();
})(globalThis.Game = globalThis.Game || {});
