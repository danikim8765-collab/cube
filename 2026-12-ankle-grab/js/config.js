// 캐릭터, 아이템, 기본 키. 숫자를 바꾸면 밸런스가 바뀐다. (기본캐 '보통이'가 기준값)
(function (G) {
  // run: 최고 속도(px/s)  jump: 점프 속도  thr: 던지는 힘  esc: 잡혔을 때 탈출 속도
  // mass: 몸무게(밀기·버티기)  kb: 밀려나는 정도
  G.CHARS = [
    { id: 'base', name: '보통이', role: '기본캐', run: 260, jump: 720, thr: 1, esc: 1, mass: 1, kb: 1,
      skill: 'dash', cd: 2.4, skillName: '짧은 대시', good: '짧은 대시로 툭 치고 빠진다', bad: '특별히 못하는 것도, 압도하는 것도 없다' },
    { id: 'jangsa', name: '쿵장사', role: '장사', run: 240, jump: 716, thr: 1.5, esc: 1.15, mass: 1.5, kb: 0.8,
      skill: null, cd: 0, skillName: '괴력 던지기', good: '한번 잡으면 화면 끝까지 던진다', bad: '발이 느리다' },
    { id: 'rabbit', name: '깡총이', role: '토끼', run: 250, jump: 656, thr: 0.9, esc: 0.55, mass: 0.85, kb: 1.1, dbl: 500,
      skill: null, cd: 0, skillName: '2단 점프', good: '공중에서 한 번 더 뛴다', bad: '잡히면 잘 못 빠져나온다' },
    { id: 'ghost', name: '스르륵', role: '유령', run: 256, jump: 712, thr: 0.6, esc: 1, mass: 0.9, kb: 1,
      skill: 'phase', cd: 7, skillName: '1초 통과', good: '1초 동안 사람, 잡기, 함정을 통과한다', bad: '던지는 힘이 약하다' },
    { id: 'magnet', name: '찰싹이', role: '자석', run: 262, jump: 672, thr: 1, esc: 1, mass: 1.1, kb: 0.95,
      skill: 'pull', cd: 5, skillName: '끌어당기기', good: '벽 너머 상대도 확 끌어온다', bad: '점프가 낮다' },
    { id: 'lizard', name: '쩍쩍이', role: '도마뱀', run: 258, jump: 706, thr: 0.95, esc: 1.05, mass: 0.7, kb: 1.35, wall: true,
      skill: null, cd: 0, skillName: '벽 붙기', good: '벽에 붙어서 버티고 벽을 차고 뛴다', bad: '밀치면 멀리 날아간다' },
    { id: 'bomber', name: '펑이', role: '폭탄마', run: 260, jump: 720, thr: 1.1, esc: 1, mass: 1, kb: 1, boom: true,
      skill: null, cd: 0, skillName: '길동무 폭발', good: '죽으면서 옆 사람까지 데려간다', bad: '이동기가 없다' }
  ];

  G.USES = 3; // 원격 버튼, 바위 레버, ON/OFF 스위치를 한 사람이 한 판에 하나당 쓸 수 있는 횟수

  G.ITEMS = {
    hook: { name: '갈고리', tip: '상대를 내 앞으로 끌어온다' },
    swap: { name: '자리 바꾸기', tip: '거리 상관없이 둘의 위치를 바꾼다' },
    ice: { name: '얼음총', tip: '맞으면 꽁꽁 얼어서 미끄러진다' },
    giant: { name: '거대화', tip: '6초 동안 커져서 밟으면 죽인다' },
    shield: { name: '방패', tip: '죽음이나 방해를 한 번 막는다' },
    fake: { name: '가짜 상자', tip: '바닥에 놓는다. 열면 터진다' },
    rev: { name: '좌우 반전', tip: '상대 좌우 조작을 5초 뒤집는다' }
  };

  // 한 사람에 5개: 좌, 우, 점프, 손(잡기·던지기·레버), 기술(아이템이 있으면 아이템)
  G.KEYS = [
    { l: 'KeyA', r: 'KeyD', j: 'KeyW', h: 'KeyS', s: 'KeyF' },
    { l: 'ArrowLeft', r: 'ArrowRight', j: 'ArrowUp', h: 'ArrowDown', s: 'Slash' }
  ];
  G.TEAM = [
    { name: '홍팀', col: '#e5392b', dark: '#a81f18', light: '#ff8a76' },
    { name: '청팀', col: '#1f5be0', dark: '#123a99', light: '#7fb0ff' }
  ];
})(globalThis.Game = globalThis.Game || {});
