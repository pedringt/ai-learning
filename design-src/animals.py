# Builds the town's animals in Blender, each as one smooth mesh with a simple skeleton, and exports them as glTF.
# Run inside Blender (an empty file is fine):
#   g = {}; exec(open('animals.py').read(), g); g['build_all'](OUT)        # OUT = a folder for the raw .glb files
# Then, for each animal (gltfpack 1.3.0):
#   gltfpack -i <name>_raw.glb -o assets/models/animals/<name>.glb -c -kn -km -vp 14 -vn 8 -vc 8
#
# How an animal is made: a stick figure of joints (a position and a thickness each) is wrapped in a skin (Blender's Skin
# modifier), smoothed, and given a bone per stick. Ears, eyes, noses and beaks are small extra shapes fixed to a bone.
# Vertex colours are masks the page turns into coat colours: red = dark markings, green = pale underside, blue = a second marking.
# Own work: every shape here is typed in by hand as numbers. Nothing is traced, scanned or taken from another model.
#
# Coordinates in this file are the page's: x = to the animal's left/right, y = up, z = forward (the nose points to +z). Metres.
import bpy, bmesh, math, mathutils
from mathutils import Vector

def B(p): return Vector((p[0], -p[2], p[1]))        # page coordinates -> Blender (z up, nose towards -y)

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, col):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.diffuse_color = (col[0], col[1], col[2], 1); return m

def skeleton(name, joints, sticks, level=2):
    """joints: {name: (x, y, z, rx, ry)}; sticks: [(a, b)]. The first joint is the root. Returns (object, armature)."""
    names = list(joints)
    for m in [m for m in bpy.data.meshes if m.users == 0]: bpy.data.meshes.remove(m)
    for a in [a for a in bpy.data.armatures if a.users == 0]: bpy.data.armatures.remove(a)
    me = bpy.data.meshes.new(name); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    me.from_pydata([B(joints[n]) for n in names], [(names.index(a), names.index(b)) for a, b in sticks], []); me.update()
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    sk = ob.modifiers.new('Skin', 'SKIN'); sk.use_smooth_shade = True; sk.use_x_symmetry = True; sk.branch_smoothing = 0.6
    for i, n in enumerate(names):
        v = me.skin_vertices[0].data[i]; v.radius = (joints[n][3], joints[n][4]); v.use_root = (i == 0)
    before = set(o.name for o in bpy.data.objects)
    bpy.ops.object.skin_armature_create(modifier='Skin')
    arm = [o for o in bpy.data.objects if o.type == 'ARMATURE' and o.name not in before][0]
    # name each bone after the joint at its tip
    pos = {n: B(joints[n]) for n in names}
    bpy.context.view_layer.objects.active = arm
    for b in arm.data.bones:
        tip = arm.matrix_world @ b.tail_local
        b.name = min(names, key=lambda n: (pos[n] - tip).length)
    arm.name = name + '_rig'
    bpy.context.view_layer.objects.active = ob
    sub = ob.modifiers.new('Sub', 'SUBSURF'); sub.levels = level
    # order: skin, smooth, then bones
    while ob.modifiers[0].name != 'Skin': bpy.ops.object.modifier_move_up(modifier='Skin')
    while ob.modifiers[1].name != 'Sub': bpy.ops.object.modifier_move_up(modifier='Sub')
    bpy.ops.object.modifier_apply(modifier='Skin'); bpy.ops.object.modifier_apply(modifier='Sub')
    for p in ob.data.polygons: p.use_smooth = True
    # the skin's own bone weights tear where several sticks meet, so work them out again from how close each bone runs
    for m in list(ob.modifiers): ob.modifiers.remove(m)
    ob.vertex_groups.clear()
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    bpy.context.view_layer.objects.active = ob
    return ob, arm

def part(ob, kind, bone, material, at, size, rot=(0, 0, 0), seg=10):
    """Adds a small shape (ball, cone or flat leaf) to the animal, fixed to one bone. size is (x, y, z) in page axes."""
    if kind == 'ball': bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=max(4, seg // 2), radius=1)
    elif kind == 'cone': bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=1, radius2=0, depth=2)
    else: bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=1, radius2=0, depth=2)
    o = bpy.context.active_object
    o.scale = (size[0], size[2], size[1]); o.rotation_euler = (rot[0], -rot[2], rot[1]); o.location = B(at)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(material)
    vg = o.vertex_groups.new(name=bone); vg.add(range(len(o.data.vertices)), 1.0, 'REPLACE')
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.join()

def masks(ob, fn):
    """fn(page position, page normal) -> (dark markings, pale underside, second marking[, third marking]), each 0..1."""
    me = ob.data; ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT')
    for i, v in enumerate(me.vertices):
        p = (v.co.x, v.co.z, -v.co.y); n = (v.normal.x, v.normal.z, -v.normal.y); c = tuple(fn(p, n)) + (0,); r, g, b, a = c[:4]
        ca.data[i].color = (max(0, min(1, r)), max(0, min(1, g)), max(0, min(1, b)), 1 - max(0, min(1, a)))   # alpha holds a third marking, stored upside down
    me.color_attributes.active_color = ca; me.color_attributes.render_color_index = 0

def sm(a, b, x):
    x = max(0.0, min(1.0, (x - a) / (b - a))); return x * x * (3 - 2 * x)

def export(ob, arm, out):
    for o in bpy.data.objects: o.select_set(False) if o.name in bpy.context.view_layer.objects else None
    ob.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.export_scene.gltf(filepath=out + ob.name + '_raw.glb', export_format='GLB', use_selection=True, use_active_scene=True, export_yup=True, export_skins=True,
                              export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT',
                              export_cameras=False, export_lights=False, export_apply=False)
    return {'verts': len(ob.data.vertices), 'faces': len(ob.data.polygons), 'bones': [b.name for b in arm.data.bones]}

# ---------------------------------------------------------------------------------------------------------------- cat
def hit(ob, o, d, out=0.0):
    """The point on the animal's surface seen from joint position o looking along d (page axes), pushed out by `out` metres."""
    dv = Vector(d).normalized(); a = B((o[0] + dv[0] * 0.6, o[1] + dv[1] * 0.6, o[2] + dv[2] * 0.6)); bd = B(dv)
    ok, loc, nor, idx = ob.ray_cast(a, -bd)
    if not ok: return o
    loc = loc + bd * out
    return (loc.x, loc.z, -loc.y)

def cat():
    J = {'hip': (0, 0.222, -0.15, 0.06, 0.068), 'waist': (0, 0.228, -0.03, 0.055, 0.064), 'chest': (0, 0.218, 0.09, 0.06, 0.076),
         'neck': (0, 0.268, 0.15, 0.044, 0.05), 'head': (0, 0.312, 0.195, 0.036, 0.036),
         'tail1': (0, 0.25, -0.215, 0.021, 0.021), 'tail2': (0, 0.3, -0.3, 0.018, 0.018), 'tail3': (0, 0.365, -0.36, 0.016, 0.016), 'tail4': (0, 0.43, -0.385, 0.013, 0.013)}
    S = [('hip', 'waist'), ('waist', 'chest'), ('chest', 'neck'), ('neck', 'head'), ('hip', 'tail1'), ('tail1', 'tail2'), ('tail2', 'tail3'), ('tail3', 'tail4')]
    for q, s in ((1, 'L'), (-1, 'R')):
        J['thigh' + s] = (q * 0.054, 0.14, -0.115, 0.03, 0.042); J['hock' + s] = (q * 0.054, 0.07, -0.18, 0.017, 0.019)
        J['hpaw' + s] = (q * 0.054, 0.022, -0.162, 0.018, 0.016); J['htoe' + s] = (q * 0.054, 0.017, -0.128, 0.021, 0.015)
        J['elbow' + s] = (q * 0.046, 0.125, 0.082, 0.025, 0.03); J['wrist' + s] = (q * 0.046, 0.036, 0.094, 0.017, 0.018); J['ftoe' + s] = (q * 0.046, 0.017, 0.128, 0.021, 0.015)
        S += [('hip', 'thigh' + s), ('thigh' + s, 'hock' + s), ('hock' + s, 'hpaw' + s), ('hpaw' + s, 'htoe' + s), ('chest', 'elbow' + s), ('elbow' + s, 'wrist' + s), ('wrist' + s, 'ftoe' + s)]
    ob, arm = skeleton('cat', J, S)
    fur = mat('fur', (0.8, 0.5, 0.25)); ob.data.materials.append(fur)
    pink = mat('pink', (0.85, 0.55, 0.55)); eye = mat('eye', (0.7, 0.75, 0.25)); dark = mat('dark', (0.05, 0.05, 0.05))
    H = (0, 0.322, 0.205); MZ = (0, 0.306, 0.25)
    part(ob, 'ball', 'head', fur, H, (0.05, 0.045, 0.05), seg=16)                                  # skull
    part(ob, 'ball', 'head', fur, MZ, (0.026, 0.02, 0.022), seg=12)                               # muzzle
    for q in (1, -1):
        part(ob, 'ball', 'head', fur, (q * 0.027, 0.308, 0.228), (0.026, 0.024, 0.028), seg=12)   # cheeks
        part(ob, 'cone', 'head', fur, (q * 0.033, 0.375, 0.195), (0.022, 0.03, 0.01), (-0.15, q * 0.35, -q * 0.3), seg=8)   # ears
    def fn(p, n):
        x, y, z = p
        belly = sm(0.2, -0.5, n[1]) * sm(0.28, 0.16, y) * sm(-0.2, -0.1, z) + sm(0.05, 0.0, y) * 0.9          # underside, and socks on the paws
        chest = sm(0.06, 0.15, z) * sm(0.27, 0.19, y) * sm(0.3, -0.3, n[1])                                    # bib
        chin = sm(0.225, 0.245, z) * sm(0.318, 0.3, y)
        stripe = 0.5 + 0.5 * math.sin(z * 62 + math.sin(y * 40) * 1.2 + abs(x) * 30)                           # tabby bands round the body, legs and tail
        stripe = sm(0.55, 0.9, stripe) * (1 - sm(0.17, 0.22, z) * 0.6)
        return (stripe, max(belly, chest, chin), 0)
    masks(ob, fn)
    for q in (1, -1):
        part(ob, 'cone', 'head', pink, (q * 0.033, 0.371, 0.199), (0.014, 0.021, 0.007), (-0.15, q * 0.35, -q * 0.3), seg=8)
        y = hit(ob, H, (q * 0.4, 0.2, 0.9), -0.003); part(ob, 'ball', 'head', eye, y, (0.0095, 0.0105, 0.006), (0, q * 0.4, 0))
        y2 = hit(ob, H, (q * 0.4, 0.2, 0.9), 0.0015); part(ob, 'ball', 'head', dark, y2, (0.0033, 0.0085, 0.003), (0, q * 0.4, 0), seg=6)
    nz = hit(ob, MZ, (0, 0.3, 1), -0.001); part(ob, 'ball', 'head', pink, nz, (0.007, 0.005, 0.005), seg=6)
    return ob, arm

# ------------------------------------------------------------------------------------------------------------- rabbit
def rabbit():
    J = {'hip': (0, 0.135, -0.11, 0.085, 0.095), 'waist': (0, 0.152, 0.0, 0.074, 0.084), 'chest': (0, 0.13, 0.095, 0.058, 0.068),
         'neck': (0, 0.172, 0.15, 0.04, 0.044), 'head': (0, 0.205, 0.185, 0.03, 0.03), 'tail': (0, 0.15, -0.225, 0.03, 0.03)}
    S = [('hip', 'waist'), ('waist', 'chest'), ('chest', 'neck'), ('neck', 'head'), ('hip', 'tail')]
    for q, s in ((1, 'L'), (-1, 'R')):
        J['thigh' + s] = (q * 0.078, 0.085, -0.095, 0.04, 0.058); J['hock' + s] = (q * 0.082, 0.03, -0.165, 0.019, 0.019); J['htoe' + s] = (q * 0.082, 0.018, -0.03, 0.021, 0.014)
        J['elbow' + s] = (q * 0.045, 0.075, 0.1, 0.022, 0.026); J['ftoe' + s] = (q * 0.045, 0.016, 0.142, 0.018, 0.013)
        S += [('hip', 'thigh' + s), ('thigh' + s, 'hock' + s), ('hock' + s, 'htoe' + s), ('chest', 'elbow' + s), ('elbow' + s, 'ftoe' + s)]
    ob, arm = skeleton('rabbit', J, S)
    fur = mat('fur', (0.56, 0.45, 0.34)); ob.data.materials.append(fur); pink = mat('pink', (0.85, 0.6, 0.6)); dark = mat('dark', (0.05, 0.04, 0.04)); glint = mat('glint', (1, 1, 1))
    H = (0, 0.218, 0.2); MZ = (0, 0.2, 0.247)
    part(ob, 'ball', 'head', fur, H, (0.045, 0.046, 0.056), seg=16); part(ob, 'ball', 'head', fur, MZ, (0.027, 0.025, 0.028), seg=12)
    for q in (1, -1):
        part(ob, 'ball', 'head', fur, (q * 0.024, 0.2, 0.226), (0.026, 0.026, 0.03), seg=12)
        part(ob, 'ball', 'head', fur, (q * 0.022, 0.318, 0.165), (0.019, 0.07, 0.011), (-0.32, q * 0.5, -q * 0.12), seg=12)     # ears
    def fn(p, n):
        x, y, z = p
        belly = sm(0.1, -0.5, n[1]) * sm(0.2, 0.1, y) * sm(0.2, 0.12, z)
        scut = sm(-0.19, -0.23, z) * sm(0.1, 0.13, y)                                   # white tail
        chin = sm(0.22, 0.25, z) * sm(0.2, 0.185, y) * (1 - sm(0.27, 0.3, y))
        back = sm(0.2, 0.9, n[1]) * (0.35 + 0.25 * math.sin(z * 90 + x * 70) * math.sin(x * 130 + y * 60))   # darker, flecked back
        eartip = sm(0.35, 0.385, y)
        return (max(back, eartip * 0.8), max(belly, scut, chin), 0)
    masks(ob, fn)
    for q in (1, -1):
        part(ob, 'ball', 'head', pink, (q * 0.025, 0.316, 0.1715), (0.012, 0.055, 0.006), (-0.32, q * 0.5, -q * 0.12), seg=10)
        e = hit(ob, H, (q * 0.92, 0.28, 0.3), -0.004); part(ob, 'ball', 'head', dark, e, (0.007, 0.0095, 0.0095))
        e2 = hit(ob, H, (q * 0.92, 0.36, 0.36), 0.0015); part(ob, 'ball', 'head', glint, e2, (0.002, 0.0028, 0.0028), seg=6)
    nz = hit(ob, MZ, (0, 0.25, 1), -0.001); part(ob, 'ball', 'head', pink, nz, (0.008, 0.006, 0.005), seg=6)
    return ob, arm

# --------------------------------------------------------------------------------------------------------------- duck
def duck():
    J = {'body': (0, 0.16, -0.04, 0.135, 0.11), 'rump': (0, 0.185, -0.2, 0.095, 0.068), 'tail': (0, 0.24, -0.32, 0.035, 0.014),
         'breast': (0, 0.165, 0.1, 0.115, 0.105), 'neck1': (0, 0.245, 0.155, 0.056, 0.056), 'neck2': (0, 0.305, 0.168, 0.045, 0.045), 'head': (0, 0.345, 0.182, 0.034, 0.034)}
    S = [('body', 'rump'), ('rump', 'tail'), ('body', 'breast'), ('breast', 'neck1'), ('neck1', 'neck2'), ('neck2', 'head')]
    ob, arm = skeleton('duck', J, S)
    fur = mat('fur', (0.6, 0.58, 0.54)); ob.data.materials.append(fur); bill = mat('bill', (0.9, 0.75, 0.24)); dark = mat('dark', (0.05, 0.04, 0.04))
    H = (0, 0.352, 0.192)
    part(ob, 'ball', 'head', fur, H, (0.045, 0.044, 0.056), seg=16)
    for q in (1, -1):
        part(ob, 'ball', 'body', fur, (q * 0.094, 0.2, -0.075), (0.02, 0.06, 0.165), (-0.14, 0, -q * 0.3), seg=18)        # folded wings
    def fn(p, n):
        x, y, z = p
        wing = sm(0.095, 0.108, abs(x)) * sm(0.14, 0.17, y) * sm(0.1, 0.05, z)
        tail = sm(-0.2, -0.27, z)
        head = sm(0.285, 0.305, y) * sm(0.09, 0.12, z)
        ring = sm(0.255, 0.27, y) * (1 - sm(0.285, 0.3, y)) * sm(0.09, 0.12, z)
        chest = sm(0.02, 0.1, z) * (1 - sm(0.235, 0.26, y)) * (1 - wing)
        barred = 0.5 + 0.5 * math.sin(z * 150 + y * 60 + abs(x) * 40)                      # fine barring on the flanks
        return (max(tail, wing * 0.45 + wing * 0.3 * sm(-0.1, -0.2, z), 0.18 * barred * (1 - chest) * (1 - head)), ring, head, chest * (1 - ring) * (1 - head))
    masks(ob, fn)
    part(ob, 'ball', 'head', bill, (0, 0.34, 0.255), (0.021, 0.01, 0.04), (0.12, 0, 0), seg=12)
    part(ob, 'ball', 'head', bill, (0, 0.334, 0.287), (0.018, 0.006, 0.012), (0.12, 0, 0), seg=8)
    for q in (1, -1):
        e = hit(ob, H, (q * 0.85, 0.3, 0.45), -0.003); part(ob, 'ball', 'head', dark, e, (0.0055, 0.0065, 0.0065))
    return ob, arm

ANIMALS = {'cat': cat, 'rabbit': rabbit, 'duck': duck}

def build_all(out, only=None):
    r = {}
    for n, f in ANIMALS.items():
        if only and n not in only: continue
        ob, arm = f(); r[n] = export(ob, arm, out)
    return r
