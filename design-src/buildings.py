# The town's other buildings, as specs for deco.build(). Run inside Blender after blib.py and deco.py:
#   g = {}; exec(open('blib.py').read(), g); exec(open('deco.py').read(), g); exec(open('buildings.py').read(), g)
#   g['build_all']()            # or g['build'](g['SPECS']['taste'])
# Original designs in the Miami art deco tradition. Names and signs are added by the page, not modelled.
import math
from mathutils import Vector

def W_(x0, x1, z0, z1, **k): return dict(kind='win', x0=x0, x1=x1, z0=z0, z1=z1, **k)
def O_(kind, x0, x1, z0, z1, **k): return dict(kind=kind, x0=x0, x1=x1, z0=z0, z1=z1, **k)
def two_storey_sides(lo=(0.9, 2.5), up=(3.8, 5.3)):
    return [W_(-0.9, 0.6, lo[0], lo[1], bars=[(lo[0]+lo[1])/2+0.25]), W_(-0.9, 0.6, up[0], up[1], bars=[up[0]+0.5, up[0]+1.0], brow=True)]
def one_storey_sides(): return [W_(-0.9, 0.7, 1.0, 2.4, bars=[1.9], brow=True)]

# ---- Tastemake: a small cinema. Marquee with lit faces, poster cases, neon fins. ----
def taste_extra(c):
    B, CY, add, hd, H = c['B'], c['CY'], c['add'], c['hd'], c['H']
    # wedge marquee: a deep canopy whose three faces are light boxes
    mw, md, z0, z1 = 5.2, 1.9, 2.95, 3.75
    pts = [Vector((-mw/2, -hd+0.05)), Vector((-mw/2+0.9, -hd-md)), Vector((mw/2-0.9, -hd-md)), Vector((mw/2, -hd+0.05))]
    o = add('front', new_obj('marquee', prism(pts, z0, z1), 'dark', c['C'])); add_bevel(o, 0.03)
    def face(p0, p1, nm):
        d = (p1-p0); L = d.length; n = Vector((d.y, -d.x)).normalized(); mid = (p0+p1)/2 + n*0.03
        b = B('front', nm, L-0.3, 0.05, z1-z0-0.22, 0, 0, 0, 'lightbox', 0.01); b.rotation_euler = (0, 0, math.atan2(d.y, d.x)); b.location = (mid.x, mid.y, (z0+z1)/2)
        for zz in (z0+0.06, z1-0.06):
            t = B('front', 'mq_neon', L-0.1, 0.05, 0.05, 0, 0, 0, 'neon_a', 0); t.rotation_euler = (0, 0, math.atan2(d.y, d.x)); t.location = (mid.x+n.x*0.02, mid.y+n.y*0.02, zz)
    face(pts[1], pts[2], 'mq_front'); face(pts[0], pts[1], 'mq_left'); face(pts[2], pts[3], 'mq_right')
    for i in range(9):   # bulbs under the marquee's front edge
        add('front', cyl('bulb', 0.05, 0.05, -1.6+i*0.4, -hd-md+0.25, z0-0.03, 'lightbox', c['C'], segs=8))
    for sx in (-1, 1):   # poster cases either side of the doors
        B('front', 'case', 0.95, 0.08, 1.45, sx*2.25, -hd-0.04, 1.75, 'frame', 0.015)
        B('front', 'poster', 0.8, 0.09, 1.3, sx*2.25, -hd-0.05, 1.75, 'poster_a' if sx < 0 else 'poster_b', 0)
        B('front', 'case_light', 0.95, 0.1, 0.06, sx*2.25, -hd-0.08, 2.52, 'lightbox', 0)
    # vertical neon ribs up the facade and along the fins
    for x, col in ((2.75, 'neon_a'), (3.0, 'neon_b')):
        B('front', 'rib_neon', 0.05, 0.05, H-4.2, x, -hd-0.03, 4.0+(H-4.2)/2, col, 0)
    for x in (-1.5, 1.5): B('front', 'rib', 0.16, 0.1, H-3.9, x, -hd-0.04, 3.85+(H-3.9)/2, 'trim', 0.02)
    # an old picture-house front: a tall blade sign standing out from the facade, bulbs along its edge and round the marquee,
    # and a ticket booth under the marquee between the doors
    bz0, bz1, bd, BX = 3.0, 10.2, 0.95, -2.78   # beside the marquee, clear of the roof sign
    B('front', 'blade', 0.26, bd, bz1-bz0, BX, -hd-bd/2+0.05, (bz0+bz1)/2, 'dark', 0.03)
    for sx in (-1, 1):
        B('front', 'blade_face', 0.03, bd-0.3, bz1-bz0-0.7, BX+sx*0.135, -hd-bd/2+0.05, (bz0+bz1)/2, 'lightbox', 0.0)
        B('front', 'blade_neon', 0.04, 0.05, bz1-bz0-0.3, BX+sx*0.14, -hd-bd+0.12, (bz0+bz1)/2, 'neon_a', 0)
    add('front', cyl('blade_top', 0.5, 0.26, BX, -hd-bd/2+0.05, bz1+0.3, 'dark', c['C'], axis='X', segs=20))
    for sx in (-1, 1): add('front', cyl('blade_top_face', 0.4, 0.03, BX+sx*0.135, -hd-bd/2+0.05, bz1+0.3, 'neon_b', c['C'], axis='X', segs=20))
    for i in range(16):
        add('front', cyl('blade_bulb', 0.05, 0.06, BX, -hd-bd+0.02, bz0+0.3+i*0.42, 'lightbox', c['C'], axis='Y', segs=8))
    def edge_bulbs(p0, p1, zz):
        d = p1-p0; n = max(2, int(d.length/0.32))
        for i in range(n+1):
            q = p0 + d*(i/n); add('front', cyl('mq_bulb', 0.045, 0.05, q.x, q.y, zz, 'lightbox', c['C'], segs=8))
    for (p0, p1) in ((pts[0], pts[1]), (pts[1], pts[2]), (pts[2], pts[3])): edge_bulbs(p0, p1, z1+0.03)
    for (p0, p1) in ((pts[0], pts[1]), (pts[2], pts[3])): edge_bulbs(p0, p1, z0-0.03)
    ty = -hd-1.05
    B('front', 'booth_base', 0.95, 0.85, 1.05, 0, ty, 0.3+0.525, 'accent', 0.03)
    B('front', 'booth_shelf', 1.05, 0.95, 0.06, 0, ty, 1.38, 'trim', 0.01)
    B('front', 'booth_glass', 0.85, 0.75, 0.85, 0, ty, 1.83, 'glass', 0.0)
    for sx in (-1, 1):
        for sy in (-1, 1): B('front', 'booth_post', 0.06, 0.06, 0.85, sx*0.43, ty+sy*0.38, 1.83, 'frame', 0.0)
    B('front', 'booth_roof', 1.1, 1.0, 0.12, 0, ty, 2.32, 'trim', 0.02)
    B('front', 'booth_sign', 0.7, 0.04, 0.16, 0, ty-0.5, 2.2, 'lightbox', 0.0)
    B('front', 'booth_floor', 1.3, 1.2, 0.3, 0, ty, 0.15, 'dark', 0.01)
SPECS = {}
SPECS['taste'] = dict(name='taste', W=8, D=7, H=7.0, R=0.9,
    front=[O_('ddoor', -0.95, 0.95, 0.3, 2.65), O_('gb', -1.1, -0.62, 4.3, 6.4), O_('gb', 0.62, 1.1, 4.3, 6.4)],
    sides=[W_(-0.9, 0.3, 4.2, 5.4, bars=[4.8], brow=True)],
    back=[O_('bdoor', 1.6, 2.6, 0.3, 2.4), W_(-2.6, -1.4, 4.2, 5.4, bars=[4.8], brow=True)],
    bands=[3.95, 6.55], speed=[4.6, 4.87, 5.14], steps=[(4.4, 0.55), (2.6, 0.5)], fins=[(-0.5, 9.2), (0, 9.8), (0.5, 9.2)], fin_edge='neon_a',
    canopy=None, stoop={'w': 3.2}, floor='dark', extra=taste_extra)

# ---- Project Health: a single-storey doctor's office. Rounded corners, ribbon windows with blinds, a canopy on posts. ----
def health_extra(c):
    B, CY, add, hd, H, top = c['B'], c['CY'], c['add'], c['hd'], c['H'], c['top']
    # a round white medallion above the parapet with a green cross
    m = CY('front', 'medal', 0.62, 0.12, 0, -hd+0.1, top+0.75, 'trim', axis='Y', segs=28); m2 = CY('front', 'medal_rim', 0.68, 0.06, 0, -hd+0.14, top+0.75, 'accent', axis='Y', segs=28)
    B('front', 'cross_v', 0.24, 0.06, 0.78, 0, -hd+0.02, top+0.75, 'neon_a', 0.01); B('front', 'cross_h', 0.78, 0.06, 0.24, 0, -hd+0.02, top+0.75, 'neon_a', 0.01)
    B('front', 'medal_post', 0.16, 0.2, 0.3, 0, -hd+0.1, top+0.1, 'trim', 0.02)
    for sx in (-1, 1):   # blinds behind the front windows
        for i in range(7): B('front', 'blind', 1.1, 0.02, 0.04, sx*1.95, -hd+0.2, 1.15+i*0.19, 'trim', 0)
SPECS['health'] = dict(name='health', W=8, D=7, H=4.2, R=1.3,
    front=[O_('ddoor', -0.9, 0.9, 0.3, 2.55), W_(-2.55, -1.35, 1.0, 2.45, mull=[-1.95]), W_(1.35, 2.55, 1.0, 2.45, mull=[1.95])],
    sides=one_storey_sides(), back=[O_('bdoor', 1.6, 2.6, 0.3, 2.4), W_(-2.6, -1.2, 1.0, 2.4, bars=[1.9], brow=True)],
    eyebrows=[2.78], speed=[1.3, 1.57, 1.84], bands=[3.55], steps=[(3.4, 0.7)], porthole=None,
    canopy={'w': 3.4, 'd': 1.9, 'r': 0.6, 'z': 2.8, 'posts': [-1.35, 1.35]}, stoop={'w': 3.2}, extra=health_extra)

# ---- Post Office: one storey with a tall stepped entrance, speed lines and a flagpole. ----
def post_extra(c):
    B, CY, hd, H, top = c['B'], c['CY'], c['hd'], c['H'], c['top']
    CY('roof', 'flagpole', 0.04, 3.2, 0, -hd+1.2, H+1.2, 'frame', segs=10); CY('roof', 'flag_ball', 0.08, 0.1, 0, -hd+1.2, H+2.85, 'frame', segs=10)
    for sx in (-1, 1): B('front', 'pilaster', 0.3, 0.12, H-0.5, sx*1.35, -hd-0.05, (H-0.5)/2+0.42, 'trim', 0.03)
    for i in range(3): B('front', 'slot', 0.5, 0.05, 0.07, -3.0+0.0*i, -hd-0.02, 1.2, 'frame', 0) if i == 0 else None
SPECS['post'] = dict(name='post', W=9, D=7, H=4.4, R=0.7,
    front=[O_('ddoor', -0.9, 0.9, 0.3, 2.6), W_(-3.5, -1.8, 1.0, 2.5, mull=[-2.65], bars=[2.05]), W_(1.8, 3.5, 1.0, 2.5, mull=[2.65], bars=[2.05])],
    sides=one_storey_sides(), back=[O_('bdoor', 2.0, 3.0, 0.3, 2.4), W_(-3.0, -1.4, 1.0, 2.4, bars=[1.9], brow=True)],
    eyebrows=[2.82], speed=[3.3, 3.57, 3.84], steps=[(4.2, 0.65), (2.6, 0.55)], fins=[(-0.5, 6.7), (0, 7.1), (0.5, 6.7)],
    canopy={'w': 2.8, 'd': 1.1, 'r': 0.4, 'z': 2.84}, stoop={'w': 3.0}, extra=post_extra)

# ---- Arcade: one storey, big shop windows, two neon bands round the corners, a zigzag crown. ----
def arcade_extra(c):
    B, hd, H, top, wrap = c['B'], c['hd'], c['H'], c['top'], c['wrap']
    wrap(0.07, 0.01, 3.02, 3.08, 'neon_band_a', 'neon_a', 0.0); wrap(0.07, 0.01, 3.24, 3.3, 'neon_band_b', 'neon_b', 0.0)
    for i, x in enumerate((-1.6, -0.8, 0, 0.8, 1.6)):   # zigzag crown
        h = 0.5 + 0.35*(2-abs(i-2)); B('front', 'crown', 0.7, 0.3, h, x, -hd+0.1, top+h/2, 'stucco', 0.03); B('front', 'crown_neon', 0.72, 0.05, 0.05, x, -hd-0.07, top+h-0.08, 'neon_a' if i % 2 else 'neon_b', 0)
SPECS['arcade'] = dict(name='arcade', W=8, D=7, H=4.4, R=1.0,
    front=[O_('ddoor', -0.9, 0.9, 0.3, 2.6), W_(-2.85, -1.3, 0.7, 2.6, mull=[-2.07]), W_(1.3, 2.85, 0.7, 2.6, mull=[2.07])],
    sides=one_storey_sides(), back=[O_('bdoor', 1.6, 2.6, 0.3, 2.4), W_(-2.6, -1.2, 1.0, 2.4, bars=[1.9], brow=True)],
    eyebrows=[2.8], steps=[(4.6, 0.6)], canopy=None, stoop={'w': 3.0}, floor='dark', extra=arcade_extra)

# ---- Town Hall: a symmetric civic block with pilasters and a stepped clock tower. ----
def hall_extra(c):
    B, CY, hd, H, hw = c['B'], c['CY'], c['hd'], c['H'], c['hw']
    for x in (-4.82, -3.05, -1.35, 1.35, 3.05, 4.82): B('front', 'pilaster', 0.26, 0.12, H-0.5, x, -hd-0.05, (H-0.5)/2+0.42, 'trim', 0.03)
    # tower: three stepped tiers set back from the front, a clock on the middle tier, a short mast
    z = H + 0.14
    for i, (w, d, h) in enumerate(((3.4, 2.6, 1.7), (2.6, 2.0, 1.9), (1.7, 1.3, 1.0))):
        B('roof', 'tier', w, d, h, 0, -hd+1.6, z+h/2, 'stucco', 0.04); B('roof', 'tier_cap', w+0.14, d+0.14, 0.12, 0, -hd+1.6, z+h+0.06, 'trim', 0.02)
        if i == 1:
            for fy in (-1, 1):
                yy = -hd+1.6 + fy*(d/2+0.02)
                CY('roof', 'clock_rim', 0.78, 0.07, 0, yy, z+h/2, 'accent', axis='Y', segs=32); CY('roof', 'clock_face', 0.7, 0.09, 0, yy, z+h/2, 'lightbox', axis='Y', segs=32)
                for k in range(12):
                    a = k*math.pi/6; B('roof', 'tick', 0.04, 0.02, 0.12, 0.58*math.sin(a), yy+fy*0.05, z+h/2+0.58*math.cos(a), 'accent', 0).rotation_euler = (0, 0, 0)
                hh = B('roof', 'hand_h', 0.06, 0.02, 0.36, 0, 0, 0.18, 'accent', 0); hh.rotation_euler = (0, math.radians(fy*-60), 0); hh.location = (0, yy+fy*0.06, z+h/2)
                mh = B('roof', 'hand_m', 0.045, 0.02, 0.55, 0, 0, 0.275, 'accent', 0); mh.rotation_euler = (0, math.radians(fy*40), 0); mh.location = (0, yy+fy*0.07, z+h/2)
            for sx in (-1, 1): B('roof', 'tier_louvre', 0.04, 0.9, 0.9, sx*(w/2+0.01), -hd+1.6, z+h/2, 'accent', 0.01)
        z += h + 0.12
    CY('roof', 'mast', 0.04, 1.6, 0, -hd+1.6, z+0.8, 'frame', segs=10); CY('roof', 'mast_ball', 0.09, 0.12, 0, -hd+1.6, z+1.62, 'frame', segs=12)
    B('front', 'door_surround', 2.9, 0.16, 0.3, 0, -hd-0.06, 3.05, 'trim', 0.03)
SPECS['hall'] = dict(name='hall', W=10, D=8, H=7.0, R=0,
    front=[O_('ddoor', -1.0, 1.0, 0.3, 2.75), W_(-0.8, 0.8, 3.7, 5.9, bars=[4.25, 4.8, 5.35], mull=[0])]
          + [W_(sx*cx-0.55, sx*cx+0.55, z0, z1, bars=b) for sx in (-1, 1) for cx in (2.2, 3.93) for (z0, z1, b) in ((0.95, 2.6, [1.9]), (3.9, 5.7, [4.5, 5.1]))],
    sides=two_storey_sides((0.95, 2.6), (3.9, 5.7)),
    back=[O_('bdoor', 2.4, 3.4, 0.3, 2.4)] + [W_(cx-0.6, cx+0.6, z0, z1, bars=[(z0+z1)/2], brow=True) for cx in (-3.2, -0.6) for (z0, z1) in ((0.95, 2.5), (3.9, 5.5))] + [W_(2.3, 3.5, 3.9, 5.5, bars=[4.7], brow=True)],
    bands=[3.2, 6.3], canopy={'w': 3.0, 'd': 1.0, 'r': 0.3, 'z': 2.9}, stoop={'w': 3.6, 'd': 0.9}, ac=(3.2, 2.4), extra=hall_extra)

# ---- Library: one grand storey behind a portico of four round columns, tall windows, broad steps. ----
def library_extra(c):
    B, CY, add, hd, H, stadium = c['B'], c['CY'], c['add'], c['hd'], c['H'], c['stadium']
    pd = 2.6; zc = 5.0
    B('front', 'portico_slab', 10.6, pd+0.3, 0.5, 0, -hd-pd/2+0.1, zc+0.25, 'trim', 0.04); B('front', 'portico_band', 10.7, pd+0.4, 0.1, 0, -hd-pd/2+0.1, zc+0.02, 'accent', 0.01)
    for x in (-4.5, -1.75, 1.75, 4.5):
        CY('front', 'column', 0.3, zc-0.75, x, -hd-pd+0.55, (zc-0.75)/2+0.6, 'trim', segs=20)
        B('front', 'col_base', 0.8, 0.8, 0.3, x, -hd-pd+0.55, 0.45, 'trim', 0.04); B('front', 'col_cap', 0.74, 0.74, 0.16, x, -hd-pd+0.55, zc-0.08, 'trim', 0.03)
        for k in range(3): CY('front', 'col_ring', 0.325, 0.05, x, -hd-pd+0.55, zc-0.4-k*0.14, 'accent', segs=20)
    for i, (w, d) in enumerate(((11.6, pd+0.9), (11.0, pd+0.55), (10.4, pd+0.2))):   # broad steps up to the portico floor
        B('front', 'lib_step', w, d, 0.1, 0, -hd-d/2+0.2, 0.05+i*0.1, 'terrazzo', 0.015)
    for x in (-8.0, 8.0): B('front', 'end_pilaster', 0.5, 0.14, H-0.5, x, -hd-0.06, (H-0.5)/2+0.42, 'trim', 0.03)
SPECS['library'] = dict(name='library', W=18, D=10, H=6.6, R=0,
    front=[O_('ddoor', -1.0, 1.0, 0.3, 2.8), W_(-0.9, 0.9, 3.25, 4.6, bars=[3.9], mull=[0])]
          + [W_(sx*cx-0.7, sx*cx+0.7, 1.0, 4.5, bars=[1.9, 2.75, 3.6], mull=[sx*cx]) for sx in (-1, 1) for cx in (3.1, 6.4)],
    sides=[W_(-2.4, -1.0, 1.0, 4.5, bars=[1.9, 2.75, 3.6]), W_(1.0, 2.4, 1.0, 4.5, bars=[1.9, 2.75, 3.6])],
    back=[O_('bdoor', 6.6, 7.6, 0.3, 2.4)] + [W_(cx-0.7, cx+0.7, 3.2, 4.7, bars=[3.95], brow=True) for cx in (-6.4, -3.2, 0, 3.2)],
    bands=[5.75], steps=[(8.5, 0.75), (5.2, 0.65)], canopy=None, stoop=None, ac=(5.5, 2.5), extra=library_extra)

# ---- Case Study Office: two storeys of ribbon windows wrapped by ledges, rounded corners, portholes. ----
SPECS['cases'] = dict(name='cases', W=12, D=8, H=6.6, R=1.2,
    front=[O_('door', -0.55, 0.55, 0.3, 2.75), O_('gb', -0.45, 0.45, 3.5, 5.6),
           W_(-4.5, -1.5, 0.9, 2.5, mull=[-3.5, -2.5], bars=[2.1]), W_(1.5, 4.5, 0.9, 2.5, mull=[2.5, 3.5], bars=[2.1]),
           W_(-4.5, -1.5, 3.85, 5.25, mull=[-3.5, -2.5]), W_(1.5, 4.5, 3.85, 5.25, mull=[2.5, 3.5])],
    sides=two_storey_sides(),
    back=[O_('bdoor', 3.4, 4.4, 0.3, 2.4), W_(-4.2, -2.2, 0.9, 2.4, bars=[1.65], mull=[-3.2]), W_(-4.2, -2.2, 3.85, 5.25, mull=[-3.2], brow=True), W_(0, 2.0, 3.85, 5.25, mull=[1.0], brow=True)],
    eyebrows=[2.86, 5.52], speed=[1.15, 1.42, 1.69], steps=[(4.6, 0.75)], fins=[(-0.5, 8.0), (0, 8.3), (0.5, 8.0)], porthole=4.55,
    canopy={'w': 2.8, 'd': 1.2, 'r': 0.45, 'z': 2.86}, stoop={'w': 2.8}, ac=(3.5, 2.0))

def build_all(only=None):
    return {k: build(s) for k, s in SPECS.items() if not only or k in only}
