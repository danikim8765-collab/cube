# 다시, 위로 (2026-12)

꾹 눌러 힘을 모아 뛰는 세로 등반 게임. 점프킹 같은 장르의 재미를 살리되 이름, 캐릭터, 그림, 맵, 음악은 모두 새로 만들었다.

## 하는 법

`index.html`을 브라우저로 연다. 파일 하나라서 인터넷 없이도 된다. 기록과 이어하기는 그 브라우저에만 저장된다.

| | 키보드 | 폰 |
|---|---|---|
| 이동, 공중 방향 전환 | ← → (A D) | 왼쪽 버튼 두 개 |
| 점프 | 스페이스를 눌렀다 놓기 | 점프 버튼을 눌렀다 놓기 |
| 기술 | 공중에서 점프 (시간 늦추기는 Shift도 됨) | 공중에서 점프 (늦춤 버튼) |
| 일시정지, 음악 | Esc, M | 오른쪽 위 버튼 |

챕터 4개(심해, 한밤의 단지, 멈춘 시계탑, 우주로 자라는 나무)는 아무 순서로나 할 수 있고, 다 깨면 하나로 이어진 하드 모드가 열린다.

## 고치는 법

`src/`를 고치고 `python3 scripts/build.py`로 `index.html`을 다시 만든다. `index.html`은 직접 고치지 않는다.

- `src/levels.js`: 맵. `SLIM`이 챕터별 난이도 손잡이(발판 너비 배율)다. 발판 위치를 바꾸면 `src/game.js`의 `MAPV`를 올려 옛 이어하기를 버린다.
- `src/physics.js`: 점프와 기술. `STEER`가 공중에서 꺾이는 세기다. `src/art.js`: 도트 그림. `src/audio.js`: 음악과 효과음. `src/game.js`, `src/page.html`: 화면과 조작.
- 화면에 새 글자를 쓰면 폰트를 다시 뽑는다: `pip install fonttools brotli`, `npm pack galmuri`로 받은 `Galmuri11.woff2` 경로를 `build.py` 뒤에 붙인다.

## 검사

- `node scripts/check.mjs`: 실제 물리로 모든 챕터와 하드 모드를 끝까지 오를 수 있는지 확인한다. 맵이나 물리를 고치면 꼭 돌린다.
- `node scripts/play-test.mjs`: 실제 페이지에서 키보드, 터치, 저장, 완주를 확인한다(Playwright 필요).
- `node scripts/estimate.mjs 0`: 손이 부정확한 가상의 사람으로 난이도를 비교한다. 실제 사람 기록이 아니다.

폰트는 Galmuri11(SIL OFL 1.1, `src/galmuri-LICENSE.txt`)에서 쓰는 글자만 뽑아 넣었다.
