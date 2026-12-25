#!/usr/bin/env python3
"""소리를 눈으로 본다: sound_view.py in.(wav|mp4) out.png [f0 f1]   (f0,f1 = 프레임 구간)
위에서부터 왼쪽/오른쪽 파형, 스펙트로그램(40Hz~18kHz, 로그), 400ms 라우드니스, 좌우 상관."""
import subprocess, sys
import numpy as np
from PIL import Image, ImageDraw
src, out = sys.argv[1:3]; f0, f1 = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (0, 900)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-f", "f32le", "-ac", "2", "-ar", "48000", "-"], stdout=subprocess.PIPE, check=True).stdout
a = np.frombuffer(raw, np.float32).reshape(-1, 2); a = a[f0 * 1600:f1 * 1600]; n = len(a); W = 1800; X0 = 60
im = Image.new("RGB", (W + X0 + 10, 1000), (16, 16, 20)); d = ImageDraw.Draw(im)
def fx(f): return X0 + (f - f0) / (f1 - f0) * W
for ch, (y, col) in enumerate([(80, (255, 110, 70)), (220, (70, 200, 230))]):
    e = np.linspace(0, n, W + 1).astype(int)
    for i in range(W):
        s = a[e[i]:max(e[i] + 1, e[i + 1]), ch]; d.line((X0 + i, y - s.max() * 65, X0 + i, y - s.min() * 65), fill=col)
    d.text((5, y - 6), "LR"[ch], fill=col)
N = 4096 if f1 - f0 > 200 else 2048; H = 420; Y = 300; t = np.linspace(0, n - 1, W).astype(int); m = np.pad(a.mean(1), N); side = np.pad((a[:, 0] - a[:, 1]) / 2, N)
win = np.hanning(N); fr = np.geomspace(40, 18000, H); b = fr / 48000 * N; S = np.zeros((H, W))
for i, c in enumerate(t):
    p = np.sqrt(np.abs(np.fft.rfft(m[c + N // 2:c + N // 2 + N] * win)) ** 2 + np.abs(np.fft.rfft(side[c + N // 2:c + N // 2 + N] * win)) ** 2) / N * 4
    S[:, i] = np.maximum(np.interp(b, np.arange(len(p)), p), [p[int(x):int(x * 1.012) + 2].max() for x in b])
db = np.clip((20 * np.log10(S + 1e-9) + 90) / 80, 0, 1)[::-1]; rgb = np.stack([np.clip(db * 1.8 - .5, 0, 1), db ** 1.6, np.clip(1.6 * db, 0, .5) * (1 - db) + db ** 4], -1)
im.paste(Image.fromarray((rgb * 255).astype(np.uint8)), (X0, Y))
for f in (50, 100, 200, 400, 800, 1600, 3200, 6400, 12800): yy = Y + H - np.interp(np.log(f), np.log(fr), np.arange(H)); d.text((5, yy - 6), str(f), fill=(160, 160, 160)); d.line((X0 - 4, yy, X0, yy), fill=(160, 160, 160))
Y2 = 740; P = (a ** 2).sum(1); cs = np.concatenate([[0], np.cumsum(P)]); L = []; cor = []
for c in t:
    i, j = max(0, c - 4800), min(n, c + 4800); L.append(10 * np.log10((cs[j] - cs[i]) / (j - i) + 1e-10)); s = a[i:j:8]; q = np.sqrt((s[:, 0] ** 2).sum() * (s[:, 1] ** 2).sum()); cor.append((s[:, 0] * s[:, 1]).sum() / q if q > 1e-7 else 0)
for v in (0, -10, -20, -30, -40): d.line((X0, Y2 - v * 3, X0 + W, Y2 - v * 3), fill=(45, 45, 55)); d.text((5, Y2 - v * 3 - 6), f"{v}dB", fill=(140, 140, 140))
d.line([(X0 + i, Y2 - max(v, -45) * 3) for i, v in enumerate(L)], fill=(255, 220, 90), width=2)
Y3 = 930; d.line((X0, Y3, X0 + W, Y3), fill=(60, 60, 70)); d.text((5, Y3 - 6), "corr", fill=(140, 220, 140)); d.line([(X0 + i, Y3 - v * 35) for i, v in enumerate(cor)], fill=(140, 220, 140))
step = 64 if f1 - f0 > 300 else 16 if f1 - f0 > 100 else 4
for f in range((f0 + step - 1) // step * step, f1 + 1, step): d.line((fx(f), 0, fx(f), 980), fill=(90, 90, 110)); d.text((fx(f) + 2, 984), str(f), fill=(200, 200, 200))
im.save(out)
if f1 - f0 == 900:
    print("samples", n, "peak", float(np.abs(a).max()), "last 0.1s peak", float(np.abs(a[-4800:]).max()))
    for s in range(0, 900, 64): q = a[s * 1600:min(900, s + 64) * 1600]; print(f"bar {s//64:2d} f{s:3d}: rms {10*np.log10((q**2).mean()+1e-12):6.1f} dB  peak {20*np.log10(np.abs(q).max()+1e-9):5.1f}")
