# Models the things people hold and bakes them into two shared 1024 pictures. Coordinates are the game's own (metres, x side, y up,
# z along the thing), so hands and muzzles stay where they were. Run: blender-python -I make_gear.py <src dir> <out dir> [names]
import bpy, bmesh, sys, os, math, json, struct
import numpy as np
from mathutils import Vector, Matrix
A = sys.argv[1:]; SRC, OUT = A[0], A[1]; ONLY = A[2:]
PI = math.pi; T = 1024
C = bpy.context
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True); C.scene.render.engine = 'CYCLES'; C.scene.cycles.device = 'CPU'
# ---------- shapes ----------
def obj(name, bm, mat, smooth=40, bevel=0, seg=2):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); C.scene.collection.objects.link(o)
    me.materials.append(mat)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(35); b.harden_normals = False
    apply(o); shade(o, smooth); return o
def apply(o):
    C.view_layer.objects.active = o; o.select_set(True)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    o.select_set(False)
def shade(o, ang):
    me = o.data; me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); bm = bmesh.new(); bm.from_mesh(me)
    for e in bm.edges: e.smooth = not (len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(ang))
    bm.to_mesh(me); bm.free()
def tube(name, pts, rad, mat, n=16, cap=True, flat=None, **k):
    """a tube through pts; flat = (sx, sy) squashes its section"""
    bm = bmesh.new(); P = [Vector(p) for p in pts]; R = []; up = None
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        if up is None: up = Vector((1, 0, 0)) if abs(t.x) < .9 else Vector((0, 1, 0))
        x = (up - t * up.dot(t)).normalized(); up = x; y = t.cross(x); sx, sy = flat or (1, 1)
        R.append([bm.verts.new(p + (x * math.cos(a / n * 2 * PI) * sx + y * math.sin(a / n * 2 * PI) * sy) * rad[i]) for a in range(n)])
    for a, b in zip(R, R[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if cap: bm.faces.new(R[0]); bm.faces.new(R[-1])
    return obj(name, bm, mat, **k)
def lathe(name, prof, y, mat, n=24, x=0, **k):  # prof: (z, r)
    return tube(name, [(x, y, z) for z, r in prof], [r for z, r in prof], mat, n=n, **k)
def loft(name, S, mat, n=22, axis='z', **k):
    """sections along z: [z, y mid, half x, half y, squareness]; axis 'y': [y, z mid, half x, half z, squareness]"""
    bm = bmesh.new(); R = []
    for z, m, hx, hy, q in S:
        r = []
        for i in range(n):
            a = i / n * 2 * PI; c, s = math.cos(a), math.sin(a); X = math.copysign(abs(c) ** (2 / q), c) * hx; Y = math.copysign(abs(s) ** (2 / q), s) * hy + m
            r.append(bm.verts.new((X, Y, z) if axis == 'z' else (X, z, Y)))
        R.append(r)
    for a, b in zip(R, R[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(R[0]); bm.faces.new(R[-1]); return obj(name, bm, mat, **k)
def plate(name, zy, hx, mat, x=0, **k):  # an outline in the z-y plane, given a thickness
    bm = bmesh.new(); a = [bm.verts.new((x - hx, y, z)) for z, y in zy]; b = [bm.verts.new((x + hx, y, z)) for z, y in zy]
    bm.faces.new(a); bm.faces.new(b); n = len(a)
    for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    return obj(name, bm, mat, **k)
def box(name, c, h, mat, rot=None, **k):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); M = Matrix.Translation(c) @ (rot or Matrix()) @ Matrix.Diagonal((*h, 1)); bm.transform(M); return obj(name, bm, mat, **k)
def cut(o, cutters):
    for c in cutters:
        m = o.modifiers.new('c', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'; apply(o); bpy.data.objects.remove(c)
    return o
def smoothpath(P, k=4):  # Catmull-Rom
    P = [Vector(p) for p in P]; out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for j in range(k): t = j / k; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-1]]
# ---------- materials: each gives colour, roughness, metal and small bumps, all from where on the thing it is ----------
class N:
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.pos = s.n('ShaderNodeNewGeometry').outputs['Position']
    def n(s, k, **kw):
        x = s.t.nodes.new(k)
        for a, v in kw.items(): setattr(x, a, v)
        return x
    def put(s, sock, v):
        if hasattr(v, 'is_output'): s.t.links.new(v, sock)
        else: sock.default_value = v if not isinstance(v, tuple) or len(sock.default_value) == len(v) else (*v, 1)
    def noise(s, scale, sc=(1, 1, 1), detail=5, off=0, rough=.55):
        m = s.n('ShaderNodeMapping'); s.put(m.inputs[0], s.pos); m.inputs['Scale'].default_value = sc; m.inputs['Location'].default_value = (off, off * .7, off * .3)
        x = s.n('ShaderNodeTexNoise'); s.t.links.new(m.outputs[0], x.inputs['Vector']); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail; x.inputs['Roughness'].default_value = rough; return x.outputs[0]
    def ramp(s, v, a, b): x = s.n('ShaderNodeMapRange'); x.interpolation_type = 'SMOOTHSTEP'; s.put(x.inputs[0], v); x.inputs[1].default_value = a; x.inputs[2].default_value = b; return x.outputs[0]
    def ma(s, op, a, b=0., c=0.):
        x = s.n('ShaderNodeMath', operation=op); s.put(x.inputs[0], a); s.put(x.inputs[1], b); s.put(x.inputs[2], c); return x.outputs[0]
    def mix(s, f, a, b): x = s.n('ShaderNodeMix', data_type='RGBA'); s.put(x.inputs[0], f); s.put(x.inputs[6], a); s.put(x.inputs[7], b); return x.outputs[2]
    def xyz(s): x = s.n('ShaderNodeSeparateXYZ'); s.put(x.inputs[0], s.pos); return x.outputs
    def edge(s, r):  # 1 on worn outside edges
        b = s.n('ShaderNodeBevel', samples=8); b.inputs['Radius'].default_value = r; g = s.n('ShaderNodeNewGeometry'); d = s.n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); s.put(d.inputs[0], b.outputs[0]); s.put(d.inputs[1], g.outputs['Normal']); return s.ma('SUBTRACT', 1., d.outputs['Value'])
    def done(s, col, rough, metal, bump=None, dist=.0004):
        ao = s.n('ShaderNodeAmbientOcclusion', samples=16); ao.inputs['Distance'].default_value = .012
        c = s.n('ShaderNodeCombineColor'); s.put(c.inputs[0], rough); s.put(c.inputs[1], metal); s.put(c.inputs[2], ao.outputs['AO'])
        s.e = s.n('ShaderNodeEmission'); s.col = col; s.rma = c.outputs[0]; s.b = s.n('ShaderNodeBsdfDiffuse')
        if bump is not None: b = s.n('ShaderNodeBump'); b.inputs['Distance'].default_value = dist; b.inputs['Strength'].default_value = 1; s.put(b.inputs['Height'], bump); s.t.links.new(b.outputs[0], s.b.inputs['Normal'])
        s.o = s.n('ShaderNodeOutputMaterial'); s.t.nodes.active = s.o; ALL.append(s); return s.m
    def show(s, k):
        if k == 'nor': s.t.links.new(s.b.outputs[0], s.o.inputs[0]); return
        if hasattr(s.col, 'is_output') or k != 'col': s.t.links.new(s.col if k == 'col' else s.rma, s.e.inputs[0])
        else: s.e.inputs[0].default_value = (*s.col, 1)
        s.t.links.new(s.e.outputs[0], s.o.inputs[0])
ALL = []
def m_blued(name='blued', base=(.030, .034, .042), wear=(.30, .29, .28), w=1., engrave=None):
    s = N(name); e = s.edge(.0011); n1 = s.noise(90, off=2); n2 = s.noise(420, off=5, detail=3)
    k = s.ramp(s.ma('ADD', s.ma('MULTIPLY', e, 5. * w), s.ma('MULTIPLY', n1, .55)), .42, .85); ru = s.ramp(s.noise(55, off=9, detail=7), .60, .70)
    c = s.mix(s.ramp(n1, .3, .75), base, tuple(v * 1.9 for v in base)); c = s.mix(k, c, wear); c = s.mix(s.ma('MULTIPLY', ru, .75), c, (.105, .046, .022))
    h = s.ma('ADD', s.ma('MULTIPLY', n2, .12), s.ma('MULTIPLY', ru, .25))
    if engrave: g = engrave(s); c = s.mix(s.ma('MULTIPLY', g, .75), c, (.012, .012, .013)); h = s.ma('SUBTRACT', h, g)
    return s.done(c, s.ma('ADD', .30, s.ma('ADD', s.ma('MULTIPLY', n1, .18), s.ma('MULTIPLY', ru, .4))), s.ma('SUBTRACT', 1., s.ma('MULTIPLY', ru, .8)), h, .00035)
def m_steel(name='steel', rust=.5, base=(.20, .195, .19)):
    s = N(name); e = s.edge(.0014); n1 = s.noise(38, off=1, detail=8); n2 = s.noise(300, off=4, detail=3); ru = s.ramp(s.ma('SUBTRACT', n1, s.ma('MULTIPLY', e, 1.6)), rust - .07, rust + .08)
    c = s.mix(n2, tuple(v * .7 for v in base), tuple(v * 1.25 for v in base)); c = s.mix(ru, c, s.mix(s.noise(120, off=7), (.05, .022, .012), (.20, .085, .034)))
    return s.done(c, s.ma('ADD', .40, s.ma('MULTIPLY', ru, .45)), s.ma('SUBTRACT', 1., ru), s.ma('ADD', s.ma('MULTIPLY', ru, .6), s.ma('MULTIPLY', n2, .5)), .0005)
def m_wood(name, dark, light, axis=2, rough=.45, check=None, dirt=.5, grain=1.):
    s = N(name); sc = [1, 1, 1]; sc[axis] = .07; warp = s.noise(14, sc=tuple(sc), off=3, detail=3); g = s.noise(150 * grain, sc=tuple(sc), off=6, detail=6, rough=.65); pores = s.noise(700 * grain, sc=tuple(v if v == 1 else .05 for v in sc), off=8, detail=2)
    f = s.ramp(s.ma('ADD', s.ma('MULTIPLY', g, .7), s.ma('MULTIPLY', warp, .45)), .38, .75); c = s.mix(f, dark, light); po = s.ramp(pores, .60, .70); c = s.mix(s.ma('MULTIPLY', po, .6), c, tuple(v * .35 for v in dark))
    d = s.ramp(s.noise(22, off=12, detail=6), dirt, dirt + .22); c = s.mix(s.ma('MULTIPLY', d, .7), c, (.028, .020, .014)); e = s.ramp(s.edge(.0014), .05, .25); c = s.mix(s.ma('MULTIPLY', e, .45), c, tuple(min(1, v * 1.8) for v in light))
    h = s.ma('SUBTRACT', s.ma('MULTIPLY', g, .35), s.ma('MULTIPLY', po, .5))
    if check: k, mask = check(s); c = s.mix(s.ma('MULTIPLY', s.ma('MULTIPLY', s.ma('SUBTRACT', 1., k), mask), .7), c, tuple(v * .3 for v in dark)); h = s.ma('ADD', h, s.ma('MULTIPLY', s.ma('MULTIPLY', k, mask), 1.6))
    return s.done(c, s.ma('ADD', rough, s.ma('MULTIPLY', d, .3)), 0., h, .0004)
def checker(s, zc, hz, yc=None, hy=None, ax=1):  # cut diamonds on the grip: two sets of grooves, only inside a patch
    x, y, z = s.xyz(); p = 2 * PI / .0024; a = s.ma('SINE', s.ma('MULTIPLY', s.ma('ADD', z, y), p)); b = s.ma('SINE', s.ma('MULTIPLY', s.ma('SUBTRACT', z, y), p)); k = s.ma('MULTIPLY', s.ramp(a, -.9, .4), s.ramp(b, -.9, .4))
    m = s.ramp(s.ma('ABSOLUTE', s.ma('SUBTRACT', z, zc)), hz, hz - .0012)
    if yc is not None: m = s.ma('MULTIPLY', m, s.ramp(s.ma('ABSOLUTE', s.ma('SUBTRACT', y, yc)), hy, hy - .0012))
    return k, m
def m_flat(name, col, rough, metal=0., bump=200, amt=.4):
    s = N(name); n = s.noise(bump, off=3); e = s.ramp(s.edge(.001), .06, .3); c = s.mix(s.ma('MULTIPLY', e, .5), s.mix(n, tuple(v * .75 for v in col), tuple(v * 1.2 for v in col)), tuple(min(1, v * 2.2 + .03) for v in col)); return s.done(c, s.ma('ADD', rough, s.ma('MULTIPLY', n, .12)), metal, s.ma('MULTIPLY', n, amt), .0004)
# ---------- the things ----------
def shotgun():
    def scroll(s):  # engraving on the sides of the frame
        x, y, z = s.xyz(); v = s.n('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); s.put(v.inputs['Vector'], s.pos); v.inputs['Scale'].default_value = 150; w = s.n('ShaderNodeTexWave', wave_type='RINGS'); s.put(w.inputs['Vector'], s.pos); w.inputs['Scale'].default_value = 55; w.inputs['Distortion'].default_value = 9
        l = s.ramp(w.outputs[1], .22, .08); return s.ma('MULTIPLY', l, s.ma('MULTIPLY', s.ramp(s.ma('ABSOLUTE', s.ma('SUBTRACT', z, .012)), .044, .040), s.ramp(s.ma('ABSOLUTE', s.ma('SUBTRACT', y, .010)), .018, .015)))
    bl = m_blued('barrel', w=.8); fr = m_blued('frame', base=(.075, .072, .070), wear=(.36, .35, .33), engrave=scroll); dk = m_blued('small', w=1.3)
    wal = m_wood('stock', (.045, .017, .008), (.20, .082, .032), rough=.36, check=lambda s: checker(s, -.103, .026)); fo = m_wood('fore', (.045, .017, .008), (.19, .078, .030), rough=.36, check=lambda s: checker(s, .200, .062))
    ru = m_flat('pad', (.022, .017, .015), .8); br = m_flat('bead', (.55, .36, .12), .3, 1.)
    for s in (-1, 1):
        b = lathe('b', [(.030, .0134), (.120, .0126), (.30, .0117), (.72, .0109)], .030, bl, n=18, x=s * .0121); cut(b, [lathe('c', [(.66, .0089), (.75, .0089)], .030, dk, n=18, x=s * .0121)]); shade(b, 40)
        plate('hammer', [(-.004, .032), (-.012, .0425), (-.0165, .0475), (-.0205, .0480), (-.0225, .0455), (-.0300, .0490), (-.0385, .0560), (-.0430, .0565), (-.0425, .0530), (-.0370, .0450), (-.0300, .0370), (-.0260, .0290), (-.0180, .0250), (-.0080, .0260)], .0034, dk, x=s * .0112, bevel=.0010)
        lathe('screw', [(0, .0032), (.0006, .0028)], 0, dk, n=10).matrix_world = Matrix.Translation((s * .0205, .004, .020)) @ Matrix.Rotation(s * PI / 2, 4, 'Y')
    box('rib', (0, .0408, .375), (.0036, .0014, .345), bl, bevel=.0006); box('ribu', (0, .0195, .40), (.0030, .0014, .31), bl, bevel=.0006); lathe('beadb', [(.708, .0008), (.7095, .0019), (.7120, .0022), (.7145, .0019), (.716, .0008)], .0438, br, n=8)
    loft('frame', [(-.058, .003, .0148, .0186, 2.3), (-.048, .006, .0170, .0225, 2.7), (-.034, .0085, .0188, .0260, 3.1), (-.018, .0100, .0202, .0285, 3.6), (.030, .0110, .0208, .0298, 4.4), (.062, .0105, .0207, .0292, 4.4), (.075, .0100, .0200, .0280, 3.6)], fr, n=28, smooth=55)
    plate('lever', [(-.050, .0370), (-.020, .0392), (-.012, .0405), (-.014, .0432), (-.034, .0430), (-.052, .0405)], .0038, dk, bevel=.0012)
    tube('guard', smoothpath([(0, -.018, .030), (0, -.032, .024), (0, -.0435, .006), (0, -.0455, -.018), (0, -.0405, -.043), (0, -.027, -.060), (0, -.021, -.074)], 3), [.0032] * 19, dk, n=8, flat=(1.5, .55))
    for z in (-.002, -.026): tube('trig', smoothpath([(0, -.014, z), (0, -.025, z + .003), (0, -.033, z - .001), (0, -.0375, z - .006)], 2), [.0030, .0029, .0028, .0026, .0024, .0021, .0014], dk, n=8, flat=(1, .7))
    loft('fore', [(.077, .004, .0205, .0190, 2.6), (.090, .002, .0224, .0212, 2.4), (.200, .001, .0227, .0217, 2.2), (.285, .003, .0207, .0196, 2.2), (.318, .0065, .0178, .0160, 2.1), (.338, .0115, .0135, .0110, 2.), (.350, .0155, .0070, .0055, 2.)], fo, n=26, smooth=55)
    loft('stock', [(-.052, .003, .0148, .0187, 2.2), (-.072, -.002, .0150, .0178, 2.1), (-.098, -.013, .0148, .0178, 2.1), (-.122, -.025, .0152, .0205, 2.1), (-.146, -.032, .0160, .0255, 2.2), (-.178, -.0335, .0172, .0320, 2.3), (-.230, -.035, .0190, .0400, 2.4), (-.290, -.038, .0204, .0490, 2.5), (-.345, -.042, .0212, .0580, 2.6), (-.360, -.0432, .0211, .0596, 2.6)], wal, n=26, smooth=55)
    loft('pad', [(-.359, -.0432, .0209, .0594, 2.6), (-.372, -.0440, .0205, .0590, 2.6), (-.376, -.0442, .0190, .0572, 2.6)], ru, n=26, smooth=55)
def revolver():
    b = m_blued('rb', w=1.); f = m_blued('rf', w=1.25); cy = m_blued('rc', w=1.1); st = m_blued('rs', base=(.12, .118, .115), wear=(.4, .39, .37)); g = m_wood('grip', (.055, .020, .010), (.21, .085, .034), axis=1, rough=.4, check=lambda s: checker(s, -.052, .0135, -.040, .034)); br = m_flat('med', (.45, .30, .11), .35, 1.)
    fr = plate('frame', [(.053, .0605), (.053, .024), (.0500, .0075), (.042, .0030), (.004, .0010), (-.012, -.0035), (-.024, -.0060), (-.034, -.0075), (-.0435, .0040), (-.0475, .0180), (-.0465, .0320), (-.0400, .0460), (-.0330, .0560), (-.0270, .0600), (-.0230, .0655), (.0460, .0655)], .0088, f, bevel=.0017, seg=2)
    cut(fr, [box('w', (0, .0360, .0130), (.02, .0236, .0262), f)]); shade(fr, 35)
    lathe('shield', [(-.0225, .0165), (-.0205, .0195), (-.0140, .0200), (-.0136, .0190)], .0360, f, n=26)
    c = lathe('cyl', [(-.0120, .0200), (-.0108, .0214), (.0370, .0214), (.0385, .0200)], .0360, cy, n=48); K = []
    for i in range(6):
        a = i / 6 * 2 * PI + PI / 2; k = a + PI / 6
        K.append(lathe('ch', [(.030, .0050), (.045, .0050)], .0360 + math.sin(a) * .0128, cy, n=12, x=math.cos(a) * .0128)); K.append(lathe('fl', [(.0095, .0006), (.0115, .0034), (.0150, .0046), (.045, .0046)], .0360 + math.sin(k) * .0228, cy, n=12, x=math.cos(k) * .0228))
    cut(c, K); shade(c, 35)
    b1 = lathe('brl', [(.050, .0100), (.056, .0094), (.200, .0082), (.2135, .0082), (.2150, .0074)], .0478, b, n=22); cut(b1, [lathe('bo', [(.195, .0047), (.23, .0047)], .0478, b, n=14)]); shade(b1, 40)
    loft('lug', [(.050, .0335, .0062, .0066, 2.4), (.140, .0345, .0054, .0058, 2.4), (.150, .0360, .0040, .0038, 2.2)], b, n=16); lathe('rod', [(.148, .0024), (.158, .0024), (.1585, .0034), (.166, .0034), (.1665, .0026)], .0345, st, n=12)
    plate('front', [(.186, .0550), (.2100, .0550), (.2085, .0625), (.2035, .0640)], .0014, b, bevel=.0005); plate('rear', [(-.026, .0640), (-.014, .0640), (-.0155, .0680), (-.0235, .0685)], .0040, f, bevel=.0006)
    plate('ham', [(-.0290, .0470), (-.0280, .0600), (-.0330, .0650), (-.0440, .0705), (-.0500, .0702), (-.0465, .0655), (-.0420, .0600), (-.0390, .0500)], .0032, st, bevel=.0010)
    tube('guard', smoothpath([(0, .0020, .034), (0, -.0130, .0320), (0, -.0225, .0200), (0, -.0245, .0040), (0, -.0205, -.0120), (0, -.0090, -.0220), (0, -.0040, -.0260)], 3), [.0030] * 19, f, n=8, flat=(1.35, .55)); tube('trig', smoothpath([(0, .0040, .0060), (0, -.0070, .0085), (0, -.0145, .0050), (0, -.0190, -.0010)], 3), [.0030, .003, .003, .0029, .0028, .0026, .0024, .0021, .0017, .0012], st, n=8, flat=(1, .7))
    loft('grip', [(.0130, -.0350, .0098, .0095, 2.3), (.0060, -.0375, .0118, .0118, 2.3), (-.0080, -.0415, .0133, .0133, 2.2), (-.0300, -.0480, .0146, .0138, 2.2), (-.0550, -.0575, .0149, .0143, 2.2), (-.0780, -.0690, .0144, .0150, 2.3), (-.0900, -.0755, .0133, .0146, 2.3), (-.0940, -.0778, .0112, .0126, 2.2)], g, n=24, axis='y', smooth=60)
    for s in (-1, 1): lathe('sc', [(0, .0036), (.0008, .0032)], 0, br, n=12).matrix_world = Matrix.Translation((s * .0143, -.0220, -.0455)) @ Matrix.Rotation(s * PI / 2, 4, 'Y')
def flash():
    al = m_flat('al', (.030, .031, .033), .42, .7, 260, .25); gr = m_flat('gr', (.017, .017, .018), .75, 0.); rd = m_flat('rd', (.28, .035, .02), .5); st = m_steel('hd', .60, (.25, .25, .25)); rf = m_flat('rf', (.75, .75, .72), .15, 1., 60, .05)
    lathe('tail', [(-.104, .0135), (-.1025, .0158), (-.090, .0162), (-.088, .0154)], 0, al, n=26); g = lathe('grip', [(-.088, .0154), (-.0865, .0166), (.036, .0166), (.0375, .0154)], 0, gr, n=40)
    cut(g, [lathe('k', [(z, .0156), (z + .0002, .0175), (z + .0022, .0175), (z + .0024, .0156)], 0, gr, n=40) for z in ()]) if 0 else None
    for i in range(14): lathe('rg', [(-.080 + i * .0082, .0164), (-.0795 + i * .0082, .0172), (-.0765 + i * .0082, .0172), (-.0760 + i * .0082, .0164)], 0, gr, n=26, cap=False)
    lathe('neck', [(.0375, .0156), (.055, .0158), (.066, .0205), (.078, .0238), (.084, .0246), (.112, .0268), (.120, .0270), (.1205, .0250), (.114, .0236)], 0, al, n=30, cap=False); lathe('bez', [(.1195, .0272), (.1215, .0278), (.1255, .0278), (.1265, .0268), (.1262, .0246), (.1195, .0240)], 0, st, n=30, cap=False)
    lathe('refl', [(.1190, .0242), (.106, .0190), (.098, .0100), (.095, .0030)], 0, rf, n=26, cap=False); box('sw', (0, .0172, .046), (.0046, .0022, .0085), rd, bevel=.0014)
def fork():
    h = m_wood('ash', (.10, .070, .045), (.31, .235, .155), rough=.62, dirt=.46); st = m_steel('tines', .47)
    tube('shaft', smoothpath([(0, -.001, -.752), (0, .002, -.4), (0, .004, 0), (0, .001, .4), (0, 0, .76)], 3), [.0165, .0182, .0186, .0184, .0182, .0184, .0186, .0184, .0180, .0176, .0172, .0168, .0164], h, n=14, bevel=.003)
    lathe('ferr', [(.690, .0188), (.692, .0202), (.780, .0200), (.822, .0160), (.846, .0105)], 0, st, n=18); lathe('riv', [(-.0215, .0028), (-.0205, .0040), (.0205, .0040), (.0215, .0028)], 0, st, n=8).matrix_world = Matrix.Translation((0, 0, .735)) @ Matrix.Rotation(PI / 2, 4, 'Y')
    for s in (-1, 1):
        for x, k in ((.0384, .3), (.115, 1)): tube('t', smoothpath([(0, 0, .838), (s * x * .55, .002, .852 + .004 * k), (s * x * .95, -.002, .880 + .010 * k), (s * x * 1.03, -.013, .960), (s * x * 1.02, -.013, 1.08), (s * x, .004, 1.222)], 3), [.0098, .0096, .0094, .0092, .009, .0088, .0085, .0082, .0079, .0076, .0073, .0068, .0060, .0045, .0024, .0009], st, n=10)
def torch():
    h = m_wood('tw', (.075, .046, .028), (.25, .165, .095), axis=1, rough=.7, dirt=.42, grain=.6); s = N('rag'); w = s.n('ShaderNodeTexWave'); m = s.n('ShaderNodeMapping'); s.put(m.inputs[0], s.pos); s.t.links.new(m.outputs[0], w.inputs['Vector']); m.inputs['Rotation'].default_value = (.35, 0, 0); w.bands_direction = 'Y'; w.inputs['Scale'].default_value = 26; w.inputs['Distortion'].default_value = 2.5
    x, y, z = s.xyz(); n = s.noise(60, detail=7); b = s.ramp(s.ma('ADD', y, s.ma('MULTIPLY', n, .10)), .325, .405); c = s.mix(n, (.10, .075, .05), (.24, .19, .13)); c = s.mix(s.ma('MULTIPLY', s.ramp(w.outputs[1], .14, .02), .35), c, (.060, .044, .030)); c = s.mix(b, c, s.mix(n, (.006, .005, .005), (.040, .033, .030)))
    rag = s.done(c, .92, 0., s.ma('ADD', s.ma('MULTIPLY', w.outputs[1], .5), s.ma('MULTIPLY', n, .6)), .0016); ir = m_steel('wire', .52)
    tube('handle', smoothpath([(0, -.245, 0), (.004, -.09, .002), (-.002, .08, -.002), (.002, .30, 0)], 4), [.0160, .0178, .0181, .0182, .0184, .0186, .0190, .0192, .0196, .0200, .0204, .0208, .0210], h, n=14, bevel=.0025)
    lathe2 = [(.246, .0216), (.254, .0268), (.272, .0288), (.292, .0300), (.312, .0320), (.334, .0342), (.360, .0356), (.386, .0352), (.410, .0326), (.430, .0268), (.444, .0172), (.449, .0055)]
    bm = bmesh.new(); n_ = 22; R = []
    for j, (yy, r) in enumerate(lathe2):
        R.append([bm.verts.new((math.cos(i / n_ * 2 * PI) * r * (1 + .07 * math.sin(i * 1.9 + j * 1.3)), yy + .004 * math.sin(i / n_ * 2 * PI + j), math.sin(i / n_ * 2 * PI) * r * (1 + .06 * math.sin(i * 2.7 + j * 2.1)))) for i in range(n_)])
    for a, b_ in zip(R, R[1:]):
        for i in range(n_): bm.faces.new((a[i], a[(i + 1) % n_], b_[(i + 1) % n_], b_[i]))
    bm.faces.new(R[0]); bm.faces.new(R[-1]); obj('rag', bm, rag, smooth=70)
    for k, yy in enumerate((.274, .289)): tube('wire', [(math.cos(i / 16 * 2 * PI) * .0302, yy + .0015 * math.sin(i * 1.1), math.sin(i / 16 * 2 * PI) * .0302) for i in range(17)], [.0012] * 17, ir, n=6)
# from Poly Haven (CC0): where the thing's own axes go in ours
def ph(name, tris, M):
    def f():
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, name, name + '.gltf')); O = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']; o = O[0]
        o.data.transform(M @ o.matrix_world); o.parent = None; o.matrix_world = Matrix(); o.data.calc_loop_triangles(); n = len(o.data.loop_triangles)
        if n > tris: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = tris / n; apply(o)
        return name
    return f
# ---------- which goes where: picture, x, y, w, h in halves ----------
AX = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
THINGS = {'shotgun': (shotgun, 0, 0, 0, 2, 1), 'revolver': (revolver, 0, 0, 1, 1, 1), 'axe': ('ph', 0, 1, 1, 1, 1), 'bar': ('ph', 1, 0, 0, 1, 1), 'flash': (flash, 1, 1, 0, 1, 1), 'fork': (fork, 1, 0, 1, 1, 1), 'torch': (torch, 1, 1, 1, 1, 1)}
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bake_gear.py')).read())
