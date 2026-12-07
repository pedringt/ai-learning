# State: a two-storey streamline art deco studio. Original design for Context Switch Town.
# Run inside Blender with BLIB set to the path of blib.py: exec(open('state_build.py').read(), {'BLIB': '.../blib.py'}).
# Then join each parts[...] list into state_front / state_back / state_sides / state_roof, box-project UVs (blib.box_uv),
# export the four as GLB (Y up, modifiers applied) and compress with gltfpack (command in ASSETS.md).
# Builds collection "State" with four joined pieces:
#   front (street wall, lifts away), back (garden wall, lifts away), sides (stays), roof (lifts away).
import bpy, bmesh, math
from mathutils import Vector, Matrix
exec(open(BLIB).read())

W, D, R, T, H = 8.0, 7.0, 1.1, 0.3, 6.6
hw, hd = W/2, D/2
SPLIT_F, SPLIT_B = -2.2, hd - T
clear_coll('State'); C = coll('State')
parts = {'front': [], 'back': [], 'sides': [], 'roof': []}
def add(piece, o): parts[piece].append(o); return o

def corner_path(off, yend=SPLIT_F, seg=10):
    r = R + off; pts = [Vector((-hw - off, yend))]
    for i in range(seg+1):
        a = math.pi + (math.pi/2)*i/seg; pts.append(Vector((-hw + R + r*math.cos(a), -hd + R + r*math.sin(a))))
    for i in range(seg+1):
        a = 1.5*math.pi + (math.pi/2)*i/seg; pts.append(Vector((hw - R + r*math.cos(a), -hd + R + r*math.sin(a))))
    pts.append(Vector((hw + off, yend)))
    return pts

# ---------- walls ----------
# openings: (x0, x1, z0, z1) on the front/back, (y0, y1, z0, z1) on the sides
DOOR = (-0.55, 0.55, 0.3, 2.75)
SHOP = [(-2.65, -1.35, 0.75, 2.55), (1.35, 2.65, 0.75, 2.55)]
UP = [(-2.6, -1.0, 3.8, 5.3), (1.0, 2.6, 3.8, 5.3)]
GB = (-0.45, 0.45, 3.35, 5.75)          # glass block strip above the entrance
SIDE = [(-0.9, 0.6, 0.9, 2.5), (-0.9, 0.6, 3.8, 5.3)]
BACKO = [(1.6, 2.6, 0.3, 2.4), (-2.6, -1.0, 0.9, 2.4), (-2.6, -1.0, 3.8, 5.3), (1.0, 2.6, 3.8, 5.3)]
PORT_A = math.radians(45); PORT_Z = 4.55; PORT_R = 0.32

def inside_inner(p, e=2e-3):
    x, y = p.x, p.y
    if abs(x) > hw-T+e or y > hd-T+e or y < -hd+T-e: return False
    if abs(x) > hw-R and y < -hd+R:
        return math.hypot(abs(x)-(hw-R), y-(-hd+R)) <= R-T+e
    return True
def wall_obj(name, bm, piece):
    for f in bm.faces: f.material_index = 1 if all(inside_inner(v.co) for v in f.verts) else 0
    o = add(piece, new_obj(name, bm, ['stucco', 'interior'], C)); add_bevel(o, 0.03, 3); return o
po, pi_ = corner_path(0), corner_path(-T)
FO = [DOOR] + SHOP + UP + [GB]
ZS = sorted(set([0, H] + [o[2] for o in FO] + [o[3] for o in FO]))
fr = merge_bms([ring_levels(po[:12], pi_[:12], ZS, (True, False)), ring_levels(po[12:], pi_[12:], ZS, (False, True)),
                holed_wall(-(hw-R), hw-R, 0, H, FO, T, lambda u, v, w: (u, -hd+w, v), end_caps=False)])
wall_obj('wall_front', fr, 'front')
for sx in (-1, 1):
    wall_obj('wall_side%d' % sx, holed_wall(SPLIT_F, SPLIT_B, 0, H, SIDE, T, lambda u, v, w, sx=sx: (sx*(hw-w), u, v)), 'sides')
wall_obj('wall_back', holed_wall(-hw, hw, 0, H, BACKO, T, lambda u, v, w: (u, hd-w, v)), 'back')

# ---------- trim, base, eyebrows, parapet ----------
def strip(path_out, path_in, z0, z1, name, material, piece, bev=0.02):
    o = add(piece, new_obj(name, ring_solid(path_out, path_in, z0, z1, closed=False), material, C)); add_bevel(o, bev); return o
# base band (darker, slightly proud) and coping, split the same way as the walls
for (nm, z0, z1, mt, out, inn) in [('base', 0, 0.42, 'base', 0.035, -0.02), ('coping', H-0.02, H+0.14, 'trim', 0.06, -T-0.04)]:
    strip(corner_path(out), corner_path(inn), z0, z1, nm+'_front', mt, 'front')
    for sx, piece in ((-1, 'sides'), (1, 'sides')):
        strip([Vector((sx*(hw+out), SPLIT_F)), Vector((sx*(hw+out), SPLIT_B))], [Vector((sx*(hw+inn), SPLIT_F)), Vector((sx*(hw+inn), SPLIT_B))], z0, z1, nm+'_side%d' % sx, mt, piece)
    strip([Vector((-hw-out, hd+out)), Vector((hw+out, hd+out))], [Vector((-hw-out, hd-T-0.04 if nm == 'coping' else hd+inn)), Vector((hw+out, hd-T-0.04 if nm == 'coping' else hd+inn))], z0, z1, nm+'_back', mt, 'back')

# the long ground-floor eyebrow wraps the rounded corners; three speed lines run round each corner
strip(corner_path(0.55, -1.4), corner_path(-0.05, -1.4), 2.88, 3.0, 'eyebrow_low', 'trim', 'front', 0.03)
for i, z in enumerate((1.15, 1.42, 1.69)):
    for sx in (-1, 1):
        seg = 10; pts_o = []; pts_i = []
        for k in range(seg+1):
            a = (math.pi + (math.pi/2)*k/seg) if sx < 0 else (1.5*math.pi + (math.pi/2)*k/seg)
            pts_o.append(Vector((sx*(hw-R) + (R+0.04)*math.cos(a), -hd+R + (R+0.04)*math.sin(a))))
            pts_i.append(Vector((sx*(hw-R) + (R-0.02)*math.cos(a), -hd+R + (R-0.02)*math.sin(a))))
        strip(pts_o, pts_i, z, z+0.09, 'speed%d_%d' % (i, sx), 'trim', 'front', 0.012)
for (x0, x1, z0, z1) in UP:
    add('front', box('brow_up', x1-x0+0.5, 0.45, 0.09, (x0+x1)/2, -hd-0.2, z1+0.22, 'trim', C, 0.02))
for sx in (-1, 1):
    y0, y1, z0, z1 = SIDE[1]; add('sides', box('brow_side', 0.4, y1-y0+0.5, 0.09, sx*(hw+0.18), (y0+y1)/2, z1+0.22, 'trim', C, 0.02))
for (x0, x1, z0, z1) in BACKO[2:]:
    add('back', box('brow_back', x1-x0+0.5, 0.4, 0.09, (x0+x1)/2, hd+0.18, z1+0.22, 'trim', C, 0.02))

# stepped parapet over the centre of the front, with three fins on top
add('front', box('step1', 5.0, T+0.12, 0.55, 0, -hd+T/2-0.06, H+0.14+0.275, 'stucco', C, 0.03))
add('front', box('step1_cap', 5.1, T+0.22, 0.1, 0, -hd+T/2-0.06, H+0.69+0.05, 'trim', C, 0.02))
add('front', box('step2', 3.2, T+0.2, 0.6, 0, -hd+T/2-0.1, H+0.79+0.3, 'stucco', C, 0.03))
add('front', box('step2_cap', 3.3, T+0.3, 0.1, 0, -hd+T/2-0.1, H+1.39+0.05, 'trim', C, 0.02))
for fx, top in ((-0.5, 8.55), (0, 8.95), (0.5, 8.55)):
    add('front', box('fin', 0.14, 0.42, top-(H+1.49), fx, -hd+0.05, (top+H+1.49)/2, 'trim', C, 0.03))
    add('front', box('fin_edge', 0.06, 0.06, top-(H+1.49)-0.1, fx, -hd-0.17, (top+H+1.49)/2-0.05, 'accent', C, 0.0))

# entrance canopy with a rounded front and a navy fascia
cw, cd, cr = 2.8, 1.2, 0.45
pts = [Vector((cw/2, -hd+0.05))]
for k in range(7): a = -math.pi/2*k/6; pts.append(Vector((cw/2-cr + cr*math.cos(a), -hd-cd+cr + cr*math.sin(a))))
for k in range(7): a = -math.pi/2 - math.pi/2*k/6; pts.append(Vector((-cw/2+cr + cr*math.cos(a), -hd-cd+cr + cr*math.sin(a))))
pts.append(Vector((-cw/2, -hd+0.05)))
pts.reverse()
o = add('front', new_obj('canopy', prism(pts, 2.86, 3.04), 'trim', C)); add_bevel(o, 0.02)
o = add('front', new_obj('canopy_band', ring_solid([Vector((p.x*1.01, p.y-0.012)) for p in pts[1:-1]], [Vector((p.x*0.99, p.y+0.02)) for p in pts[1:-1]], 2.82, 2.9, closed=False), 'accent', C))

# ---------- windows ----------
def window_front(x0, x1, z0, z1, y_face, piece, bars=(), mull=(), facing=-1, glass='glass'):
    """Frame recessed 0.12 into the wall, glass, horizontal bars, a trim sill. facing -1 = front (-Y), +1 = back."""
    w, h = x1-x0, z1-z0; cx, cz = (x0+x1)/2, (z0+z1)/2; y = y_face - facing*0.12
    f = 0.06
    for (sx_, sy_, sz_, px, pz) in ((w, 0.08, f, cx, z0+f/2), (w, 0.08, f, cx, z1-f/2), (f, 0.08, h, x0+f/2, cz), (f, 0.08, h, x1-f/2, cz)):
        add(piece, box('frame', sx_, sy_, sz_, px, y, pz, 'frame', C, 0.008, 1))
    for bz in bars: add(piece, box('bar', w-0.1, 0.05, 0.035, cx, y+facing*0.02, bz, 'frame', C, 0.0))
    for bx in mull: add(piece, box('mull', 0.045, 0.06, h-0.1, bx, y+facing*0.02, cz, 'frame', C, 0.0))
    add(piece, box('glass', w-0.08, 0.02, h-0.08, cx, y, cz, glass, C, 0.0))
    add(piece, box('sill', w+0.16, 0.2, 0.07, cx, y_face+facing*0.06, z0-0.035, 'trim', C, 0.015))
def window_side(y0, y1, z0, z1, sx, bars=()):
    w, h = y1-y0, z1-z0; cy, cz = (y0+y1)/2, (z0+z1)/2; x = sx*(hw-0.12); f = 0.06
    for (sx_, sy_, sz_, py, pz) in ((0.08, w, f, cy, z0+f/2), (0.08, w, f, cy, z1-f/2), (0.08, f, h, y0+f/2, cz), (0.08, f, h, y1-f/2, cz)):
        add('sides', box('frame', sx_, sy_, sz_, x, py, pz, 'frame', C, 0.008, 1))
    for bz in bars: add('sides', box('bar', 0.05, w-0.1, 0.035, x+sx*0.02, cy, bz, 'frame', C, 0.0))
    add('sides', box('glass', 0.02, w-0.08, h-0.08, x, cy, cz, 'glass', C, 0.0))
    add('sides', box('sill', 0.2, w+0.16, 0.07, sx*(hw+0.06), cy, z0-0.035, 'trim', C, 0.015))

for (x0, x1, z0, z1) in SHOP: window_front(x0, x1, z0, z1, -hd, 'front', bars=(2.15,), mull=((x0+x1)/2,))
for (x0, x1, z0, z1) in UP: window_front(x0, x1, z0, z1, -hd, 'front', bars=(4.3, 4.8))
for sx in (-1, 1):
    window_side(*SIDE[0], sx, bars=(1.95,)); window_side(*SIDE[1], sx, bars=(4.3, 4.8))
for (x0, x1, z0, z1) in BACKO[1:]: window_front(x0, x1, z0, z1, hd, 'back', bars=((z0+z1)/2,), facing=1)

# glass block strip: 4 x 12 bevelled blocks set in a white surround
x0, x1, z0, z1 = GB; nx, nz = 4, 12; bw, bh = (x1-x0)/nx, (z1-z0)/nz
for i in range(nx):
    for k in range(nz):
        add('front', box('gblock', bw-0.012, 0.1, bh-0.012, x0+bw*(i+0.5), -hd+0.15, z0+bh*(k+0.5), 'glassblock', C, 0.018, 2))
add('front', box('gb_sill', x1-x0+0.2, 0.18, 0.07, 0, -hd-0.05, z0-0.035, 'trim', C, 0.015))

# portholes: chrome ring and glass
for sx in (-1, 1):
    a = math.pi + PORT_A if sx < 0 else 1.5*math.pi + (math.pi/2 - PORT_A)
    nx_, ny_ = math.cos(a), math.sin(a)
    cx = sx*(hw-R) + (R-0.1)*nx_; cy = -hd+R + (R-0.1)*ny_
    tor = bmesh.new();
    # a torus as the chrome rim
    seg, rs, rr = 28, 8, 0.045
    rings = []
    for i in range(seg):
        th = 2*math.pi*i/seg; ring = []
        for j in range(rs):
            ph = 2*math.pi*j/rs
            ring.append(tor.verts.new(((PORT_R+rr*math.cos(ph))*math.cos(th), rr*math.sin(ph), (PORT_R+rr*math.cos(ph))*math.sin(th))))
        rings.append(ring)
    for i in range(seg):
        for j in range(rs):
            tor.faces.new((rings[i][j], rings[(i+1)%seg][j], rings[(i+1)%seg][(j+1)%rs], rings[i][(j+1)%rs]))
    rim = add('front', new_obj('port_rim', tor, 'frame', C))
    for p in rim.data.polygons: p.use_smooth = True
    rim.rotation_euler = (0, 0, a - 1.5*math.pi); rim.location = (sx*(hw-R) + (R+0.02)*nx_, -hd+R + (R+0.02)*ny_, PORT_Z)
    gl = add('front', cyl('port_glass', PORT_R, 0.02, 0, 0, 0, 'glass', C, axis='Y', segs=24))
    gl.rotation_euler = (0, 0, a - 1.5*math.pi); gl.location = (sx*(hw-R) + (R+0.005)*nx_, -hd+R + (R+0.005)*ny_, PORT_Z)

# ---------- doors and steps ----------
x0, x1, z0, z1 = DOOR; yd = -hd + 0.2
for (sx_, sz_, px, pz) in ((x1-x0, 0.07, 0, z1-0.035), (0.07, z1-z0, x0+0.035, (z0+z1)/2), (0.07, z1-z0, x1-0.035, (z0+z1)/2), (x1-x0, 0.06, 0, 2.42)):
    add('front', box('dframe', sx_, 0.1, sz_, px, yd, pz, 'frame', C, 0.008, 1))
add('front', box('door_glass', 0.86, 0.03, 1.8, 0, yd, 1.38, 'glass', C, 0.0))
add('front', box('door_kick', 0.96, 0.05, 0.22, 0, yd-0.01, 0.42, 'accent', C, 0.005))
add('front', box('door_rail', 0.96, 0.05, 0.06, 0, yd-0.01, 2.36, 'frame', C, 0.0))
add('front', box('transom', 1.0, 0.03, 0.26, 0, yd, 2.59, 'glass', C, 0.0))
add('front', cyl('push_bar', 0.022, 0.8, 0, yd-0.07, 1.05, 'frame', C, axis='X', segs=10))
for bx in (-0.38, 0.38): add('front', box('bar_post', 0.03, 0.07, 0.03, bx, yd-0.04, 1.05, 'frame', C, 0.0))
def stadium(w, d, r, y_back):
    pts = [Vector((w/2, y_back))]
    for k in range(7): a = -math.pi/2*k/6; pts.append(Vector((w/2-r + r*math.cos(a), y_back-d+r + r*math.sin(a))))
    for k in range(7): a = -math.pi/2 - math.pi/2*k/6; pts.append(Vector((-w/2+r + r*math.cos(a), y_back-d+r + r*math.sin(a))))
    pts.append(Vector((-w/2, y_back))); pts.reverse(); return pts
for (w, d, z0, z1) in ((2.8, 0.75, 0.0, 0.15), (2.3, 0.4, 0.15, 0.3)):
    o = add('front', new_obj('step', prism(stadium(w, d, 0.3, -hd+0.25), z0, z1), 'terrazzo', C)); add_bevel(o, 0.015)
add('front', box('threshold', 1.2, 0.5, 0.3, 0, -hd+0.1, 0.15, 'terrazzo', C, 0.01))
# back door: solid navy with a small window
x0, x1, z0, z1 = BACKO[0]; yb = hd - 0.15
add('back', box('bdoor', x1-x0-0.1, 0.06, z1-z0-0.05, (x0+x1)/2, yb, (z0+z1)/2, 'door', C, 0.01))
add('back', box('bdoor_win', 0.4, 0.07, 0.5, (x0+x1)/2, yb+0.01, 1.85, 'glass', C, 0.0))
add('back', cyl('bknob', 0.04, 0.08, (x0+x1)/2-0.35, yb+0.06, 1.05, 'frame', C, axis='Y', segs=10))
add('back', box('bstep', x1-x0+0.6, 0.6, 0.3, (x0+x1)/2, hd+0.3, 0.15, 'base', C, 0.015))

# ---------- floor, roof, services ----------
fl = add('sides', new_obj('floor', prism([Vector((-hw+T, hd-T)), Vector((-hw+T, SPLIT_F))] + [p for p in corner_path(-T)[1:-1]] + [Vector((hw-T, SPLIT_F)), Vector((hw-T, hd-T))], 0.1, 0.3), 'terrazzo', C))
add('roof', new_obj('deck', prism([Vector((-hw+T, hd-T)), Vector((-hw+T, SPLIT_F))] + [p for p in corner_path(-T)[1:-1]] + [Vector((hw-T, SPLIT_F)), Vector((hw-T, hd-T))], 6.0, 6.2), 'roof', C))
add('roof', box('ac', 1.3, 0.9, 0.8, 1.6, 1.4, 6.6, 'metal', C, 0.03))
add('roof', cyl('ac_fan', 0.32, 0.06, 1.6, 1.4, 7.02, 'accent', C, segs=20))
add('roof', box('hatch', 0.9, 0.9, 0.3, -1.8, 1.8, 6.35, 'trim', C, 0.03))
for (vx, vy) in ((-2.6, -0.6), (-0.4, 2.2)):
    add('roof', cyl('vent', 0.08, 0.7, vx, vy, 6.55, 'metal', C, segs=12))
    add('roof', cyl('vent_cap', 0.15, 0.08, vx, vy, 6.94, 'metal', C, segs=12, r2=0.05))
# downpipes with scuppers near the back corners, a conduit and meter box on the right side, a louvred vent on the left
for sx in (-1, 1):
    add('sides', box('scupper', 0.3, 0.3, 0.25, sx*(hw+0.12), 2.6, 6.2, 'metal', C, 0.02))
    add('sides', cyl('downpipe', 0.055, 6.0, sx*(hw+0.1), 2.6, 3.1, 'metal', C, segs=10))
    add('sides', cyl('shoe', 0.055, 0.25, sx*(hw+0.17), 2.6, 0.15, 'metal', C, axis='X', segs=10))
    for z in (1.5, 3.5, 5.5): add('sides', box('bracket', 0.14, 0.04, 0.04, sx*(hw+0.05), 2.6, z, 'metal', C, 0.0))
add('sides', cyl('conduit', 0.025, 5.2, hw+0.05, 1.6, 3.4, 'metal', C, segs=8))
add('sides', box('meter', 0.18, 0.5, 0.65, hw+0.09, 1.6, 1.15, 'metal', C, 0.02))
add('sides', box('louvre', 0.08, 0.6, 0.45, -hw-0.04, 1.8, 2.0, 'metal', C, 0.01))
for k in range(5): add('sides', box('slat', 0.06, 0.56, 0.03, -hw-0.08, 1.8, 1.82+k*0.09, 'accent', C, 0.0))

finalize([o for v in parts.values() for o in v])
result = {k: len(v) for k, v in parts.items()}
