"""강조 문제의 그림을 PDF에서 잘라 site/img/에 넣는다.
PDF 안의 그림 위치(pdfplumber)와 문항 번호 위치로 어느 문제의 그림인지 찾는다.
실행: python3 scripts/crop_figs.py   (pip install pdfplumber 필요)"""
import re, subprocess, pathlib, tempfile
import pdfplumber
from PIL import Image
R = pathlib.Path(__file__).resolve().parent.parent
SETS = {  # 접두어: (pdf, 강조 번호)
 't': (R/'input/2단원-열역학-연습문제.pdf', [3, 7, 10, 13, 23, 27, 28, 30, 38, 42, 44]),
 'w': (R/'input/3단원-탄성파와소리-연습문제.pdf', [6, 7, 11, 19, 24, 27, 30, 35, 38, 43, 49, 52, 58, 61, 64, 68, 70, 82, 84]),
}
DPI, PAD = 220, 3

def figures(pdf):
    """{문항 번호: [(쪽, x0, top, x1, bottom), ...]}"""
    out = {}
    for pi, page in enumerate(pdf.pages):
        mid = page.width / 2
        nums = [(w['x0'] >= mid, w['top'], int(m.group(1))) for w in page.extract_words()
                if (m := re.fullmatch(r'(\d{1,2})\.', w['text'])) and (w['x0'] < 60 or mid < w['x0'] < mid + 30)]
        for im in page.images:
            if im['top'] < 110:  # 머리 로고
                continue
            col = im['x0'] >= mid - 10
            above = [n for c, t, n in nums if c == col and t < im['top']]
            if above:
                out.setdefault(max(above), []).append((pi, im['x0'], im['top'], im['x1'], im['bottom']))
    # 한 그림이 띠 여러 개로 잘려 들어 있으면 하나로 합친다
    for n, lst in out.items():
        lst.sort(key=lambda f: (f[0], f[2]))
        merged = [lst[0]]
        for f in lst[1:]:
            g = merged[-1]
            if f[0] == g[0] and abs(f[1] - g[1]) < 2 and abs(f[3] - g[3]) < 2 and abs(f[2] - g[4]) < 2:
                merged[-1] = (g[0], g[1], g[2], g[3], f[4])
            else:
                merged.append(f)
        out[n] = merged
    return out

def main():
    dst = R/'site/img'; dst.mkdir(parents=True, exist_ok=True)
    for k, (path, want) in SETS.items():
        with pdfplumber.open(path) as pdf, tempfile.TemporaryDirectory() as tmp:
            figs = figures(pdf)
            subprocess.run(['pdftoppm', '-r', str(DPI), '-png', str(path), f'{tmp}/p'], check=True)
            pages = sorted(pathlib.Path(tmp).glob('p-*.png'))
            s = DPI / 72
            for n in want:
                for j, (pi, x0, t, x1, b) in enumerate(figs.get(n, [])):
                    im = Image.open(pages[pi]).convert('L')
                    box = tuple(round(v * s) for v in (x0 - PAD, t - PAD, x1 + PAD, b + PAD))
                    name = f'{k}{n:02d}' + ('' if j == 0 else 'abcdef'[j - 1])
                    im.crop(box).save(dst/f'{name}.png', optimize=True)
                    print(name, pi + 1, [round(v) for v in (x0, t, x1, b)])
                if n not in figs:
                    print('그림 없음', k, n)

if __name__ == '__main__':
    main()
