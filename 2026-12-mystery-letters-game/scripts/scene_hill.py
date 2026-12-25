"""제목 화면: 눈 덮인 산꼭대기의 천문대. 사용: FONTS=… python scene_hill.py 출력폴더 가로 샘플수"""
import sys, os, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene_common import *
from mathutils import noise
out, W, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
s = reset(); random.seed(11)
wn = s.world.node_tree.nodes[0]; wn.inputs[0].default_value = (.12, .2, .42, 1); wn.inputs[1].default_value = .10
snow = mat("snow", (.72, .78, .88), .75, bump=.35, bscale=.9)
conc = mat("conc", (.34, .36, .38), .85, bump=.15, bscale=8, var=.2, vscale=1.2)
domeM = mat("dome", (.46, .50, .55), .38, .55, bump=.02)
dark = mat("dark", (.02, .025, .03), .6)
iron = mat("iron", (.035, .04, .045), .5, .6)
pine = mat("pine", (.012, .026, .022), .95)
bark = mat("bark", (.03, .02, .015), .95)
warm = mat("warm", (.1, .08, .05), .5, emit=(1, .56, .22), estr=1.7)
dimg = mat("dimg", (.02, .03, .045), .15, coat=.5)

def ground(x, y):
    r = math.hypot((x - 7) / 1.35, y * 1.0)
    h = -max(0, r - 8.5) ** 1.25 * .24
    n = noise.noise((x * .09, y * .09, 3)) * 1.6 + noise.noise((x * .3, y * .3, 9)) * .28
    return h + n * min(1, max(0, (r - 7) / 7))
N = 260
bpy.ops.mesh.primitive_grid_add(x_subdivisions=N, y_subdivisions=N, size=130, location=(0, 20, 0))
g = bpy.context.object
for v in g.data.vertices: v.co.z = ground(v.co.x, v.co.y + 20)
put(g, snow, smooth=True)

# 본관 3층
BX, BY, BW, BD, FH = 7.0, 0, 9.0, 5.4, 1.75
box(BX, BY, -.3, BW, BD, FH * 3 + .3, conc, .05)
for f in (1, 2): box(BX, BY, FH * f - .05, BW + .12, BD + .12, .1, conc, .02)
box(BX, BY, FH * 3, BW + .25, BD + .25, .16, conc, .03)
box(BX - .1, BY, FH * 3 + .15, BW - .1, BD - .1, .09, snow, .04)
def win(cx, z, w, h, m, side="f"):
    if side == "f":
        box(cx, BY - BD / 2 - .01, z, w + .12, .1, h + .12, dark, .01); box(cx, BY - BD / 2 - .045, z + .06, w, .06, h, m, 0)
        box(cx, BY - BD / 2 - .09, z + .06, .05, .05, h, dark, 0); box(cx, BY - BD / 2 - .09, z + .06 + h * .6, w, .05, .05, dark, 0)
        box(cx, BY - BD / 2 - .10, z - .06, w + .3, .22, .09, snow, .03)
for i, cx in enumerate((3.5, 5.0, 6.5, 8.0, 9.5, 10.7)):
    win(cx, FH * 2 + .55, .8 if i < 5 else .6, .75, dimg)
    win(cx, FH + .5, .8 if i < 5 else .6, .85, dimg)
for cx in (3.5, 5.0, 8.0, 9.5): win(cx, .5, .85, .85, warm if cx == 9.5 else dimg)
box(6.5, BY - BD / 2 - .02, 0, 1.15, .14, 1.42, dark, .02); box(6.5, BY - BD / 2 - .55, 1.48, 1.7, 1.2, .1, conc, .02); box(6.5, BY - BD / 2 - .55, 1.57, 1.72, 1.2, .1, snow, .04)

# 돔
DX, DZ = 5.3, FH * 3 + .16
cyl(DX, 0, DZ, 2.05, .9, conc, bevel=.03, v=96)
cyl(DX, 0, DZ + .86, 2.16, .12, iron, v=96)
bpy.ops.mesh.primitive_uv_sphere_add(radius=2.08, segments=128, ring_count=64, location=(DX, 0, DZ + .95)); dm = bpy.context.object
put(dm, domeM, smooth=True)
for a in range(0, 180, 15):
    pts = [(DX + 2.09 * math.cos(t) * math.cos(math.radians(a)), 2.09 * math.cos(t) * math.sin(math.radians(a)), DZ + .95 + 2.09 * math.sin(t)) for t in [math.pi * k / 40 for k in range(41)]]
    tube(pts, .016, iron, res=2)
sa = math.radians(-68)  # 열린 틈
def dome(u, t, r=2.1): # u: 틈 폭 방향, t: 높이각
    d = Vector((math.cos(sa) * math.cos(t), math.sin(sa) * math.cos(t), math.sin(t))); sd = Vector((-math.sin(sa), math.cos(sa), 0))
    return Vector((DX, 0, DZ + .95)) + d * r + sd * u
vs, fs = [], []
for k in range(25):
    t = .22 + (1.75 - .22) * k / 24
    vs += [dome(-.36, t), dome(.36, t)]
    if k: fs.append((2 * k - 2, 2 * k - 1, 2 * k + 1, 2 * k))
me = bpy.data.meshes.new("slit"); me.from_pydata(vs, [], fs); o = bpy.data.objects.new("slit", me); bpy.context.collection.objects.link(o); o.data.materials.append(dark)
for u in (-.4, .4): tube([dome(u, .22 + 1.53 * k / 24, 2.12) for k in range(25)], .045, domeM, res=3)

# 옥상 난간
def rail(pts, h=.62, step=.75, m=iron):
    for a, b in zip(pts, pts[1:]):
        a, b = Vector(a), Vector(b); n = max(1, int((b - a).length / step))
        for k in range(n + 1):
            p = a.lerp(b, k / n); tube([p, p + Vector((0, 0, h))], .02, m, res=2)
        for q in (h, h * .55): tube([a + Vector((0, 0, q)), b + Vector((0, 0, q))], .022, m, res=2)
RZ = FH * 3 + .16; ex, ey = BW / 2 - .05, BD / 2 - .05
rail([(BX - ex, -ey, RZ), (BX + ex, -ey, RZ)]); rail([(BX - ex, -ey, RZ), (BX - ex, ey, RZ)])

# 바깥 철계단 (오른쪽 벽)
x0 = BX + BW / 2 + .55
top, bot = Vector((x0, 1.9, RZ)), Vector((x0, -4.6, 0))
n = 26
for k in range(n):
    p = top.lerp(bot, (k + .5) / n); box(p.x, p.y, p.z - .04, .9, .28, .04, iron, 0)
    box(p.x, p.y, p.z, .86, .24, .025, snow, .01)
for sx in (-.45, .45):
    a, b = top + Vector((sx, 0, 0)), bot + Vector((sx, 0, 0)); tube([a, b], .05, iron, res=2); rail([a, b], .7, .8)
for q in (.3, .62):
    p = top.lerp(bot, q); tube([p + Vector((.45, 0, 0)), Vector((p.x + .45, p.y, -.3))], .04, iron, res=2)
redM = mat("red", (.1, .01, .01), .4, emit=(1, .05, .02), estr=3)
p = top.lerp(bot, .5); bpy.ops.mesh.primitive_uv_sphere_add(radius=.085, location=p + Vector((.46, 0, .76))); put(bpy.context.object, redM, smooth=True)
light("POINT", p + Vector((.6, -.3, .8)), (0, 0, 0), 45, (1, .06, .03), .08)

# 창고
box(13.6, -.6, -.4, 1.9, 1.7, 1.7, conc, .03); box(13.6, -.6, 1.3, 2.2, 2.0, .1, dark, .02); box(13.6, -.6, 1.39, 2.2, 2.0, .16, snow, .07)
box(13.4, -1.47, -.05, .8, .05, 1.1, dark, .01)

# 소나무: 모양 다섯 개를 만들어 두고 돌려 쓴다
def tree_mesh(seed):
    rnd = random.Random(seed); V, F, M = [], [], []
    def cone(z, r, h, m, seg=30, jag=.5, droop=.5):
        b = len(V); V.append((0, 0, z + h)); 
        for ring in (.5, 1):
            for k in range(seg):
                a = k / seg * math.tau; q = r * ring * (1 - (jag * rnd.random() if ring == 1 else .12 * rnd.random()))
                V.append((q * math.cos(a), q * math.sin(a), z + h * (1 - ring) - droop * r * ring * rnd.uniform(.1, .5)))
        for k in range(seg):
            k2 = (k + 1) % seg
            F.append((b, b + 1 + k, b + 1 + k2)); M.append(m)
            F.append((b + 1 + k, b + 1 + seg + k, b + 1 + seg + k2, b + 1 + k2)); M.append(m if m == 0 or rnd.random() < .62 else 0)
    n = 13
    for i in range(n):
        t = i / n; r = .21 * (1 - t) ** .8 + .012; z = .10 + .84 * t
        cone(z, r, .13, 0); cone(z + .012, r * .86, .125, 1, jag=.75)
    b = len(V)
    for k in range(8):
        a = k / 8 * math.tau
        V.extend([(.016 * math.cos(a), .016 * math.sin(a), -.05), (.012 * math.cos(a), .012 * math.sin(a), .3)])
    for k in range(8):
        q = (k + 1) % 8; F.append((b + 2 * k, b + 2 * q, b + 2 * q + 1, b + 2 * k + 1)); M.append(2)
    me = bpy.data.meshes.new("tree"); me.from_pydata(V, [], F)
    for m in (pine, snow, bark): me.materials.append(m)
    me.polygons.foreach_set("material_index", M)
    return me
kinds = [tree_mesh(k) for k in range(5)]
def tree(x, y, h):
    o = bpy.data.objects.new("tree", random.choice(kinds)); bpy.context.collection.objects.link(o)
    o.location = (x, y, ground(x, y) - .1); w = random.uniform(.85, 1.15)
    o.scale = (h * w, h * w, h); o.rotation_euler = (random.uniform(-.03, .03), random.uniform(-.03, .03), random.random() * 6)
spots = [(-1.2, 3.5, 5.2), (-3.0, 2, 6.2), (-5.0, 5, 6), (-6.6, 1.0, 4.9), (-8.6, 4, 6.6), (17.2, 3, 6.6), (19.0, 1, 5.2), (21, 5, 7), (-11.2, 2.4, 5.6), (15.8, 7, 7), (1, 8, 6), (3, 9, 6.4),
         (-10.5, -7.5, 3.4), (-14.8, -6.0, 4.4), (-17.5, -8, 3.6), (22.5, -6.5, 4.2), (25, -4, 5.4), (-20, -4, 5)]
random.seed(5)
for i in range(330):
    x = random.uniform(-62, 70); y = random.uniform(8, 60)
    if -1 < x < 17 and y < 9: continue
    spots.append((x, y, random.uniform(4.2, 8)))
for i in range(60):
    x = random.choice([random.uniform(-40, -9), random.uniform(20, 46)]); spots.append((x, random.uniform(-6, 8), random.uniform(3.6, 6.4)))
for q in spots: tree(*q)

camera((3.2, -44, 2.4), (3.2, 0, 7.6), 40)
light("SUN", (-16, 15, 17), (4, 0, 0), 2.6, (.60, .75, 1), .012)
light("AREA", (-20, -30, 26), (4, 0, 2), 2600, (.42, .58, 1), 16)
light("AREA", (9.5, -4.4, .9), (9.5, -8, -.3), 70, (1, .6, .27), 1.0)
render(os.path.join(out, "hill.png"), W, W * 9 // 16, SPP)
