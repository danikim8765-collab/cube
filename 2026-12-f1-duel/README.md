# 맞수 GP (2026-12)

노트북 한 대로 둘이 겨루는 2D 탑다운 F1 스타일 레이싱 게임.
화면을 반씩 나눠 쓰고 가속 키 하나로 달린다. 차는 트랙을 따라 저절로 돌고, 코너에서 너무 빠르면 탈선해 2초 동안 멈춘다. 타이어, 피트 타이밍, DRS, ERS로 승부하고, 피트는 3D로 보여준다.

2026-12-23에 첫 판(한 화면, WASD 조향)을 지금 방식(화면 2분할, 미니맵, 가속 키 하나, 탈선)으로 바꿨다.

## 쓰는 법

`index.html`을 브라우저로 연다. 글꼴과 3D 라이브러리까지 파일 안에 들어 있어서 인터넷이 없어도 된다.

| | 가속 (떼면 브레이크) | ERS | DRS | 피트 예약 | 피트에서 타이어 고르기 |
|---|---|---|---|---|---|
| 1P | W | Space | E | Q | A, D |
| 2P | ↑ | Enter | / | . | ←, → |

`Esc` 멈춤, `M` 소리. 자세한 규칙은 메뉴의 "규칙 보기"에 있다.

노트북 키보드는 여러 키를 한꺼번에 누르면 일부가 안 먹을 수 있다. 그럴 때는 한 명이 USB 키보드를 쓰면 된다.

## 파일

- `index.html`: 완성본. 직접 고치지 말고 아래 소스를 고친 뒤 다시 만든다.
- `scripts/build.mjs`: 소스를 합쳐 `index.html`을 만든다 (`node scripts/build.mjs`)
- `scripts/src/`
  - `tracks.js`: 서킷 모양, 바퀴 수
  - `sim.js`: 물리와 규칙. 속도, 탈선, 스턴 시간, 타이어, 벌칙 숫자가 맨 위에 모여 있다
  - `teams.js`: 가상 팀 이름, 색, 로고
  - `car2d.js`, `render2d.js`: 위에서 본 차, 서킷, 따라가는 카메라, 미니맵
  - `pit3d.js`: 피트 3D 장면
  - `audio.js`: 소리 (모두 코드로 만든다)
  - `main.js`, `page.html`, `style.css`: 메뉴, 키 입력, 계기판, 결과표
- `scripts/test/`
  - `pace.mjs`: 실력별 랩 타임과 탈선 횟수
  - `duel.mjs`: 타이어 전략별 기록, 실력 차에 따른 승패
  - `fair.mjs`: 1P 자리와 2P 자리의 공정성
  - `browser.cjs`, `keys.cjs`: 브라우저에서 완주와 키 입력 확인 (Playwright 필요)
- `scripts/fonts/`, `scripts/vendor/`: 글꼴(Black Han Sans, IBM Plex Sans KR, OFL)과 three.js(MIT)

팀, 로고, 서킷, 광고판 이름은 모두 지어낸 것이다.
