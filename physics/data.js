/* 문제 은행 (역학과 에너지: 2단원 열역학 강조 11문제, 3단원 탄성파와 소리 강조 19문제)
   - 단원마다 data/단원id.js 파일 하나. 파일 안에서 U('t1', {...})로 넣는다.
   - 글자 꾸미기: **굵게**, __밑줄__
   - 빈칸: {{정답}}  여러 답을 인정하면 {{λ/2|반파장}}처럼 | 로 나눈다(첫 번째가 표시됨)
   - 문제 그림: img: 'w30' 또는 ['w82', 'w82a'] (site/img/의 파일 이름, scripts/crop_figs.py가 만든다)
   - no: 화면 위 꼬리표 (예: '3단원 30번', '30번 변형'), orig: true 는 선생님 강조 원본 문제
   - id는 한 번 정하면 바꾸지 않는다. 바꾸면 그 문제의 풀이 기록이 사라진다. */
window.DATA = {
  sample: false,
  exam: { title: '역학과 에너지 시험', date: '2026-12-14' },
  units: [
    { id: 't1', title: '열역학 제1법칙', src: '2단원 3·7·10·13번' },
    { id: 't2', title: '순환 과정과 열기관', src: '2단원 23·27·28·30번' },
    { id: 't3', title: '열역학 제2법칙과 엔트로피', src: '2단원 38·42·44번' },
    { id: 'w1', title: '단진동', src: '3단원 6·7·11·19번' },
    { id: 'w2', title: '파동의 표현', src: '3단원 24·27·30·35번' },
    { id: 'w3', title: '도플러 효과', src: '3단원 38·43·49·52번' },
    { id: 'w4', title: '소리의 간섭', src: '3단원 58·61·64번' },
    { id: 'w5', title: '정상파', src: '3단원 68·70·82·84번' },
  ],
  notes: [], ox: [], cards: [], blanks: [], quiz: [], passages: {},
};
window.U = (unit, o) => {
  const D = window.DATA;
  if (o.notes) D.notes.push({ unit, blocks: o.notes });
  ['ox', 'cards', 'blanks', 'quiz'].forEach(k => (o[k] || []).forEach(x => D[k].push(Object.assign({ unit }, x))));
};
/* <보기> ㄱ, ㄴ, ㄷ 고르기 선택지 */
window.G7 = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄱ, ㄴ', 'ㄱ, ㄷ', 'ㄴ, ㄷ', 'ㄱ, ㄴ, ㄷ'];
/* 강조 문제 단계별 풀이 (data/steps-*.js) */
window.STEPS = {};
window.ST = (id, o) => { window.STEPS[id] = o; };
/* 수식이 든 글은 R`…`로 쓴다 (역슬래시를 그대로 둔다). 줄바꿈은 실제 줄바꿈 */
var R = String.raw;
var OX = ['O (맞다)', 'X (틀리다)'];
var UPDOWN = ['올라간다', '내려간다', '그대로다'];
