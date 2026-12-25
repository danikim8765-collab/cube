#!/usr/bin/env python3
"""프레임(ppm)을 모아 번호 붙은 견본표 png 한 장으로 만든다: sheet.py out.png cols width file..."""
import sys, os
from PIL import Image, ImageDraw
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); fs = sys.argv[4:]
h = w * 9 // 16; rows = (len(fs) + cols - 1) // cols
im = Image.new("RGB", (cols * (w + 4), rows * (h + 4)), (90, 90, 90)); d = ImageDraw.Draw(im)
for i, f in enumerate(fs):
    x, y = i % cols * (w + 4), i // cols * (h + 4)
    im.paste(Image.open(f).convert("RGB").resize((w, h), Image.LANCZOS), (x, y))
    n = os.path.splitext(os.path.basename(f))[0]; d.rectangle((x, y, x + 34, y + 12), fill=(0, 0, 0)); d.text((x + 3, y), n, fill=(255, 255, 0))
im.save(out)
