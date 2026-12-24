# 발목잡기

키보드 한 대로 둘이 하는 2D 플랫포머 대전 게임. 먼저 골에 가면 이기는데, 실제로는 상대를 못 가게 막는 게임이다.

## 실행

`index.html`을 더블클릭하면 브라우저에서 바로 열린다. 설치도 인터넷도 필요 없다.

## 조작

| | 홍팀 | 청팀 |
|---|---|---|
| 이동 | A / D | ← / → |
| 점프 | W | ↑ |
| 손: 잡기, 던지기, 레버, 폭탄, 대포 타기 | S | ↓ |
| 기술: 아이템이 있으면 아이템, 없으면 캐릭터 기술 | F | / |

- 점프를 누른 채 던지면 위로 던진다. 잡혔을 때는 아무 키나 연타한다.
- Esc 멈춤, M 소리 끄기. 키는 첫 화면의 '키 설정'에서 바꾼다. 거기서 동시에 눌리는지도 시험할 수 있다.

## 파일

- `js/config.js` 캐릭터와 아이템 수치. **밸런스는 여기서 고친다**
- `js/levels.js` 맵 7개, `js/builder.js` 맵 제작 도구
- `js/engine.js` 게임 규칙(화면과 분리), `js/render.js` 화면, `js/sprites.js` 그림, `js/audio.js` 소리, `js/main.js` 메뉴와 라운드

## 검사 (Node.js 필요)

맵이나 수치를 고쳤으면 다시 돌린다.

- `node tests/rules.js` 잡기, 함정, 아이템, 원격 방해, 맵 규칙
- `node tests/solve.js all all` 봇이 모든 맵을 모든 캐릭터로 혼자 깨 본다(몇 분 걸림). `node tests/solve.js ice 4`처럼 하나만 볼 수도 있다
- `node tests/coop.js` 봇 둘이 협력해서 '배신의 협동'을 깨 본다
- `python3 tests/make-fonts.py` 화면 글을 고쳐서 새 글자가 생겼을 때 글꼴을 다시 만든다(인터넷 필요)

글꼴은 Bagel Fat One과 Gowun Dodum(SIL Open Font License 1.1).
