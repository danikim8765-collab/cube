# 역학과 에너지 복습 앱 (2026-12)

2026년 12월 14일 역학과 에너지 시험을 준비하는 복습 앱이다. 시험 범위는 두 단원이다.

- 2단원 열역학: 제1법칙, 제2법칙, 열기관
- 3단원 탄성파와 소리: 단진동, 탄성파, 도플러 효과, 간섭, 정상파

구성은 국어 앱(`2026-12-korean-grammar-review/site`)과 같다.

- 개념 정리
- 개념 확인 (OX와 공식 카드)
- 공식 빈칸
- 문제 풀기
- 오답 노트
- 모의고사

## 문제 구성

- 선생님이 칠판에 적은 강조 번호 30문제가 들어 있다.
  - 2단원: 3, 7, 10, 13, 23, 27, 28, 30, 38, 42, 44
  - 3단원: 6, 7, 11, 19, 24, 27, 30, 35, 38, 43, 49, 52, 58, 61, 64, 68, 70, 82, 84
- 정답은 모두 문제지 답안과 맞춰 확인했다.
- 시험에는 똑같은 문제가 아니라 비슷한 유형이 나오므로, 문제마다 같은 원리로 바꾼 변형 문제를 2개씩 붙였다 (총 60개).
- 변형 문제 화면에서는 '원래 문제'를 펼쳐 그림과 조건을 다시 볼 수 있다.

## 쓰는 법

- 온라인: https://claude.ai/artifact/LjqsbTMNuPBWWSG9Xv1AY3 (처음에는 나만 볼 수 있다)
  - Claude에서 열면 풀이 기록이 계정으로 동기화된다.
  - 다른 곳에서는 브라우저에 저장된다.
- 웹: https://danikim8765-collab.github.io/cube/physics/ (누구나 열 수 있다, 검색엔진 제외)
  - 큐브 코치(`/cube/`), 국어(`/cube/korean/`)와 같은 Pages 브랜치의 `physics/` 폴더에만 올린다.
  - 저장 키(`phys-v1`)와 동기화 Gist 이름이 달라서 큐브·국어 기록과 섞이지 않는다.
  - `site/`를 고친 뒤 `scripts/deploy_pages.sh`로 갱신한다.
- 강조 문제 풀이: 앱 홈 → '강조 문제 풀이' (30문제, 232단계)
  - 단계마다 짧은 질문을 먼저 묻고, 고르면 맞았는지와 이유를 보여 준다. 마지막에 정답 고르기와 정리.
  - 문제 풀기에서 강조 문제를 푼 뒤 '단계별로 다시 풀어 보기'로도 들어간다.
  - 내용은 `site/data/steps-t.js`(2단원), `site/data/steps-w.js`(3단원)
- 실전 팁: 앱 홈 → '실전 팁' (66개)
  - "문제에 이 말이 보이면 → 바로 이 결론" 카드. 빨간 카드는 "이런 보기는 틀림".
  - 단원 칩으로 거르고, '결론 가리고 맞히기'로 카드를 눌러 가며 외운다.
  - 단원 개념 정리 끝과 강조 문제 풀이 마지막 화면에서도 들어간다.
  - 내용은 `site/data/tips.js`
- 패드 화면: 폭 760px 이상이면 넓은 한 칸(홈 카드 2열, 팁 2열).
  - 가로(폭 1000px 이상, 가로가 더 긴 화면)에서는 강조 문제 풀이와 객관식·단답·서술형이 왼쪽 문제 | 오른쪽 풀이 두 칸이 된다. 왼쪽은 고정되어 따로 스크롤된다.
  - 돌리면 그 자리에서 다시 그린다.
- 개념 학습지: `site/learn.html` (웹: https://danikim8765-collab.github.io/cube/physics/learn.html)
  - A4 18쪽: 단원마다 핵심 한 줄 → 개념 그림 → 따라 해 보기 → 직접 해 보기(★~★★★) → 함정 체크, 맨 뒤 정답
  - `node scripts/make_print.js learn` → `output/역학과에너지-개념학습지.pdf`
- 종이로 풀기: `site/print.html` (웹: https://danikim8765-collab.github.io/cube/physics/print.html)
  - 강조 문제만: `print.html?orig` (A4 18쪽, 30문제와 풀이 칸, 맨 뒤 빠른 정답) → `node scripts/make_print.js orig` → `output/역학과에너지-강조30문제-문제지.pdf`
  - A4 42쪽: 앞쪽 공식 요약과 개념 체크(OX·공식 빈칸), 그다음 문제, 맨 뒤 정답과 해설
  - `node scripts/make_print.js`를 실행하면 `output/역학과에너지-복습프린트.pdf`가 만들어진다.
- 강조 문제 풀이 노트: `site/solve.html` (웹: https://danikim8765-collab.github.io/cube/physics/solve.html)
  - 앱의 '강조 문제 풀이'를 종이로 옮긴 것. 시험장에 전자기기를 못 가져갈 때 자습실에서 읽는다.
  - A4 34쪽, 한 쪽에 한 문제(문제마다 글자 크기를 골라 한 쪽을 채운다, 풀이 두 단): 1~2쪽 생각 흐름 한눈에(문제마다 단계 순서, 정답, 쪽 번호) → 30문제 [문제 → 생각 흐름 → 232단계 질문·답·풀이 → 기억할 것] → 실전 팁 66개
  - `node scripts/make_print.js solve` → `output/역학과에너지-강조문제풀이노트.pdf` (두 번 찍어서 표에 쪽 번호를 넣는다, pdftotext 필요)
- 로컬: `site/` 폴더에서 `python3 -m http.server`를 실행한 뒤 브라우저로 연다.

## 폴더

| 경로 | 내용 |
|---|---|
| `input/` | 2단원·3단원 연습문제 PDF, 강조 번호 칠판 사진 (저장소에는 올리지 않음, `.gitignore`) |
| `scripts/deploy_pages.sh` | `site/`를 GitHub Pages의 `physics/`로 올린다 |
| `scripts/make_print.js` | `site/print.html`(기본), `site/learn.html`(`learn`), `site/solve.html`(`solve`)을 A4 PDF로 만든다 (Playwright) |
| `scripts/crop_figs.py` | PDF에서 강조 문제의 그림을 찾아 `site/img/`로 잘라 낸다 (pdfplumber, pdftoppm) |
| `site/index.html` | 화면과 테마 |
| `site/app.js` | 채점과 화면 흐름 (국어 앱 기반, 그림·⑮번까지 선택지·강조/변형 구분 추가) |
| `site/data.js` | 단원 목록과 공통 함수 |
| `site/md.js` | 글을 HTML로 바꾸는 함수. `$…$`(글 속), `$$…$$`(한 줄 가운데)는 KaTeX로 수식 글꼴로 그린다. 앱과 프린트가 같이 쓴다 |
| `site/vendor/katex/` | KaTeX 0.16.11 (MIT, 글꼴은 woff2만). 인터넷 없이도 수식이 보이게 함께 둔다 |
| `site/data/tips.js` | 실전 팁 (`TIP(단원, [{ s: 신호, t: 결론, w: 이유, n: 관련 문제, x: 틀린 보기 }])`) |
| `site/data/*.js` | 단원별 개념·OX·카드·빈칸·문제. 내용을 고칠 때는 여기만 고친다 |
| `site/img/` | 문제 그림 (`t`는 2단원, `w`는 3단원, 숫자는 문제 번호) |

## 수식 쓰는 법

데이터 파일의 수식은 KaTeX 문법으로 쓴다. 역슬래시가 그대로 남도록 ``R`…` ``(String.raw)로 감싼다. 예: ``R`$Q = \Delta U + W$` ``. 긴 유도식은 `\quad\Rightarrow\quad` 자리에서 자동으로 줄이 나뉜다. 빈칸 채우기의 답은 직접 입력하는 답이라 수식 문법을 쓰지 않는다. `learn.html`은 본문에 `$…$`를 쓰면 페이지 끝의 스크립트가 수식으로 바꾼다.
