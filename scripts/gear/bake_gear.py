def img(n, col=False):
    i = bpy.data.images.new(n, T, T, float_buffer=True); i.colorspace_settings.name = 'Non-Color'; return i
def arr(i): a = np.empty(T * T * 4, np.float32); i.pixels.foreach_get(a); return a.reshape(T, T, 4)[..., :3].copy()
PAGES = {k: np.zeros((2, T, T, 3), np.float32) for k in ('col', 'rma', 'nor')}
for p in ('nor',): PAGES[p][...] = (.5, .5, 1)
PAGES['rma'][...] = (.6, 0, 1); H = []; BIN = []
def srgb2lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
for name, (fn, page, tx, ty, tw, th) in THINGS.items():
    if ONLY and name not in ONLY: continue
    reset(); ALL.clear(); half = T // 2
    if fn == 'ph':
        R = Matrix.Rotation(PI, 4, 'Z')
        if name == 'axe': src = 'wooden_axe_02'; tris = 1500; M = Matrix.Translation((0, 0, .03)) @ Matrix.Diagonal((1.05, 1.05, 1.18, 1)) @ R; cy = .006
        else: src = 'crowbar_01'; tris = 900; M = Matrix.Translation((0, 0, .10)) @ Matrix.Diagonal((1.05, 1.05, 1.3, 1)) @ R; cy = 0
        ph(src, tris, M)(); O = [o for o in bpy.data.objects if o.type == 'MESH']; o = O[0]; me = o.data
        co = np.array([v.co for v in me.vertices]); mid = co[np.abs(co[:, 2] - (0 if name == 'axe' else .08)) < .16]; c0 = (mid.min(0) + mid.max(0)) / 2; print(name, 'shaft mid', c0.round(4), 'size', (mid.max(0) - mid.min(0)).round(4))
        me.transform(Matrix.Translation((-c0[0], cy - c0[1], 0)))
        for k, f in (('col', 'diff'), ('rma', 'arm'), ('nor', 'nor_gl')):
            i = bpy.data.images.load(os.path.join(SRC, src, 'textures', f'{src}_{f}_1k.jpg')); i.colorspace_settings.name = 'Non-Color'; i.scale(half, half); a = np.empty(half * half * 4, np.float32); i.pixels.foreach_get(a); a = a.reshape(half, half, 4)[..., :3]
            if k == 'col': a = srgb2lin(a) * ((.62, .56, .54) if name == 'axe' else 1)
            if k == 'rma': a = a[..., [1, 2, 0]]
            PAGES[k][page, ty * half:ty * half + half, tx * half:tx * half + half] = a
        uvl = me.uv_layers.active.data
        for l in uvl: l.uv = ((l.uv[0] % 1.000001 + tx) / 2, (l.uv[1] % 1.000001 + ty) / 2)
    else:
        fn(); O = [o for o in bpy.data.objects if o.type == 'MESH']
        bpy.ops.object.select_all(action='DESELECT')
        for o in O: o.select_set(True)
        C.view_layer.objects.active = O[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join(); o = C.view_layer.objects.active; me = o.data
        tr = o.modifiers.new('t', 'TRIANGULATE'); tr.keep_custom_normals = True; apply(o); o.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.0, area_weight=.2, scale_to_bounds=False)
        bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin=.006 if tw < 2 else .004, shape_method='CONCAVE' if tw < 2 else 'CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
        uvl = me.uv_layers.active.data; sx, sy = tw / 2, th / 2
        u = np.array([l.uv for l in uvl]); u -= u.min(0); u /= max(u.max(0)); print(name, 'uv used', u.max(0).round(2))
        for l, q in zip(uvl, u): l.uv = (tx / 2 + (.004 + q[0] * .992) * sx, ty / 2 + (.004 + q[1] * .992) * sy)
        C.scene.cycles.samples = 10; C.scene.render.bake.margin = 5; C.scene.render.bake.use_selected_to_active = False
        for k in ('col', 'rma', 'nor'):
            i = img(k); 
            for s in ALL: t = s.n('ShaderNodeTexImage'); t.image = i; s.t.nodes.active = t; s.show(k)
            bpy.ops.object.bake(type='NORMAL' if k == 'nor' else 'EMIT', margin=5); a = arr(i); y0, x0 = ty * half, tx * half; s_ = np.s_[page, y0:y0 + th * half, x0:x0 + tw * half]; b = a[y0:y0 + th * half, x0:x0 + tw * half]
            m = b.sum(-1, keepdims=True) > 0; PAGES[k][s_] = np.where(m, b, PAGES[k][s_])
    me = o.data; me.calc_loop_triangles(); uv = me.uv_layers.active.data; cn = me.corner_normals; V = {}; P = []; I = []
    for t in me.loop_triangles:
        for li in t.loops:
            v = me.vertices[me.loops[li].vertex_index].co; n = cn[li].vector; q = uv[li].uv; k = (me.loops[li].vertex_index, round(n[0], 2), round(n[1], 2), round(n[2], 2), round(q[0], 4), round(q[1], 4))
            if k not in V: V[k] = len(P); P.append((*v, *n, *q))
            I.append(V[k])
    P = np.array(P, np.float32); lo, hi = P[:, :3].min(0), P[:, :3].max(0); print('THING', name, 'verts', len(P), 'tris', len(I) // 3, 'from', lo.round(3), 'to', hi.round(3), flush=True)
    pq = np.round((P[:, :3] - lo) / (hi - lo) * 65535).astype(np.uint16); nq = np.round(np.clip(P[:, 3:6], -1, 1) * 127).astype(np.int8); uq = np.round(np.clip(P[:, 6:8], 0, 1) * 65535).astype(np.uint16)
    H.append({'k': name, 'page': page, 'nv': len(P), 'ni': len(I), 'lo': [round(float(x), 5) for x in lo], 'hi': [round(float(x), 5) for x in hi]}); BIN += [pq.tobytes(), uq.tobytes(), np.array(I, np.uint16).tobytes(), nq.tobytes(), b'\0' * (-(len(P) * 13 + len(I) * 2) % 4)]
np.savez(os.path.join(OUT, 'pages.npz'), **PAGES)
h = json.dumps({'v': 1, 'things': H}, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
open(os.path.join(OUT, 'gear.bin'), 'wb').write(b'GEAR' + struct.pack('<I', len(h)) + h + b''.join(BIN)); print('bin', os.path.getsize(os.path.join(OUT, 'gear.bin')))
