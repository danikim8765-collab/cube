#!/usr/bin/env python3
"""귀로 못 듣는 것을 숫자로: 대역 균형, 모노 합산 손실, 좌우 균형, 어택이 프레임에 맞는지, 모음 공명."""
import subprocess, sys
import numpy as np
src = sys.argv[1]
a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-f", "f32le", "-ac", "2", "-ar", "48000", "-"], stdout=subprocess.PIPE, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
print(f"samples {len(a)} = {len(a)/48000:.4f}s  peak {20*np.log10(np.abs(a).max()):.2f} dBFS  clipped {int((np.abs(a)>=0.999).sum())}  DC {a.mean(0)}")
secs = [("text", 24, 144), ("L only", 160, 186), ("R only", 200, 221), ("ladder", 224, 306), ("montage", 320, 448), ("tiles", 448, 512), ("crowd", 512, 592), ("converge", 592, 634), ("ear", 640, 704), ("two ears", 704, 752), ("question", 784, 850), ("tail", 870, 900)]
bands = [(20, 60), (60, 150), (150, 400), (400, 1000), (1000, 2500), (2500, 6000), (6000, 16000)]
print(f"{'section':10s} {'L':>6s} {'R':>6s} {'mono':>6s} | " + " ".join(f"{b[0]:>5d}-" for b in bands) + "  (dB, 대역은 구간 전체 대비)")
for n, f0, f1 in secs:
    s = a[f0 * 1600:f1 * 1600]; p = (s ** 2).mean(0) + 1e-14; m = (s.mean(1) ** 2).mean() + 1e-14; S = (np.abs(np.fft.rfft(s * np.hanning(len(s))[:, None], axis=0)) ** 2).sum(1); fr = np.fft.rfftfreq(len(s), 1 / 48000); tot = S.sum() + 1e-20
    print(f"{n:10s} {10*np.log10(p[0]):6.1f} {10*np.log10(p[1]):6.1f} {10*np.log10(m/p.mean()):6.1f} | " + " ".join(f"{10*np.log10(S[(fr>=b[0])&(fr<b[1])].sum()/tot+1e-9):6.1f}" for b in bands))
print("\n어택 위치(기대 프레임 → 측정):")
e = (a ** 2).sum(1)
for f in [320, 336, 352, 368, 384, 400, 448, 640, 672, 704]:
    w = np.sqrt(np.convolve(e[(f - 3) * 1600:(f + 3) * 1600], np.ones(48) / 48, "same")); d = np.diff(np.log(w[::24] + 1e-4)); i = int(np.argmax(d)) * 24; print(f"  {f} → {f - 3 + i / 1600:.2f}", end="")
print("\n\n모음 공명(들리나요의 음절별, 스펙트럼 포락선 봉우리 Hz):")
for syl, f0, f1 in [("들/ㅡ", 786, 789), ("리/ㅣ", 791, 795), ("나/ㅏ", 797, 803), ("요/ㅛ", 806, 812)]:
    s = a[f0 * 1600:f1 * 1600].mean(1); S = np.abs(np.fft.rfft(s * np.hanning(len(s)), 32768)) ** 2; fr = np.fft.rfftfreq(32768, 1 / 48000)
    env = [(c, 10 * np.log10(S[(fr > c * .84) & (fr < c * 1.19)].mean() + 1e-12)) for c in np.geomspace(250, 3600, 40)]; print(f"  {syl}: " + " ".join(f"{c:.0f}:{v:.0f}" for c, v in env[::3]))
