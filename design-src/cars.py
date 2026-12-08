# Builds the town's hatchback, pickup and convertible in Blender and writes them in the same form as the sedan
# (assets/models/sedan.json): parts keyed by material, int16 millimetres, int8 normals, base64, non-indexed triangles,
# front at -z. Shapes are generic and my own: no make, no badge, plain grilles. Run inside Blender from a spare scene:
#   g = {}; exec(open('cars.py').read(), g); g['build_all'](OUT, SEDAN_JSON)     # OUT = assets/models/ ; wheels are reused from the sedan
# Each body is a loft like the sedan's: cross-sections of 16 points (bottom centre, sill, lower side, belt, shoulder,
# window base, window top, roof edge, roof centre, mirrored), smoothed by subdivision, with the wheel arches cut out.
import bpy, bmesh, math, json, base64, struct

MATS = ['paint', 'glass', 'trim', 'chrome', 'headlight', 'taillight', 'seat', 'plate', 'rimdark', 'tire']

def mat(n):
    return bpy.data.materials.get('cm_' + n) or bpy.data.materials.new('cm_' + n)

def section(r):
    """r = [y, half width, sill height, belt height, roof height or None, half width at the window base]"""
    y, w, zs, b, roof, cw = r
    p = [(0, zs - 0.005), (0.86 * w, zs), (w, zs + 0.17), (w, b - 0.13), (0.965 * w, b)]
    if roof is None or roof < b + 0.06:
        t = 0 if roof is None else max(0, roof - b)
        p += [(0.955 * w, b + 0.004 + t * 0.2), (0.9 * w, b + 0.016 + t * 0.6), (0.72 * w, b + 0.02 + t * 0.9), (0, b + 0.032 + t)]
    else:
        h = roof - b
        p += [(cw, b + min(0.115, h * 0.22)), (cw - 0.042, roof - min(0.115, h * 0.22)), ((cw - 0.042) * 0.8, roof - 0.012), (0, roof)]
    return [(x, y, z) for x, z in p] + [(-x, y, z) for x, z in p[-2:0:-1]]

def body(name, rings, glass, arches, ra, wy, cut=None, sub=1):
    """glass: {(ring i): [segment j, ...]} quads between ring i and i+1, segment j..j+1, that are glazed."""
    bm = bmesh.new(); V = [[bm.verts.new(c) for c in section(r)] for r in rings]
    n = len(rings); cl = bm.edges.layers.float.new('crease_edge')
    for i in range(n - 1):
        for j in range(16):
            f = bm.faces.new([V[i][j], V[i][(j + 1) % 16], V[i + 1][(j + 1) % 16], V[i + 1][j]])
            f.material_index = 1 if j in glass.get(i, ()) else 0; f.smooth = True
    for k in (0, n - 1): bm.faces.new(V[k]).smooth = True
    bm.edges.ensure_lookup_table()
    for e in bm.edges:
        a, b = e.verts; ia = [(i, j) for i in range(n) for j in range(16) if V[i][j] in (a, b)]
        (i0, j0), (i1, j1) = ia
        if i0 == i1 and i0 in (0, n - 1): e[cl] = 0.55
        elif j0 == j1 and j0 in (1, 15): e[cl] = 0.5
        elif j0 == j1 and j0 in (3, 13): e[cl] = 0.35
        elif j0 == j1 and j0 in (4, 12): e[cl] = 0.7
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(mat('paint')); me.materials.append(mat('glass'))
    m = o.modifiers.new('sub', 'SUBSURF'); m.levels = sub; m.render_levels = sub
    for k, za in enumerate(arches):     # wheel arches: a cylinder across the car at each axle
        bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=ra, depth=3, location=(0, za, wy), rotation=(0, math.pi / 2, 0))
        c = bpy.context.active_object; c.name = name + '_arch%d' % k; c.display_type = 'WIRE'; c.hide_render = True
        c.data.materials.append(mat('trim'))
        bo = o.modifiers.new('arch%d' % k, 'BOOLEAN'); bo.operation = 'DIFFERENCE'; bo.object = c; bo.solver = 'EXACT'
        try: bo.material_mode = 'TRANSFER'
        except Exception: pass
    for k, (loc, size, key) in enumerate(cut or []):   # an open bed or an open cabin: a box cut down into the body
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc); c = bpy.context.active_object; c.scale = size; c.name = name + '_cut%d' % k
        c.display_type = 'WIRE'; c.hide_render = True; c.data.materials.append(mat(key))
        bv = c.modifiers.new('bev', 'BEVEL'); bv.width = 0.05; bv.segments = 3
        bo = o.modifiers.new('cut%d' % k, 'BOOLEAN'); bo.operation = 'DIFFERENCE'; bo.object = c; bo.solver = 'EXACT'
        try: bo.material_mode = 'TRANSFER'
        except Exception: pass
    return o

def part(name, key, size, loc, rot=(0, 0, 0), bevel=0.02, seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.active_object; o.name = name; o.scale = size
    o.data.materials.append(mat(key))
    if bevel:
        b = o.modifiers.new('bev', 'BEVEL'); b.width = bevel; b.segments = seg
    bpy.ops.object.shade_smooth()
    try: o.data.use_auto_smooth = True
    except Exception: pass
    return o

def rod(name, key, r, a, b, v=10):
    """a round bar between two points"""
    ax, ay, az = a; bx, by, bz = b; d = (bx - ax, by - ay, bz - az); L = math.sqrt(sum(c * c for c in d))
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=L, location=((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2))
    o = bpy.context.active_object; o.name = name; o.data.materials.append(mat(key))
    o.rotation_mode = 'QUATERNION'
    from mathutils import Vector
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(Vector(d).normalized()); bpy.ops.object.shade_smooth(); return o

def fittings(nm, S):
    """lamps, grille, bumpers, plate, mirrors, door seams and handles, placed from the car's own sizes"""
    out = []; yf, yr = S['yf'], S['yr']; wf, wr = S['wf'], S['wr']; hf, hr = S['hf'], S['hr']
    for q in (-1, 1):
        out.append(part(nm + '_hl', 'headlight', (wf * 0.36, 0.07, S.get('lh', 0.13)), (q * wf * 0.62, yf + 0.012, hf), bevel=0.03, seg=3))
        out.append(part(nm + '_hlr', 'chrome', (wf * 0.4, 0.05, S.get('lh', 0.13) + 0.035), (q * wf * 0.62, yf + 0.03, hf), bevel=0.03, seg=3))
        out.append(part(nm + '_tl', 'taillight', (wr * 0.34, 0.07, S.get('th', 0.14)), (q * wr * 0.64, yr - 0.012, hr), bevel=0.03, seg=3))
        out.append(part(nm + '_mir', 'paint', (0.15, 0.09, 0.1), (q * (S['wm'] + 0.1), S['ym'], S['zm']), bevel=0.03))
        out.append(part(nm + '_mirg', 'glass', (0.12, 0.012, 0.075), (q * (S['wm'] + 0.1), S['ym'] + 0.047, S['zm']), bevel=0))
        out.append(part(nm + '_mirs', 'trim', (0.09, 0.04, 0.03), (q * (S['wm'] + 0.02), S['ym'], S['zm'] - 0.04), bevel=0.01))
        for y in S['seams']: out.append(part(nm + '_seam', 'trim', (0.012, 0.012, S['belt'] - S['sill'] - 0.2), (q * (S['wm'] + 0.002), y, (S['belt'] + S['sill']) / 2 + 0.03), bevel=0))
        for y in S['handles']: out.append(part(nm + '_hd', 'chrome', (0.03, 0.15, 0.03), (q * (S['wm'] + 0.012), y, S['belt'] - 0.1), bevel=0.012))
        out.append(part(nm + '_ind', 'taillight', (0.02, 0.09, 0.035), (q * (wf + 0.06), yf + 0.42, hf - 0.02), bevel=0.01))
    out.append(part(nm + '_gr', 'trim', (wf * 0.8, 0.05, S.get('gh', 0.12)), (0, yf + 0.006, hf - S.get('gd', 0)), bevel=0.02))
    for k in range(S.get('bars', 2)): out.append(part(nm + '_grb', 'chrome', (wf * 0.76, 0.03, 0.014), (0, yf - 0.012, hf - S.get('gd', 0) - 0.03 + k * 0.06), bevel=0.005))
    bk = S.get('bumper', 'chrome')
    out.append(part(nm + '_bf', bk, (wf * 2 + 0.16, 0.14, 0.13), (0, yf - 0.03, S['sill'] + 0.2), bevel=0.05, seg=3))
    out.append(part(nm + '_br', bk, (wr * 2 + 0.16, 0.14, 0.13), (0, yr + 0.03, S['sill'] + 0.22), bevel=0.05, seg=3))
    out.append(part(nm + '_val', 'trim', (wf * 1.7, 0.1, 0.12), (0, yf + 0.06, S['sill'] + 0.07), bevel=0.03))
    out.append(part(nm + '_pl', 'plate', (0.4, 0.016, 0.11), (0, yr + 0.105, S['sill'] + 0.22), bevel=0.004))
    out.append(part(nm + '_plf', 'plate', (0.4, 0.016, 0.11), (0, yf - 0.105, S['sill'] + 0.2), bevel=0.004))
    out.append(rod(nm + '_ex', 'chrome', 0.035, (S.get('exx', 0.5), yr - 0.2, S['sill'] + 0.02), (S.get('exx', 0.5), yr + 0.06, S['sill'] + 0.02)))
    return out

# --- hatchback, 4.05 m: short nose, tall cabin, roof carried to a steep tailgate
def hatch():
    R = [[-2.02, 0.70, 0.46, 0.80, None, 0], [-1.93, 0.86, 0.34, 0.90, None, 0], [-1.7, 0.90, 0.29, 0.95, None, 0], [-1.2, 0.91, 0.28, 0.98, 1.0, 0.8],
         [-0.95, 0.915, 0.28, 0.985, 1.2, 0.76], [-0.62, 0.92, 0.28, 0.99, 1.45, 0.68], [-0.3, 0.92, 0.28, 0.99, 1.52, 0.665], [0.1, 0.92, 0.28, 0.99, 1.53, 0.665],
         [0.2, 0.92, 0.28, 0.99, 1.53, 0.665], [0.62, 0.92, 0.28, 0.99, 1.52, 0.67], [1.0, 0.915, 0.28, 0.99, 1.5, 0.675], [1.3, 0.91, 0.28, 0.99, 1.44, 0.69],
         [1.7, 0.9, 0.29, 0.985, 1.2, 0.75], [1.92, 0.88, 0.31, 0.97, 1.0, 0.82], [2.0, 0.84, 0.36, 0.9, None, 0], [2.03, 0.7, 0.46, 0.8, None, 0]]
    side = [4, 5, 10, 11]; top = [6, 7, 8, 9]
    G = {3: top, 4: side + top, 5: side, 6: side, 8: side, 9: side, 11: top, 12: top}     # a broad rear pillar: side glass stops ahead of the tailgate
    o = body('hatch', R, G, [-1.24, 1.24], 0.42, 0.33)
    F = fittings('hatch', dict(yf=-2.03, yr=2.04, wf=0.72, wr=0.74, hf=0.7, hr=0.78, wm=0.92, ym=-0.86, zm=1.06, seams=[-0.72, 0.16, 1.0], handles=[0.0, 0.84],
                             belt=0.99, sill=0.28, bumper='trim', lh=0.14, th=0.2, gh=0.1, gd=0.0, bars=1))
    F.append(part('hatch_wiper', 'trim', (0.5, 0.015, 0.015), (0.1, 1.86, 1.12), bevel=0))
    return [o] + F, dict(wheels=[[0.8, 0.33, -1.24], [-0.8, 0.33, -1.24], [0.8, 0.33, 1.24], [-0.8, 0.33, 1.24]], ws=0.33 / 0.36)

# --- pickup, 5.3 m: tall square cab, long open bed with a tailgate
def pickup():
    R = [[-2.66, 0.78, 0.6, 0.98, None, 0], [-2.56, 0.93, 0.46, 1.1, None, 0], [-2.3, 0.97, 0.42, 1.15, None, 0], [-1.45, 0.98, 0.42, 1.2, 1.22, 0.86],
         [-1.22, 0.98, 0.42, 1.2, 1.5, 0.8], [-0.98, 0.98, 0.42, 1.2, 1.78, 0.74], [-0.7, 0.98, 0.42, 1.2, 1.84, 0.73], [-0.25, 0.98, 0.42, 1.2, 1.85, 0.73],
         [-0.15, 0.98, 0.42, 1.2, 1.85, 0.73], [0.3, 0.98, 0.42, 1.2, 1.84, 0.735], [0.46, 0.98, 0.42, 1.2, 1.74, 0.75], [0.56, 0.98, 0.42, 1.19, 1.21, 0.9],
         [0.75, 0.98, 0.42, 1.18, None, 0], [2.3, 0.98, 0.42, 1.18, None, 0], [2.6, 0.96, 0.44, 1.17, None, 0], [2.66, 0.9, 0.5, 1.12, None, 0]]
    side = [4, 5, 10, 11]; top = [6, 7, 8, 9]
    G = {3: top, 4: side + top, 5: side, 6: side, 8: side, 9: side, 10: top}
    o = body('pickup', R, G, [-1.72, 1.6], 0.5, 0.4, cut=[((0, 1.62, 1.06), (1.7, 1.86, 0.8), 'trim')])
    F = fittings('pickup', dict(yf=-2.67, yr=2.67, wf=0.8, wr=0.88, hf=0.92, hr=0.98, wm=0.98, ym=-1.05, zm=1.3, seams=[-0.98, 0.1, 0.62], handles=[-0.06],
                              belt=1.2, sill=0.42, bumper='chrome', lh=0.16, th=0.24, gh=0.2, gd=0.02, bars=3, exx=0.6))
    for q in (-1, 1): F.append(part('pickup_step', 'trim', (0.16, 1.5, 0.04), (q * 1.0, -0.4, 0.4), bevel=0.012))
    F.append(part('pickup_gate', 'chrome', (0.5, 0.02, 0.035), (0, 2.68, 1.06), bevel=0.01))
    return [o] + F, dict(wheels=[[0.86, 0.4, -1.72], [-0.86, 0.4, -1.72], [0.86, 0.4, 1.6], [-0.86, 0.4, 1.6]], ws=0.4 / 0.36)

# --- convertible, 4.5 m: low, long bonnet, open two-seat cabin behind a raked windscreen
def convert():
    R = [[-2.25, 0.66, 0.44, 0.7, None, 0], [-2.16, 0.84, 0.32, 0.78, None, 0], [-1.9, 0.9, 0.27, 0.84, None, 0], [-1.3, 0.93, 0.26, 0.9, None, 0],
         [-0.75, 0.94, 0.26, 0.93, None, 0], [-0.45, 0.94, 0.26, 0.94, None, 0], [-0.1, 0.94, 0.26, 0.93, None, 0], [0.3, 0.94, 0.26, 0.92, None, 0],
         [0.6, 0.94, 0.26, 0.92, None, 0], [0.9, 0.94, 0.26, 0.93, None, 0], [1.15, 0.94, 0.26, 0.95, None, 0], [1.5, 0.93, 0.26, 0.94, None, 0],
         [1.85, 0.91, 0.27, 0.9, None, 0], [2.1, 0.87, 0.3, 0.84, None, 0], [2.2, 0.8, 0.36, 0.78, None, 0], [2.25, 0.66, 0.46, 0.7, None, 0]]
    o = body('convert', R, {}, [-1.36, 1.3], 0.42, 0.33, cut=[((0, 0.28, 0.82), (1.5, 1.36, 0.5), 'trim')])
    F = fittings('convert', dict(yf=-2.26, yr=2.26, wf=0.68, wr=0.7, hf=0.6, hr=0.68, wm=0.94, ym=-0.5, zm=1.0, seams=[-0.5, 0.52], handles=[0.36],
                               belt=0.93, sill=0.26, bumper='chrome', lh=0.12, th=0.11, gh=0.09, gd=0.04, bars=2))
    # windscreen: a raked pane in a bright frame
    F.append(part('convert_ws', 'glass', (1.56, 0.012, 0.5), (0, -0.58, 1.17), rot=(math.radians(-32), 0, 0), bevel=0))
    for q in (-1, 1): F.append(rod('convert_wsp', 'chrome', 0.022, (q * 0.8, -0.45, 0.94), (q * 0.78, -0.72, 1.39)))
    F.append(rod('convert_wst', 'chrome', 0.02, (-0.78, -0.72, 1.39), (0.78, -0.72, 1.39)))
    # two seats, a dash, a wheel and a folded hood behind the seats
    for q in (-1, 1):
        F.append(part('convert_seat', 'seat', (0.5, 0.5, 0.16), (q * 0.37, 0.3, 0.7), bevel=0.06, seg=3))
        F.append(part('convert_back', 'seat', (0.5, 0.14, 0.56), (q * 0.37, 0.6, 0.95), rot=(math.radians(-14), 0, 0), bevel=0.06, seg=3))
        F.append(part('convert_rest', 'seat', (0.24, 0.1, 0.16), (q * 0.37, 0.69, 1.3), rot=(math.radians(-14), 0, 0), bevel=0.04, seg=3))
    F.append(part('convert_dash', 'trim', (1.46, 0.3, 0.14), (0, -0.33, 0.88), bevel=0.05, seg=3))
    bpy.ops.mesh.primitive_torus_add(major_radius=0.17, minor_radius=0.018, major_segments=20, minor_segments=6, location=(-0.37, -0.1, 0.98), rotation=(math.radians(68), 0, 0))
    sw = bpy.context.active_object; sw.name = 'convert_wheel'; sw.data.materials.append(mat('trim')); bpy.ops.object.shade_smooth(); F.append(sw)
    F.append(part('convert_hood', 'trim', (1.5, 0.34, 0.12), (0, 1.02, 0.95), bevel=0.05, seg=3))
    return [o] + F, dict(wheels=[[0.82, 0.33, -1.36], [-0.82, 0.33, -1.36], [0.82, 0.33, 1.3], [-0.82, 0.33, 1.3]], ws=0.33 / 0.36)

CARS = {'hatch': hatch, 'pickup': pickup, 'convert': convert}

def enc(P, N):
    return {'p': base64.b64encode(struct.pack('<%dh' % len(P), *[max(-32767, min(32767, round(v * 1000))) for v in P])).decode(),
            'n': base64.b64encode(struct.pack('%db' % len(N), *[max(-127, min(127, round(v * 127))) for v in N])).decode()}

def export(objs):
    """Blender (x, y, z) -> town (x, z, y): the swap mirrors the mesh, so triangles are wound the other way round."""
    dg = bpy.context.evaluated_depsgraph_get(); B = {}
    for o in objs:
        ev = o.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles(); mw = o.matrix_world; nm = mw.to_3x3().inverted().transposed()
        cn = me.corner_normals if hasattr(me, 'corner_normals') else None
        for t in me.loop_triangles:
            key = me.materials[t.material_index].name[3:] if me.materials else 'trim'; b = B.setdefault(key, ([], []))
            for li in (t.loops[0], t.loops[2], t.loops[1]):
                v = mw @ me.vertices[me.loops[li].vertex_index].co; n = (nm @ (cn[li].vector if cn else me.loops[li].normal)).normalized()
                b[0].extend((v.x, v.z, v.y)); b[1].extend((n.x, n.z, n.y))
        ev.to_mesh_clear()
    return {k: enc(*v) for k, v in B.items()}

def wheel_from(sedan, s):
    """the sedan's wheel, scaled to this car's tyre size"""
    out = {}
    for k, d in sedan['wheel'].items():
        raw = base64.b64decode(d['p']); P = struct.unpack('<%dh' % (len(raw) // 2), raw)
        out[k] = {'p': base64.b64encode(struct.pack('<%dh' % len(P), *[round(v * s) for v in P])).decode(), 'n': d['n']}
    return out

def clear(prefix):
    for o in list(bpy.data.objects):
        if o.name.startswith(prefix): bpy.data.objects.remove(o, do_unlink=True)

def build(name, out, sedan_json):
    clear(name); objs, info = CARS[name]()
    for o in bpy.context.scene.objects: o.select_set(False)
    data = {'version': 1, 'note': name + ' modelled in Blender for Context Switch Town (design-src/cars.py). Units match the town; front is -z. p: int16 millimetres, n: int8 normals, base64, non-indexed triangles.',
            'body': export(objs), 'wheel': wheel_from(json.load(open(sedan_json)), info['ws']), 'wheels': info['wheels']}
    open(out + name + '.json', 'w').write(json.dumps(data, separators=(',', ':')))
    return {k: len(v['p']) * 3 // 4 // 18 for k, v in data['body'].items()}

def build_all(out, sedan_json, only=None):
    return {n: build(n, out, sedan_json) for n in CARS if not only or n in only}
