# The broken-down tractor and the old pickup, modelled here and baked into two 1024 pictures (one each). Same frame as the game's props:
# metres, x side, y up, z forward, the ground at y = 0. Run: blender-python -I make_farm.py <out dir> [names]
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); a_ = sys.argv[1:]; sys.argv = [sys.argv[0], '-', a_[0], *a_[1:]]
src = open(os.path.join(HERE, 'make_gear.py')).read().split('# ---------- the things ----------')[0].replace("inputs['Distance'].default_value = .012", "inputs['Distance'].default_value = .22"); exec(src)
import random
# ---------- old paint, rust, rubber, glass ----------
def m_paint(name, col, rust=.56, fade=.35, rough=.55):
    s = N(name); e = s.edge(.010); x, y, z = s.xyz(); n1 = s.noise(3.2, off=1, detail=9, rough=.62); n2 = s.noise(26, off=4, detail=5); n3 = s.noise(1.1, off=8, detail=4); low = s.ramp(y, .75, .15)
    k = s.ma('ADD', s.ma('ADD', n1, s.ma('MULTIPLY', e, 1.1)), s.ma('ADD', s.ma('MULTIPLY', low, .09), s.ma('MULTIPLY', n2, .10))); ru = s.ramp(k, rust + .035, rust + .075); halo = s.ramp(k, rust - .05, rust + .05)
    c = s.mix(s.ma('MULTIPLY', s.ramp(n3, .3, .7), fade), col, tuple(min(1, v * .55 + .16) for v in col)); c = s.mix(s.ma('MULTIPLY', n2, .3), c, tuple(v * .6 for v in col)); c = s.mix(s.ma('MULTIPLY', halo, .5), c, tuple(v * .45 + q for v, q in zip(col, (.035, .014, .006))))
    rc = s.mix(s.ramp(s.noise(14, off=11, detail=7), .35, .65), (.040, .017, .010), (.185, .074, .028)); c = s.mix(ru, c, rc)
    st = s.noise(5, sc=(1, .09, 1), off=6, detail=5); c = s.mix(s.ma('MULTIPLY', s.ramp(st, .52, .70), .45), c, (.075, .034, .016))
    dirt = s.ma('MULTIPLY', s.ramp(y, .55, .05), s.ramp(s.noise(6, off=14, detail=6), .35, .6)); c = s.mix(s.ma('MULTIPLY', dirt, .7), c, (.075, .055, .036))
    return s.done(c, s.ma('ADD', rough, s.ma('MULTIPLY', ru, .35)), s.ma('MULTIPLY', ru, .15), s.ma('ADD', s.ma('MULTIPLY', ru, s.ma('ADD', .3, s.ma('MULTIPLY', n2, .7))), s.ma('MULTIPLY', n2, .06)), .004)
def m_iron(name, col=(.055, .052, .050), rust=.50, metal=.55):
    s = N(name); n1 = s.noise(5, off=2, detail=9, rough=.6); n2 = s.noise(60, off=5, detail=4); ru = s.ramp(s.ma('ADD', n1, s.ma('MULTIPLY', n2, .15)), rust, rust + .14); o = s.ramp(s.noise(2.4, off=9, detail=5), .55, .72)
    c = s.mix(n2, tuple(v * .7 for v in col), tuple(v * 1.4 for v in col)); c = s.mix(ru, c, s.mix(s.noise(18, off=7, detail=6), (.045, .019, .011), (.17, .068, .027))); c = s.mix(s.ma('MULTIPLY', o, .75), c, (.012, .010, .009))
    return s.done(c, s.ma('ADD', .55, s.ma('MULTIPLY', ru, .35)), s.ma('MULTIPLY', s.ma('SUBTRACT', 1., ru), metal), s.ma('ADD', s.ma('MULTIPLY', ru, .5), s.ma('MULTIPLY', n2, .5)), .003)
def m_rubber(name='rubber'):
    s = N(name); n = s.noise(9, off=3, detail=8); cr = s.noise(70, off=5, detail=5); y = s.xyz()[1]; c = s.mix(n, (.018, .017, .016), (.050, .046, .042)); d = s.ma('MULTIPLY', s.ramp(y, .9, .0), s.ramp(s.noise(5, off=9, detail=7), .40, .62)); c = s.mix(s.ma('MULTIPLY', d, .8), c, (.105, .078, .050))
    return s.done(c, .88, 0., s.ma('ADD', s.ma('MULTIPLY', s.ramp(cr, .4, .55), .6), n), .002)
def m_glass(name='glass'):
    s = N(name); n = s.noise(4, off=3, detail=8); st = s.noise(9, sc=(1, .12, 1), off=6, detail=4); c = s.mix(s.ramp(s.ma('ADD', s.ma('MULTIPLY', n, .6), s.ma('MULTIPLY', st, .4)), .42, .66), (.012, .015, .016), (.095, .088, .072)); return s.done(c, s.ma('ADD', .12, s.ma('MULTIPLY', n, .4)), 0.)
def m_seat(name='seat'):
    s = N(name); n = s.noise(12, off=3, detail=8); t = s.ramp(s.noise(4, off=7, detail=6), .56, .60); c = s.mix(n, (.040, .024, .015), (.095, .058, .035)); c = s.mix(t, c, (.20, .165, .105)); return s.done(c, .75, 0., s.ma('ADD', n, s.ma('MULTIPLY', t, -.8)), .006)
AX = Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (-1, 0, 0, 0), (0, 0, 0, 1)))       # along z -> along x
def turn(prof, at, mat, n=28, M=None, cap=True, **k):   # prof (x out, r) turned about the wheel's own axle, which lies along x; it may double back
    bm = bmesh.new(); R = [[bm.verts.new((x, math.cos(a / n * 2 * PI) * r, math.sin(a / n * 2 * PI) * r)) for a in range(n)] for x, r in prof]
    for a, b in zip(R, R[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if cap: bm.faces.new(R[0]); bm.faces.new(R[-1])
    o = obj('w', bm, mat, **k); o.matrix_world = Matrix.Translation(at) @ (M or Matrix()); return o
def place(os, M):
    for o in os: o.matrix_world = M @ o.matrix_world
def news(f, *a, **k): b = set(bpy.data.objects); f(*a, **k); return [o for o in bpy.data.objects if o not in b]
def wheel(at, r, w, rim, side, tyre, paint, iron, lugs=0, flat=0, M=None, bolts=6):
    """a wheel standing on its edge; side +1 looks out to +x"""
    def go():
        h = w / 2; t = (r - rim)
        turn([(-h * .55, rim * .97), (-h * .80, rim + t * .10), (-h, rim + t * .38), (-h * .96, rim + t * .72), (-h * .72, rim + t * .93), (-h * .30, r), (h * .30, r), (h * .72, rim + t * .93), (h * .96, rim + t * .72), (h, rim + t * .38), (h * .80, rim + t * .10), (h * .55, rim * .97)], (0, 0, 0), tyre, n=36, cap=False)
        turn([(-h * .62, rim * 1.03), (-h * .52, rim * .96), (-h * .1, rim * .90), (h * .1, rim * .90), (h * .52, rim * .96), (h * .62, rim * 1.03), (h * .56, rim * 1.0), (h * .30, rim * .86), (h * .06, rim * .80), (h * .02, rim * .46), (h * .22, rim * .40), (h * .30, rim * .22), (h * .46, rim * .20), (h * .50, .001)], (0, 0, 0), paint, n=36, cap=False, smooth=32)
        turn([(-h * .62, rim * 1.03), (-h * .3, rim * .88), (-h * .1, rim * .5), (-h * .3, .001)], (0, 0, 0), paint, n=30, cap=False)
        for i in range(bolts): a = i / bolts * 2 * PI; turn([(0, .013), (.012, .013), (.014, .008)], (h * .20, math.cos(a) * rim * .31, math.sin(a) * rim * .31), iron, n=6)
        for i in range(lugs):           # chevron lugs: two rows of slanted bars that nearly meet in the middle
            for q in (-1, 1):
                a = (i + (.5 if q > 0 else 0)) / lugs * 2 * PI; P = []
                for j in range(4): u = .04 + j / 3 * .92; b = a + (1 - u) * .20 * (12 / lugs) * 2.2; rr = r * (1.012 - .030 * u ** 3 * 2.2); P.append((q * u * h * .98, math.cos(b) * rr, math.sin(b) * rr))
                tube('lug', P, [.024 * r / .7] * 4, tyre, n=6, flat=(1., 1.35), smooth=30)
    O = news(go)
    if flat:
        for o in O:
            pass
    place(O, Matrix.Translation(at) @ (M or Matrix()) @ (Matrix.Rotation(PI, 4, 'Y') if side < 0 else Matrix())); return O
def ring(c, R, r, mat, n=28, M=None, m=8): P = [(math.cos(i / n * 2 * PI) * R, math.sin(i / n * 2 * PI) * R, 0) for i in range(n + 1)]; o = tube('ring', P, [r] * (n + 1), mat, n=m, cap=False); o.matrix_world = Matrix.Translation(c) @ (M or Matrix()); return o
def rx(a): return Matrix.Rotation(a, 4, 'X')
def rz(a): return Matrix.Rotation(a, 4, 'Z')
def ry(a): return Matrix.Rotation(a, 4, 'Y')
def sheet(name, P, t, mat, w, x=0, **k):   # a strip of sheet metal bent along P (y, z), w wide
    bm = bmesh.new(); n = len(P); V = []
    for i, (y, z) in enumerate(P):
        a, b = P[max(i - 1, 0)], P[min(i + 1, n - 1)]; d = Vector((b[0] - a[0], b[1] - a[1])).normalized(); ny, nz = -d[1] * t / 2, d[0] * t / 2
        V.append([bm.verts.new((x + sx * w / 2, y + s * ny, z + s * nz)) for sx, s in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for a, b in zip(V, V[1:]):
        for i in range(4): bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
    bm.faces.new(V[0]); bm.faces.new(V[-1]); return obj(name, bm, mat, **k)
def tractor():
    red = m_paint('red', (.215, .022, .013), rust=.545, fade=.16); cream = m_paint('cream', (.36, .30, .185), rust=.56); ir = m_iron('iron'); dk = m_iron('dark', (.030, .029, .028), rust=.62, metal=.4); tyre = m_rubber(); gl = m_glass(); st = m_seat()
    def body():
        # the middle: gearbox, engine, the frame rails
        loft('gear', [(-1.06, .74, .13, .15, 4), (-1.02, .75, .20, .21, 4), (-.62, .76, .21, .22, 4), (-.55, .75, .165, .19, 4), (-.10, .75, .15, .17, 4), (-.06, .75, .20, .21, 4), (.0, .75, .20, .21, 4)], ir, n=20, bevel=.008)
        for s in (-1, 1): turn([(.0, .16), (.10, .15), (.13, .105), (.42, .095), (.46, .13), (.50, .13)], (s * .16, .74, -.80), ir, n=18, M=ry(0 if s > 0 else PI)); box('rail', (s * .215, .62, .62), (.022, .055, .66), red, bevel=.006)
        box('block', (0, .74, .42), (.135, .185, .40), ir, bevel=.012); box('head', (0, .965, .42), (.105, .045, .38), ir, bevel=.012); box('pan', (0, .50, .42), (.115, .06, .36), dk, bevel=.02)
        for i in range(4):
            z = .13 + i * .19; tube('ex', [(.10, .955, z), (.165, .955, z), (.195, .925, z)], [.026, .026, .024], dk, n=8); tube('plug', [(-.10, .985, z), (-.145, 1.01, z)], [.013, .008], cream, n=6); box('rib', (.138, .72, z), (.012, .13, .018), ir, bevel=.005)
            tube('wire', smoothpath([(-.145, 1.01, z), (-.20, 1.00, z - .02), (-.185, .86, .42), (-.17, .80, .42)], 4), [.0055] * 13, dk, n=5)
        tube('manif', [(.195, .925, .08), (.195, .925, .76)], [.036, .036], dk, n=10); tube('stack', [(.19, .93, .55), (.19, 1.12, .55), (.19, 1.42, .55)], [.030, .030, .030], dk, n=12); tube('muff', [(.19, 1.38, .55), (.19, 1.41, .55), (.19, 1.72, .55), (.19, 1.75, .55), (.19, 2.02, .55)], [.030, .052, .052, .027, .026], dk, n=14)
        o = box('flap', (0, 0, 0), (.030, .004, .036), dk, bevel=.003); o.matrix_world = Matrix.Translation((.19, 2.045, .53)) @ rx(.75)
        turn([(0, .055), (.02, .060), (.05, .060), (.055, .02)], (-.135, .80, .42), dk, n=14, M=ry(PI)); tube('filt', [(-.20, .62, .16), (-.20, .63, .16), (-.20, .80, .16), (-.20, .81, .16)], [.03, .052, .052, .03], red, n=14); tube('pulley', [(0, .80, .84), (0, .80, .90)], [.085, .085], ir, n=20)
        for i in range(4): a = i * PI / 2 + .3; o = box('fan', (0, 0, 0), (.032, .10, .003), dk, bevel=.002); o.matrix_world = Matrix.Translation((math.sin(a) * -.12, .80 + math.cos(a) * .12, .92)) @ rz(a) @ ry(.5)
        # hood and radiator: a rounded lid over the engine, a tall shell in front with a grille
        hood = [(-.12, .275), (-.10, .285), (.30, .285), (.80, .27), (1.00, .26)]
        bm = bmesh.new(); R = []; m = 15
        for z, hw in hood:
            r = []
            for q in (0, 1):
                for i in range(m): a = PI * (i / (m - 1)); c, s_ = math.cos(a), math.sin(a); k = 1 - q * .035; r.append(bm.verts.new((math.copysign(abs(c) ** .62, c) * hw * k if m // 2 != i else 0, 1.02 + (abs(s_) ** .72) * (.345 - (z + .1) * .035) * k, z)))
            R.append(r[:m] + r[m:][::-1])
        L = 2 * m
        for a, b in zip(R, R[1:]):
            for i in range(L): bm.faces.new((a[i], a[(i + 1) % L], b[(i + 1) % L], b[i]))
        for r in (R[0], R[-1]):
            for i in range(m - 1): bm.faces.new((r[i], r[i + 1], r[L - 2 - i], r[L - 1 - i]))
        obj('hood', bm, red, smooth=45)
        sh = loft('shell', [(.97, .94, .265, .385, 4), (1.00, .945, .285, .405, 4), (1.10, .94, .290, .400, 3.6), (1.17, .925, .265, .365, 3.2), (1.19, .92, .235, .330, 3.0)], red, n=32, smooth=50); cut(sh, [box('g', (0, .92, 1.16), (.185, .285, .09), dk, bevel=.03)]); shade(sh, 45)
        box('core', (0, .92, 1.085), (.19, .29, .012), dk)
        for i in range(9): x = -.16 + i * .04; tube('bar', [(x, .645, 1.165), (x * .98, .92, 1.178), (x * .96, 1.195, 1.165)], [.0065] * 3, cream if i % 2 else dk, n=6)
        box('mid', (0, .92, 1.186), (.016, .30, .010), red, bevel=.006); tube('cap', [(0, 1.335, 1.06), (0, 1.365, 1.06), (0, 1.368, 1.06), (0, 1.39, 1.06)], [.030, .030, .042, .036], ir, n=12)
        tube('tankcap', [(0, 1.355, .18), (0, 1.375, .18), (0, 1.378, .18), (0, 1.40, .18)], [.028, .028, .040, .034], ir, n=12)
        # dash, steering, levers, seat
        box('dash', (0, 1.08, -.155), (.235, .20, .030), red, bevel=.02)
        for x, r in ((-.10, .045), (.02, .035), (.12, .035)): o = tube('dial', [(0, 0, 0), (0, 0, -.012), (0, 0, -.014)], [r, r, r * .85], cream, n=16); o.matrix_world = Matrix.Translation((x, 1.17, -.183)); o = tube('dg', [(0, 0, 0), (0, 0, -.002)], [r * .8, r * .8], gl, n=14); o.matrix_world = Matrix.Translation((x, 1.17, -.197))
        tube('col', [(0, 1.12, -.12), (0, 1.36, -.42)], [.018, .016], dk, n=10); W = Matrix.Translation((0, 1.375, -.437)) @ rx(-math.atan2(.24, .30) - 0); sw = [ring((0, 0, 0), .205, .013, dk)]
        for i in range(3): a = i * 2 * PI / 3 + .5; sw.append(tube('sp', [(0, 0, -.012), (math.cos(a) * .2, math.sin(a) * .2, 0)], [.010, .007], dk, n=6))
        sw.append(tube('hub', [(0, 0, -.02), (0, 0, .012)], [.034, .028], dk, n=12)); place(sw, W)
        for x, dz, h in ((.10, -.10, .42), (-.09, -.02, .30)): tube('lev', smoothpath([(x, .95, -.34), (x * 1.2, 1.12, -.36), (x * 1.5, .95 + h, -.36 + dz)], 4), [.010] * 9, dk, n=7); b = tube('knob', [(x * 1.5, .945 + h, -.36 + dz), (x * 1.5, .965 + h, -.36 + dz), (x * 1.5, .985 + h, -.36 + dz)], [.012, .023, .010], dk, n=10)
        for s in (-1, 1): box('step', (s * .31, .60, -.32), (.12, .010, .17), dk, bevel=.005); tube('ped', [(s * .24, .66, -.05), (s * .28, .76, -.20)], [.011, .011], dk, n=6); o = box('pp', (s * .285, .775, -.215), (.040, .006, .030), dk, bevel=.004)
        sheet('spring', [(.98, -.66), (.99, -.80), (1.03, -.92), (1.08, -.98)], .014, dk, .07)
        bm = bmesh.new(); n = 9; V = [[None] * n for _ in range(n)]     # the pan seat: a dished shield with a raised back
        for i in range(n):
            for j in range(n):
                u, v = i / (n - 1) * 2 - 1, j / (n - 1) * 2 - 1; x = u * math.sqrt(1 - v * v / 2) * .225; z = v * math.sqrt(1 - u * u / 2) * .20; q = min(1, math.hypot(x / .2, z / .18)); V[i][j] = bm.verts.new((x, 1.095 + .055 * q * q + max(0, -z / .2) ** 3 * .16, -.93 + z))
        for i in range(n - 1):
            for j in range(n - 1): bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]))
        me = bpy.data.meshes.new('seat'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('seat', me); C.scene.collection.objects.link(o); me.materials.append(red); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .012; apply(o); shade(o, 50)
        # mudguards over the back wheels, lamps, drawbar, axle in front
        for s in (-1, 1):
            P = [(.74 + math.sin(a) * .84, -.80 + math.cos(a) * .84) for a in [math.radians(v) for v in range(28, 173, 9)]]; sheet('guard', P, .010, red, .30, x=s * .60, smooth=40)
            bm = bmesh.new(); f = [bm.verts.new((s * .455, y, z)) for y, z in P] + [bm.verts.new((s * .455, .95, -1.33)), bm.verts.new((s * .455, .95, -.30))]; bm.faces.new(f); e = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:]); bmesh.ops.translate(bm, vec=(s * .010, 0, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]); obj('gside', bm, red)
            tube('lb', [(s * .20, 1.10, .92), (s * .37, 1.13, .92)], [.012, .012], dk, n=6); lathe('lamp', [(.80, .015), (.82, .055), (.88, .082), (.945, .088), (.955, .088), (.958, .080)], 1.15, red, n=20, x=s * .40); lathe('lg', [(.945, .079), (.960, .070), (.968, .040)], 1.15, gl, n=18, x=s * .40)
        box('draw', (0, .50, -1.12), (.045, .014, .24), dk, bevel=.004); box('hitch', (0, .56, -1.06), (.16, .05, .03), ir, bevel=.01)
        tube('fa', [(-.52, .45, 1.02), (0, .53, 1.02), (.52, .45, 1.02)], [.036, .055, .036], ir, n=10)
        box('bolster', (0, .56, 1.0), (.17, .07, .10), ir, bevel=.015); tube('kp', [(-.52, .58, 1.02), (-.52, .32, 1.02)], [.030, .030], ir, n=10); tube('kp', [(.52, .58, 1.02), (.52, .32, 1.02)], [.030, .030], ir, n=10); tube('stub', [(.52, .36, 1.02), (.64, .36, 1.02)], [.024, .020], ir, n=8); tube('stub', [(-.52, .36, 1.02), (-.68, .36, 1.02), (-.70, .36, 1.02)], [.026, .020, .012], ir, n=8)
        tube('tie', [(-.50, .40, .88), (.50, .40, .88)], [.011, .011], dk, n=6)
    B = news(body); piv = Matrix.Translation((.64, .34, 1.02)); place(B, piv @ rz(.17) @ Matrix.Translation((-.64, -.34, -1.02)) @ Matrix.Translation((0, -.01, 0)) if False else Matrix.Translation((0, .74, -.80)) @ rx(.082) @ rz(.055) @ Matrix.Translation((0, -.74, .80)))
    wheel((.80, .715, -.80), .715, .34, .40, 1, tyre, cream, ir, lugs=16, M=rz(.055)); wheel((-.80, .675, -.80), .715, .34, .40, -1, tyre, cream, ir, lugs=16, M=rz(.055))
    wheel((.70, .355, 1.00), .36, .17, .215, 1, tyre, cream, ir, M=ry(-.42)); wheel((-1.22, .10, 1.30), .36, .17, .215, 1, tyre, cream, ir, M=rz(PI / 2 - .06) @ rx(.7))
    box('block', (-.30, .10, .92), (.16, .10, .15), m_wood('chock', (.05, .035, .022), (.17, .125, .08), grain=.12, rough=.8), bevel=.01, rot=ry(.3))
def pickup():
    blue = m_paint('blue', (.060, .135, .130), rust=.545, fade=.55); ir = m_iron('iron'); dk = m_iron('dark', (.030, .029, .028), rust=.6, metal=.4); chrome = m_iron('chrome', (.33, .32, .30), rust=.55, metal=1.); cream = m_paint('cream', (.38, .33, .22), rust=.56); tyre = m_rubber(); gl = m_glass(); st = m_seat(); wd = m_wood('bed', (.06, .045, .032), (.20, .155, .105), grain=.10, rough=.85)
    # frame and floor
    for s in (-1, 1): box('rail', (s * .36, .46, -.05), (.035, .06, 2.15), dk, bevel=.008)
    # hood and nose: sections along z
    loft('hood', [(.52, 1.04, .60, .24, 3.2), (.60, 1.04, .58, .245, 3.0), (1.05, 1.03, .50, .225, 2.8), (1.55, 1.00, .42, .20, 2.6), (1.80, .97, .37, .175, 2.4), (1.90, .945, .31, .14, 2.3), (1.94, .93, .22, .09, 2.2)], blue, n=36, smooth=50)
    sh = loft('nose', [(1.05, .84, .50, .30, 3.6), (1.55, .82, .455, .30, 3.4), (1.86, .80, .42, .285, 3.2), (1.95, .79, .385, .26, 3.), (1.98, .785, .34, .22, 2.8)], blue, n=32, smooth=50); cut(sh, [box('g', (0, .78, 1.95), (.30, .185, .10), dk, bevel=.04)]); shade(sh, 45)
    box('core', (0, .78, 1.87), (.31, .20, .012), dk)
    for i in range(5): y = .635 + i * .075; tube('gb', [(-.30, y, 1.915), (0, y, 1.985), (.30, y, 1.915)], [.013, .016, .013], cream, n=8, flat=(1.5, .8))
    # the cab: rounded, with real window holes and glass that is mostly there
    cab = loft('cab', [(-.60, 1.05, .70, .50, 5), (-.56, 1.09, .755, .56, 5), (-.40, 1.12, .775, .60, 4.6), (.05, 1.12, .785, .60, 4.6), (.32, 1.07, .785, .55, 5), (.55, .96, .775, .42, 5), (.62, .93, .75, .38, 5)], blue, n=48, smooth=50)
    inn = loft('in', [(-.56, 1.06, .66, .47, 5), (-.38, 1.10, .735, .555, 4.6), (.05, 1.10, .745, .555, 4.6), (.32, 1.05, .745, .50, 5), (.53, .95, .735, .38, 5)], dk, n=48)
    W = [box('sw', (0, 1.42, -.06), (1.2, .165, .30), dk, bevel=.05), box('rw', (0, 1.44, -.60), (.42, .125, .2), dk, bevel=.05), box('fw', (0, 1.455, .56), (.60, .150, .32), dk, bevel=.05)]; cut(cab, [inn, *W]); shade(cab, 45)
    for s in (-1, 1):
        pass
    sheet('wind', [(1.28, .475), (1.62, .235)], .010, gl, 1.24); sheet('rear', [(1.30, -.572), (1.58, -.545)], .008, gl, .88); box('post', (0, 1.45, .362), (.014, .20, .014), blue, rot=rx(-.62), bevel=.005)
    o = sheet('sideg', [(1.24, -.02), (1.38, -.02)], .60, gl, .008, x=-.768)
    # doors: a seam, a handle, hinges
    for s in (-1, 1):
        P = [(s * .790, 1.22, -.42), (s * .795, .62, -.42), (s * .795, .585, -.38), (s * .795, .585, .36), (s * .792, .62, .40), (s * .782, 1.20, .40)]; tube('seam', P, [.006] * 6, dk, n=5); tube('hdl', [(s * .795, 1.13, -.34), (s * .835, 1.13, -.33), (s * .835, 1.12, -.21)], [.011, .012, .009], chrome, n=8)
        for y in (.72, 1.10): tube('hng', [(s * .800, y - .045, .425), (s * .800, y + .045, .425)], [.014, .014], blue, n=8)
        # running board, wings front and back
        box('run', (s * .86, .50, -.02), (.135, .016, .62), dk, bevel=.01)
        P = [(.50, 2.02), (.70, 2.03), (.86, 1.95), (.965, 1.78), (1.0, 1.55), (.985, 1.30), (.90, 1.02), (.74, .80), (.58, .66), (.51, .58)]
        bm = bmesh.new(); V = []
        for i, (y, z) in enumerate(P):
            r = []
            for x, dy in ((.40, .02), (.55, .025), (.70, .02), (.82, -.01), (.90, -.055), (.935, -.12), (.94, -.17)): k = .30 if i in (0, 9) else 1; cy, cz = .50, 1.40; d = Vector((y - cy, z - cz)); L_ = max(.01, d.length); q = (L_ + dy) / L_; r.append(bm.verts.new((s * x, cy + d[0] * q, cz + d[1] * q)))
            V.append(r)
        for a, b in zip(V, V[1:]):
            for i in range(6): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('wing'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('wing', me); C.scene.collection.objects.link(o); me.materials.append(blue); q = o.modifiers.new('sub', 'SUBSURF'); q.levels = 1; q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .014; q.offset = 0; apply(o); shade(o, 50)
        P = [(.47 + math.sin(a) * .47, -1.42 + math.cos(a) * .50) for a in [math.radians(v) for v in range(-4, 188, 16)]]; bm = bmesh.new(); V = []
        for y, z in P: d = Vector((y - .47, z + 1.42)); V.append([bm.verts.new((s * x, .47 + d[0] * k, -1.42 + d[1] * k)) for x, k in ((.70, 1.0), (.80, 1.0), (.90, .975), (.945, .91), (.955, .84))])
        for a, b in zip(V, V[1:]):
            for i in range(4): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('wing'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('wing', me); C.scene.collection.objects.link(o); me.materials.append(blue); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .012; q.offset = 0; apply(o); shade(o, 50)
        # lamps on the wings
        lathe('lamp', [(1.70, .02), (1.74, .07), (1.84, .112), (1.95, .122), (1.965, .122), (1.97, .110)], .93, blue, n=24, x=s * .62); lathe('lr', [(1.955, .124), (1.975, .122), (1.98, .108)], .93, chrome, n=24, x=s * .62, cap=False)
        if s > 0: lathe('lg', [(1.955, .108), (1.985, .092), (2.0, .050)], .93, gl, n=20, x=s * .62)
    # the bed: sheet sides with a rolled top, a plank floor, a gate hanging open
    for s in (-1, 1): box('side', (s * .70, .90, -1.42), (.012, .22, .80), blue, bevel=.005); tube('roll', [(s * .715, 1.125, -2.23), (s * .715, 1.125, -.61)], [.026, .026], blue, n=10); [box('stk', (s * .72, .89, z), (.014, .20, .022), blue, bevel=.005) for z in (-.68, -1.42, -2.17)]
    box('bfront', (0, .90, -.625), (.70, .22, .012), blue, bevel=.005); tube('roll', [(-.72, 1.125, -.625), (.72, 1.125, -.625)], [.024, .024], blue, n=10)
    for i in range(8):
        if i == 5: continue
        box('pl', (-.60 + i * .172, .695, -1.42), (.080, .014, .80), wd, bevel=.004, rot=ry(.004 * (i % 3 - 1)))
    for z in (-.75, -1.2, -1.7, -2.15): box('sill', (0, .635, z), (.68, .035, .035), dk, bevel=.006)
    G_ = news(lambda: (box('gate', (0, .19, 0), (.665, .19, .012), blue, bevel=.005), tube('roll', [(-.66, .39, 0), (.66, .39, 0)], [.022, .022], blue, n=10), [box('gs', (x, .19, -.014), (.02, .17, .010), blue, bevel=.004) for x in (-.45, 0, .45)])); place(G_, Matrix.Translation((0, .69, -2.24)) @ rx(-1.95))
    # bumpers
    tube('bump', smoothpath([(-.86, .52, 1.98), (-.55, .52, 2.10), (0, .52, 2.13), (.55, .50, 2.10), (.86, .46, 1.98)], 3), [.055] * 13, chrome, n=10, flat=(.32, 1.)); [tube('bi', [(x, .50, 1.75), (x, .52, 2.10)], [.02, .02], dk, n=6) for x in (-.36, .36)]
    # inside: seat, dash, wheel, gear stick
    box('sb', (0, .86, -.22), (.66, .085, .24), st, bevel=.04); box('sk', (0, 1.13, -.45), (.66, .23, .065), st, bevel=.04, rot=rx(-.14)); box('dash', (0, 1.17, .43), (.70, .085, .06), blue, bevel=.03); box('fl', (0, .60, .05), (.72, .012, .52), dk)
    Wm = Matrix.Translation((.33, 1.20, .16)) @ rx(-.95); place([ring((0, 0, 0), .20, .012, dk), *[tube('sp', [(0, 0, .02), (math.cos(a) * .2, math.sin(a) * .2, 0)], [.011, .007], dk, n=6) for a in (.4, 2.74, 4.71)], tube('col', [(0, 0, 0), (0, 0, .42)], [.02, .02], dk, n=8)], Wm); tube('gs', smoothpath([(0, .61, .28), (0, .85, .20), (.03, 1.02, .08)], 4), [.010] * 9, dk, n=7); tube('gk', [(.03, 1.01, .085), (.03, 1.03, .08), (.03, 1.055, .07)], [.010, .022, .009], dk, n=10)
    # axles and wheels; one at the back is flat to the rim, one in front is gone and the hub sits on a stump
    tube('ra', [(-.72, .36, -1.42), (.72, .36, -1.42)], [.045, .045], ir, n=10); tube('fa', [(-.72, .36, 1.40), (.72, .36, 1.40)], [.035, .035], ir, n=10); box('diff', (0, .36, -1.42), (.12, .12, .12), ir, bevel=.05)
    wheel((.76, .365, 1.40), .365, .18, .215, 1, tyre, cream, ir, M=ry(.30)); wheel((.80, .365, -1.42), .365, .18, .215, 1, tyre, cream, ir); wheel((-.80, .365, -1.42), .365, .18, .215, -1, tyre, cream, ir)
    turn([(0, .10), (.05, .10), (.06, .05), (.10, .045), (.11, .02)], (-.70, .36, 1.40), ir, n=16, M=ry(PI)); turn([(0, .15), (.02, .15)], (-.70, .36, 1.40), dk, n=24, M=ry(PI))
    o = tube('stump', [(-.60, 0, 1.40), (-.60, .02, 1.40), (-.60, .31, 1.40), (-.60, .325, 1.40)], [.17, .165, .150, .145], m_wood('stump', (.035, .026, .018), (.14, .10, .065), axis=1, grain=.10, rough=.9), n=14)
THINGS = {'tractor': (tractor, 0, 0, 0, 2, 2), 'pickup': (pickup, 1, 0, 0, 2, 2)}
exec(open(os.path.join(HERE, 'bake_gear.py')).read().replace("'gear.bin'", "'farm.bin'"))
