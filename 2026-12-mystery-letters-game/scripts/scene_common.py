"""장면 렌더링에 함께 쓰는 도우미."""
import bpy, math, os
from mathutils import Vector

FONTS = os.environ.get("FONTS", "fonts")

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.use_denoising = True
    s.cycles.denoiser = "OPENIMAGEDENOISE"
    s.cycles.max_bounces = 6
    s.cycles.caustics_reflective = False
    s.cycles.caustics_refractive = False
    s.cycles.sample_clamp_indirect = 4
    s.view_settings.view_transform = "AgX"
    s.render.film_transparent = True
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    w = bpy.data.worlds.new("w"); s.world = w
    w.use_nodes = True
    return s

def mat(name, color=(.5, .5, .5), rough=.6, metal=0, bump=0, bscale=40, var=0, vscale=6, emit=None, estr=0,
        stretch=(1, 1, 1), color2=None, coat=0, sheen=0, trans=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    b = next(n for n in N if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if coat: b.inputs["Coat Weight"].default_value = coat
    if sheen: b.inputs["Sheen Weight"].default_value = sheen
    if trans: b.inputs["Transmission Weight"].default_value = trans
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = estr
    if bump or var:
        tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = stretch
        L.new(tc.outputs["Object"], mp.inputs["Vector"])
    if var:
        n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = vscale; n.inputs["Detail"].default_value = 8
        n.inputs["Roughness"].default_value = .65
        r = N.new("ShaderNodeValToRGB")
        c2 = color2 or tuple(c * (1 - var) for c in color)
        r.color_ramp.elements[0].color = (*c2, 1); r.color_ramp.elements[0].position = .35
        r.color_ramp.elements[1].color = (*color, 1); r.color_ramp.elements[1].position = .65
        L.new(mp.outputs[0], n.inputs["Vector"]); L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs["Base Color"])
    if bump:
        n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = bscale; n.inputs["Detail"].default_value = 6
        bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .05
        L.new(mp.outputs[0], n.inputs["Vector"]); L.new(n.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"])
    return m

def wood(name, dark, light, scale=1.0, axis=0, rough=.45, planks=0):
    """결이 axis 방향으로 흐르는 나무."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    b = next(n for n in N if n.type == "BSDF_PRINCIPLED")
    tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping")
    sc = [3 * scale] * 3; sc[axis] = .18 * scale
    mp.inputs["Scale"].default_value = sc
    L.new(tc.outputs["Object"], mp.inputs["Vector"])
    a = N.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value = 1.6; a.inputs["Detail"].default_value = 9
    a.inputs["Roughness"].default_value = .7; a.inputs["Distortion"].default_value = .7
    f = N.new("ShaderNodeTexNoise"); f.inputs["Scale"].default_value = 14; f.inputs["Detail"].default_value = 4
    L.new(mp.outputs[0], a.inputs["Vector"]); L.new(mp.outputs[0], f.inputs["Vector"])
    mx = N.new("ShaderNodeMath"); mx.operation = "MULTIPLY_ADD"; mx.inputs[1].default_value = .35
    sb = N.new("ShaderNodeMath"); sb.operation = "SUBTRACT"; sb.inputs[1].default_value = .175
    L.new(f.outputs[0], mx.inputs[0]); L.new(a.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], sb.inputs[0])
    r = N.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].color = (*dark, 1); r.color_ramp.elements[0].position = .3
    r.color_ramp.elements[1].color = (*light, 1); r.color_ramp.elements[1].position = .72
    L.new(sb.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs["Base Color"])
    rr = N.new("ShaderNodeMapRange"); rr.inputs["To Min"].default_value = rough + .15; rr.inputs["To Max"].default_value = rough - .08
    L.new(sb.outputs[0], rr.inputs[0]); L.new(rr.outputs[0], b.inputs["Roughness"])
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .25; bp.inputs["Distance"].default_value = .03
    L.new(sb.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"])
    return m

def put(o, m, bevel=0, seg=3, smooth=False):
    if m: o.data.materials.append(m)
    if bevel:
        x = o.modifiers.new("b", "BEVEL"); x.width = bevel; x.segments = seg; x.limit_method = "ANGLE"
        smooth = True
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
        if bevel:
            w = o.modifiers.new("n", "WEIGHTED_NORMAL"); w.keep_sharp = True
    return o

def box(x, y, z, sx, sy, sz, m, bevel=.02, rot=(0, 0, 0), parent=None):
    """z는 바닥 높이."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + sz / 2), rotation=rot)
    o = bpy.context.object; o.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    put(o, m, bevel)
    if parent: o.parent = parent
    return o

def cyl(x, y, z, r, h, m, r2=None, bevel=0, rot=(0, 0, 0), v=64, parent=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=v, location=(x, y, z + h / 2), rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, vertices=v, location=(x, y, z + h / 2), rotation=rot)
    o = bpy.context.object
    put(o, m, bevel, smooth=True)
    if not bevel:
        try: bpy.ops.object.shade_auto_smooth(angle=.7)
        except Exception: pass
    if parent: o.parent = parent
    return o

def tube(pts, r, m, cyclic=False, res=6, kind="POLY", parent=None):
    c = bpy.data.curves.new("t", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = res
    s = c.splines.new(kind); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    s.use_cyclic_u = cyclic
    if kind == "NURBS": s.use_endpoint_u = True; s.order_u = 4; s.resolution_u = 10
    o = bpy.data.objects.new("t", c); bpy.context.collection.objects.link(o)
    c.materials.append(m)
    if parent: o.parent = parent
    return o

def sheet(x, y, z, w, h, m, rot=0, curl=.03, seed=0, parent=None):
    """살짝 휜 종이 한 장."""
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=16, y_subdivisions=16, size=1, location=(x, y, z), rotation=(0, 0, rot))
    o = bpy.context.object
    for v in o.data.vertices:
        u, t = v.co.x, v.co.y
        v.co.x = u * w; v.co.y = t * h
        v.co.z = curl * (abs(u * 2) ** 3 * (.6 + .4 * math.sin(seed * 1.7)) + abs(t * 2) ** 3 * (.6 + .4 * math.cos(seed * 2.3)))
    put(o, m, smooth=True)
    s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .012
    if parent: o.parent = parent
    return o

_fonts = {}
def text(s, font, size, m, loc, rot, parent=None, align="CENTER", extrude=.0):
    if font not in _fonts: _fonts[font] = bpy.data.fonts.load(os.path.join(FONTS, font))
    c = bpy.data.curves.new("tx", "FONT"); c.body = s; c.font = _fonts[font]; c.size = size; c.align_x = align; c.align_y = "CENTER"
    c.extrude = extrude
    o = bpy.data.objects.new("tx", c); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot; c.materials.append(m)
    if parent: o.parent = parent
    return o

def light(kind, loc, target, energy, color, size=1, angle=1.0, blend=.6):
    l = bpy.data.lights.new("l", kind); l.energy = energy; l.color = color
    if kind == "AREA": l.size = size
    elif kind == "SUN": l.angle = size
    else: l.shadow_soft_size = size
    if kind == "SPOT": l.spot_size = angle; l.spot_blend = blend
    o = bpy.data.objects.new("l", l); bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o

def camera(loc, target, lens=35, shift=(0, 0)):
    c = bpy.data.cameras.new("c"); c.lens = lens; c.shift_x, c.shift_y = shift
    o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = o
    return o

def project(pts):
    """장면 좌표를 화면 비율(0~1, 왼쪽 위 기준)로."""
    from bpy_extras.object_utils import world_to_camera_view as w
    s = bpy.context.scene; bpy.context.view_layer.update()
    r = [w(s, s.camera, Vector(p)) for p in pts]
    return [round(min(p.x for p in r), 4), round(1 - max(p.y for p in r), 4), round(max(p.x for p in r), 4), round(1 - min(p.y for p in r), 4)]

def render(path, w, h, samples, border=None):
    s = bpy.context.scene
    s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100
    s.cycles.samples = samples
    s.render.use_border = bool(border); s.render.use_crop_to_border = bool(border)
    if border:
        s.render.border_min_x, s.render.border_max_x = border[0], border[2]
        s.render.border_min_y, s.render.border_max_y = 1 - border[3], 1 - border[1]
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
