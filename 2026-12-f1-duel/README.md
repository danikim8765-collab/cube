# 맞수 GP (2026-12)

노트북 한 대로 둘이 겨루는 2D 탑다운 F1 스타일 레이싱 게임.
한 화면에 다 보이는 서킷에서 타이어, 피트 타이밍, DRS, ERS로 승부한다. 피트에 들어가면 3D 중계 창이 열리고, 실수하면 크루가 허둥댄다.

## 쓰는 법

`index.html`을 브라우저로 연다. 글꼴과 3D 라이브러리까지 파일 안에 들어 있어서 인터넷이 없어도 된다.

| | 운전 | ERS | DRS | 피트 예약 |
|---|---|---|---|---|
| 1P | W A S D | Space | E | Q |
| 2P | 방향키 | Enter | / | . |

`Esc` 멈춤, `M` 소리. 자세한 규칙은 메뉴의 "규칙 보기"에 있다.

노트북 키보드는 여러 키를 한꺼번에 누르면 일부가 안 먹을 수 있다. 그럴 때는 한 명이 USB 키보드를 쓰면 된다.

## 파일

- `index.html`: 완성본. 직접 고치지 말고 아래 소스를 고친 뒤 다시 만든다.
- `scripts/build.mjs`: 소스를 합쳐 `index.html`을 만든다 (`node scripts/build.mjs`)
- `scripts/src/`
  - `tracks.js`: 서킷 모양, 바퀴 수
  - `sim.js`: 물리와 규칙. 속도, 타이어, 벌칙 숫자가 맨 위에 모여 있다
  - `teams.js`: 가상 팀 이름, 색, 로고
  - `car2d.js`, `render2d.js`: 위에서 본 차와 서킷 그림
  - `pit3d.js`: 피트 3D 장면
  - `audio.js`: 소리 (모두 코드로 만든다)
  - `main.js`, `page.html`, `style.css`: 메뉴, 키 입력, 계기판, 결과표
- `scripts/test/`
  - `bots.mjs`: 타이어 전략별 기록 비교
  - `duel.mjs`, `fair.mjs`: 역전 횟수, 자리 공정성
  - `human.mjs`: 반응이 느린 사람을 흉내 내 난이도 확인
  - `browser.cjs`, `keys.cjs`: 브라우저에서 완주와 키 입력 확인 (Playwright 필요)
- `scripts/fonts/`, `scripts/vendor/`: 글꼴(Black Han Sans, IBM Plex Sans KR, OFL)과 three.js(MIT)

팀, 로고, 서킷, 광고판 이름은 모두 지어낸 것이다.
