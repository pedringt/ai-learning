# Builds the town's people from the MakeHuman base mesh and CC0 system assets (see ASSETS.md) with the MPFB add-on.
# Run inside Blender:  exec(open('design-src/people.py').read()); build_all()
# For each figure: shape the body, dress it, pose it with arms at its sides, slim the mesh, fold the fine MakeHuman
# skeleton down to the town's fifteen joints, pack every texture into one sheet, and write
#   assets/models/people/<mesh>.json   (geometry + joints)      assets/models/people/<look>.webp   (texture sheet)
import bpy, os, json, base64, math, subprocess, colorsys
import numpy as np
from mathutils import Vector, Matrix
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService

U = os.path.expanduser('~/Library/Application Support/Blender/5.3/extensions/.user/blender_org/mpfb/data')
REPO = '/Users/paigeedrington/code/ai-learning-wt/town'
OUT = REPO + '/assets/models/people'
TMP = '/private/tmp/claude-501/s/330469286916/scratchpad/people'
os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)

PB = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR']
# MakeHuman's left is +x, the town's "L" is -x: the walk is symmetric, so only the sign has to agree.
def town_bone(n):
    side = 'R' if n.endswith('_l') else 'L' if n.endswith('_r') else ''
    b = n[:-2] if side else n
    if b in ('Root', 'pelvis'): return 'hips'
    if b == 'spine_01': return 'spine'
    if b in ('spine_02', 'spine_03', 'clavicle'): return 'chest'
    if b == 'neck_01': return 'neck'
    if b == 'head': return 'head'
    if b == 'upperarm': return 'arm' + side
    if b == 'thigh': return 'thigh' + side
    if b == 'calf': return 'shin' + side
    if b in ('foot', 'ball'): return 'foot' + side
    return 'fore' + side          # forearm, hand and fingers
JOINT = {'hips': 'pelvis', 'spine': 'spine_01', 'chest': 'spine_02', 'neck': 'neck_01', 'head': 'head', 'armR': 'upperarm_l', 'foreR': 'lowerarm_l',
         'armL': 'upperarm_r', 'foreL': 'lowerarm_r', 'thighR': 'thigh_l', 'shinR': 'calf_l', 'footR': 'foot_l', 'thighL': 'thigh_r', 'shinL': 'calf_r', 'footL': 'foot_r'}

# atlas tiles: name -> (x, y, size) in a 1024 sheet, measured from the bottom-left like UVs
TILE = {'suit': (0, 512, 512), 'skin': (512, 512, 512), 'hair': (0, 0, 512), 'shoes': (512, 0, 256), 'brows': (768, 0, 256), 'eyes': (512, 256, 256)}
AT = 1024

def clear():
    for o in list(bpy.data.objects):
        if o.type in ('MESH', 'ARMATURE'): bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.armatures, bpy.data.materials, bpy.data.images):
        for d in list(coll):
            if d.users == 0: coll.remove(d)

def mhmat_tex(path, key='diffuseTexture'):
    for line in open(path, errors='ignore'):
        p = line.split()
        if len(p) >= 2 and p[0] == key: return os.path.join(os.path.dirname(path), p[1])
    return None

def aim(rig, name, d):
    pb = rig.pose.bones[name]; cur = (pb.tail - pb.head).normalized(); q = cur.rotation_difference(Vector(d).normalized())
    h = pb.head.copy(); pb.matrix = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ pb.matrix
    bpy.context.view_layer.update()

def pose(rig, fem):
    for s, sx in (('_l', 1), ('_r', -1)):
        aim(rig, 'clavicle' + s, (sx * 1, 0.02, -0.12))
        aim(rig, 'upperarm' + s, (sx * 0.13, 0.04, -1))
        aim(rig, 'lowerarm' + s, (sx * 0.07, -0.16, -1))
        aim(rig, 'hand' + s, (sx * 0.03, -0.2, -1))
        aim(rig, 'thigh' + s, (-sx * 0.035, -0.05, -1))
        aim(rig, 'calf' + s, (sx * 0.005, 0.04, -1))
        pb = rig.pose.bones['foot' + s]; rest = rig.data.bones['foot' + s].matrix_local.to_3x3().to_4x4()
        pb.matrix = Matrix.Translation(pb.head.copy()) @ rest; bpy.context.view_layer.update()

def freeze(o):
    """Apply shape keys and every modifier, keeping vertex groups and UVs."""
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    if o.data.shape_keys: o.shape_key_clear()
    o.modifiers.clear(); old = o.data; o.data = me
    if old.users == 0: bpy.data.meshes.remove(old)

def decimate(o, ratio, protect=None):
    if ratio >= 1: return
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; m.use_collapse_triangulate = True
    if protect:
        vg = o.vertex_groups.new(name='thin'); src = [o.vertex_groups[n].index for n in protect if n in o.vertex_groups]
        for v in o.data.vertices:
            w = sum(g.weight for g in v.groups if g.group in src); vg.add([v.index], 1.0 - 0.75 * min(1, w), 'REPLACE')
        m.vertex_group = 'thin'; m.vertex_group_factor = 4
    freeze(o)

def build_mesh(spec):
    """Returns {part: object} posed and frozen, plus the joints."""
    clear()
    md = TargetService.get_default_macro_info_dict(); md.update(spec['macro']); md['race'] = spec['race']
    bm = HumanService.create_human(scale=0.1, macro_detail_dict=md)
    HumanService.add_builtin_rig(bm, 'game_engine', import_weights=True)
    parts = {'skin': bm}
    def add(kind, name, t, key):
        before = set(bpy.data.objects)
        HumanService.add_mhclo_asset(os.path.join(U, kind, name, name + '.mhclo'), bm, asset_type=t, subdiv_levels=0, material_type='GAMEENGINE')
        parts[key] = [o for o in bpy.data.objects if o not in before][0]
    add('clothes', spec['suit'], 'Clothes', 'suit'); add('clothes', spec['shoes'], 'Clothes', 'shoes'); add('hair', spec['hair'], 'Hair', 'hair')
    add('eyebrows', spec.get('brows', 'eyebrow001'), 'Eyebrows', 'brows'); add('eyes', 'low-poly', 'Eyes', 'eyes')
    rig = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
    TargetService.bake_targets(bm)
    bpy.context.view_layer.update(); pose(rig, spec['fem'])
    joints = {k: list(rig.pose.bones[v].head) for k, v in JOINT.items()}
    for o in parts.values(): freeze(o)
    if spec.get('sock'):   # long trousers: drop the sock above the ankle so it cannot poke through the hem
        import bmesh
        o = parts['shoes']; b = bmesh.new(); b.from_mesh(o.data); z0 = min((o.matrix_world @ v.co).z for v in b.verts)
        bmesh.ops.delete(b, geom=[v for v in b.verts if (o.matrix_world @ v.co).z - z0 > spec['sock']], context='VERTS'); b.to_mesh(o.data); b.free()
    D = spec.get('deci', {})
    decimate(parts['skin'], D.get('skin', 0.34), protect=['head'])
    decimate(parts['suit'], D.get('suit', 0.28)); decimate(parts['shoes'], D.get('shoes', 0.5)); decimate(parts['hair'], D.get('hair', 0.6))
    return parts, joints, rig

def export_mesh(name, spec):
    parts, joints, rig = build_mesh(spec)
    zmin = min((o.matrix_world @ v.co).z for o in parts.values() for v in o.data.vertices)
    bi = {b: i for i, b in enumerate(PB)}
    P = []; N = []; UV = []; SI = []; SW = []; IDX = []; seen = {}; SKINUV[name] = []; SLEEVEUV[name] = []
    for key, o in parts.items():
        me = o.data; me.calc_loop_triangles(); uvl = me.uv_layers.active.data; tx, ty, ts = TILE[key]; gn = {g.index: town_bone(g.name) for g in o.vertex_groups if g.name != 'thin' and (g.name in rig.data.bones)}
        mw = o.matrix_world; nm = mw.to_3x3()
        wcache = {}
        for tri in me.loop_triangles:
            if key == 'skin': SKINUV[name].append([tuple(uvl[li].uv) for li in tri.loops])
            if key == 'suit':
                acc = {}
                for vi in tri.vertices:
                    for g in me.vertices[vi].groups:
                        b = gn.get(g.group)
                        if b: acc[b] = acc.get(b, 0) + g.weight
                if acc and max(acc, key=acc.get)[:3] in ('arm', 'for'): SLEEVEUV[name].append([tuple(uvl[li].uv) for li in tri.loops])
            for li in tri.loops:
                vi = me.loops[li].vertex_index; uv = uvl[li].uv; k = (key, vi, round(uv.x, 5), round(uv.y, 5)); j = seen.get(k)
                if j is None:
                    j = seen[k] = len(P) // 3; v = me.vertices[vi]; co = mw @ v.co; no = (nm @ v.normal).normalized()
                    P += [co.x, co.z - zmin, -co.y]; N += [no.x, no.z, -no.y]
                    UV += [(tx + (uv.x % 1.0 if not 0 <= uv.x <= 1 else uv.x) * ts) / AT, (ty + (uv.y % 1.0 if not 0 <= uv.y <= 1 else uv.y) * ts) / AT]
                    w = wcache.get(vi)
                    if w is None:
                        acc = {}
                        for g in v.groups:
                            b = gn.get(g.group)
                            if b and g.weight > 0: acc[b] = acc.get(b, 0) + g.weight
                        if not acc: acc = {'head': 1.0} if key in ('hair', 'brows', 'eyes') else {'hips': 1.0}
                        top = sorted(acc.items(), key=lambda a: -a[1])[:4]; s = sum(a[1] for a in top)
                        q = [int(round(a[1] / s * 255)) for a in top]; q[0] += 255 - sum(q)
                        w = wcache[vi] = ([bi[a[0]] for a in top] + [0] * 4)[:4], (q + [0] * 4)[:4]
                    SI += w[0]; SW += w[1]
                IDX.append(j)
    P = np.array(P, dtype=np.float64).reshape(-1, 3); n = len(P)
    k = spec['height'] / float(P[:, 1].max()); P *= k; joints = {a: [c * k for c in b] for a, b in joints.items()}; zmin *= k
    sc = 2.2 / 32767.0   # positions within +-2.2 m
    b64 = lambda a: base64.b64encode(a.tobytes()).decode()
    bind = {k: [round(v[0], 4), round(v[2] - zmin, 4), round(-v[1], 4)] for k, v in joints.items()}
    data = {'n': n, 'sc': sc, 'h': round(float(P[:, 1].max()), 3), 'bind': bind,
            'pos': b64(np.round(P / sc).astype('<i2')), 'nor': b64(np.round(np.array(N) * 127).astype('i1')),
            'uv': b64(np.round(np.clip(np.array(UV), 0, 1) * 65535).astype('<u2')), 'si': b64(np.array(SI, dtype='u1')), 'sw': b64(np.array(SW, dtype='u1')),
            'idx': b64(np.array(IDX, dtype='<u2' if n < 65536 else '<u4')), 'i32': n >= 65536}
    json.dump(data, open(OUT + '/' + name + '.json', 'w'), separators=(',', ':'))
    return {'verts': n, 'tris': len(IDX) // 3, 'h': data['h'], 'kb': os.path.getsize(OUT + '/' + name + '.json') // 1024, 'bind': bind}

# ---------- textures ----------
SKINUV = {}; SLEEVEUV = {}
def box(a, r):
    """Box blur (mean over a (2r+1) square, shrinking at the edges)."""
    a = a.astype(np.float64)
    for ax in (0, 1):
        n = a.shape[ax]; z = np.zeros_like(np.take(a, [0], axis=ax)); c = np.cumsum(np.concatenate([z, a], axis=ax), axis=ax)
        hi = np.clip(np.arange(n) + r + 1, 0, n); lo = np.clip(np.arange(n) - r, 0, n); w = (hi - lo).astype(np.float64)
        a = (np.take(c, hi, axis=ax) - np.take(c, lo, axis=ax)) / (w[:, None] if ax == 0 else w[None, :])
    return a.astype(np.float32)
def coverage(tris, S):
    m = np.zeros((S, S), dtype=bool)
    for t in tris:
        (x0, y0), (x1, y1), (x2, y2) = [(u * S, v * S) for u, v in t]
        xa = max(0, int(min(x0, x1, x2)) - 1); xb = min(S, int(max(x0, x1, x2)) + 2); ya = max(0, int(min(y0, y1, y2)) - 1); yb = min(S, int(max(y0, y1, y2)) + 2)
        if xb <= xa or yb <= ya: continue
        X, Y = np.meshgrid(np.arange(xa, xb) + 0.5, np.arange(ya, yb) + 0.5); d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(d) < 1e-9: continue
        a = ((y1 - y2) * (X - x2) + (x2 - x1) * (Y - y2)) / d; b = ((y2 - y0) * (X - x2) + (x0 - x2) * (Y - y2)) / d; c = 1 - a - b
        m[ya:yb, xa:xb] |= (a >= -0.3) & (b >= -0.3) & (c >= -0.3)
    return box(m.astype(np.float32), 4) > 0.01
def load(path, size):
    im = bpy.data.images.load(path, check_existing=False); im.scale(size, size)
    a = np.array(im.pixels[:], dtype=np.float32).reshape(size, size, 4); bpy.data.images.remove(im); return a
def hexc(h): return np.array([(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], dtype=np.float32)
def lum(a): return a[:, :, 0] * 0.3 + a[:, :, 1] * 0.59 + a[:, :, 2] * 0.11
def sat(a): mx = a[:, :, :3].max(axis=2); mn = a[:, :, :3].min(axis=2); return (mx - mn) / np.maximum(mx, 1e-4)

def repaint(a, colour, inside, white=False):
    """Repaint the shirt panels (the pixels marked in `inside`) in a plain colour, keeping the cloth's light and shade
    and dropping every printed mark, logo and trim that was on it."""
    L = lum(a); s = sat(a)
    cloth = ((s < 0.12) & (L > 0.62) if white else (a[:, :, 2] > a[:, :, 0] * 1.25) & (s > 0.35)) & inside
    med = float(np.median(L[cloth])) if cloth.any() else 0.5
    cloth = (box(cloth.astype(np.float32), 3) > 0.985) & inside   # step back from the edge of every mark
    sh = np.where(cloth, np.clip(L / med, 0.62, 1.22), 0.0); cf = cloth.astype(np.float32)
    for r in (6, 14, 40):                                          # fill the holes the marks leave from the cloth around them
        fill = box(sh, r) / np.maximum(box(cf, r), 1e-3); ok = box(cf, r) > 0.04; sh = np.where(cf > 0, sh, np.where(ok, fill, 0)); cf = np.where(ok, 1.0, cf)
    shade = np.where(cf > 0, sh, 1.0)
    if white: shade = 1 + (shade - 1) * 0.6
    a[inside, :3] = (shade[:, :, None] * hexc(colour)[None, None, :])[inside]
def tint_bottom(a, colour, split=0.56, keep=0.0):
    S = a.shape[0]; r0 = int(S * split); bot = a[:r0]; L = lum(bot); med = float(np.median(L[bot[:, :, 3] > 0])) or 0.5
    new = (1 + (np.clip(L / med, 0.45, 1.5) - 1) * 0.45)[:, :, None] * hexc(colour)[None, None, :]; bot[:, :, :3] = bot[:, :, :3] * keep + new * (1 - keep)
def tint_all(a, colour, lo=0.3, hi=1.7):
    L = lum(a); m = a[:, :, 3] > 0.3; med = float(np.median(L[m])) if m.any() else 0.3
    a[:, :, :3] = np.clip(L / max(med, 0.02), lo, hi)[:, :, None] * hexc(colour)[None, None, :]

def build_atlas(name, look, spec):
    A = np.zeros((AT, AT, 4), dtype=np.float32); A[:, :, 3] = 1
    def put(key, a):
        x, y, s = TILE[key]; A[y:y + s, x:x + s] = a
    suitd = os.path.join(U, 'clothes', spec['suit'])
    a = load(os.path.join(suitd, spec['suit'] + '_diffuse.png'), 512)
    if look.get('bottom') is not None: tint_bottom(a, look['bottom'], keep=look.get('keep', 0.0))
    if look.get('top') is not None:
        rows = np.arange(512)[:, None] >= int(512 * 0.56); top = np.broadcast_to(rows, (512, 512))
        repaint(a, look['top'], top.copy(), white=spec.get('white', False))
        slv = coverage(SLEEVEUV[look['mesh']], 512) & ~top          # sleeve panels that sit lower on the sheet, found from the mesh itself
        if slv.any(): repaint(a, look['top'], slv, white=spec.get('white', False))
    ao = os.path.join(suitd, spec['suit'] + '_ao.png')
    if os.path.exists(ao): a[:, :, :3] *= (0.45 + 0.55 * load(ao, 512)[:, :, :3])
    a[:24, 380:, :3] = a[40:41, 380:381, :3]   # the sheet's corner credit line is outside every panel: blank it
    a[:, :, 3] = 1; put('suit', a)
    sk = os.path.join(U, 'skins', look['skin']); a = load(mhmat_tex(os.path.join(sk, look['skin'] + '.mhmat')), 512)
    cov = coverage(SKINUV[look['mesh']], 512); tone = np.median(a[cov][:, :3], axis=0); a[~cov, :3] = tone   # keep only the skin that shows: face, neck, hands, arms
    a[:, :, 3] = 1; put('skin', a)
    hd = os.path.join(U, 'hair', spec['hair']); a = load(os.path.join(hd, spec['hair'] + '_diffuse.png'), 512)
    if look.get('hair') is not None: tint_all(a, look['hair'])
    put('hair', a)
    sd = os.path.join(U, 'clothes', spec['shoes']); a = load(os.path.join(sd, spec['shoes'] + '_diffuse.png'), 256)
    if look.get('shoe') is not None: tint_all(a, look['shoe'], 0.5, 1.5)
    a[:, :, 3] = 1; put('shoes', a)
    bd = os.path.join(U, 'eyebrows', spec.get('brows', 'eyebrow001')); a = load(mhmat_tex(os.path.join(bd, spec.get('brows', 'eyebrow001') + '.mhmat')), 256)
    if look.get('hair') is not None: tint_all(a, look['hair'], 0.5, 1.4)
    put('brows', a)
    a = load(os.path.join(U, 'eyes', 'materials', look.get('eyes', 'brown') + '_eye.png'), 256); a[:, :, 3] = 1; put('eyes', a)
    png = TMP + '/' + name + '.png'
    im = bpy.data.images.new('atlas', AT, AT, alpha=True); im.alpha_mode = 'STRAIGHT'; im.pixels = np.clip(A, 0, 1).ravel(); im.filepath_raw = png; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
    webp = OUT + '/' + name + '.webp'
    subprocess.run(['/opt/homebrew/bin/cwebp', '-quiet', '-q', '80', '-alpha_q', '90', '-m', '6', png, '-o', webp], check=True)
    return os.path.getsize(webp) // 1024

# ---------- the cast ----------
EU = {'asian': 0.1, 'caucasian': 0.8, 'african': 0.1}; AF = {'asian': 0.05, 'caucasian': 0.15, 'african': 0.8}; AS = {'asian': 0.8, 'caucasian': 0.15, 'african': 0.05}; MX = {'asian': 0.3, 'caucasian': 0.4, 'african': 0.3}
def F(age, weight, height=0.5): return {'gender': 0.0, 'age': age, 'muscle': 0.5, 'weight': weight, 'height': height, 'cupsize': 0.45, 'firmness': 0.6}
def Mn(age, weight, muscle=0.55): return {'gender': 1.0, 'age': age, 'muscle': muscle, 'weight': weight, 'height': 0.55}
MESH = {
 'f1': {'fem': True, 'macro': F(0.45, 0.5), 'race': EU, 'suit': 'female_casualsuit01', 'shoes': 'shoes05', 'hair': 'long01', 'height': 1.68, 'sock': 0.125},
 'f2': {'fem': True, 'macro': F(0.42, 0.48), 'race': AF, 'suit': 'female_casualsuit02', 'shoes': 'shoes06', 'hair': 'ponytail01', 'height': 1.66},
 'f3': {'fem': True, 'macro': F(0.62, 0.6), 'race': AS, 'suit': 'female_casualsuit01', 'shoes': 'shoes02', 'hair': 'bob02', 'height': 1.62, 'sock': 0.125},
 'f4': {'fem': True, 'macro': F(0.5, 0.52), 'race': MX, 'suit': 'female_casualsuit02', 'shoes': 'shoes05', 'hair': 'braid01', 'height': 1.7},
 'm1': {'fem': False, 'macro': Mn(0.5, 0.5), 'race': EU, 'suit': 'male_casualsuit01', 'shoes': 'shoes01', 'hair': 'short02', 'height': 1.8, 'sock': 0.125},
 'm2': {'fem': False, 'macro': Mn(0.45, 0.48, 0.62), 'race': AF, 'suit': 'male_casualsuit06', 'shoes': 'shoes05', 'hair': 'short04', 'height': 1.83, 'white': True, 'sock': 0.125},
 'm3': {'fem': False, 'macro': Mn(0.7, 0.6, 0.45), 'race': EU, 'suit': 'male_casualsuit04', 'shoes': 'shoes06', 'hair': 'short01', 'height': 1.76, 'sock': 0.125},
}
# look: which mesh it dresses, skin, shirt colour, trouser colour (None keeps the denim), hair colour, shoe colour
LOOK = {
 'visitor': {'mesh': 'f1', 'skin': 'young_caucasian_female', 'top': 0x2f9f98, 'hair': 0x3a2a20, 'shoe': 0xeeeae0, 'eyes': 'brown'},
 'f2a': {'mesh': 'f2', 'skin': 'young_african_female', 'top': 0xf2c94c, 'hair': 0x1c1410, 'shoe': 0xf4f1ea},
 'f3a': {'mesh': 'f3', 'skin': 'middleage_asian_female', 'top': 0x8a6fb8, 'bottom': 0xe9e2d0, 'hair': 0x2a2422, 'shoe': 0x8a8f96},
 'f4a': {'mesh': 'f4', 'skin': 'middleage_caucasian_female', 'top': 0xf7a8b8, 'hair': 0x7a5230, 'eyes': 'green'},
 'f2b': {'mesh': 'f2', 'skin': 'young_caucasian_female2', 'top': 0x9fe0cf, 'bottom': 0xf2d9b8, 'hair': 0xc9a45a, 'shoe': 0xf4f1ea, 'eyes': 'blue'},
 'm1a': {'mesh': 'm1', 'skin': 'middleage_caucasian_male', 'hair': 0x3a2a1e, 'shoe': None},
 'm2a': {'mesh': 'm2', 'skin': 'young_african_male', 'top': 0xf4f1ea, 'hair': 0x16110e, 'shoe': 0xf4f1ea},
 'm3a': {'mesh': 'm3', 'skin': 'old_caucasian_male', 'top': 0xd9634a, 'bottom': 0xc9b79a, 'hair': 0xb9bcc0, 'shoe': 0x3a4a6a, 'eyes': 'blue'},
 'm2b': {'mesh': 'm2', 'skin': 'middleage_asian_male', 'top': 0x4f7cac, 'bottom': 0x3a3f4a, 'hair': 0x1c1715, 'shoe': 0x2d2a2a},
}
def build_all(only=None):
    out = {}
    for name, spec in MESH.items():
        if only and name not in only: continue
        out[name] = export_mesh(name, spec); out[name].pop('bind')
    for name, look in LOOK.items():
        if only and name not in only and look['mesh'] not in only: continue
        out[name] = build_atlas(name, look, MESH[look['mesh']])
    return out
