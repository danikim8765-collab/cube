# 고스톱 (2026-12)

컴퓨터와 둘이 치는 고스톱(맞고). 웹 브라우저에서 바로 한다.

## 쓰는 법

- 온라인: https://claude.ai/artifact/TSCxhHqKaKpzhYBDqACKLJ (처음에는 나만 볼 수 있음)
- 로컬: `index.html`을 브라우저로 연다.
- 손패를 누르면 낸다. 숫자 키 1~0으로도 낼 수 있다. 짝이 있는 패는 조금 올라와 있다.
- 설정에서 상대(쉬움, 보통, 어려움), 1점당 돈, 빠르기, 소리를 바꾼다. 하던 판과 기록은 브라우저에 저장된다.

## 파일

- `engine.js`: 규칙과 점수 계산. 집에서 치는 규칙과 다르면 여기를 고친다. 정산은 `settle`, 피 뺏기는 `resolve`.
- `ai.js`: 컴퓨터의 수. 어려움은 안 보이는 패를 무작위로 섞어 끝까지 둬 보고 고른다(상대 패를 훔쳐보지 않는다). 훈수도 같은 방식이다.
- `ui.js`, `index.html`: 화면
- `img/hwatu.webp`: 화투 50장. `scripts/cards.js`로 그려서 굽는다(Playwright 필요).
- `scripts/test.js`: 규칙 점검. `node scripts/test.js`, 난이도 비교까지 하려면 `node scripts/test.js 1000 duel`

규칙은 게임 안의 "규칙"에 적혀 있다.
