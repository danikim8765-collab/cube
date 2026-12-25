#!/usr/bin/env python3
"""mp4의 '오디오만' 꺼내 왼쪽=가로, 오른쪽=세로로 찍고, 같은 시각의 영상 프레임 아래에 붙인다.
xy_check.py in.mp4 out.png 프레임..."""
import subprocess, sys
import numpy as np
from PIL import Image, ImageDraw
src, out, fs = sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3:]]
a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-f", "f32le", "-ac", "2", "-ar", "192000", "-"], stdout=subprocess.PIPE, check=True).stdout, np.float32).reshape(-1, 2)
sel = "+".join(f"eq(n,{f})" for f in fs)
v = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vf", f"select='{sel}',scale=480:270", "-fps_mode", "passthrough", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE, check=True).stdout
v = np.frombuffer(v, np.uint8).reshape(-1, 270, 480, 3); cols = min(6, len(fs)); rows = -(-len(fs) // cols)
im = Image.new("RGB", (cols * 484, rows * 560), (90, 90, 90)); d = ImageDraw.Draw(im)
for i, f in enumerate(fs):
    x, y = i % cols * 484, i // cols * 560; im.paste(Image.fromarray(v[i]), (x, y))
    s = a[f * 6400:(f + 1) * 6400]; m = np.abs(a[max(0, f - 3) * 6400:(f + 4) * 6400]).max() + 1e-6; H = np.zeros((270, 480))
    p = np.concatenate([s[:-1] + (s[1:] - s[:-1]) * k / 6 for k in range(6)]); ix = (240 + p[:, 0] / m * 115).round().astype(int); iy = (135 - p[:, 1] / m * 115).round().astype(int)
    np.add.at(H, (iy.clip(0, 269), ix.clip(0, 479)), 1); H = 1 - np.exp(-H / 4); im.paste(Image.fromarray((np.stack([H * .5, H, H * .6], -1) * 255).astype(np.uint8)), (x, y + 274))
    d.text((x + 4, y + 2), f"frame {f}: video", fill=(255, 255, 0)); d.text((x + 4, y + 278), "audio only (L=x, R=y)", fill=(140, 255, 160))
im.save(out)
