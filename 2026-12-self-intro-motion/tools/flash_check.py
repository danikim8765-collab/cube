#!/usr/bin/env python3
"""깜빡임 위험 추정(WCAG 2.3.1 방식을 단순화): 화면의 1/4 이상에서 상대휘도가 10% 이상 오르내리는 횟수를 1초 창으로 센다.
함께, 완전히 같은 프레임이 이어지는 구간과 첫/끝 프레임 밝기도 적는다. 공식 판정 도구는 아니다."""
import subprocess, sys
import numpy as np
W, H = 96, 54
v = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE, check=True).stdout, np.uint8).reshape(-1, H * W, 3) / 255.
lin = np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4); Y = lin @ [.2126, .7152, .0722]
def turn(Y):                                         # 칸마다 마지막 극값에서 .1 이상 움직이면 한 번의 '변화'
    ext = Y[0].copy(); way = np.zeros(Y.shape[1], int); turns = np.zeros(Y.shape, int)
    for i in range(1, len(Y)):
        d = Y[i] - ext
        for s in (1, -1):
            m = (d * s >= .1) & (np.minimum(Y[i], ext) < .8) & (way != s); turns[i][m] = s; way[m] = s
        ext = np.where((way == 1) & (Y[i] > ext), Y[i], np.where((way == -1) & (Y[i] < ext), Y[i], np.where(turns[i] != 0, Y[i], ext)))
    return turns
turns = turn(Y); big = turn(Y.reshape(-1, H // 6, 6, W // 6, 6).mean((2, 4)).reshape(len(Y), -1))   # 칸 20px(가는 선이 지나가기만 해도 잡힌다) / 칸 120px(면이 실제로 번쩍일 때만 잡힌다)
def worst(t):                                        # 1초 창에서 같은 화소가 겪은 변화 수 → 화면 1/4 이상이 겪은 최댓값
    c = np.vstack([np.zeros((1, t.shape[1]), int), np.cumsum(t != 0, 0)]); n = len(t)
    q = [np.sort(c[min(n, i + 30)] - c[i])[-t.shape[1] // 4] for i in range(n)]; return max(q), int(np.argmax(q))
red = (lin[..., 0] >= .8 * (lin.sum(-1) + 1e-6)); val = np.maximum(0, lin[..., 0] - lin[..., 1] - lin[..., 2]) * 320; rt = np.zeros(Y.shape, int); last = val[0].copy(); lr = red[0].copy()
for i in range(1, len(Y)):
    m = (np.abs(val[i] - last) > 20) & (red[i] | lr); rt[i][m] = 1; last = np.where(m, val[i], last); lr = np.where(m, red[i], lr)
for name, t in (("밝기, 120px 칸", big), ("밝기, 20px 칸·가는 선 포함", turns), ("짙은 빨강, 20px 칸", rt)):
    n, at = worst(t); print(f"flash({name}): 화면 1/4 이상이 1초 안에 겪은 변화 최대 {n}번 = 깜빡임 {n/2:.1f}회 (기준 3회 이하) @frame {at}")
ev = [f"{i}{'+' if s > 0 else '-'}" for i in range(len(Y)) for s in (1, -1) if (turns[i] == s).mean() >= .25]
print("  한 프레임에 화면 1/4 이상이 바뀐 곳:", " ".join(ev))
same = [i for i in range(1, len(v)) if np.abs(v[i] - v[i - 1]).max() < 1 / 255]; print(f"  앞 프레임과 똑같은 프레임(축소본 기준) {len(same)}개: {same[:40]}")
print(f"  첫 프레임 평균 {v[0].mean()*255:.2f}, 끝 프레임 평균 {v[-1].mean()*255:.2f} 최대 {v[-1].max()*255:.0f}")
