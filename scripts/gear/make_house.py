# The farmhouse's furniture: ten Poly Haven models (CC0), thinned out and packed into two 1024 pictures.
# Same frame as the game's props: metres, x side, y up, z forward, the floor at y = 0. Run: blender-python -I make_house.py <models dir> <out dir>
import bpy, sys, os, json, struct, math, numpy as np
from mathutils import Matrix
SRC, OUT = sys.argv[-2:]; os.makedirs(OUT, exist_ok=True); T = 1024; PI = math.pi
def X(yaw=0, s=1, y=0): return Matrix.Translation((0, y, 0)) @ Matrix.Rotation(yaw, 4, 'Y') @ Matrix.Scale(s, 4) @ Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
# name: model, triangles, where it goes, picture, x, y, size (of the picture), colour times
THINGS = {
    'bed': ('old_bed_frame', 3000, X(), 0, 0, 0, .5, (1, 1, 1)), 'table': ('painted_wooden_table', 600, X(PI / 2, .84), 0, .5, 0, .5, (.9, .9, .9)),
    'cupboard': ('painted_wooden_cabinet', 1500, X(), 0, 0, .5, .5, (.95, .92, .86)), 'daybed': ('vintage_day_bed', 1700, X(PI / 2), 0, .5, .5, .5, (.85, .80, .70)),
    'shelf': ('wooden_bookshelf_worn', 1500, X(), 1, 0, 0, .5, (1, 1, 1)), 'rocker': ('Rockingchair_01', 2400, X(), 1, .5, 0, .5, (1.1, 1.1, 1.1)),
    'stove': ('barrel_stove', 2200, X(), 1, 0, .5, .5, (2.6, 2.0, 1.7)), 'chair': ('painted_wooden_chair_01', 724, X(), 1, .5, .5, .25, (.80, .76, .66)),
    'bucket': ('wooden_bucket_01', 800, X(), 1, .75, .5, .25, (1, 1, 1)), 'crate': ('wooden_crate_01', 800, X(), 1, .5, .75, .25, (1, 1, 1)),
}
PAGES = {'col': np.zeros((2, T, T, 3), np.float32), 'rma': np.zeros((2, T, T, 3), np.float32), 'nor': np.zeros((2, T, T, 3), np.float32)}
PAGES['nor'][...] = (.5, .5, 1); PAGES['rma'][...] = (.6, 0, 1); H = []; BIN = []
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
for name, (src, tris, M, page, tx, ty, sz, tint) in THINGS.items():
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, src, src + '.gltf')); O = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in O: o.data = o.data.copy(); o.data.transform(M @ o.matrix_world); o.parent = None; o.matrix_world = Matrix()
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in O]; bpy.context.view_layer.objects.active = O[0]
    if len(O) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; me = o.data; me.calc_loop_triangles(); n = len(me.loop_triangles)
    # thin wires of the bed's spring are drawn in the game under a mattress: leave the finest bits out
    if n > tris: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = tris / n; bpy.ops.object.modifier_apply(modifier='d')
    me = o.data; co = np.array([v.co for v in me.vertices]); me.transform(Matrix.Translation((-(co[:, 0].min() + co[:, 0].max()) / 2, -co[:, 1].min(), -(co[:, 2].min() + co[:, 2].max()) / 2)))
    P_ = int(sz * T); d_ = os.path.join(SRC, src, 'textures')
    for k, f in (('col', 'diff'), ('rma', 'arm'), ('nor', 'nor_gl')):
        i = bpy.data.images.load(os.path.join(d_, f'{src}_{f}_1k.jpg')); i.colorspace_settings.name = 'Non-Color'; i.scale(P_, P_); a = np.empty(P_ * P_ * 4, np.float32); i.pixels.foreach_get(a); a = a.reshape(P_, P_, 4)[..., :3]
        if k == 'col': a = np.clip(lin(a) * tint, 0, 1)
        if k == 'rma': a = a[..., [1, 2, 0]]
        y, x = int(ty * T), int(tx * T); PAGES[k][page, y:y + P_, x:x + P_] = a
    me.calc_loop_triangles(); uv = me.uv_layers.active.data; cn = me.corner_normals; V = {}; P = []; I = []
    for t in me.loop_triangles:
        for li in t.loops:
            vi = me.loops[li].vertex_index; v = me.vertices[vi].co; n_ = cn[li].vector; q = uv[li].uv; u = (tx + (.002 + (q[0] % 1.000001) * .996) * sz, ty + (.002 + (q[1] % 1.000001) * .996) * sz)
            k = (vi, round(n_[0], 1), round(n_[1], 1), round(n_[2], 1), round(u[0], 4), round(u[1], 4))
            if k not in V: V[k] = len(P); P.append((*v, *n_, *u))
            I.append(V[k])
    P = np.array(P, np.float32); lo, hi = P[:, :3].min(0), P[:, :3].max(0); print('THING', name, 'verts', len(P), 'tris', len(I) // 3, 'from', lo.round(3), 'to', hi.round(3), flush=True)
    pq = np.round((P[:, :3] - lo) / (hi - lo) * 65535).astype(np.uint16); nq = np.round(np.clip(P[:, 3:6], -1, 1) * 127).astype(np.int8); uq = np.round(np.clip(P[:, 6:8], 0, 1) * 65535).astype(np.uint16)
    H.append({'k': name, 'page': page, 'nv': len(P), 'ni': len(I), 'lo': [round(float(x), 5) for x in lo], 'hi': [round(float(x), 5) for x in hi]}); BIN += [pq.tobytes(), uq.tobytes(), np.array(I, np.uint16).tobytes(), nq.tobytes(), b'\0' * (-(len(P) * 13 + len(I) * 2) % 4)]
np.savez(os.path.join(OUT, 'pages.npz'), **PAGES)
h = json.dumps({'v': 1, 'things': H}, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
open(os.path.join(OUT, 'house.bin'), 'wb').write(b'GEAR' + struct.pack('<I', len(h)) + h + b''.join(BIN)); print('bin', os.path.getsize(os.path.join(OUT, 'house.bin')))
