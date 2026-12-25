"""관리실 책상 장면. 사용: FONTS=글꼴폴더 python scene_desk.py 출력폴더 가로 샘플수 [이름...]"""
import sys, os, math, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene_common import *

out, W, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); only = sys.argv[4:]
H = W * 9 // 16
s = reset()
random.seed(4)
W0 = s.world.node_tree.nodes["Background"] if "Background" in s.world.node_tree.nodes else s.world.node_tree.nodes[0]
W0.inputs[0].default_value = (.10, .14, .24, 1)

deskM = wood("desk", (.035, .016, .008), (.17, .082, .036), .5)
frameM = wood("frame", (.10, .085, .065), (.22, .19, .15), .8, axis=2, rough=.6)
boxM = mat("card", (.36, .24, .13), .9, bump=.15, bscale=30, var=.25, vscale=2)
boxIn = mat("cardin", (.24, .155, .085), .95)
paperM = mat("paper", (.72, .67, .55), .9, var=.12, vscale=1.5)
paper2 = mat("paper2", (.60, .53, .40), .9, var=.12, vscale=1.5)
whiteP = mat("whitep", (.76, .76, .73), .85)
wallM = mat("wall", (.17, .20, .205), .92, bump=.2, bscale=12, var=.18, vscale=.7)
metalG = mat("green", (.022, .055, .05), .35, .2, coat=.4)
brass = mat("brass", (.55, .36, .14), .32, 1)
steel = mat("steel", (.4, .4, .4), .35, 1)
black = mat("black", (.012, .012, .014), .32, coat=.3)
inkM = mat("ink", (.025, .025, .035), .9)
tapeM = mat("tape", (.70, .66, .52), .8)
cream = mat("cream", (.52, .47, .36), .4, coat=.25)
creamD = mat("creamd", (.40, .36, .28), .45)
mailM = mat("mail", (.045, .075, .115), .42, .3, bump=.05, var=.3, vscale=2, coat=.2)
curtM = mat("curt", (.10, .13, .16), .95, sheen=.3)

# 책상, 벽, 창
box(0, -.6, -.45, 30, 11.2, .45, deskM, .05)
Z0, Z1, X0, X1, WY = 3.0, 13.4, -4.4, 6.0, 5.6
box(X0 - 7.2, WY + .3, -3, 14.4, .6, 22, wallM, 0); box(X1 + 7.2, WY + .3, -3, 14.4, .6, 22, wallM, 0)
CX = (X0 + X1) / 2
box(CX, WY + .3, -3, X1 - X0, .6, 3 + Z0, wallM, 0); box(CX, WY + .3, Z1, X1 - X0, .6, 6, wallM, 0)
fw = .34
for x in (X0 + fw / 2, X1 - fw / 2): box(x, WY - .02, Z0, fw, .6, Z1 - Z0, frameM, .03)
box(CX, WY - .05, Z1 - fw, X1 - X0, .6, fw, frameM, .03)
box(CX, WY - .02, Z0, X1 - X0, .56, fw, frameM, .03)
box(CX, WY - .02, Z0, .26, .4, Z1 - Z0, frameM, .02)
box(CX, WY + .02, Z0 + 6.9, X1 - X0, .3, .2, frameM, .02)
box(CX, WY - .55, Z0 - .28, 11.6, 1.5, .28, frameM, .04)
# 창틀에 쌓인 눈
snow = mat("snow", (.75, .8, .88), .8, bump=.5, bscale=3)
for x, w in ((CX - 2.5, 4.4), (CX + 2.5, 4.4)):
    b = box(x, WY + .25, Z0 + fw - .02, w, .4, .2, snow, .09)

# 스탠드
L = (-4.5, 2.1)
cyl(L[0], L[1], 0, 1.05, .16, metalG, bevel=.06); cyl(L[0], L[1], .16, .28, .16, brass, bevel=.04)
J1 = (L[0] - .5, L[1] + .35, 3.3); J2 = (L[0] + 1.25, L[1] - .35, 6.0)
tube([(L[0], L[1], .2), J1], .085, brass); tube([J1, J2], .085, brass)
for j in (J1, J2):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.2, location=j, segments=32, ring_count=16); put(bpy.context.object, brass, smooth=True)
d = Vector((.42, -.42, -1)).normalized(); q = (-d).to_track_quat("Z", "Y").to_euler()
hc = Vector(J2) + d * .75
bpy.ops.mesh.primitive_cone_add(radius1=1.45, radius2=.36, depth=1.5, vertices=96, end_fill_type="NOTHING", location=hc, rotation=q)
sh = bpy.context.object; put(sh, metalG, smooth=True)
so = sh.modifiers.new("s", "SOLIDIFY"); so.thickness = .05; so.offset = -1
innerM = mat("inner", (.85, .8, .68), .5)
bpy.ops.mesh.primitive_cone_add(radius1=1.40, radius2=.33, depth=1.46, vertices=96, end_fill_type="NOTHING", location=hc + d * .01, rotation=q)
put(bpy.context.object, innerM, smooth=True)
bulbM = mat("bulb", (1, .9, .7), .5, emit=(1, .70, .36), estr=18)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.36, location=hc + d * .35, segments=32, ring_count=16); put(bpy.context.object, bulbM, smooth=True)
tube([(L[0] - .2, L[1] + 1, .06), (L[0] - 1.5, L[1] + 2.4, .06), (L[0] - 3.4, L[1] + 2.6, .06), (L[0] - 6, L[1] + 3, .06)], .05, black, kind="NURBS")

# 상자 셋
def carton(x, y, label, fill, rot):
    e = bpy.data.objects.new("e", None); bpy.context.collection.objects.link(e); e.location = (x, y, 0); e.rotation_euler = (0, 0, rot)
    w, dp, h, t = 2.55, 2.0, 1.75, .06
    box(0, -dp / 2, 0, w, t, h, boxM, .015, parent=e); box(0, dp / 2, 0, w, t, h, boxM, .015, parent=e)
    box(-w / 2, 0, 0, t, dp, h, boxM, .015, parent=e); box(w / 2, 0, 0, t, dp, h, boxM, .015, parent=e)
    box(0, 0, .01, w, dp, .04, boxIn, 0, parent=e)
    box(0, -dp / 2 - .04, .62, 1.75, .012, .66, tapeM, 0, rot=(0, random.uniform(-.03, .03), 0), parent=e)
    text(label, "HiMelody-Regular.ttf", .56 if len(label) < 5 else .46, inkM, (0, -dp / 2 - .055, .93), (math.pi / 2, 0, 0), parent=e, extrude=.002)
    z = 0
    n = {"full": 13, "mid": 10, "one": 0}[fill]
    for i in range(n):
        yy = -dp / 2 + .22 + i * (dp - .42) / max(n - 1, 1)
        box(random.uniform(-.06, .06), yy, .08, w - .35, .07, random.uniform(1.55, 2.02), random.choice([paperM, paper2, whiteP, paperM, boxIn]), .01,
            rot=(random.uniform(-.05, .05), random.uniform(-.02, .02), 0), parent=e)
    return e
carton(.95, 3.2, "남길 것", "full", .05); carton(3.7, 3.25, "버릴 것", "mid", -.03); ask = carton(6.4, 2.95, "물어볼 것", "one", -.12)
bundle = [box(6.4, 2.95, .06 + i * .07, 1.7, 1.3, .06, random.choice([paperM, paper2]), .01, rot=(0, 0, -.12 + random.uniform(-.06, .06))) for i in range(16)]

# 우편함 (벽 왼쪽)
MX, MZ = -6.75, 4.1
my = WY - .75
box(MX, my, MZ, 3.0, 1.35, 2.7, mailM, .12)
box(MX, my - .06, MZ + 2.55, 3.16, 1.6, .16, mailM, .07, rot=(.12, 0, 0))
box(MX, my - .69, MZ + 1.75, 2.2, .06, .20, black, .02)
box(MX, my - .72, MZ + 1.97, 2.45, .16, .09, mailM, .03, rot=(-.4, 0, 0))
text("우편함", "SongMyung-Regular.ttf", .5, tapeM, (MX, my - .69, MZ + .85), (math.pi / 2, 0, 0), extrude=.004)
cyl(MX + 1.55, my - .2, MZ + 1.1, .09, .12, brass, rot=(0, math.pi / 2, 0))
flagDown = box(MX + 1.62, my - .75, MZ + 1.08, .06, 1.1, .16, brass, .02)
flagUp = [box(MX + 1.62, my - .2, MZ + 1.1, .06, .16, 1.35, brass, .02), box(MX + 1.62, my - .48, MZ + 2.05, .06, .55, .42, brass, .02)]
envM = mat("env", (.74, .69, .56), .85)
mailIn = [box(MX - .1, my - .78, MZ + 1.62, 1.7, .05, .95, envM, .01, rot=(-.32, .05, 0))]

# 수첩과 연필
nbM = mat("nb", (.03, .05, .075), .6, bump=.15, bscale=60)
e = bpy.data.objects.new("e", None); bpy.context.collection.objects.link(e); e.location = (3.0, -1.35, 0); e.rotation_euler = (0, 0, -.16)
box(0, 0, 0, 2.3, 3.1, .07, nbM, .03, parent=e); box(.02, 0, .07, 2.16, 2.96, .26, paperM, .02, parent=e); box(0, 0, .33, 2.3, 3.1, .07, nbM, .03, parent=e)
box(0, .7, .401, 1.35, .62, .006, tapeM, 0, parent=e)
text("수첩", "HiMelody-Regular.ttf", .5, inkM, (0, .7, .41), (0, 0, 0), parent=e)
box(.82, 0, .40, .07, 3.12, .012, black, 0, parent=e)
pencil = mat("pencil", (.09, .13, .17), .35, coat=.5); woodL = mat("wl", (.55, .38, .22), .8)
p0 = Vector((4.5, -3.1, .11)); pd = Vector((.28, 1, 0)).normalized(); pr = pd.to_track_quat("Z", "Y").to_euler()
bpy.ops.mesh.primitive_cylinder_add(radius=.11, depth=2.5, vertices=6, location=p0 + pd * 1.25, rotation=pr); put(bpy.context.object, pencil)
bpy.ops.mesh.primitive_cone_add(radius1=.11, radius2=.02, depth=.36, vertices=24, location=p0 + pd * 2.68, rotation=pr); put(bpy.context.object, woodL)
bpy.ops.mesh.primitive_cone_add(radius1=.035, radius2=.003, depth=.12, vertices=16, location=p0 + pd * 2.84, rotation=pr); put(bpy.context.object, inkM)

# 전화기
e = bpy.data.objects.new("e", None); bpy.context.collection.objects.link(e); e.location = (6.75, -1.15, 0); e.rotation_euler = (0, 0, -.32); e.scale = (1.12,) * 3
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .42)); o = bpy.context.object
for v in o.data.vertices:
    v.co.x *= 2.3 if v.co.z < 0 else 2.05; fr = v.co.y < 0
    if v.co.z > 0: v.co.z = .12 if fr else .72
    v.co.y *= 2.2 if v.co.z < .0 else 2.0
put(o, cream, .1, 5); o.parent = e
pl = box(-.0, -.42, .66, .95, .95, .05, creamD, .03, rot=(.29, 0, 0), parent=e)
for r in range(4):
    for c in range(3):
        box(-.29 + c * .29, -.72 + r * .225, .69 + (r - 1) * .068, .2, .15, .07, whiteP, .025, rot=(.29, 0, 0), parent=e)
for sx in (-.86, .86):
    cyl(sx, .42, 1.04, .42, .34, cream, r2=.36, parent=e)
    cyl(sx, .42, .82, .3, .2, creamD, parent=e)
hb = box(0, .42, 1.30, 1.9, .42, .26, cream, .11, parent=e)
co = []
for i in range(321):
    q = i / 320; w = math.sin(math.pi * q)
    co.append((-1.12 - 1.0 * w + .05 * math.sin(i * .8), .5 - 1.25 * q - .5 * w + .11 * math.cos(i * .8), max(.17, 1.05 * (1 - q * 3)) + .11 * math.sin(i * .8) + (.18 if q > .97 else 0)))
tube(co, .035, creamD, parent=e, res=3)

# 머그컵
mug = mat("mug", (.10, .16, .20), .25, coat=.5, var=.2, vscale=5)
cyl(-6.6, -.9, 0, .62, 1.25, mug, bevel=.05); cyl(-6.6, -.9, 1.22, .55, .05, black)
bpy.ops.mesh.primitive_torus_add(major_radius=.36, minor_radius=.09, location=(-7.28, -1.05, .65), rotation=(math.pi / 2, 0, .2)); put(bpy.context.object, mug, smooth=True)

# 커튼
for sx in (-1, 1):
    pts = 90; bpy.ops.mesh.primitive_grid_add(x_subdivisions=pts, y_subdivisions=2, size=1, location=(X1 + .55 if sx > 0 else X0 - .35, WY - .55, 8.1), rotation=(math.pi / 2, 0, 0))
    o = bpy.context.object
    for v in o.data.vertices:
        u = v.co.x; v.co.z = .16 * math.sin(u * 34) + .05 * math.sin(u * 71); v.co.x = u * (1.15 if sx > 0 else .7); v.co.y *= 11.5
    put(o, curtM, smooth=True)

# 편지 묶음: 첫 편지 / 답장들
def env(x, y, z, r, m=envM): return box(x, y, z, 2.6, 1.55, .035, m, .01, rot=(0, 0, r))
blank = mat("lines", (.30, .32, .38), .9)
def lines(x, y, z, w, h, r, n):
    o = []
    for i in range(n):
        ly = h / 2 - .35 - i * (h - .6) / n; lw = w * random.uniform(.62, .8) if i % 4 != 3 else w * .4
        lx = -w * .4 + lw / 2
        o.append(box(x + lx * math.cos(r) - ly * math.sin(r), y + lx * math.sin(r) + ly * math.cos(r), z, lw, .035, .002, blank, 0, rot=(0, 0, r)))
    return o
letters0 = [sheet(-1.2, -1.3, .02, 2.9, 4.0, whiteP, .07, .02)] + lines(-1.2, -1.3, .032, 2.9, 4.0, .07, 14)
blueP = mat("bluep", (.42, .52, .64), .85); yel = mat("yel", (.62, .54, .36), .9)
letters1 = [env(-2.9, .1, .02, .3), sheet(-2.3, -1.5, .07, 2.7, 3.7, yel, .28, .05, 1), sheet(-.1, -1.2, .11, 2.7, 3.7, blueP, -.22, .05, 2),
            sheet(-1.3, -1.45, .16, 2.8, 3.9, paperM, .04, .05, 3), env(1.0, -2.75, .02, -.12)] + lines(-1.3, -1.45, .2, 2.8, 3.9, .04, 13)
# 열쇠 두 개
keys = []
for kx, ky, kr, kl in ((-4.75, -1.9, .75, .42), (-4.55, -2.05, .1, .7)):
    bpy.ops.mesh.primitive_torus_add(major_radius=.17, minor_radius=.05, location=(kx, ky, .06)); put(bpy.context.object, steel, smooth=True); keys.append(bpy.context.object)
    keys.append(box(kx + (kl / 2 + .15) * math.cos(kr), ky + (kl / 2 + .15) * math.sin(kr), .03, kl, .09, .05, steel, .01, rot=(0, 0, kr)))
    keys.append(box(kx + (kl) * math.cos(kr) - .08 * math.sin(kr + 3.14), ky + kl * math.sin(kr) + .08 * math.cos(kr + 3.14), .03, .2, .14, .05, steel, .01, rot=(0, 0, kr)))

cam = camera((0, -15.6, 11.2), (0, 1.2, 2.55), 32)

def show(objs, on):
    for o in objs: o.hide_render = not on
groups = dict(bundle=bundle, up=flagUp + mailIn, down=[flagDown], l0=letters0, l1=letters1, keys=keys)
def state(**k):
    for n, g in groups.items(): show(g, k.get(n, False))

lamp = light("SPOT", hc + d * .5, hc + d * 5, 8200, (1, .68, .37), .35, 2.5, .9)
fill = light("AREA", (2, -12, 13), (0, 1, 0), 420, (.5, .62, 1), 12)
glow = light("POINT", (-2.5, 1.0, 5.2), (0, 0, 0), 380, (1, .72, .45), 1.6)
moon = light("SUN", (5, 20, 17), (-1.2, 0, 0), 5.5, (.62, .77, 1), .02)
moonf = light("AREA", (0, WY + 1.2, 8.5), (0, 0, 1), 420, (.5, .68, 1), 9)

def mode(m):
    a = m == "lamp"
    glow.hide_render = lamp.hide_render = fill.hide_render = not a; moon.hide_render = moonf.hide_render = a
    bulbM.node_tree.nodes[0]; 
    b = next(n for n in bulbM.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Emission Strength"].default_value = 18 if a else 0
    W0.inputs[1].default_value = .10 if a else .02

def hot():
    r = dict(
        mail=project([(MX - 1.6, my - .8, MZ), (MX + 1.75, my - .8, MZ + 2.9)]),
        letters=project([(-4.9, -3.6, 0), (1.9, .8, .2)]),
        note=project([(1.7, -2.9, 0), (4.3, .3, .4)]),
        ask=project([(5.0, 1.9, 0), (7.8, 1.9, 2.0), (7.8, 4, 2)]),
        keep=project([(-.4, 2.1, 0), (2.3, 2.1, 2.1), (2.3, 4.2, 2.1)]),
        phone=project([(5.2, -2.5, 0), (8.2, .1, 1.75)]),
        lamp=project([(-5.8, .8, 0), (-2.3, 1.2, 6.5)]),
        window=project([(X0, WY, Z0), (X1, WY, Z1)]))
    return r
s.render.resolution_x, s.render.resolution_y = W, H
json.dump(hot(), open(os.path.join(out, "hot.json"), "w"), indent=1)

R = dict(mail=hot()["mail"], letters=hot()["letters"], ask=hot()["ask"])
def pad(b, p=.03): return [max(0, b[0] - p), max(0, b[1] - p), min(1, b[2] + p), min(1, b[3] + p)]
def pix(b):  # 잘라낸 영역을 픽셀 경계에 맞춘다
    return [round(b[0] * W) / W, round(b[1] * H) / H, round(b[2] * W) / W, round(b[3] * H) / H]
json.dump({k: pix(pad(v)) for k, v in R.items()}, open(os.path.join(out, "patch.json"), "w"), indent=1)
base = dict(bundle=True, down=True)
jobs = {}
for m in ("lamp", "moon"):
    jobs[f"desk_{m}"] = (m, base, None)
    jobs[f"p_mail_{m}"] = (m, dict(bundle=True, up=True), "mail")
    jobs[f"p_ask_{m}"] = (m, dict(down=True), "ask")
    jobs[f"p_letters0_{m}"] = (m, dict(**base, l0=True), "letters")
    jobs[f"p_letters1_{m}"] = (m, dict(**base, l1=True), "letters")
    jobs[f"p_letters2_{m}"] = (m, dict(**base, l1=True, keys=True), "letters")
for n, (m, st, b) in jobs.items():
    if only and n not in only: continue
    mode(m); state(**st)
    render(os.path.join(out, n + ".png"), W, H, SPP, pix(pad(R[b])) if b else None)
