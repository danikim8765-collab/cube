"""생쪽 전사본(text/3-기말범위-생각쪽지)에서 문항을 원문 그대로 뽑아 site/data/ws.js를 만든다.

- 원본 순서대로 한 장씩 푸는 '생쪽 원본'(DATA.sheets)을 만든다.
- 이미 사이트에 있던 문항(단원별 문제)은 id·정답·해설을 그대로 두고 글만 원문으로 바꾼다(DATA.wsOverride).
  그래서 어디서 풀어도 기록이 하나로 묶인다.
- 사이트에 없던 문항은 새로 넣는다(NEW).
실행: python3 scripts/build_saengjjok.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
T = ROOT / 'text' / '3-기말범위-생각쪽지'
OUT = ROOT / 'site' / 'data' / 'ws.js'
CIRC = '①②③④⑤'


def unq(s):
    """[?: 글자] → 글자"""
    return re.sub(r'\[\?: ([^\]]+)\]', r'\1', s)


def read(f):
    L = (T / f'{f}.md').read_text(encoding='utf-8').split('\n')
    # 머리말(--- … ---) 건너뛰기
    k = [i for i, l in enumerate(L) if l.strip() == '---']
    return L[k[1] + 1:] if len(k) >= 2 else L


def table_rows(lines):
    rows = []
    for l in lines:
        if re.match(r'^\|[\s\-|:]+\|$', l.strip()):
            continue
        rows.append([unq(c.strip()) for c in l.strip().strip('|').split('|')])
    return rows


def box_segments(lines):
    """인용 블록 줄들 → [글 묶음, {tbl}, …]. 표는 따로, 나머지 글은 줄바꿈으로 잇는다."""
    segs, buf, tb = [], [], []

    def flush_text():
        while buf and not buf[-1].strip():
            buf.pop()
        while buf and not buf[0].strip():
            buf.pop(0)
        if buf:
            segs.append(unq('\n'.join(buf)))
        buf.clear()

    for l in lines + ['']:
        if l.startswith('|'):
            if not tb:
                flush_text()
            tb.append(l)
            continue
        if tb:
            segs.append({'tbl': table_rows(tb)})
            tb.clear()
        buf.append(l)
    flush_text()
    return segs


SRC_LINE = re.compile(r'^\[([^\]]+)\](?:\s*\(.*\))?\s*$')
Q_LINE = re.compile(r'^\*\*(\d+)\.\*\*\s*(.*)$')
PSG_HEAD = re.compile(r'^(?:\*\*)?(?:\[\d+[~\-]\d+\]\s*)?다음 글을 읽고 물음에 답하시오\.(?:\*\*)?$')
CONT = re.compile(r'^\*\*\d+번 .*이어짐\*\*')


def parse_sheet(files):
    """한 장(여러 사진)을 읽어 지문과 문항 목록을 돌려준다."""
    L = []
    for f in files:
        L += read(f)
    items, psgs = [], []
    cur = None          # 지금 읽는 문항
    src = None          # 다음 문항(또는 지문)의 출처
    mode = None         # 'psg' | 'q'
    memo_buf = None     # 여러 줄 필기
    i = 0
    while i < len(L):
        l = L[i]
        s = l.strip()
        i += 1
        if memo_buf is not None:
            memo_buf.append(s)
            if s.endswith('}'):
                txt = ' '.join(memo_buf)[len('{필기:'):-1].strip()
                if cur is not None:
                    cur['memo'].append(unq(txt))
                memo_buf = None
            continue
        if not s:
            if cur is not None and mode == 'q':
                cur['raw'].append('')
            continue
        if s.startswith('{필기:'):
            if s.endswith('}'):
                if cur is not None and mode == 'q':
                    cur['memo'].append(unq(s[len('{필기:'):-1].strip()))
            else:
                memo_buf = [s]
            continue
        if s.startswith('{강조') or s.startswith('★') or s.startswith('채점:') or CONT.match(s):
            continue
        m = SRC_LINE.match(s)
        if m and not s.startswith('[A]'):
            src = m.group(1)
            continue
        if PSG_HEAD.match(s):
            psgs.append({'src': src, 'lines': [], 'after': len(items)})
            src = None
            mode = 'psg'
            continue
        m = Q_LINE.match(s)
        if m:
            num, q = m.group(1), m.group(2)
            m2 = re.match(r'^\[([^\]]+)\]\s*(.*)$', q)   # 9차시처럼 발문 앞에 출처
            if m2:
                src, q = m2.group(1), m2.group(2)
            q = re.sub(r'\s*\((?:선지는|IMG_|인쇄)[^)]*\)\s*$', '', q)
            cur = {'num': num, 'q': unq(q), 'src': src, 'raw': [], 'memo': [],
                   'psg': len(psgs) - 1 if psgs else None}
            items.append(cur)
            src = None
            mode = 'q'
            continue
        if mode == 'psg':
            if l.startswith('>'):
                psgs[-1]['lines'].append(l[1:].lstrip(' ') if l != '>' else '')
            continue
        if mode == 'q' and cur is not None:
            if re.match(r'^\(.*\)$', s) and not s.startswith('(*'):
                continue  # 전사 메모
            cur['raw'].append(l)
    return items, psgs


def build_item(it):
    """raw 줄 → 블록(보기 상자, 표, 글)과 선지"""
    raw = it['raw']
    blocks, choices = [], []
    k = 0
    while k < len(raw):
        l = raw[k]
        s = l.strip()
        if l.startswith('>'):
            grp = []
            while k < len(raw) and (raw[k].startswith('>') or (not raw[k].strip() and k + 1 < len(raw) and raw[k + 1].startswith('>'))):
                if raw[k].startswith('>'):
                    grp.append(raw[k][1:].lstrip(' ') if raw[k] != '>' else '')
                k += 1
            # 앞 상자가 '(다음 쪽에 이어짐)'으로 끝났으면 이어 붙인다
            if blocks and blocks[-1].get('_cont'):
                prev = blocks.pop()
                grp = prev['_lines'][:-1] + [prev['_lines'][-1] + ' ' + grp[0]] + grp[1:]
            # 한 블록 안의 <보기 1>, <보기 2>를 나눈다
            parts, curp = [], []
            for g in grp:
                if re.match(r'^<[^>]+>$', g.strip()) and curp and any(x.strip() for x in curp):
                    parts.append(curp)
                    curp = []
                curp.append(g)
            parts.append(curp)
            for p in parts:
                while p and not p[0].strip():
                    p.pop(0)
                lab = None
                if p and re.match(r'^<\s*([^>]+?)\s*>$', p[0].strip()):
                    lab = re.match(r'^<\s*([^>]+?)\s*>$', p[0].strip()).group(1).replace('보기1', '보기 1').replace('보기2', '보기 2')
                    p = p[1:]
                cont = bool(p) and p[-1].rstrip().endswith('(다음 쪽에 이어짐)')
                if cont:
                    p[-1] = p[-1].rstrip()[:-len('(다음 쪽에 이어짐)')].rstrip()
                blocks.append({'box': None, 'l': lab, '_lines': p, '_cont': cont})
            continue
        if l.startswith('|'):
            tb = []
            while k < len(raw) and raw[k].startswith('|'):
                tb.append(raw[k])
                k += 1
            rows = table_rows(tb)
            if all(r and r[0] in CIRC for r in rows[1:]) and len(rows) == 6:
                head = rows[0][1:]
                for r in rows[1:]:
                    vals = r[1:]
                    if all(re.match(r'^[㉠-㉯ⓐ-ⓩ]$', h) for h in head):
                        choices.append('\n'.join(f'{h} {v}' for h, v in zip(head, vals)))
                    else:
                        choices.append(f'[{vals[0]}] {vals[1]}' if len(vals) == 2 else ' / '.join(vals))
            else:
                blocks.append({'tbl': rows})
            continue
        if s and s[0] in CIRC:
            # 한 줄에 선지 여러 개: ① a　② b …
            if len(re.findall(r'[①②③④⑤]', s)) >= 2 and not re.search(r'[┌└]', s):
                for c in re.split(r'\s*[①②③④⑤]\s*', s)[1:]:
                    choices.append(unq(c.strip()))
            else:
                c = re.sub(r'^[①②③④⑤]\s*', '', s)
                c = re.sub(r'^┌\s*', '', c)
                choices.append(unq(c))
            k += 1
            continue
        if re.match(r'^[　\s]*└', l) and choices:
            choices[-1] += '\n' + unq(re.sub(r'^[　\s]*└\s*', '', l))
            k += 1
            continue
        if s:
            blocks.append({'p': unq(s)})
        k += 1
    out = []
    for b in blocks:
        if '_lines' in b:
            assert not b['_cont'], (it['num'], '이어지는 상자가 닫히지 않음')
            nb = {'box': box_segments(b['_lines'])}
            if b['l']:
                nb['l'] = b['l']
            else:
                nb['l'] = ''
            out.append(nb)
        else:
            out.append(b)
    assert len(choices) == 5, (it['num'], it['q'], choices)
    return out, choices


def psg_parts(lines):
    parts, buf = [], []
    for l in lines + ['']:
        s = l.strip()
        if s == '[A]':
            parts.append({'h': '[A]'})
            continue
        if s:
            parts.append(unq(l.rstrip()))
    return parts


# ---------- 장 목록 ----------
# (장 id, 제목, 부제, 사진들, 문항 → 기존 id 또는 None(NEW))
SHEETS = [
    ('ws-3', '생각쪽지 3차시', '단어의 의미 관계 · 담화', ['IMG_2920', 'IMG_2921'],
     ['q-u1-1', 'q-u1-2', 'q-u1-6', 'q-u1-3', 'q-u2-2', 'q-u2-1']),
    ('ws-4', '생각쪽지 4차시', '상하 관계 · 합성 명사의 의미', ['IMG_2922', 'IMG_2924'],
     ['q-u1-4', 'NEW', 'NEW', 'q-u1-7']),
    ('ws-5', '생각쪽지 5차시', '높임 · 인용 · 피동 · 사동', ['IMG_2925', 'IMG_2927'],
     ['q-u3-1', 'q-u3-2', 'q-u4-1', 'NEW', 'q-u5-2', 'q-u6-3']),
    ('ws-6', '생각쪽지 6차시', '사동 · 피동 · 시간 표현', ['IMG_2928', 'IMG_2929'],
     ['q-u6-1', 'q-u6-2', 'q-u5-1', 'q-u7-4', 'q-u5-3']),
    ('ws-7', '생각쪽지 7차시', '음절 · 음운 변동', ['IMG_2932', 'IMG_2933'],
     ['q-u8-1', 'q-u9-1', 'q-u9-2', 'q-u9-3', 'NEW', 'NEW', 'q-u9-4', 'q-u9-5']),
    ('ws-8', '생각쪽지 8차시', '된소리되기 · 활용과 표기 · 음절 구조', ['IMG_2934', 'IMG_2935'],
     ['q-u9-6', 'NEW', 'q-u9-8', 'NEW', 'q-u9-7']),
    ('ws-9', '생각쪽지 9차시', '중세 국어 문법', ['IMG_2914', 'IMG_2915'],
     ['q-u10-1', 'NEW', 'NEW', 'NEW', 'NEW']),
    ('ws-9p', '9차시 기출문제 프린트', '중세 국어 · 한글 자모 · 격 조사', ['IMG_2916', 'IMG_2917', 'IMG_2918', 'IMG_2919'],
     ['q-u10-4', 'q-u10-5', 'q-u10-6', 'q-u10-2', 'NEW', 'NEW', 'q-u10-7', 'NEW', 'q-u10-3']),
    ('ws-add', '추가 기출 문제', '사동 · 어미 · 높임 · 부정', ['IMG_2930', 'IMG_2931'],
     ['q-u6-4', 'q-u7-3', 'q-u3-3', 'q-u7-1', 'NEW', 'q-u7-2']),
]

# 새로 넣는 문항: (장 id, 문항 번호(같은 번호가 둘이면 '12b'), id, 단원, 정답, 해설)
NEW = {
    ('ws-4', '8'): ('q-ws-4-8', 'u1', 1, "㉠(비양립)은 같은 상의어 아래 같은 계층의 공하의어끼리, ㉡(상보적 반의)은 그 공하의어가 둘뿐일 때 성립한다. 'ⓑ 북극-ⓒ 남극'은 '극'의 공하의어가 둘뿐이라 둘 다 만족한다. 'ⓐ 여름-ⓔ 겨울', 'ⓖ 펭귄-ⓗ 갈매기'는 공하의어가 둘보다 많아 ㉡을 만족하지 않는다."),
    ('ws-4', '9'): ('q-ws-4-9', 'u1', 2, "형태소까지 나누면 ㉮ 새우+[볶-+-음], ㉯ [집+안]+[싸우-+-ㅁ], ㉰ [논+밭]+[갈-+-이], ㉱ [탈+[추-+-ㅁ]]+[놀-+-이]. ㉯와 ㉰는 둘 다 '합성어+파생어' 구조로 같다."),
    ('ws-5', '4'): ('q-ws-5-4', 'u6', 2, "②의 '읽히기'는 '책이 독자들에게 읽히다'의 피동사이다. 사동사가 아니므로 ⓑ(사동사에 의한 사동문)를 만족하지 않는다."),
    ('ws-7', '5'): ('q-ws-7-5', 'u9', 1, "㉠ '실없네'는 겹받침 'ㅄ'이 자음군 단순화(ⓐ)로 'ㅂ'이 되어 [시럽네], 그 'ㅂ'이 'ㄴ' 앞에서 비음화(ⓒ)되어 [시럼네]가 된다. (②~⑤의 기호 일부는 필기에 가려 원래 시험지를 보고 추정함)"),
    ('ws-7', '6'): ('q-ws-7-6', 'u9', 4, "'급행요금[그팽뇨금]'은 'ㅂ+ㅎ→ㅍ'(축약)과 'ㄴ' 첨가만 일어난다. 탈락은 없다."),
    ('ws-8', '11'): ('q-ws-8-11', 'u9', 4, "'본떠'는 '본뜨-+-어'에서 '으' 탈락이 표기에 반영되었고, '닮아서'는 음운 변동이 표기에 반영되지 않았다. ① 불규칙 활용은 바뀐 대로 적는다. ③ '푸니'는 'ㄹ' 탈락이 표기에 반영되었다. ⑤ '이르러'는 어미가, '일러'는 어간이 바뀐다."),
    ('ws-8', '12b'): ('q-ws-8-12b', 'u9', 4, "'목'과 '몫'은 발음이 모두 [목]이라 같은 음절 유형(자음+모음+자음)이다."),
    ('ws-9', '2'): ('q-ws-9-2', 'u10', 1, "미래는 '-리-' → 가리이다, '체언+이다'의 현재는 표지 없음 → 스ᄉᆼ이시다, 동사의 현재는 '-ᄂᆞ-' → 묻ᄂᆞ다."),
    ('ws-9', '3'): ('q-ws-9-3', 'u10', 3, "㉠ 자음 뒤 '이': ⓐ ᄆᆞᅀᆞᆷ+이, ⓒ 겨ᅀᅳᆯ+이. ㉡ '이'나 반모음 'ㅣ' 뒤에서는 나타나지 않음: ⓑ 어미, ⓓ 줄기. ㉢ 그 밖의 모음 뒤 'ㅣ': ⓔ 孝道ㅣ."),
    ('ws-9', '4'): ('q-ws-9-4', 'u10', 3, "'ㅎ 종성 체언'은 단독으로 쓰일 때 'ㅎ'이 나타나지 않는다. 그래서 '살'의 단독형은 'ᄉᆞᆯ'이다."),
    ('ws-9', '5'): ('q-ws-9-5', 'u10', 3, "바ᄅᆞᆯ(양성, 받침 있음) → ᄋᆞᆯ ㉠ / 아바님(ㅣ, 받침 있음) → ᄋᆞᆯ·을 ㉠㉢ / ᄭᅮᆷ(음성, 받침 있음) → 을 ㉢ / 벼로(양성) → ᄅᆞᆯ ㉡ / 염규(음성) → 를 ㉣ / 둡게(ㅔ, 받침 없음) → ᄅᆞᆯ·를 ㉡㉣. 그래서 ㉢은 '아바님', 'ᄭᅮᆷ'이다."),
    ('ws-9p', '10'): ('q-ws-9p-10', 'u10', 5, "b의 '느지(조짐)'는 '지혜가 널리 비치다' 안에서 성분이 될 수 없으므로 b는 동격 관형절이다. 수식받는 체언이 관형절 속 성분이 될 수 있는 것(관계 관형절)은 c뿐이다."),
    ('ws-9p', '11'): ('q-ws-9p-11', 'u10', 3, "24자모의 자음자는 각각 하나의 소리를 나타낸다. 두 소리의 연쇄(이중 모음)를 나타내는 것은 'ㅑ, ㅕ, ㅛ, ㅠ' 같은 모음자이다. ④는 'ㅙ'(ㅗ+ㅏ+ㅣ)가 그 예이다."),
    ('ws-9p', '13'): ('q-ws-9p-13', 'u10', 3, "'나조ᄒᆡ'의 'ᄋᆡ'는 관형격이 아니라 시간을 나타내는 부사격 조사이다. '저녁에'로 해석한다."),
    ('ws-add', '5'): ('q-ws-add-5', 'u6', 2, "ⓒ의 주어는 '나'이다. '동생에게'를 '할머니께'로 바꿔도 주체가 아니므로 '읽혔다'에 '-시-'를 넣지 않는다."),
}

PSG_TITLE = {
    ('ws-4', 0): '상하 관계와 의미 자질', ('ws-4', 1): '합성 명사의 구조와 의미',
    ('ws-8', 0): '용언의 활용과 표기', ('ws-8', 1): '음절과 음절 구조 제약',
    ('ws-9p', 0): '한글 자모의 형식과 내용', ('ws-9p', 1): '중세 국어의 격 조사 결합',
}

passages, override, new_items, sheets = {}, {}, [], []
report = []
for sid, title, sub, files, ids in SHEETS:
    items, psgs = parse_sheet(files)
    # 같은 번호가 두 번 나오면 뒤엣것에 b를 붙인다
    seen = {}
    for it in items:
        n = it['num']
        if n in seen:
            it['num'] = n + 'b'
        seen[n] = 1
    assert len(items) == len(ids), (sid, [x['num'] for x in items], ids)
    pid_of = {}
    for pi, p in enumerate(psgs):
        pid = f'{sid}-p{pi + 1}'
        pid_of[pi] = pid
        passages[pid] = {'title': PSG_TITLE[(sid, pi)], 'src': f"{title} · {p['src'] or ''}".rstrip(' ·'), 'lead': '', 'parts': psg_parts(p['lines'])}
    order = []
    for it, eid in zip(items, ids):
        blocks, choices = build_item(it)
        uses_psg = it['psg'] is not None and re.search(r'윗글|\[A\]', it['q']) and not any(
            b.get('box') and any(isinstance(s, str) and '[A]' in s for s in b['box']) for b in blocks)
        fields = {'q': it['q'], 'choices': choices, 'blocks': blocks,
                  'src': it['src'] or '', 'ws': f"{title} {it['num'].rstrip('b')}번"}
        if uses_psg:
            fields['psg'] = pid_of[it['psg']]
        if it['memo']:
            fields['memo'] = it['memo']
        mark = None
        for mm in it['memo']:
            m = re.search(r'(?<![·,])([①②③④⑤])에 표시', mm)
            if m:
                mark = CIRC.index(m.group(1)) + 1
        if eid == 'NEW':
            nid, unit, a, exp = NEW[(sid, it['num'])]
            src = f" ({it['src']}, {title} {it['num'].rstrip('b')}번)" if it['src'] else f" ({title} {it['num'].rstrip('b')}번)"
            new_items.append(dict(id=nid, unit=unit, type='mc', a=a, exp=exp + src, **fields))
            order.append(nid)
            report.append((sid, it['num'], nid, a, mark))
        else:
            override[eid] = fields
            order.append(eid)
            report.append((sid, it['num'], eid, None, mark))
    sheets.append({'id': sid, 'title': title, 'sub': sub, 'items': order})

# 쪽지 시험과 10월 모의고사는 이미 원문대로 들어가 있는 문항을 순서대로 묶는다
sheets.append({'id': 'ws-quiz', 'title': '쪽지 시험', 'sub': '담화 · 문법 요소 (20문항)', 'items': [
    'ox-u1-1', 'ox-u1-2', 'ox-u1-3', 'ox-u1-4', 'ox-u1-5', 'ox-u1-6', 'ox-u6-2', 'ox-u7-1', 'ox-u6-1', 'ox-u7-2',
    'q-u1-5', 'q-u1-8', 'q-u1-10', 'q-u1-9', 'q-u3-4', 'q-u3-5', 'q-u7-5', 'q-u7-6', 'q-u7-7', 'q-u7-8',
    'q-u5-4', 'q-u5-5', 'q-u5-6', 'q-u6-5', 'q-u6-6', 'q-u6-7', 'q-u4-2', 'q-u4-3']})
sheets.append({'id': 'ws-10mo', 'title': '10월 모의고사', 'sub': '1~3번 화법 · 7~10번 문법', 'items': [
    'q-hw-s1', 'q-hw-s2', 'q-hw-s3', 'q-u9-x7', 'q-u10-x8', 'q-u7-x9', 'q-u7-x10']})

# 화법 교재: 문항은 build_hwabeop.py가 교재 원문 그대로 만들어 두었다(q-hw-<교재 번호>).
# 여기서는 시험지별로 묶고, 문항마다 교재 번호와 원래 시험 번호만 붙인다.
# 세트 첫 문항 = 그 시험의 35번(발표·강연) 또는 38번(대화·토론·초고 세트).
HW_SETS = [  # (세트 첫 교재 번호, 원래 시험 번호, 시험)
    (111, 35, '2024학년도 수능'), (114, 38, '2024학년도 수능'),
    (122, 35, '2024학년도 9월 모평'), (125, 38, '2024학년도 9월 모평'),
    (133, 35, '2024학년도 6월 모평'), (136, 38, '2024학년도 6월 모평'),
    (166, 35, '2023학년도 수능'), (169, 38, '2023학년도 수능'),
    (177, 35, '2023학년도 9월 모평'), (180, 38, '2023학년도 9월 모평'),
    (188, 35, '2023학년도 6월 모평'), (191, 38, '2023학년도 6월 모평'),
]
HW_SHEETS = [  # (id, 제목, 설명, 교재 번호들) 시험 범위 메모: text/4-기말범위-화법지문/_시험범위.md
    ('hw-24su', '2024학년도 수능', '말뚝망둑어 · 전통 한지 (범위 114~115)', [111, 112, 113, 114, 115]),
    ('hw-24s9', '2024학년도 9월 모평', '곰팡이 균사 발표 · 박물관 대담', [122, 123, 124, 125, 126]),
    ('hw-24s6', '2024학년도 6월 모평', '주시경·최현배 강연 · 초보 운전 토론', [133, 134, 135, 136, 137]),
    ('hw-23su', '2023학년도 수능', '도로 안전 설계 발표 · 식물 지도 대화', [166, 167, 168, 171, 173]),
    ('hw-23s9', '2023학년도 9월 모평', '종자 금고 발표 · 팬 상품 대화', [177, 178, 179, 182]),
    ('hw-23s6', '2023학년도 6월 모평', '텃밭 사례 발표 · 디스토피아 대화', [188, 189, 190, 191, 192]),
]
for s_ in sheets:
    s_['g'] = '생각쪽지'
for sid, title, sub, nums in HW_SHEETS:
    for n in nums:
        start, no, ex = max(x for x in HW_SETS if x[0] <= n)
        override[f'q-hw-{n}'] = {'ws': f'화법 교재 {n}번', 'src': f'{ex} {no + n - start}번'}
    sheets.append({'id': sid, 'g': '화법 교재', 'title': title, 'sub': sub, 'items': [f'q-hw-{n}' for n in nums]})
for k in (1, 2, 3):
    override[f'q-hw-s{k}'] = {'ws': f'10월 모의고사 {k}번', 'src': ''}
for k, i in zip((7, 8, 9, 10), ('q-u9-x7', 'q-u10-x8', 'q-u7-x9', 'q-u7-x10')):
    override[i] = {'ws': f'10월 모의고사 {k}번', 'src': ''}
ws10 = next(x for x in sheets if x['id'] == 'ws-10mo')
sheets.remove(ws10)
ws10['g'] = '모의고사'
sheets.append(ws10)

js = ['/* scripts/build_saengjjok.py가 만든 파일. 직접 고치지 말고 전사본이나 스크립트를 고친다. */',
      'Object.assign(window.DATA.passages, ' + json.dumps(passages, ensure_ascii=False, indent=1) + ');',
      'window.DATA.wsOverride = ' + json.dumps(override, ensure_ascii=False, indent=1) + ';',
      'window.DATA.sheets = ' + json.dumps(sheets, ensure_ascii=False, indent=1) + ';']
by_unit = {}
for it in new_items:
    by_unit.setdefault(it.pop('unit'), []).append(it)
for u, lst in by_unit.items():
    js.append(f"U('{u}', {{ quiz: " + json.dumps(lst, ensure_ascii=False, indent=1) + ' });')
OUT.write_text('\n'.join(js) + '\n', encoding='utf-8')

print(f'{len(sheets)}장, 지문 {len(passages)}개, 원문으로 바꾼 문항 {len(override)}개, 새 문항 {len(new_items)}개')
for sid, num, iid, a, mark in report:
    print(f'  {sid:7} {num:>4}  {iid:14} 정답 {a or "(기존)"}  필기 표시 {mark or "-"}')
