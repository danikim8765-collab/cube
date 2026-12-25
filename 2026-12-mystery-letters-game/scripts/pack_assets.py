"""렌더링한 PNG를 게임용 WebP로 바꾼다. 사용: python pack_assets.py 렌더폴더 assets폴더"""
import sys, os, json, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
Q = dict(desk_lamp=84, desk_moon=80, hill=84, table=74)
for f in sorted(os.listdir(src)):
    if not f.endswith(".png"): continue
    n = f[:-4]; im = Image.open(os.path.join(src, f)).convert("RGBA")
    if n == "table": im = im.convert("RGB")
    if n.startswith("desk_"):  # 맨 아래에 살짝 걸린 책상 앞면을 바로 위 줄로 덮는다
        a = np.asarray(im).copy(); a[-14:] = a[-28:-14][::-1]; im = Image.fromarray(a, "RGBA")
    if n.startswith("p_"):  # 조각 그림은 가장자리를 흐려 이음매를 없앤다
        a = np.asarray(im).astype(float); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]
        e = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)); a[..., 3] *= np.clip(e / 16, 0, 1); im = Image.fromarray(a.astype("uint8"), "RGBA")
    im.save(os.path.join(out, n + ".webp"), quality=Q.get(n, 82), method=6)
hot = json.load(open(src + "/hot.json")); patch = json.load(open(src + "/patch.json"))
json.dump(dict(hot=hot, patch=patch), open(out + "/layout.json", "w"))
print(sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) // 1024, "KB")
