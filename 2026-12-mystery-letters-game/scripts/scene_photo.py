"""옥상 카메라가 찍은 사진의 아래쪽(땅) 부분을 빛 종류별로 나눠 렌더링한다. 별은 게임이 그린다.
사용: python scene_photo.py 출력폴더 가로 샘플수"""
import sys, os, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene_common import *
from mathutils import noise
out, W, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
s = reset(); random.seed(3)
wn = s.world.node_tree.nodes[0]; wn.inputs[0].default_value = (.20, .30, .55, 1)
snow = mat("snow", (.74, .79, .87), .8, bump=.4, bscale=1.2)
conc = mat("conc", (.36, .37, .37), .85, bump=.2, bscale=8, var=.25, vscale=1.4)
iron = mat("iron", (.05, .05, .055), .5, .5); dark = mat("dark", (.02, .02, .025), .6)
pine = mat("pine", (.014, .026, .022), .95)
glass = mat("glass", (.03, .035, .045), .2, emit=(1, .62, .28), estr=0)
def gz(x, y): return noise.noise((x * .12, y * .12, 1)) * .5 + noise.noise((x * .5, y * .5, 4)) * .07 - max(0, y - 15) * .16 - max(0, y - 24) * .28
bpy.ops.mesh.primitive_grid_add(x_subdivisions=220, y_subdivisions=220, size=110, location=(0, 40, 0)); g = bpy.context.object
for v in g.data.vertices: v.co.z = gz(v.co.x, v.co.y + 40)
put(g, snow, smooth=True)
# 관리실 쪽 벽 (왼쪽에 튀어나온 날개)
box(-9.2, 5.5, -1, 6, 7.4, 4.4, conc, .04); box(-9.2, 5.5, 3.4, 6.4, 7.8, .18, conc, .03); box(-9.2, 5.5, 3.56, 6.2, 7.6, .2, snow, .08)
wx = -6.17
box(wx, 6.6, 1.0, .1, 1.9, 1.55, dark, .01); box(wx + .05, 6.6, 1.1, .04, 1.7, 1.35, glass, 0)
box(wx + .08, 6.6, 1.1, .04, .07, 1.35, dark, 0); box(wx + .08, 6.6, 1.95, .04, 1.7, .06, dark, 0); box(wx + .12, 6.6, .92, .3, 2.1, .1, snow, .04)
box(wx + .02, 3.6, -.3, .12, 1.1, 2.4, dark, .02)
# 창고
box(5.6, 9.2, -.6, 4.4, 3.0, 2.6, conc, .04); box(5.6, 9.2, 2.0, 5.0, 3.6, .14, dark, .03); box(5.6, 9.2, 2.12, 4.95, 3.55, .3, snow, .14)
# 철계단 윗부분과 난간
a, b = Vector((-3.6, 1.2, 4.4)), Vector((-1.4, 7.2, .2))
for sx in (-.45, .45):
    A, B = a + Vector((sx, 0, 0)), b + Vector((sx, 0, 0)); tube([A, B], .05, iron)
    for q in (.45, .85): tube([A + Vector((0, 0, q)), B + Vector((0, 0, q))], .028, iron)
    for k in range(9): p = A.lerp(B, k / 8); tube([p, p + Vector((0, 0, .85))], .025, iron)
for k in range(17): p = a.lerp(b, (k + .5) / 17); box(p.x, p.y, p.z, .9, .3, .04, iron, 0)
# 숲과 산
def tree(x, y, h):
    z = gz(x, y) - .2
    for i in range(8):
        t = i / 8; r = h * .2 * (1 - t) ** .85 + .05
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=.02, depth=h * .24, vertices=11, location=(x, y, z + h * (.12 + .82 * t) + h * .1), rotation=(0, 0, random.random() * 6))
        o = bpy.context.object
        for v in o.data.vertices:
            if v.co.z < 0: q = random.uniform(.65, 1.1); v.co.x *= q; v.co.y *= q
        o.data.materials.append(pine)
for i in range(75):
    y = random.uniform(19, 34); tree(random.uniform(-32, 32) * (y / 26), y, random.uniform(3.4, 6))
# 사진 기준: 지평선이 렌더 이미지 위쪽에 오도록 아래쪽만 찍는다 (가로:세로 = 3:1)
camera((0, -5.2, 6.6), (0, 7.5, 2.9), 21)
warm = [light("AREA", (wx + .25, 6.6, 1.8), (0, 7.2, -.5), 130, (1, .62, .28), 1.5)]
moon = [light("SUN", (-13, -14, 24), (0, 8, 0), 2.6, (.66, .79, 1), .01)]
red = [light("POINT", (6.6, 11.75, .75), (0, 0, 0), 110, (1, .035, .015), .1), light("SPOT", (6.2, 11.6, 1.0), (4.0, 16, -.4), 520, (1, .03, .012), .1, 2.0, 1)]
def p(name, w, on, g=0):
    wn.inputs[1].default_value = w
    for l in warm + moon + red: l.hide_render = l not in on
    next(n for n in glass.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Emission Strength"].default_value = g
    render(os.path.join(out, f"ph_{name}.png"), W, W // 3, SPP)
p("dark", .045, []); p("win", 0, warm, 3.2); p("moon", .16, moon); p("red", 0, red)
