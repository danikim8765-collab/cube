#!/usr/bin/env python3
"""input/ 의 사진·PDF를 Claude가 '한 번만, 선명하게' 읽을 수 있게 다듬는다.

왜 필요한가
  사진은 읽을 때마다 사용량이 크게 든다. 그래서 원본은 한 번만 읽어 text/ 에
  글로 옮겨 두고, 그 뒤로는 글만 쓴다. 이 스크립트는 그 '한 번'을 최대한
  선명하고 싸게 만드는 준비 단계다.

하는 일
  - 사진(jpg/png/heic/webp): 회전 바로잡기, 대비 살짝 보정, 긴 쪽으로 2등분
    (겹침 6%)해서 글씨가 작아지지 않게 한다. 각 조각은 Claude가 자체 축소하지
    않는 크기(긴 변 1568px, 약 115만 화소) 안으로 직접 맞춘다.
  - PDF: 글자 레이어가 있으면 text-layer.txt 로 뽑는다(이미지 비용 0).
    페이지 그림도 만들어 두지만, 표·빈칸 확인이 필요할 때만 연다.
  - 이미 text/ 에 전사본이 있는 원본은 '완료'로 표시한다.

사용법
  python3 scripts/prep.py            # 새 파일만 처리하고 현황 출력
  python3 scripts/prep.py --force    # 전부 다시 처리
  python3 scripts/prep.py --strips 3 # 글씨가 아주 빽빽하면 3등분
"""
import argparse
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageOps

try:
    import pillow_heif

    pillow_heif.register_heif_opener()
    HEIF = True
except ImportError:
    HEIF = False

ROOT = Path(__file__).resolve().parent.parent
INPUT, PREP, TEXT = ROOT / "input", ROOT / "prepped", ROOT / "text"

MAX_LONG = 1568          # 이보다 크면 Claude 쪽에서 다시 줄인다
MAX_PIXELS = 1_150_000   # 조각 하나의 화소 상한
OVERLAP = 0.06           # 조각 경계에 걸친 줄이 잘리지 않게 겹치는 비율
IMG_EXT = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".bmp", ".tif", ".tiff"}
HANGUL = re.compile(r"[가-힣]")


def fit(img):
    """긴 변과 전체 화소 상한을 모두 지키도록 줄인다(키우지는 않는다)."""
    w, h = img.size
    s = min(1.0, MAX_LONG / max(w, h), (MAX_PIXELS / (w * h)) ** 0.5)
    if s < 1.0:
        img = img.resize((round(w * s), round(h * s)), Image.LANCZOS)
    return img


def auto_strips(w, h):
    """세로로 긴 페이지(또는 가로로 긴 펼침면)는 2조각, 정사각형에 가까우면 1조각."""
    long_, short = max(w, h), min(w, h)
    if long_ / short >= 1.25 and short >= 1300:
        return 2
    return 1


def split(img, n):
    if n <= 1:
        return [img]
    w, h = img.size
    vertical = h >= w  # 세로로 긴 장은 위/아래로, 가로로 긴 장은 왼쪽/오른쪽으로
    L = h if vertical else w
    step = L / n
    pad = L * OVERLAP / 2
    out = []
    for i in range(n):
        a = max(0, round(i * step - pad))
        b = min(L, round((i + 1) * step + pad))
        box = (0, a, w, b) if vertical else (a, 0, b, h)
        out.append(img.crop(box))
    return out


def process_image(src, dest_dir, base, strips):
    img = Image.open(src)
    img = ImageOps.exif_transpose(img).convert("RGB")
    img = ImageOps.autocontrast(img, cutoff=0.5, preserve_tone=True)
    n = strips or auto_strips(*img.size)
    parts = split(img, n)
    names = []
    for i, part in enumerate(parts):
        suffix = "" if len(parts) == 1 else "-" + "abcd"[i]
        out = dest_dir / f"{base}{suffix}.jpg"
        fit(part).save(out, "JPEG", quality=92, optimize=True)
        names.append(out)
    return names


def process_pdf(src, dest_dir, strips):
    notes = []
    txt = subprocess.run(["pdftotext", "-layout", str(src), "-"],
                         capture_output=True, text=True).stdout
    pages = txt.split("\f")
    hangul = sum(len(HANGUL.findall(p)) for p in pages)
    n_pages = max(1, len([p for p in pages if p.strip()]) or 1)
    if hangul / n_pages >= 30:
        (dest_dir / "text-layer.txt").write_text(txt, encoding="utf-8")
        notes.append("글자 레이어 있음 → text-layer.txt 먼저 읽기 (이미지 비용 없음)")
    else:
        notes.append("스캔 PDF(글자 레이어 없음) → 페이지 그림으로 읽기")
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["pdftoppm", "-r", "220", "-png", str(src), f"{tmp}/p"], check=True)
        imgs = []
        for i, png in enumerate(sorted(Path(tmp).glob("p-*.png")), 1):
            imgs += process_image(png, dest_dir, f"p{i:02d}", strips)
    return imgs, notes


def tokens(paths):
    total = 0
    for p in paths:
        with Image.open(p) as im:
            total += im.size[0] * im.size[1] / 750
    return round(total)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--strips", type=int, default=0, help="조각 수 강제(1~4)")
    args = ap.parse_args()

    if not HEIF:
        print("! pillow-heif 가 없어 아이폰 HEIC 사진은 건너뜀: pip install pillow-heif")

    sources = sorted(p for p in INPUT.rglob("*") if p.is_file() and p.name != ".gitkeep")
    todo, done, skipped = [], [], []
    for src in sources:
        rel = src.relative_to(INPUT)
        cat, stem, ext = rel.parts[0], src.stem, src.suffix.lower()
        transcript = TEXT / cat / f"{stem}.md"
        if transcript.exists():
            done.append(rel)
            continue
        dest = PREP / cat / stem
        if ext in {".hwp", ".hwpx"}:
            skipped.append((rel, "한글 파일은 'PDF로 저장'해서 올려 주세요"))
            continue
        if ext in {".txt", ".md"}:
            todo.append((rel, [src], ["텍스트 파일 → 그대로 읽기"], 0))
            continue
        if ext not in IMG_EXT | {".pdf"} or (ext in {".heic", ".heif"} and not HEIF):
            skipped.append((rel, "지원하지 않는 형식"))
            continue

        fresh = dest.exists() and dest.stat().st_mtime >= src.stat().st_mtime
        if args.force or not fresh:
            shutil.rmtree(dest, ignore_errors=True)
            dest.mkdir(parents=True)
            if ext == ".pdf":
                _, notes = process_pdf(src, dest, args.strips)
                (dest / "NOTES.txt").write_text("\n".join(notes), encoding="utf-8")
            else:
                process_image(src, dest, "img", args.strips)
        notes = (dest / "NOTES.txt").read_text(encoding="utf-8").splitlines() \
            if (dest / "NOTES.txt").exists() else []
        files = sorted(dest.glob("*.jpg"))
        if (dest / "text-layer.txt").exists():
            files = [dest / "text-layer.txt"] + files
        todo.append((rel, files, notes, tokens([f for f in files if f.suffix == ".jpg"])))

    print(f"\n원본 {len(sources)}개 | 전사 완료 {len(done)} | 전사 필요 {len(todo)} | 건너뜀 {len(skipped)}\n")
    for rel, files, notes, tok in todo:
        cost = "글자로 읽으면 이미지 비용 없음, 그림 확인 시" if files and files[0].suffix == ".txt" else "그림으로 읽으면"
        print(f"[전사 필요] {rel}  ({cost} 약 {tok:,} 토큰, 한 번만)")
        for n in notes:
            print(f"    - {n}")
        for f in files:
            print(f"    {f.relative_to(ROOT)}")
    for rel, why in skipped:
        print(f"[건너뜀] {rel}: {why}")
    for rel in done:
        print(f"[완료] {rel}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
