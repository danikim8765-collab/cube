"""달 원반과 종이 질감을 만든다. 사용: python make_textures.py 달지도.jpg 출력폴더"""
import sys, numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
rng = np.random.default_rng(7)

# --- 달: 등장방형 지도를 정사영 (앞면 중심 경도 0) ---
g = Image.open(src).convert("L")  # 음영 기복을 눌러 보름달처럼 만든다
big = np.asarray(g.filter(ImageFilter.GaussianBlur(5)).resize((4096, 2048), Image.BICUBIC)).astype(float) / 255
fine = np.asarray(g.filter(ImageFilter.GaussianBlur(1.1)).resize((4096, 2048), Image.BICUBIC)).astype(float) / 255
m = big + (fine - big) * .38
N = 640
y, x = np.mgrid[0:N, 0:N]; X = (x + .5) / N * 2 - 1; Y = 1 - (y + .5) / N * 2
r2 = X**2 + Y**2; Z = np.sqrt(np.clip(1 - r2, 0, 1))
t = np.radians(-22)  # 북동쪽 하늘에 떠 있을 때처럼 조금 기울인다
X2, Y2 = X * np.cos(t) - Y * np.sin(t), X * np.sin(t) + Y * np.cos(t)
lat, lon = np.arcsin(np.clip(Y2, -1, 1)), np.arctan2(X2, Z)
u = ((lon / (2 * np.pi) + .5) * 4096).astype(int) % 4096; v = np.clip(((.5 - lat / np.pi) * 2048).astype(int), 0, 2047)
d = m[v, u]
in_ = d[r2 < .95]; lo, hi = np.percentile(in_, 2), np.percentile(in_, 98)
d = np.clip((d - lo) / (hi - lo), 0, 1) ** .85 * .52 + .40
# 티코와 코페르니쿠스의 광조
for la, lo_, amp, reach in ((-43.3, -11.4, .10, 1.25), (9.6, -20.1, .06, .42), (8.1, -38, .045, .3)):
    la, lo_ = np.radians(la), np.radians(lo_)
    c = np.sin(la) * np.sin(lat) + np.cos(la) * np.cos(lat) * np.cos(lon - lo_); ang = np.arccos(np.clip(c, -1, 1))
    az = np.arctan2(np.sin(lon - lo_) * np.cos(lat), np.cos(la) * np.sin(lat) - np.sin(la) * np.cos(lat) * np.cos(lon - lo_))
    k = rng.uniform(0, 6.28, 9); ray = sum(np.cos(az * f + k[i]) for i, f in enumerate((3, 5, 7, 11, 13, 17, 19, 23, 29))) / 9
    d = d + amp * np.clip(ray * 2.6, 0, 1) * np.exp(-ang / reach * 2.2) * (ang > .03) + amp * 1.1 * np.exp(-(ang / .07)**2)
d = np.clip(d, 0, 1)
d *= .86 + .14 * Z ** .5
a = np.clip((1 - np.sqrt(r2)) * N / 2, 0, 1)
rgb = np.stack([d * 1.0, d * .975, d * .92, a], -1)
Image.fromarray((np.clip(rgb, 0, 1) * 255).astype("uint8"), "RGBA").save(out + "/moon.webp", quality=88)

# --- 종이 질감 (이어 붙는 512 타일, 곱하기용) ---
S = 512
def tile_noise(sig):
    f = np.fft.fftfreq(S)[:, None]**2 + np.fft.fftfreq(S)[None]**2
    n = np.fft.ifft2(np.fft.fft2(rng.standard_normal((S, S))) * np.exp(-f * (2 * np.pi * sig)**2 / 2)).real
    return n / n.std()
def fibers(n, L, dark):
    im = np.zeros((S, S))
    for _ in range(n):
        px, py, th = rng.uniform(0, S), rng.uniform(0, S), rng.uniform(0, 6.28)
        for _ in range(int(rng.uniform(.4, 1) * L)):
            im[int(py) % S, int(px) % S] += dark * rng.uniform(.4, 1); th += rng.normal(0, .12); px += np.cos(th); py += np.sin(th)
    return im
def paper(name, grain, cloud, fib, L=26):
    p = .955 + tile_noise(.7) * grain + tile_noise(9) * cloud * .6 + tile_noise(45) * cloud - fibers(*fib[:1], L, fib[1])
    Image.fromarray((np.clip(p, 0, 1) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(.35)).save(f"{out}/{name}.webp", quality=72)
paper("paper_fine", .008, .008, (120, .03))
paper("paper_mid", .010, .007, (330, .055))
paper("paper_rough", .022, .022, (900, .11))
