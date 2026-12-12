"""화법 지문 전사본(text/4-기말범위-화법지문)에서 지문과 문항을 그대로 뽑아 site/data/hw-psg.js, hw-quiz.js를 만든다.

손으로 다시 치지 않으므로 전사본과 사이트 글자가 어긋나지 않는다.
정답과 해설만 아래 ANS에 적는다(교재에 정답 표시가 없어 풀이로 확인한 답).
실행: python3 scripts/build_hwabeop.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
T = ROOT / 'text' / '4-기말범위-화법지문'
OUT = ROOT / 'site' / 'data'


def lines(f):
    return (T / f'{f}.md').read_text(encoding='utf-8').split('\n')


def block_after(f, start_pat):
    """start_pat 줄 다음에 오는 첫 번째 인용 블록(> 줄 묶음)을 돌려준다."""
    L = lines(f)
    i = next(k for k, l in enumerate(L) if re.search(start_pat, l))
    out, started = [], False
    for l in L[i + 1:]:
        if l.startswith('>'):
            started = True
            out.append(l[1:].lstrip(' ') if l != '>' else '')
        elif started and l.strip():
            break
    return out


def clean(s):
    s = s.replace('{강조: 네모}', '')
    s = re.sub(r'\s*\(괄호 끝 위치[^)]*\)', '', s)
    return s.rstrip()


def parts_of(raw):
    """┌[A] … └[A] 를 묶음으로 바꾼다."""
    root = []
    stack = [root]
    for l in raw:
        l = clean(l)
        if not l.strip():
            continue
        m = re.match(r'^┌\[(\w)\]', l)
        if m:
            g = {'g': m.group(1), 'parts': []}
            stack[-1].append(g)
            stack.append(g['parts'])
            continue
        if re.match(r'^└\[(\w)\]', l):
            stack.pop()
            continue
        stack[-1].append(l)
    return root


# ---------- 지문 ----------
P = {}


def psg(pid, title, src, lead, segs):
    parts = []
    for label, raw in segs:
        if label:
            parts.append({'h': label})
        parts.extend(parts_of(raw))
    P[pid] = {'title': title, 'src': src, 'lead': lead, 'parts': parts}


def set_lead(f, pat):
    l = next(x for x in lines(f) if re.search(pat, x))
    return re.sub(r'^\*\*[^*]+\*\*\s*\[[^\]]+\]\s*', '', l).strip()


psg('hw-fish', '말뚝망둑어와 꾸구리의 눈', '2024학년도 수능 · 교재 111~113', set_lead('IMG_2938', r'^\*\*111~113'),
    [(None, block_after('IMG_2938', r'^\*\*111~113'))])
psg('hw-hanji', '전통 한지 (대화 · 초고)', '2024학년도 수능 · 교재 114~118', set_lead('IMG_2940', r'^\*\*114~118'),
    [('(가)', block_after('IMG_2940', r'^\*\*\(가\)')), ('(나)', block_after('IMG_2940', r'^\*\*\(나\)'))])
psg('hw-fungi', '곰팡이의 균사와 식물 뿌리', '2024학년도 9월 모의평가 · 교재 122~124', set_lead('IMG_2942', r'^\*\*122~124'),
    [(None, block_after('IMG_2942', r'^\*\*122~124'))])
psg('hw-museum', '박물관에 바란다 (대담 · 대화 · 건의문)', '2024학년도 9월 모의평가 · 교재 125~129', set_lead('IMG_2944', r'^\*\*125~129'),
    [('(가)', block_after('IMG_2944', r'^\*\*\(가\)')), ('(나)', block_after('IMG_2945', r'^\*\*\(나\)')),
     ('(다)', block_after('IMG_2945', r'^\*\*\(다\)'))])
psg('hw-hangul', '주시경과 최현배 (강연)', '2024학년도 6월 모의평가 · 교재 133~135', set_lead('IMG_2946', r'^\*\*133~135'),
    [(None, block_after('IMG_2946', r'^\*\*133~135'))])
psg('hw-driver', '초보 운전 표지 의무화 (토론 · 소감문)', '2024학년도 6월 모의평가 · 교재 136~140', set_lead('IMG_2948', r'^\*\*136~140'),
    [('(가)', block_after('IMG_2948', r'^\*\*\(가\)')), ('(나)', block_after('IMG_2948', r'^\*\*\(나\)'))])
psg('hw-road', '도로의 안전 설계', '2023학년도 수능 · 교재 166~168', set_lead('IMG_2950', r'^\*\*166~168'),
    [(None, block_after('IMG_2950', r'^\*\*166~168'))])
psg('hw-plant', '식물 지도 만들기 (후기 · 대화)', '2023학년도 수능 · 교재 169~173', set_lead('IMG_2952', r'^\*\*169~173'),
    [('(가)', block_after('IMG_2952', r'^\*\*\(가\)')), ('(나)', block_after('IMG_2952', r'^\*\*\(나\)'))])
psg('hw-seed', '종자 금고', '2023학년도 9월 모의평가 · 교재 177~179', set_lead('IMG_2955', r'^\*\*177~179'),
    [(None, block_after('IMG_2955', r'^\*\*177~179'))])

# 팬 상품: (나)가 두 사진에 걸쳐 있다. 앞 사진의 잘린 마지막 줄은 버리고 뒤 사진의 온전한 발화를 쓴다.
na1 = block_after('IMG_2956', r'^\*\*\(나\)')
na1 = [l for l in na1 if '[다음 사진으로 이어짐]' not in l]
psg('hw-fan', '청소년의 팬 상품 소비 (초고 · 대화)', '2023학년도 9월 모의평가 · 교재 180~184', set_lead('IMG_2956', r'^\*\*180~184'),
    [('(가)', block_after('IMG_2956', r'^\*\*\(가\)')), ('(나)', na1 + block_after('IMG_2957', r'^\*\*\(나\)'))])
psg('hw-garden', '텃밭 작물 배치 (사례 발표)', '2023학년도 6월 모의평가 · 교재 188~190', set_lead('IMG_2959', r'^\*\*188~190'),
    [(None, block_after('IMG_2959', r'^\*\*188~190'))])

# 디스토피아: (나) 마지막 문장이 쪽을 넘어간다.
nb = block_after('IMG_2961', r'^\*\*\(나\)')
tail = block_after('IMG_2962', r'^\*\*\(나\)')
cut = '그리고 이러한 디스토피아 작품의 인기 현상은 사회를 개선하'
assert nb[-1].endswith(cut + '[다음 쪽으로 이어짐]') and tail[0].startswith('…' + cut)
nb[-1] = nb[-1].replace('[다음 쪽으로 이어짐]', '') + tail[0][len('…' + cut):]
nb += tail[1:]
psg('hw-dystopia', '디스토피아 작품의 인기 현상 (대화 · 초고)', '2023학년도 6월 모의평가 · 교재 191~195', set_lead('IMG_2961', r'^\*\*191~195'),
    [('(가)', block_after('IMG_2961', r'^\*\*\(가\)')), ('(나)', nb)])
psg('hw-info', '담화의 정보성: 구정보와 신정보', '10월 모의고사 1~3번', set_lead('IMG_2963', r'^\*\*\[1~3\]'),
    [(None, block_after('IMG_2963', r'^\*\*\[1~3\]'))])

for p in P.values():
    p['lead'] = p['lead'].replace('물음에 답하시오.', '').strip()


# ---------- 문항 ----------
def question(f, num):
    """'**111** ▸… [출처]' 또는 '**1.** 발문' 형식의 문항을 읽는다."""
    L = lines(f)
    pat = re.compile(rf'^\*\*{num}\*\* ▸\S+ \[([^\]]+)\]|^\*\*{num}\.\*\* (.+)')
    i = next(k for k, l in enumerate(L) if pat.match(l))
    m = pat.match(L[i])
    src, q = (m.group(1), []) if m.group(1) else ('10월 모의고사', [m.group(2)])
    box, tbl, ch = [], [], []
    for l in L[i + 1:]:
        if re.match(r'^\*\*\d', l) or l.startswith('정답:') or l.startswith('---') or (l.startswith('(') and ch):
            break
        if l.startswith('>'):
            box.append(l[1:].lstrip(' ') if l != '>' else '')
        elif l.startswith('|'):
            if not re.match(r'^\|[-| ]+\|$', l):
                tbl.append([c.strip() for c in l.strip('|').split('|')])
        elif l and l[0] in '①②③④⑤':
            ch.append(l[1:].strip())
        elif l.strip() and not ch and not box and not re.match(r'^\(.*\)$', l.strip()):
            q.append(l.strip())
    if not ch:  # 계획표 문항: 선지가 <보기> 줄 끝의 '…… ①'로 붙어 있다
        for b in box:
            m2 = re.match(r'^\s*(?:[-∘•]\s*)?(.+?)\s*…+\s*([①②③④⑤])$', b)
            if m2:
                ch.append(m2.group(1).strip())
    assert len(ch) == 5, (f, num, ch)
    box = [b for b in box if not re.match(r'^<\s*보\s*기\s*>$', b.strip())]
    while box and not box[-1].strip():
        box.pop()
    while box and not box[0].strip():
        box.pop(0)
    return src, ' '.join(q), '\n'.join(clean(b) for b in box), tbl, ch


# (파일, 문항 번호, 지문 id, 정답, 해설). 범위: 사진 속 메모 114~115, 122~124, 125~126, 133~135, 136~139,
# 166~168, 171, 173, 177~179, 182, 188~190, 191~192 + 10월 모의고사 1~10번(1~3 화법, 4~6 사진 없음, 7~10은 IMG_2964). 111~113은 사진은 있으나 메모에 없음.
ANS = [
    ('IMG_2939', 111, 'hw-fish', 4, '"(청중의 반응을 살피며) 잘 떠오르지 않으시죠?", "그렇다면 꾸구리는 낮과 밤 중 언제 주로 활동할까요? (대답을 듣고)"처럼 질문하고 반응을 확인한다. 진행 순서 안내(③)나 공유 기억(⑤)은 없다.'),
    ('IMG_2939', 112, 'hw-fish', 5, '꾸구리 사진은 "나란히 놓인 두 사진"이다. 한 화면에 함께 보여 주었으므로 \'순차적으로\'가 틀렸다.'),
    ('IMG_2939', 113, 'hw-fish', 4, '학생 1은 궁금증, 학생 3은 신뢰성 의문이다. 둘 다 정보의 \'효용성(쓸모)\'을 판단하지는 않았다.'),
    ('IMG_2941', 114, 'hw-hanji', 4, '"그런데 이렇게 우수한 전통 한지가 정작 국내에서는…", "그럼 해결 방안에 대해 이야기해 볼까?"로 대화 내용을 바꾼다. ③: 입장을 확인했지만 합의를 이끌어 내지는 않았다.'),
    ('IMG_2941', 115, 'hw-hanji', 5, '학생 3은 학생 2의 방안이 부족하다(정부 차원만으로는 안 된다)고 했지, \'공정하지 못하다\'고 한 적은 없다.'),
    ('IMG_2942', 122, 'hw-fungi', 2, '발표 순서를 도입에서 밝히는 말이 없다. ①은 "지난 수업 시간에… 조사했던 활동", ③은 "알고 있나요? (청중의 반응을 살피고)", ④는 균사의 정의, ⑤는 "다리와 같은 역할".'),
    ('IMG_2942', 123, 'hw-fungi', 4, '㉡ 바로 뒤에 양분이 곰팡이 → 식물 뿌리, 식물 → 곰팡이로 오가는 내용이 나온다. ⑤의 [화면 3]은 ㉢에서 균사가 세포 안으로 들어가는지, 감싸는지를 보여 준다.'),
    ('IMG_2944', 124, 'hw-fungi', 3, 'ⓐ 바로 뒤 답이 "곰팡이나 식물에 눈이 있어 서로를 찾아가는 것은 아닙니다… 유인하여 만날 수 있지요"이므로, 떨어져 있는 둘이 어떻게 만나는지 물은 것이다.'),
    ('IMG_2945', 125, 'hw-museum', 4, '[B]: "두 분의 좋은 말씀 고맙습니다. 다음으로 운영상 중점을 둘 부분을 논의해 볼까요?" ①: [A]는 전문가 1의 \'제안\'을 요약한 것이다. ⑤: [C]는 문제가 아니라 기대 효과를 말한다.'),
    ('IMG_2945', 126, 'hw-museum', 5, '전문가 2는 복합 문화 공간을 제안했지만, 공간별로 시민이 얻는 효과를 이유로 들지는 않았다.'),
    ('IMG_2947', 133, 'hw-hangul', 1, '\'주 보따리\', 옥중 솜옷 속 쪽지가 인물의 특성(열정, 굳은 의지)을 보여 주는 일화이다.'),
    ('IMG_2947', 134, 'hw-hangul', 5, '주시경 선생의 말("말이 오르면 나라도 오르고…")만 인용했다. 최현배 선생이 남긴 말은 인용하지 않았다.'),
    ('IMG_2947', 135, 'hw-hangul', 2, '청중 2는 강연 내용이 자기 발표에 쓸모 있다고 판단한다(유용성 평가). ⑤: 청중 2는 정보를 더 찾지 않고 발표에 넣겠다고만 했다.'),
    ('IMG_2949', 136, 'hw-driver', 4, '"얼마 전 초보 운전자의 운전 미숙으로 인해 교통사고가 연이어 발생하면서…" 최근 사건으로 논의의 필요성을 드러낸다. ①: 용어를 정의했지만 동의를 구하지는 않았다.'),
    ('IMG_2949', 137, 'hw-driver', 3, '㉢은 의무화하면 오히려 위협 운전이 생길 수 있다는 부작용을 지적한 것이다. \'공정하지 않다\'는 지적이 아니다.'),
    ('IMG_2951', 166, 'hw-road', 1, '용어의 개념을 정의해 화제의 범위를 한정하는 부분이 없다. ②는 "지난 수업 시간에… 배웠는데요", ③은 "느껴 본 적 있나요? (대답을 듣고)", ④는 월 평균 2.6건 → 3개월간 0건.'),
    ('IMG_2951', 167, 'hw-road', 5, '㉢ 뒤에 조명등 설치 간격이 달라 입구·출구 쪽이 밝다는 설명이 나온다. ①: 멜로디는 [자료 2](㉡). ④: 중간이 어둡다는 내용은 맞지만 ㉠이 아니라 ㉢이다.'),
    ('IMG_2951', 168, 'hw-road', 3, '학생 1은 도서관에서 원리를, 학생 2는 실제 도로 위치를 조사하겠다고 했다. 둘 다 추가 정보 탐색.'),
    ('IMG_2953', 171, 'hw-plant', 3, '잘못 이해한 사람은 학생 1뿐이다(약효로 이해). 학생 3은 오해하지 않았고, 학생 1의 오해를 바로잡았다.'),
    ('IMG_2954', 173, 'hw-plant', 4, '"장소마다 대표 식물을 하나씩 선정해서 … 사진도 함께 제시"하기로 했는데, 하늘습지(㉣)에만 사진이 없다.'),
    ('IMG_2955', 177, 'hw-seed', 4, '"개똥쑥에서 말라리아 치료 성분을 발견했다는 지난주 특강 내용 기억나시나요?"로 공유 경험을 언급하며 주의를 환기한다.'),
    ('IMG_2955', 178, 'hw-seed', 4, '㉢에서 "외부 영향을 최소화하기 위해 지하에 종자를 보관"한다고 말하며 [화면 3]을 보여 준다. ③: [화면 2]의 40%는 전체 식물 종 가운데 멸종 우려 종의 비율이다.'),
    ('IMG_2956', 179, 'hw-seed', 3, '외국 종자도 기탁받아 4천 종 넘게 보관한다는 내용은 발표에 있었다. 그러므로 "발표에 없었네요"라는 답과 맞지 않는다.'),
    ('IMG_2958', 182, 'hw-fan', 2, '학생 1의 "괜찮아. 이제 막 시작했어."는 늦은 상대의 부담을 덜어 주는 말(㉮)이다. 문제의 원인을 \'자신의 탓\'으로 돌리는 말(㉯)은 아니다.'),
    ('IMG_2960', 188, 'hw-garden', 1, '그림을 그리며 설명하지 않았다. 미리 만든 배치도를 화면에 제시했다. ②는 큰 목소리, ③은 "여러분도 비슷한 마음이실 거예요", ④는 "어떻게 해야 할까요? (잠시 뒤에)…".'),
    ('IMG_2960', 189, 'hw-garden', 4, '옥수수가 어느 위치에서도 잘 자랐다는 내용은 발표에 없다.'),
    ('IMG_2960', 190, 'hw-garden', 3, '청자 3은 구체적인 키 정보가 없어서 아쉬워한다. ①: 교체 이유(좁은 땅을 효율적으로 사용)는 발표에 있었다. 청자 1은 발표를 정확히 이해하지 못한 것이다.'),
    ('IMG_2962', 191, 'hw-dystopia', 2, '학생 1은 사전에서 찾은 정의를 말했지만, 그것이 이해되는지 확인하지는 않았다. ③은 "그렇지?", ④는 "구체적인 메시지가 뭔지 알려 줄래?".'),
    ('IMG_2962', 192, 'hw-dystopia', 5, '㉤ "허구적 미래가 현재를 비판한다는 게 이해가 안 되는 거구나"는 학생 1의 말을 재진술하며 궁금한 점을 확인한다. ④: 학생 1이 잘못 파악한 부분은 없었다.'),
    ('IMG_2963', 1, 'hw-info', 2, '"알고 계셨나요? (대답을 듣고) 네, 생소하게 들리시죠?"처럼 질문을 던지며 상호 작용한다.'),
    ('IMG_2963', 2, 'hw-info', 4, '구정보와 신정보의 특징을 나열하거나 각각을 생략했을 때의 장점을 분석하지 않았다. 생략은 구정보에 대해서만 예를 들었다.'),
    ('IMG_2963', 3, 'hw-info', 2, 'ⓑ의 \'점심은\'은 보조사가 붙은 구정보지만, 주어가 아니라 목적어이다(주어 \'나는\'은 생략). 문법(문장 성분)과 화법(정보성)을 함께 묻는 유형.'),
]

# 시험 범위는 화법 단독 세트만이다(사용자 확인). 화법과 작문이 함께 나온 통합 세트는 전사본과 정답은
# 남겨 두되 사이트에는 넣지 않는다.
HWAJAK = {'hw-hanji', 'hw-museum', 'hw-driver', 'hw-plant', 'hw-fan', 'hw-dystopia'}
for pid in HWAJAK:
    P.pop(pid)
ANS = [x for x in ANS if x[2] not in HWAJAK]

Q = []
for f, num, pid, a, exp in ANS:
    src, q, box, tbl, ch = question(f, num)
    it = {'id': f'q-hw-{num}' if f != 'IMG_2963' else f'q-hw-s{num}', 'type': 'mc', 'psg': pid,
          'q': q, 'choices': ch, 'a': a,
          'exp': f'{exp} (' + (f'{src} {num}번. 시험지' if f == 'IMG_2963' else f'{src} · 교재 {num}번. 교재') + '에 정답 표시가 없어 풀이로 확인함)'}
    if box:
        it['box'] = box
        if re.search(r'\[(화면|자료) ?\d|\[지도 그림\]|참고한 내용', box + q):
            it['bl'] = '자료'
        elif '계획' in q:
            it['bl'] = '계획'
    if tbl:
        it['tbl'] = [[''] + tbl[0][1:]] + tbl[1:] if tbl[0][0] == '' else tbl
    Q.append(it)

OUT.joinpath('hw-psg.js').write_text(
    '/* 자동 생성: scripts/build_hwabeop.py (전사본에서 뽑음. 직접 고치지 말 것) */\n'
    f'Object.assign(window.DATA.passages, {json.dumps(P, ensure_ascii=False, indent=1)});\n', encoding='utf-8')
OUT.joinpath('hw-quiz.js').write_text(
    '/* 자동 생성: scripts/build_hwabeop.py (전사본에서 뽑음. 직접 고치지 말 것) */\n'
    f"U('u11', {{ quiz: {json.dumps(Q, ensure_ascii=False, indent=1)} }});\n", encoding='utf-8')
print(len(P), 'passages,', len(Q), 'questions')
