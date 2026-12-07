# Small modelling library for the town's buildings (run inside Blender).
# Blender axes: X across the front, -Y = front (three.js +z), Z up. Units are metres.
import bpy, bmesh, math
from mathutils import Vector, Matrix

def coll(name):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c)
    return c

def clear_coll(name):
    c = bpy.data.collections.get(name)
    if c:
        for o in list(c.objects): bpy.data.objects.remove(o, do_unlink=True)

MATS = {
 'stucco':   ((0.62,0.80,0.86), 0.9, 0.0),
 'trim':     ((0.93,0.91,0.86), 0.85, 0.0),
 'interior': ((0.94,0.92,0.87), 0.95, 0.0),
 'accent':   ((0.13,0.22,0.33), 0.5, 0.0),
 'frame':    ((0.78,0.79,0.80), 0.35, 0.9),
 'glass':    ((0.45,0.62,0.70), 0.05, 0.0),
 'glassblock':((0.78,0.90,0.92), 0.2, 0.0),
 'terrazzo': ((0.86,0.83,0.78), 0.45, 0.0),
 'base':     ((0.55,0.58,0.60), 0.8, 0.0),
 'roof':     ((0.42,0.42,0.41), 1.0, 0.0),
 'metal':    ((0.55,0.57,0.58), 0.5, 0.7),
 'door':     ((0.13,0.22,0.33), 0.35, 0.0),
 'dark':     ((0.08,0.08,0.10), 0.6, 0.0),     # cinema panels, cabinet bodies
 'lightbox': ((1.0,0.97,0.85), 0.5, 0.0),      # always-lit panels (marquee faces, clock)
 'neon_a':   ((1.0,0.35,0.7), 0.3, 0.0),       # first neon colour, set per building in the page
 'neon_b':   ((0.3,0.85,1.0), 0.3, 0.0),       # second neon colour
 'poster_a': ((0.2,0.35,0.65), 0.6, 0.0),
 'poster_b': ((0.8,0.35,0.25), 0.6, 0.0),
}
def mat(name):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    c, r, met = MATS[name]
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = met
    m.diffuse_color = (*c, 1)
    return m

def new_obj(name, bm, material, collection, parent=None):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); collection.objects.link(o)
    if material:
        mats = material if isinstance(material, (list, tuple)) else [material]
        for mm in mats: me.materials.append(mat(mm))
    if parent: o.parent = parent
    return o

def box_bm(sx, sy, sz, cx=0, cy=0, cz=0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x*sx + cx, v.co.y*sy + cy, v.co.z*sz + cz))
    return bm

def box(name, sx, sy, sz, cx, cy, cz, material, collection, bevel=0.02, segs=2, parent=None):
    o = new_obj(name, box_bm(sx, sy, sz, cx, cy, cz), material, collection, parent)
    if bevel: add_bevel(o, bevel, segs)
    return o

def cyl(name, r, depth, cx, cy, cz, material, collection, axis='Z', segs=16, bevel=0.0, parent=None, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    if axis == 'X': bmesh.ops.rotate(bm, verts=bm.verts, cent=(0,0,0), matrix=Matrix.Rotation(math.pi/2, 3, 'Y'))
    if axis == 'Y': bmesh.ops.rotate(bm, verts=bm.verts, cent=(0,0,0), matrix=Matrix.Rotation(math.pi/2, 3, 'X'))
    bmesh.ops.translate(bm, verts=bm.verts, vec=(cx, cy, cz))
    o = new_obj(name, bm, material, collection, parent)
    if bevel: add_bevel(o, bevel, 2)
    for p in o.data.polygons: p.use_smooth = True
    return o

def add_bevel(o, w, segs=2, angle=35):
    m = o.modifiers.new('bevel', 'BEVEL'); m.width = w; m.segments = segs
    m.limit_method = 'ANGLE'; m.angle_limit = math.radians(angle); m.harden_normals = False
    m.miter_outer = 'MITER_ARC'
    for p in o.data.polygons: p.use_smooth = True
    return m

def cut(o, cutter_bm, name='cut'):
    """Boolean-difference a cutter (bmesh) out of o, using an exact solver."""
    c = new_obj(o.name+'_'+name, cutter_bm, None, o.users_collection[0])
    c.hide_render = True; c.display_type = 'WIRE'; c.hide_set(True)
    m = o.modifiers.new(name, 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = c
    return c

def outline(W, D, R, off=0.0, seg=10, front_only=False):
    """Footprint outline, counter-clockwise from the back-left corner, with rounded front corners.
    off grows the outline outward (negative = inward)."""
    hw, hd = W/2 + off, D/2 + off
    r = R + off
    pts = []
    # back-left -> front-left straight (left side, x=-hw), going from y=+hd to y=-hd+R
    pts.append(Vector((-hw, hd)))
    # front-left corner arc centre (-W/2+R, -D/2+R)
    cxl, cy = -W/2 + R, -D/2 + R
    for i in range(seg+1):
        a = math.pi + (math.pi/2)*i/seg
        pts.append(Vector((cxl + r*math.cos(a), cy + r*math.sin(a))))
    cxr = W/2 - R
    for i in range(seg+1):
        a = 1.5*math.pi + (math.pi/2)*i/seg
        pts.append(Vector((cxr + r*math.cos(a), cy + r*math.sin(a))))
    pts.append(Vector((hw, hd)))
    return pts

def ring_solid(outer, inner, z0, z1, closed=True):
    """Solid wall from two matching outlines (same point count)."""
    bm = bmesh.new()
    n = len(outer)
    ob = [bm.verts.new((p.x, p.y, z0)) for p in outer]; ot = [bm.verts.new((p.x, p.y, z1)) for p in outer]
    ib = [bm.verts.new((p.x, p.y, z0)) for p in inner]; it = [bm.verts.new((p.x, p.y, z1)) for p in inner]
    rng = range(n) if closed else range(n-1)
    for i in rng:
        j = (i+1) % n
        bm.faces.new((ob[i], ob[j], ot[j], ot[i]))      # outer
        bm.faces.new((ib[j], ib[i], it[i], it[j]))      # inner
        bm.faces.new((ot[i], ot[j], it[j], it[i]))      # top
        bm.faces.new((ob[j], ob[i], ib[i], ib[j]))      # bottom
    if not closed:
        bm.faces.new((ob[0], ot[0], it[0], ib[0])); bm.faces.new((ob[-1], ib[-1], it[-1], ot[-1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm

def prism(pts, z0, z1):
    """Extrude a closed 2D polygon."""
    bm = bmesh.new()
    b = [bm.verts.new((p.x, p.y, z0)) for p in pts]; t = [bm.verts.new((p.x, p.y, z1)) for p in pts]
    bm.faces.new(list(reversed(b))); bm.faces.new(t)
    n = len(pts)
    for i in range(n):
        j = (i+1) % n; bm.faces.new((b[i], b[j], t[j], t[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm

def apply_all(o):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = o.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
    old = o.data; o.modifiers.clear(); o.data = me; me.name = o.name
    if old.users == 0: bpy.data.meshes.remove(old)

def box_uv(o, scale=0.5, name='UVMap'):
    """World-scale box projection so tiling textures keep their size on every face."""
    me = o.data
    if not me.uv_layers: me.uv_layers.new(name=name)
    uv = me.uv_layers[0].data
    mw = o.matrix_world
    for p in me.polygons:
        n = p.normal; ax = max(range(3), key=lambda k: abs(n[k]))
        for li in p.loop_indices:
            v = mw @ me.vertices[me.loops[li].vertex_index].co
            if ax == 0: u, w = v.y, v.z
            elif ax == 1: u, w = v.x, v.z
            else: u, w = v.x, v.y
            uv[li].uv = (u*scale, w*scale)

def smooth_by_angle(o, deg=33):
    """Smooth shading, with hard edges wherever faces meet at more than deg degrees."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    lim = math.radians(deg)
    for f in bm.faces: f.smooth = True
    for e in bm.edges:
        e.smooth = not (len(e.link_faces) == 2 and e.calc_face_angle(0) > lim) and len(e.link_faces) == 2
    bm.to_mesh(o.data); bm.free()

def finalize(objs):
    for o in objs:
        apply_all(o); smooth_by_angle(o)

def holed_wall(u0, u1, v0, v1, openings, t, place, end_caps=True):
    """A wall of thickness t from u0..u1 (along the wall) and v0..v1 (up), with rectangular openings
    (ou0, ou1, ov0, ov1), built as a clean quad grid. place(u, v, w) -> (x, y, z); w = 0 outside, t inside."""
    us = sorted(set([u0, u1] + [o[0] for o in openings] + [o[1] for o in openings]))
    vs = sorted(set([v0, v1] + [o[2] for o in openings] + [o[3] for o in openings]))
    def solid(i, j):
        if i < 0 or j < 0 or i >= len(us)-1 or j >= len(vs)-1: return False
        cu, cv = (us[i]+us[i+1])/2, (vs[j]+vs[j+1])/2
        return not any(o[0] < cu < o[1] and o[2] < cv < o[3] for o in openings)
    bm = bmesh.new(); V = {}
    def vert(i, j, w):
        k = (i, j, w)
        if k not in V: V[k] = bm.verts.new(place(us[i], vs[j], (0, t)[w]))
        return V[k]
    for i in range(len(us)-1):
        for j in range(len(vs)-1):
            if not solid(i, j): continue
            for w in (0, 1):
                bm.faces.new((vert(i, j, w), vert(i+1, j, w), vert(i+1, j+1, w), vert(i, j+1, w)))
            if not solid(i-1, j) and (end_caps or i > 0): bm.faces.new((vert(i, j, 0), vert(i, j+1, 0), vert(i, j+1, 1), vert(i, j, 1)))
            if not solid(i+1, j) and (end_caps or i < len(us)-2): bm.faces.new((vert(i+1, j, 0), vert(i+1, j, 1), vert(i+1, j+1, 1), vert(i+1, j+1, 0)))
            if not solid(i, j-1): bm.faces.new((vert(i, j, 0), vert(i, j, 1), vert(i+1, j, 1), vert(i+1, j, 0)))
            if not solid(i, j+1): bm.faces.new((vert(i, j+1, 0), vert(i+1, j+1, 0), vert(i+1, j+1, 1), vert(i, j+1, 1)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm

def merge_bms(bms):
    me = bpy.data.meshes.new('tmpmerge'); out = bmesh.new()
    for b in bms:
        b.to_mesh(me); b.free(); out.from_mesh(me)
    bpy.data.meshes.remove(me)
    bmesh.ops.remove_doubles(out, verts=out.verts, dist=1e-4)
    out.verts.index_update()
    # faces that ended up on top of each other (two end caps meeting) are inside the wall: drop both
    seen = {}
    for f in list(out.faces):
        k = tuple(sorted(v.index for v in f.verts)); seen.setdefault(k, []).append(f)
    dup = [f for fs in seen.values() if len(fs) > 1 for f in fs]
    bmesh.ops.delete(out, geom=dup, context='FACES')
    bmesh.ops.recalc_face_normals(out, faces=out.faces)
    return out

def ring_levels(outer, inner, zs, caps=(True, True)):
    """Open wall strip along two matching paths, split at the given heights so it can weld to a grid wall."""
    bm = bmesh.new(); n = len(outer)
    O = [[bm.verts.new((p.x, p.y, z)) for z in zs] for p in outer]
    I = [[bm.verts.new((p.x, p.y, z)) for z in zs] for p in inner]
    for i in range(n-1):
        for k in range(len(zs)-1):
            bm.faces.new((O[i][k], O[i+1][k], O[i+1][k+1], O[i][k+1]))
            bm.faces.new((I[i+1][k], I[i][k], I[i][k+1], I[i+1][k+1]))
        bm.faces.new((O[i][-1], O[i+1][-1], I[i+1][-1], I[i][-1]))
        bm.faces.new((O[i+1][0], O[i][0], I[i][0], I[i+1][0]))
    for idx, on in ((0, caps[0]), (n-1, caps[1])):
        if on:
            for k in range(len(zs)-1): bm.faces.new((O[idx][k], O[idx][k+1], I[idx][k+1], I[idx][k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm
