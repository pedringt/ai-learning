# Parametric Miami art deco building generator for Context Switch Town (run inside Blender, after blib.py).
# build(spec) makes a collection named spec['name'] holding four joined objects:
#   <name>_front (street wall, lifts away), <name>_back (garden wall), <name>_sides (stays), <name>_roof (lifts away).
# Blender axes: X across the front, -Y = front, Z up, metres. Original designs; nothing taken from any game or real building.
import bpy, bmesh, math
from mathutils import Vector, Matrix

T = 0.3      # wall thickness
FLOOR = 0.3  # finished floor height above the pavement

def build(S):
    name = S['name']; W, D, H = S['W'], S['D'], S['H']; R = S.get('R', 0.0)
    hw, hd = W/2, D/2
    SPLIT_F = -hd + (R + 0.4 if R > 0 else T); SPLIT_B = hd - T
    WRAP_END = SPLIT_F if R > 0 else -hd + T + 0.3   # where bands that wrap the front hand over to the side pieces
    clear_coll(name); C = coll(name)
    parts = {'front': [], 'back': [], 'sides': [], 'roof': []}
    def add(piece, o): parts[piece].append(o); return o
    def B(piece, nm, sx, sy, sz, cx, cy, cz, m, bev=0.02, segs=2): return add(piece, box(nm, sx, sy, sz, cx, cy, cz, m, C, bev, segs))
    def CY(piece, nm, r, depth, cx, cy, cz, m, axis='Z', segs=16, r2=None): return add(piece, cyl(nm, r, depth, cx, cy, cz, m, C, axis=axis, segs=segs, r2=r2))

    def corner_path(off, yend=SPLIT_F, seg=10):
        if R <= 0:
            return [Vector((-hw-off, yend)), Vector((-hw-off, -hd-off)), Vector((hw+off, -hd-off)), Vector((hw+off, yend))]
        r = R + off; pts = [Vector((-hw-off, yend))]
        for i in range(seg+1):
            a = math.pi + (math.pi/2)*i/seg; pts.append(Vector((-hw+R + r*math.cos(a), -hd+R + r*math.sin(a))))
        for i in range(seg+1):
            a = 1.5*math.pi + (math.pi/2)*i/seg; pts.append(Vector((hw-R + r*math.cos(a), -hd+R + r*math.sin(a))))
        pts.append(Vector((hw+off, yend)))
        return pts
    def strip(pout, pin, z0, z1, nm, m, piece, bev=0.02):
        o = add(piece, new_obj(nm, ring_solid(pout, pin, z0, z1, closed=False), m, C)); add_bevel(o, bev); return o
    def wrap(off, inn, z0, z1, nm, m, bev=0.02, yend=None):
        """A band that follows the front and both corners."""
        return strip(corner_path(off, WRAP_END if yend is None else yend), corner_path(inn, WRAP_END if yend is None else yend), z0, z1, nm, m, 'front', bev)

    # ---------- walls ----------
    rect = lambda o: (o['x0'], o['x1'], o['z0'], o['z1'])
    FO = [rect(o) for o in S.get('front', [])]; BO = [rect(o) for o in S.get('back', [])]
    LO = [rect(o) for o in S.get('left', S.get('sides', []))]; RO = [rect(o) for o in S.get('right', S.get('sides', []))]
    def inside_inner(p, e=2e-3):
        x, y = p.x, p.y
        if abs(x) > hw-T+e or y > hd-T+e or y < -hd+T-e: return False
        if R > 0 and abs(x) > hw-R and y < -hd+R: return math.hypot(abs(x)-(hw-R), y-(-hd+R)) <= R-T+e
        return True
    def wall_obj(nm, bm, piece):
        for f in bm.faces: f.material_index = 1 if all(inside_inner(v.co) for v in f.verts) else 0
        o = add(piece, new_obj(nm, bm, ['stucco', 'interior'], C)); add_bevel(o, 0.03, 3); return o
    if R > 0:
        po, pi_ = corner_path(0), corner_path(-T)
        ZS = sorted(set([0, H] + [o[2] for o in FO] + [o[3] for o in FO]))
        fr = merge_bms([ring_levels(po[:12], pi_[:12], ZS, (True, False)), ring_levels(po[12:], pi_[12:], ZS, (False, True)),
                        holed_wall(-(hw-R), hw-R, 0, H, FO, T, lambda u, v, w: (u, -hd+w, v), end_caps=False)])
    else:
        fr = holed_wall(-hw, hw, 0, H, FO, T, lambda u, v, w: (u, -hd+w, v))
    wall_obj('wall_front', fr, 'front')
    wall_obj('wall_left', holed_wall(SPLIT_F, SPLIT_B, 0, H, LO, T, lambda u, v, w: (-(hw-w), u, v)), 'sides')
    wall_obj('wall_right', holed_wall(SPLIT_F, SPLIT_B, 0, H, RO, T, lambda u, v, w: (hw-w, u, v)), 'sides')
    wall_obj('wall_back', holed_wall(-hw, hw, 0, H, BO, T, lambda u, v, w: (u, hd-w, v)), 'back')

    # ---------- base band and coping ----------
    for (nm, z0, z1, mt, out, inn) in [('base', 0, 0.42, 'base', 0.035, -0.02), ('coping', H-0.02, H+0.14, 'trim', 0.06, -T-0.04)]:
        wrap(out, inn, z0, z1, nm+'_front', mt)
        for sx in (-1, 1):
            strip([Vector((sx*(hw+out), WRAP_END)), Vector((sx*(hw+out), SPLIT_B))], [Vector((sx*(hw+inn), WRAP_END)), Vector((sx*(hw+inn), SPLIT_B))], z0, z1, nm+'_side', mt, 'sides')
        yin = hd-T-0.04 if nm == 'coping' else hd+inn
        strip([Vector((-hw-out, hd+out)), Vector((hw+out, hd+out))], [Vector((-hw-out, yin)), Vector((hw+out, yin))], z0, z1, nm+'_back', mt, 'back')
    for z in S.get('eyebrows', []): wrap(0.55, -0.05, z, z+0.12, 'eyebrow', 'trim', 0.03, yend=SPLIT_F+0.8 if R > 0 else -hd+0.6)
    for z in S.get('bands', []): wrap(0.04, -0.02, z, z+0.09, 'band', 'trim', 0.012)
    if R > 0:
        for z in S.get('speed', []):
            for sx in (-1, 1):
                seg = 10; po_ = []; pi2 = []
                for k in range(seg+1):
                    a = (math.pi + (math.pi/2)*k/seg) if sx < 0 else (1.5*math.pi + (math.pi/2)*k/seg)
                    po_.append(Vector((sx*(hw-R) + (R+0.04)*math.cos(a), -hd+R + (R+0.04)*math.sin(a))))
                    pi2.append(Vector((sx*(hw-R) + (R-0.02)*math.cos(a), -hd+R + (R-0.02)*math.sin(a))))
                strip(po_, pi2, z, z+0.09, 'speed', 'trim', 'front', 0.012)
        pz = S.get('porthole')
        if pz:
            PR = 0.32
            for sx in (-1, 1):
                a = math.pi + math.pi/4 if sx < 0 else 1.5*math.pi + math.pi/4
                nx_, ny_ = math.cos(a), math.sin(a)
                tor = bmesh.new(); seg, rs, rr = 28, 8, 0.045; rings = []
                for i in range(seg):
                    th = 2*math.pi*i/seg
                    rings.append([tor.verts.new(((PR+rr*math.cos(2*math.pi*j/rs))*math.cos(th), rr*math.sin(2*math.pi*j/rs), (PR+rr*math.cos(2*math.pi*j/rs))*math.sin(th))) for j in range(rs)])
                for i in range(seg):
                    for j in range(rs): tor.faces.new((rings[i][j], rings[(i+1) % seg][j], rings[(i+1) % seg][(j+1) % rs], rings[i][(j+1) % rs]))
                rim = add('front', new_obj('port_rim', tor, 'frame', C))
                for p in rim.data.polygons: p.use_smooth = True
                rim.rotation_euler = (0, 0, a - 1.5*math.pi); rim.location = (sx*(hw-R) + (R+0.02)*nx_, -hd+R + (R+0.02)*ny_, pz)
                gl = CY('front', 'port_glass', PR, 0.02, 0, 0, 0, 'glass', axis='Y', segs=24)
                gl.rotation_euler = (0, 0, a - 1.5*math.pi); gl.location = (sx*(hw-R) + (R+0.005)*nx_, -hd+R + (R+0.005)*ny_, pz)

    # ---------- openings: windows, glass block, doors ----------
    def fitting(o, face):
        """face: 'front' | 'back' | 'left' | 'right'. u runs along the wall, the frame sits 0.12 into it."""
        u0, u1, z0, z1 = rect(o); w, h = u1-u0, z1-z0; cu, cz = (u0+u1)/2, (z0+z1)/2; kind = o.get('kind', 'win')
        piece = {'front': 'front', 'back': 'back', 'left': 'sides', 'right': 'sides'}[face]
        if face in ('front', 'back'):
            fs = -1 if face == 'front' else 1; yf = fs*hd
            P = lambda u, d, z: (u, yf - fs*d, z); SZ = lambda a, t, b: (a, t, b)       # d = depth into the wall
        else:
            fs = -1 if face == 'left' else 1; xf = fs*hw
            P = lambda u, d, z: (xf - fs*d, u, z); SZ = lambda a, t, b: (t, a, b)
        def bx(nm, a, t, b, u, d, z, m, bev=0.008, segs=1): return B(piece, nm, *SZ(a, t, b), *P(u, d, z), m, bev, segs)
        if kind == 'gb':   # glass block panel
            nx = max(1, round(w/0.24)); nz = max(1, round(h/0.24)); bw, bh = w/nx, h/nz
            for i in range(nx):
                for k in range(nz): bx('gblock', bw-0.012, 0.1, bh-0.012, u0+bw*(i+0.5), 0.15, z0+bh*(k+0.5), 'glassblock', 0.018, 2)
            bx('sill', w+0.2, 0.18, 0.07, cu, -0.05, z0-0.035, 'trim', 0.015, 2); return
        if kind in ('door', 'ddoor'):
            d = 0.2; f = 0.07
            for (a, b, u, z) in ((w, f, cu, z1-f/2), (f, h, u0+f/2, cz), (f, h, u1-f/2, cz), (w, 0.06, cu, z1-0.33)): bx('dframe', a, 0.1, b, u, d, z, 'frame')
            leaves = [(u0+f, u1-f)] if kind == 'door' else [(u0+f, cu-0.02), (cu+0.02, u1-f)]
            if kind == 'ddoor': bx('dmull', 0.05, 0.1, h-0.36, cu, d, z0+(h-0.36)/2, 'frame')
            for (a0, a1) in leaves:
                lw = a1-a0; lc = (a0+a1)/2
                bx('door_glass', lw-0.04, 0.03, h-0.6, lc, d, z0+0.22+(h-0.6)/2, 'glass', 0)
                bx('door_kick', lw, 0.05, 0.22, lc, d+0.01, z0+0.11, 'accent', 0.005)
                bar = CY(piece, 'push_bar', 0.022, lw-0.2, 0, 0, 0, 'frame', axis='X' if face in ('front', 'back') else 'Y', segs=10); bar.location = P(lc, d+0.07, z0+0.78)
            bx('transom', w-0.14, 0.03, 0.24, cu, d, z1-0.19, 'glass', 0)
            return
        if kind == 'bdoor':
            bx('bdoor', w-0.1, 0.06, h-0.05, cu, 0.15, cz, 'door', 0.01); bx('bdoor_win', 0.4, 0.07, 0.5, cu, 0.14, z0+1.55, 'glass', 0)
            k = CY(piece, 'bknob', 0.04, 0.08, 0, 0, 0, 'frame', axis='Y' if face in ('front', 'back') else 'X', segs=10); k.location = P(cu-0.35, 0.09, z0+0.75)
            bx('bstep', w+0.6, 0.6, FLOOR, cu, -0.3, FLOOR/2, 'base', 0.015, 2); return
        # window
        d = 0.12; f = 0.06
        for (a, b, u, z) in ((w, f, cu, z0+f/2), (w, f, cu, z1-f/2), (f, h, u0+f/2, cz), (f, h, u1-f/2, cz)): bx('frame', a, 0.08, b, u, d, z, 'frame')
        for bz in o.get('bars', []): bx('bar', w-0.1, 0.05, 0.035, cu, d-0.02, bz, 'frame', 0)
        for bu in o.get('mull', []): bx('mull', 0.045, 0.06, h-0.1, bu, d-0.02, cz, 'frame', 0)
        bx('glass', w-0.08, 0.02, h-0.08, cu, d, cz, 'glass', 0)
        bx('sill', w+0.16, 0.2, 0.07, cu, -0.06, z0-0.035, 'trim', 0.015, 2)
        if o.get('brow'): bx('brow', w+0.5, 0.45, 0.09, cu, -0.2, z1+0.22, 'trim', 0.02, 2)
    for o in S.get('front', []): fitting(o, 'front')
    for o in S.get('back', []): fitting(o, 'back')
    for o in S.get('left', S.get('sides', [])): fitting(o, 'left')
    for o in S.get('right', S.get('sides', [])): fitting(o, 'right')

    # ---------- parapet steps and fins ----------
    z = H + 0.14; sd = S.get('step_depth', T+0.12); k = 0
    for (sw, sh) in S.get('steps', []):
        dd = sd - k*S.get('step_shrink', 0.0); yc = -hd + dd/2 - 0.06 - k*0.02 + k*S.get('step_shrink', 0.0)/2*0
        B('front' if sd < 1 else 'roof', 'step', sw, dd, sh, 0, yc, z+sh/2, 'stucco', 0.03)
        B('front' if sd < 1 else 'roof', 'step_cap', sw+0.1, dd+0.1, 0.1, 0, yc, z+sh+0.05, 'trim', 0.02)
        z += sh + 0.1; k += 1
    top_of_steps = z
    for (fx, ftop) in S.get('fins', []):
        B('front', 'fin', 0.14, 0.42, ftop-z, fx, -hd+0.05, (ftop+z)/2, 'trim', 0.03)
        B('front', 'fin_edge', 0.06, 0.06, ftop-z-0.1, fx, -hd-0.17, (ftop+z)/2-0.05, S.get('fin_edge', 'accent'), 0)

    # ---------- canopy and entrance steps ----------
    def stadium(w, d, r, y_back):
        pts = [Vector((w/2, y_back))]
        for k in range(7): a = -math.pi/2*k/6; pts.append(Vector((w/2-r + r*math.cos(a), y_back-d+r + r*math.sin(a))))
        for k in range(7): a = -math.pi/2 - math.pi/2*k/6; pts.append(Vector((-w/2+r + r*math.cos(a), y_back-d+r + r*math.sin(a))))
        pts.append(Vector((-w/2, y_back))); pts.reverse(); return pts
    cn = S.get('canopy')
    if cn:
        pts = stadium(cn['w'], cn['d'], cn.get('r', 0.45), -hd+0.05); th = cn.get('t', 0.18)
        o = add('front', new_obj('canopy', prism(pts, cn['z'], cn['z']+th), 'trim', C)); add_bevel(o, 0.02)
        add('front', new_obj('canopy_band', ring_solid([Vector((p.x*1.01, p.y-0.012)) for p in pts[1:-1]], [Vector((p.x*0.99, p.y+0.02)) for p in pts[1:-1]], cn['z']-0.04, cn['z']+0.04, closed=False), cn.get('band', 'accent'), C))
        for px in cn.get('posts', []):
            CY('front', 'post', 0.06, cn['z']-0.0, px, -hd-cn['d']+0.35, cn['z']/2, 'frame', segs=12)
            CY('front', 'post_foot', 0.11, 0.05, px, -hd-cn['d']+0.35, 0.025, 'frame', segs=12)
    st = S.get('stoop', {'w': 2.8})
    if st:
        for (w_, d_, z0, z1) in ((st['w'], st.get('d', 0.75), 0.0, 0.15), (st['w']-0.5, st.get('d', 0.75)-0.35, 0.15, 0.3)):
            o = add('front', new_obj('stoop', prism(stadium(w_, d_, 0.3, -hd+0.25), z0, z1), 'terrazzo', C)); add_bevel(o, 0.015)
        B('front', 'threshold', st['w']-1.4, 0.5, FLOOR, 0, -hd+0.1, FLOOR/2, 'terrazzo', 0.01)

    # ---------- floor, roof deck, roof kit, services ----------
    inner = [Vector((-hw+T, hd-T)), Vector((-hw+T, SPLIT_F))] + [p for p in corner_path(-T)[1:-1]] + [Vector((hw-T, SPLIT_F)), Vector((hw-T, hd-T))]
    add('sides', new_obj('floor', prism(inner, 0.1, FLOOR), S.get('floor', 'terrazzo'), C))
    add('roof', new_obj('deck', prism(inner, H-0.6, H-0.4), 'roof', C))
    rk = S.get('roofkit', 1)
    ax, ay = S.get('ac', (hw*0.4, hd*0.4))
    B('roof', 'ac', 1.3, 0.9, 0.8, ax, ay, H, 'metal', 0.03); CY('roof', 'ac_fan', 0.32, 0.06, ax, ay, H+0.42, 'accent', segs=20)
    B('roof', 'hatch', 0.9, 0.9, 0.3, -hw*0.45, hd*0.5, H-0.25, 'trim', 0.03)
    for (vx, vy) in ((-hw*0.65, -hd*0.1), (-hw*0.1, hd*0.62)):
        CY('roof', 'vent', 0.08, 0.7, vx, vy, H-0.05, 'metal', segs=12); CY('roof', 'vent_cap', 0.15, 0.08, vx, vy, H+0.34, 'metal', segs=12, r2=0.05)
    py = hd - 0.9
    for sx in (-1, 1):
        B('sides', 'scupper', 0.3, 0.3, 0.25, sx*(hw+0.12), py, H-0.4, 'metal', 0.02)
        CY('sides', 'downpipe', 0.055, H-0.6, sx*(hw+0.1), py, (H-0.6)/2+0.1, 'metal', segs=10)
        CY('sides', 'shoe', 0.055, 0.25, sx*(hw+0.17), py, 0.15, 'metal', axis='X', segs=10)
        for zz in [1.5 + 2*i for i in range(int((H-1.5)//2)+1)]: B('sides', 'bracket', 0.14, 0.04, 0.04, sx*(hw+0.05), py, zz, 'metal', 0)
    CY('sides', 'conduit', 0.025, H-1.4, hw+0.05, py-1.0, (H-1.4)/2+0.8, 'metal', segs=8)
    B('sides', 'meter', 0.18, 0.5, 0.65, hw+0.09, py-1.0, 1.15, 'metal', 0.02)
    B('sides', 'louvre', 0.08, 0.6, 0.45, -hw-0.04, py-0.8, 2.0, 'metal', 0.01)
    for k2 in range(5): B('sides', 'slat', 0.06, 0.56, 0.03, -hw-0.08, py-0.8, 1.82+k2*0.09, 'accent', 0)

    ctx = dict(S=S, C=C, add=add, B=B, CY=CY, strip=strip, wrap=wrap, corner_path=corner_path, stadium=stadium, hw=hw, hd=hd, H=H, R=R, top=top_of_steps, SPLIT_F=SPLIT_F)
    if S.get('extra'): S['extra'](ctx)

    # ---------- finish: apply modifiers, join each piece, world-scale UVs ----------
    out = {}
    for k_, objs in parts.items():
        finalize(objs)
        a = objs[0]
        if len(objs) > 1:
            with bpy.context.temp_override(active_object=a, object=a, selected_objects=objs, selected_editable_objects=objs): bpy.ops.object.join()
        a.name = name + '_' + k_; a.data.name = a.name; box_uv(a, 0.5)
        out[k_] = sum(len(p.vertices)-2 for p in a.data.polygons)
    return out
