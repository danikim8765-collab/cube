// 맵 8개. 숫자는 타일 수. 제작 도구 설명은 builder.js.
// 규칙: 점프가 제일 낮은 자석도 깰 수 있게 턱은 3칸 이하, 틈은 4칸 이하. (tests/solve.js가 전 캐릭터로 확인)
(function (G) {
  'use strict';
  const B = o => new G.Builder(o);
  const defs = [];

  // 1. 지그재그 탑 ─ 층마다 같은 자리에 뚫린 '통로'로 떨어지면 아래층까지 직행
  defs.push(() => {
    const b = B({ id: 'tower', name: '지그재그 탑', desc: '아래에 있어도 위를 괴롭힐 수 있는 기본 맵', tip: '가운데 뚫린 통로로 던지면 바닥까지 떨어진다', theme: 'tower', span: [0, 43], padX: 0, padT: 6 });
    // 1층 →
    b.go(6).start_().put('station', 1).go(5).put('box', 2).sp(1).go(6).put('mon', 3).to(20).sp(3).go(4).put('bomb', 2).pop(2).to(35).climb('steps');
    // 2층 ←
    b.go(4).tsp(2, 2.6, 0.9).go(3).put('box', 2, { h: 2 }).to(24).put('station', 3).gap(3).go(3).put('lever', 2, { next: 1 }).bridge(5).go(3).put('mon', 1, { r: 2 }).to(8).climb('lift');
    // 3층 →
    b.go(3).put('station', 2).pop(3).go(5).put('saw', 2, { h: 0.6, dx: 1.5, per: 3 }).to(20).gap(3).go(6).put('boulder', 1, { h: 7.9 }).put('lever', 4).sp(2).to(35).climb('steps');
    // 4층 ←
    b.go(3).put('cannon', 1, { vx: 920, vy: 780 }).go(4).put('box', 2).sp(2).to(24).gap(3).go(4).put('station', 2).crumble(4).go(3).put('bomb', 2).to(8).climb('spring');
    // 5층 →
    b.go(3).put('station', 3).tsp(2, 2.4, 0.9).go(3).tsp(2, 2.4, 0.9, 1.2).to(20).gap(3).go(3).put('box', 2).put('lever', 1, { next: 1 }).bridge(5).to(35).climb('steps');
    // 6층 ←
    b.go(4).put('mon', 2, { r: 2 }).go(4).put('saw', 1, { h: 2, dy: 1.8, per: 2.8 }).to(24).gap(3).go(3).pop(3).go(3).put('bomb', 1).put('station', 3).to(8).climb('lift');
    // 7층 → 마지막: 통로 위에 놓인 다리
    b.go(3).put('box', 1).sp(2).go(4).put('boulder', 1, { h: 7.5 }).to(19).put('lever', 2, { next: 1 }).go(1).bridge(3).go(3).put('cannon', 1).pop(3).go(5).tsp(2, 2.4, 0.8).go(7).goal(3).to(43);
    const top = b.y - 8; b.fill(-1, top, -1, 1); b.fill(44, top, 44, 1); b.fill(0, 1, 43, 1);
    return b.build();
  });

  // 2. 지옥길 ─ 맵 자체가 적
  defs.push(() => {
    const b = B({ id: 'hell', name: '지옥길', desc: '상대를 죽여도 맵이 안 봐준다', tip: '서두르는 쪽이 먼저 죽는다', theme: 'hell', deep: true, padT: 9 });
    const L = 'lava';
    b.go(7).start_().put('station', 1).go(4).put('box', 2).sp(2).go(3).tsp(3, 2.2, 1).go(3).jet(2.4, 1, 0).go(2).jet(2.4, 1, 0.6).go(2).jet(2.4, 1, 1.2).go(3);
    b.gap(3, L).go(2).gap(3, L).go(3).put('mon', 1, { r: 1 }).crumble(7, L).go(2).put('box', 1).up(2).go(2).sp(1).up(2).go(3).put('lever', 2, { next: 1 }).bridge(5, L).go(3);
    b.mover(8, 2, 3.8, L).go(3).put('station', 2).go(12).ceil(12, 5, true).put('saw', 9, { h: 0.4, r: 20 }).put('saw', 3, { h: 0.4, r: 20 }).go(2);
    b.gap(3, L).tsp(2, 2.4, 1, 0).gap(3, L).tsp(2, 2.4, 1, 0.8).gap(3, L).go(3).put('box', 1);
    b.go(13).put('saw', 11, { h: 2, dy: 1.9, per: 2.2 }).put('saw', 7, { h: 2, dy: 1.9, per: 2.2, ph: 0.35 }).put('saw', 3, { h: 2, dy: 1.9, per: 2.2, ph: 0.7 }).go(2).put('bomb', 1);
    b.down(2).go(5).put('boulder', 1, { h: 9, auto: 1 }).down(2).go(6).put('boulder', 1, { h: 9, auto: 1 }).sp(2).go(3);
    b.crumble(2, L).up(2).crumble(2, L).up(2).crumble(2, L).up(2).go(3).put('station', 2).jet(2.6, 1.1, 0).go(1).jet(2.6, 1.1, 0.4).go(1).jet(2.6, 1.1, 0.8).go(3).put('box', 2);
    b.gap(3, L).go(1).gap(3, L).go(1).gap(3, L).go(3).put('cannon', 1, { vx: 680, vy: 780 }).sp(3).go(2).tsp(3, 2.2, 1).go(2).sp(3).go(3);
    b.mover(8, 3, 3.8, L, 0).go(3).jet(2.4, 0.9, 0).go(4).put('mon', 2, { r: 1 }).down(3).go(4).pop(3).go(3).put('box', 2).put('station', 1);
    b.gap(4, L).go(2).put('saw', 1, { h: 3.6, dy: 1.6, per: 2.4 }).gap(3, L).go(3).put('boulder', 1, { h: 8 }).tsp(2, 2.2, 1).go(2).put('lever', 1, { next: 1 }).bridge(6, L).go(3).put('box', 1);
    b.up(2).go(3).put('saw', 0, { h: 0.6, dx: 1.5, per: 2.6 }).go(3).jet(2.2, 0.9, 0).go(2).jet(2.2, 0.9, 1.1).go(2).crumble(3, L).go(1).gap(3, L).crumble(3, L).go(1).put('station', 1).go(3).tsp(4, 2.4, 0.9).go(3);
    b.mover(8, 2, 3.6, L).go(2).sp(1).go(2).sp(1).go(2).sp(1).go(3).put('mon', 1, { r: 1 }).gap(3, L).go(2).jet(2.2, 0.9, 0.5).go(2).sp(2).go(3).pop(2).go(7).goal(4);
    return b.build();
  });

  // 3. 배신의 협동 ─ 관문은 둘이 함께, 마지막은 혼자
  defs.push(() => {
    const b = B({ id: 'betray', name: '배신의 협동', desc: '둘이 있어야 열리는 길. 마지막 문이 열리면 적이 된다', tip: '한 명이 죽으면 출발점의 합류 대포로 짝에게 날아간다', theme: 'betray', deep: true, padT: 9, coop: true, chase: { v: 74, fast: 185, safeCol: 11 } });
    const L = 'lava';
    b.go(11).start_().put('station', 9); b.ent('express', b.at(3) * 32 - 4, b.y * 32 - 44, 44, 44);
    b.down(5).go(9).point(5).put('box', 1).sp(2).go(5).put('mon', 2, { r: 2 }).gap(3, L).go(2).twin();
    b.go(3).tsp(3, 2.4, 0.9).go(3).put('box', 2, { h: 2 }).bond(12, 14);
    b.go(3).put('saw', 0, { h: 0.6, dx: 1.5 }).go(4).sp(2).go(3).put('station', 1).up(2).go(4).put('bomb', 1).up(2).go(3).relay();
    b.go(2).crumble(5, L).go(4).put('box', 2).pop(2).go(3).gap(3, L).go(2).jet(2.6, 1, 0).go(2).lift(13);
    b.go(3).put('station', 2).gap(3, L).go(4).put('boulder', 2, { h: 8 }).go(2).sp(2).go(4).put('box', 2).tsp(2, 2.4, 0.9).go(2).bond(12, 14);
    b.go(3).put('saw', 1, { h: 2, dy: 1.8, per: 2.8 }).go(4).put('box', 1).twin(true);
    // 여기부터 혼자 갈 수 있는 배신 구간
    b.go(4).put('station', 3).put('box', 1).pop(3).go(3).put('lever', 2, { next: 1 }).bridge(5, L).go(3).put('cannon', 1, { vx: 480, vy: 600 }).go(4).down(3).go(8).put('station', 2).sp(2).go(4).put('boulder', 1, { h: 9 });
    b.gap(3, L).go(3).put('bomb', 2).tsp(2, 2.4, 0.9).go(3).put('box', 1).down(2).go(3).pop(3).go(2).put('lever', 1, { next: 1 }).bridge(6, L).go(3).put('cannon', 1, { vx: 480, vy: 540 }).sp(2).go(4).up(2).go(4).put('mon', 2, { r: 1 }).gap(3, L).go(3).put('box', 1).jet(2.6, 1, 0).go(2).jet(2.6, 1, 0.6).go(4).put('station', 1);
    b.crumble(5, L).go(4).put('boulder', 1, { h: 8 }).sp(2).go(4).put('lever', 1, { next: 1 }).bridge(5, L).go(3).pop(3).go(8).goal(4);
    return b.build();
  });

  // 4. 차오르는 용암 ─ 위로만 간다
  defs.push(() => {
    const b = B({ id: 'lava', name: '차오르는 용암', desc: '멈추면 녹는다. 아래로 던지면 끝', tip: '누가 죽으면 용암이 잠깐 빠진다', theme: 'lava', span: [0, 23], padX: 0, padT: 9, padB: 12, rise: { v: 40, fast: 105, below: 7 } });
    b.go(6).start_().put('station', 1).go(4).put('box', 2).to(18).hop(1, -2, 3);
    const o = 'o', R = 23; // 안쪽 폭 0..23
    b.turn().hop(1, -3, 3, o).hop(2, -2, 3, o).put('box', 2).hop(2, -2, 3, 'c').hop(2, -2, 4, 's').put('mon', 2, { r: 1 });
    b.turn().hop(1, -3, 3, o).hop(3, -1, 3, o).put('station', 2).hop(2, -2, 3, 's').tail(3, 'pop').hop(2, -2, 3, 'c');
    b.turn().hop(1, -3, 2, o).hop(3, -2, 3, 'mv', { dx: 1.5, per: 3.6 }).hop(3, -2, 4, 's').put('bomb', 3).put('spring', 1).hop(-2, -7, 5, o);
    b.turn().hop(1, -3, 3, o).put('box', 2).hop(2, -2, 2, 'c').hop(2, -2, 2, 'c').hop(2, -2, 5, 's').put('saw', 3, { h: 0.6, dx: 1.4 });
    b.turn().hop(1, -3, 3, o).put('station', 2).hop(2, -2, 3, 's').tail(3, 'pop').hop(2, -2, 3, o).put('boulder', 1, { h: 9 }).hop(3, 0, 3, o);
    b.turn().hop(1, -3, 3, o).hop(2, -1, 3, 'mv', { dy: -2, per: 3.2 }).hop(1, -3, 4, o).put('box', 2, { h: 1 }).hop(2, -2, 3, o).put('bomb', 2);
    b.turn().hop(1, -3, 2, o).hop(3, -2, 2, o).put('saw', 0, { h: 1, dy: 2, per: 2.6 }).hop(3, -2, 3, 's').put('station', 2).put('lever', 1, { next: 1 }).slab(5).hop(0, 0, 3, 's');
    b.turn().hop(1, -3, 3, o).put('station', 2).hop(2, -2, 2, 'c').hop(2, -2, 2, 'c').hop(2, -2, 3, 's').put('spring', 2).hop(-1, -7, 4, o);
    b.turn().hop(2, -2, 3, o).put('box', 2).hop(2, -3, 3, o).put('boulder', 0, { h: 8 }).hop(2, -2, 3, 's').tail(3, 'pop').hop(2, -2, 3, 'c');
    b.turn().hop(1, -3, 3, o).hop(2, -2, 3, 'mv', { dx: 1.5, per: 3.4 }).hop(3, -2, 3, o).hop(2, -2, 3, o).put('station', 2);
    b.turn().hop(1, -3, 3, 'c').hop(2, -2, 3, o).put('saw', 0, { h: 1.6, dy: 1.6, per: 2.6 }).hop(3, -2, 3, 's').tail(3, 'pop').hop(2, -2, 3, o).put('bomb', 2);
    b.turn().hop(1, -3, 3, o).put('station', 2).hop(2, -2, 2, 'c').hop(2, -1, 5, 's').put('mon', 2, { r: 1 }).hop(3, -2, 3, o).put('box', 2);
    b.turn().hop(1, -3, 3, o).put('lever', 1, { next: 1 }).slab(4).hop(0, 0, 3, 's').hop(3, -2, 2, 'c').hop(2, -2, 3, o);
    b.turn().hop(1, -3, 3, o).hop(2, -2, 3, 'mv', { dy: -3, per: 3.4 }).hop(2, -4, 4, o).put('boulder', 1, { h: 8 }).put('station', 2).hop(3, 0, 3, 'c');
    b.turn().hop(1, -3, 3, o).hop(3, -1, 3, 's').tail(3, 'pop').hop(3, -2, 2, 'c').hop(2, -2, 3, o).put('box', 1);
    b.turn().hop(1, -3, 2, o).hop(3, -2, 4, 's').put('saw', 2, { h: 0.6, dx: 1.2 }).hop(3, -1, 3, 'mv', { dx: 1, per: 3.4 }).hop(2, -2, 3, o).put('bomb', 2);
    b.turn().hop(1, -3, 3, 'c').hop(2, -2, 3, o).put('station', 2).hop(3, -1, 2, 'c').hop(2, -2, 3, 's').tail(3, 'pop');
    // 꼭대기: 골 앞 다리에서 떨어지면 용암까지
    b.turn().hop(1, -3, 4, 's').put('lever', 1, { next: 1 }).slab(5).hop(0, 0, 3, 's').tail(2, 'pop').hop(0, 0, 7, 's').goal(4);
    const y1 = 1, top = b.y - 8; b.fill(-1, top, -1, y1); b.fill(R + 1, top, R + 1, y1); b.fill(0, 1, R, 1); b.fill(0, 0, R, 0);
    return b.build();
  });

  // 5. 얼음 폭풍 ─ 미끄럽고 바람이 바뀐다
  defs.push(() => {
    const b = B({ id: 'ice', name: '얼음 폭풍', desc: '미끄러운 바닥, 5초마다 뒤집히는 바람', tip: '역풍이면 기다려도 된다. 밀치기는 두 배로 아프다', theme: 'ice', deep: true, padT: 9, ice: true, wind: true });
    const S = 'spike';
    b.go(8).start_().put('station', 1).go(6).put('box', 2).gap(2, S).go(7).up(2).go(5).put('mon', 2, { r: 2 }).up(2).go(6).put('bomb', 3).gap(3, S).go(8).put('box', 4).sp(1).go(6);
    b.put('lever', 3, { next: 1 }).bridge(6, S).go(6).up(2).go(5).put('station', 3).pop(3).go(5).up(2).go(6).put('boulder', 1, { h: 8 }).gap(3, S).go(5).gap(3, S).go(6).put('box', 3);
    b.down(3).go(8).tsp(2, 2.8, 0.8).go(7).put('mon', 3, { r: 2 }).up(2).go(4).up(2).go(5).put('station', 4).mover(8, 3, 4.4, S).go(7).put('cannon', 3).sp(1).go(6);
    b.crumble(6, S).go(5).put('box', 2).up(3).go(5).put('station', 3).up(2).go(6).put('saw', 2, { h: 0.6, dx: 1.5, per: 3.4 }).go(5).gap(3, S).go(6).put('bomb', 3).down(4).go(8).put('boulder', 2, { h: 9 });
    b.gap(3, S).go(5).up(2).go(5).pop(3).go(5).put('station', 4).put('box', 2, { h: 2 }).sp(1).go(7).gap(3, S).go(5).put('mon', 2, { r: 1 }).up(2).go(5).tsp(2, 2.8, 0.8).go(6);
    b.put('box', 3).gap(3, S).go(5).put('cannon', 2, { vx: 800, vy: 780 }).put('lever', 1, { next: 1 }).bridge(7, S).go(5).put('boulder', 1, { h: 8 }).sp(1).go(6).put('station', 2);
    b.up(2).go(5).up(2).go(5).put('box', 3).crumble(5, S).go(6).put('mon', 3, { r: 2 }).gap(3, S).go(4).gap(3, S).go(6).put('bomb', 2).down(3).go(8).put('station', 5).pop(3).go(5).put('saw', 1, { h: 0.6, dx: 1.5, per: 3.4 }).go(3);
    b.mover(8, 3, 4.2, S).go(6).put('box', 3).up(2).go(5).tsp(2, 2.8, 0.8).go(6).put('station', 4).sp(1).go(6).put('cannon', 1).put('lever', 3, { next: 1 }).bridge(6, S).go(6).put('boulder', 1, { h: 8 }).pop(3).go(9).goal(4);
    return b.build();
  });

  // 6. 정전 ─ 내 주변만 보인다. 내려가는 동굴
  defs.push(() => {
    const b = B({ id: 'dark', name: '정전', desc: '내 주변만 보인다. 가끔 번쩍할 때 외워라', tip: '작동 직전의 함정은 어둠 속에서도 빨갛게 보인다', theme: 'dark', span: [0, 61], thick: 1, pit: 1, padX: 0, padT: 9, dark: true });
    // 1층 →
    b.go(7).start_().put('station', 1).go(5).put('box', 2).sp(2).go(5).put('mon', 2).gap(3, 'spike').go(4).put('lever', 2, { next: 1 }).bridge(5, 'spike').go(5).put('box', 2).pop(3).go(5).put('saw', 2, { h: 0.6, dx: 1.5 }).up(2).go(4).to(58).gap(3);
    b.turn(); b.x = 61; b.y = 11;
    // 2층 ←
    b.go(6).put('station', 3).go(4).put('bomb', 2).tsp(3, 2.4, 0.9).go(4).sp(2).go(4).put('boulder', 1, { h: 6 }).put('box', 3).gap(3, 'spike').go(3).gap(3, 'spike').go(4).put('mon', 1, { r: 2 }).crumble(5, 'spike').go(5).put('cannon', 2).pop(3).go(4).to(3).gap(3);
    b.turn(); b.x = 0; b.y = 22;
    // 3층 →
    b.go(6).put('station', 3).go(4).put('box', 2).go(4).put('saw', 2, { h: 2, dy: 1.8, per: 2.8 }).sp(1).go(3).put('lever', 2, { next: 1 }).bridge(6, 'spike').go(4).up(2).go(3).put('bomb', 1).down(2).go(4).tsp(2, 2.4, 0.9).go(2).tsp(2, 2.4, 0.9, 1.2).go(3).pop(3).go(3).put('mon', 1).to(58).gap(3);
    b.turn(); b.x = 61; b.y = 33;
    // 4층 ←
    b.go(6).put('station', 3).go(3).put('box', 1).mover(8, 3, 4, 'spike').go(4).put('mon', 2, { r: 1 }).sp(2).go(4).gap(3, 'spike').go(4).up(2).go(3).put('saw', 1, { h: 0.6, dx: 1 }).down(2).go(4).put('bomb', 1).crumble(4, 'spike').go(3).pop(2).to(3).gap(3);
    b.turn(); b.x = 0; b.y = 44;
    // 5층 →
    b.go(6).put('station', 3).go(3).put('box', 1).sp(2).go(4).put('boulder', 1, { h: 7 }).go(3).gap(3, 'spike').go(3).put('saw', 0, { h: 0.6, dx: 1.5 }).go(4).put('mon', 1, { r: 1 }).pop(3).go(3).put('lever', 1, { next: 1 }).bridge(5, 'spike').go(3).put('cannon', 1).tsp(2, 2.4, 0.9).go(3).pop(2).go(7).goal(3).to(61);
    b.fill(-1, -9, -1, 45); b.fill(62, -9, 62, 45);
    return b.build();
  });

  // 7. 뒤집힌 방 ─ 스위치 하나로 둘 다 뒤집힌다
  defs.push(() => {
    const b = B({ id: 'flip', name: '뒤집힌 방', desc: '스위치를 누르면 둘 다 위아래가 뒤집힌다', tip: '상대가 가시 위 천장을 지날 때 스위치를 눌러라', theme: 'flip', padX: 0, padT: 2, padB: 2, gravity: true });
    b.y = 0; b.route = []; b.mark(0, -4);
    const box = k => b.put('box', k);
    b.room(8).start_().put('station', 1); b.room(5); box(2); b.sw(1); b.room(4);
    b.room(2, { f: 5 }).room(7).sw(4); b.room(2, { c: 5 }); b.room(5).put('mon', 2, { r: 1 }); b.room(2, { f: 'sp' }).room(5); b.sw(2);
    b.room(8, { f: 'sp' }).room(7).sw(3); box(5); b.room(7, { c: 'sp' }); b.put('saw', 3, { h: 1, dx: 1.5 }); b.room(5).put('station', 3).sw(1); b.room(3);
    b.room(3).popAt(3, -1); b.room(2, { f: 6 }); b.room(6).sw(3); b.room(3, { f: 'gap' }).room(4); b.holeBridge(5, 1); b.room(5).put('bomb', 2).sw(4); b.room(8, { f: 'sp' });
    b.room(4).tspAt(2, -1, 2.4, 0.9); b.room(4).sw(2); box(3); b.room(3); b.room(2, { c: 6 }); b.room(4); b.room(3).popAt(3, 1); b.room(6).put('station', 4).sw(2); b.room(3);
    b.room(3, { f: 6 }).room(2).room(3, { c: 'gap' }).room(4); b.holeBridge(5, -1); b.room(6).sw(3); b.put('box', 1); b.room(9, { c: 'sp' }); b.put('mon', 4, { r: 2 });
    b.room(6).sw(3).put('cannon', 5); b.room(3); b.room(2, { f: 5 }).room(6).sw(3); b.room(2, { c: 5 }).room(6).sw(3); box(5); b.room(2, { f: 5 }).room(5).put('station', 2);
    b.room(3).tspAt(3, -1, 2.4, 0.9); b.room(6).sw(3); b.room(7, { c: 'sp' }); b.put('saw', 3, { h: 2, dy: 1.6, per: 2.8 }); b.room(6).put('bomb', 4).sw(2); b.room(3);
    b.room(10, { f: 'sp' }); b.room(6).sw(3); box(5); b.room(2, { c: 5 }); b.room(5).put('mon', 2, { r: 1 }); b.room(3, { f: 'gap' }).room(5).sw(2); b.room(9, { f: 'sp' }); b.room(6).sw(2).put('station', 4);
    b.room(2, { c: 6 }).room(5); b.holeBridge(4, 1); b.room(6).sw(3); b.room(2, { f: 5 }).room(4).tspAt(2, -1, 2.4, 0.9); b.room(3, { c: 'gap' }).room(6).sw(2); b.room(8, { c: 'sp' }); b.put('saw', 3, { h: 1, dx: 1.5 }); b.room(6).sw(3).put('station', 5); box(1);
    b.room(9, { f: 'sp' }); b.room(6).sw(3); b.room(3).popAt(3, 1); b.room(3).popAt(3, -1); b.room(3); b.holeBridge(5, 1); b.room(3); b.room(3, { c: 'sp' }); b.room(8).goal(4);
    b.fill(-1, -10, -1, 1); b.fill(b.x, -10, b.x, 1);
    return b.build();
  });

  // 8. 온오프 ─ 스위치를 머리로 받으면 맵 전체의 블록이 바뀐다. ON이든 OFF든 길은 늘 하나 있다
  defs.push(() => {
    const b = B({ id: 'onoff', name: '온오프 블록', desc: '스위치를 머리로 받으면 온 맵의 블록이 바뀐다', tip: '상대가 블록 위에 있을 때 스위치를 받아라', theme: 'onoff', deep: true, padT: 9 });
    const L = 'lava', S = 'spike';
    b.go(8).start_().put('station', 1).go(8).osw(4).put('box', 1).strip('AAABBBAAABBB', L).go(4).sp(1).go(4).put('mon', 1, { r: 2 }).wall('A').go(3).wall('B').go(5).osw(3).put('bomb', 1);
    b.strip('AABBAABBAABB', S).go(5).put('station', 3).pop(3).go(4).put('box', 1);
    b.up(2).strip('AAABBB', L).up(2).strip('AAABBB', L).up(2).go(6).osw(3).put('boulder', 1, { h: 8 }).put('lever', 5).sp(2).go(4);
    b.strip('BBBAAABBBAAA', L).go(3).put('saw', 0, { h: 0.6, dx: 1.3 }).go(4).put('box', 1).tsp(2, 2.4, 0.9).go(5).put('station', 2).osw(4, 4);
    b.strip('AAABBBAAABBBAAA', S).go(4).put('lever', 1, { next: 1 }).bridge(5, L).go(4).put('mon', 1, { r: 1 }).down(2).go(4).wall('B').go(2).wall('A').go(3).put('bomb', 1).gap(3, L).go(5).osw(3).put('box', 1);
    b.up(2).strip('BBBAAA', L).up(2).strip('BBBAAA', L).up(2).go(6).put('station', 3).pop(2).go(4).jet(2.6, 1, 0).go(2).jet(2.6, 1, 0.6).go(4).put('box', 1).osw(2);
    b.strip('AABBAABBAABBAABB', L).go(4).put('boulder', 1, { h: 8 }).sp(2).go(4).down(3).go(5).put('mon', 2, { r: 1 }).go(3).put('bomb', 1);
    b.strip('AAABBBAAABBB', S).go(6).put('station', 3).osw(1).put('box', 1).wall('A').go(3).pop(3).go(3).put('lever', 1, { next: 1 }).bridge(5, L).go(4).tsp(2, 2.4, 0.9).go(4).osw(2);
    b.strip('BBBAAABBBAAABBB', L).go(3).pop(2).go(7).goal(4);
    return b.build();
  });

  G.LEVELS = defs.map(f => f());
})(globalThis.Game = globalThis.Game || {});
