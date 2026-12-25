# 본그림자

답장으로만 사건을 푸는 추리 게임. 밤의 천문대 책상에 앉아 편지를 뜯어 읽고, 어긋나는 두 문장을 찾아 다시 묻는다.
태블릿 가로 화면과 PC에서 한다. 한 번에 1시간 30분~2시간.

## 하는 법

`output/본그림자.html`을 브라우저로 연다. 파일 하나에 그림, 글꼴, 소리가 다 들어 있어서 인터넷 없이도 된다.
진행 상황은 그 브라우저에 자동으로 저장된다.

## ⚠️ 스포일러

범인과 결말이 들어 있는 파일이다. 직접 풀 사람은 열지 않는다.

- `input/설계서-스포일러.md`
- `src/story.mjs`, `scripts/playtest.cjs`

## 만든 방법

- `src/`: 게임(화면, 스타일, 엔진, 추리 데이터)
- `scripts/scene_*.py`: 배경을 Blender로 렌더링 → `pack_assets.py`로 `assets/`에 담는다.
- `scripts/make_textures.py`: 달과 종이 질감
- `scripts/build.mjs`: 설계서에서 편지 본문을 글자 그대로 뽑아 `output/`에 한 파일로 만든다.
- `scripts/check-text.mjs`: 게임 속 본문이 설계서와 같은지 검사
- `scripts/playtest.cjs`: 처음부터 끝까지 자동으로 플레이하는 검사

다시 만들 때: `FONTS=글꼴폴더 PY=fonttools가_있는_파이썬 node scripts/build.mjs`

## 출처

- 글꼴: Google Fonts의 나눔손글씨 펜·붓, 나눔명조, 고운바탕, 고운돋움, 개구, 하이멜로디, 푸어스토리, 감자꽃, 스타일리시, 송명 (모두 SIL OFL)
- 달 지도: three.js 예제 `moon_1024.jpg`
- 배경 그림과 소리는 직접 만들었다.
