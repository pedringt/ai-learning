# Prepares the downloaded Poly Haven files (CC0, see ASSETS.md) for the town. Run from the repo root:
#   python3 -I design-src/textures.py <folder holding the downloaded files>
# Colour maps become neutral "detail" maps (divided by their own average, so the town's own colours still tint each
# surface, day and night), surface-bump maps are only resized, and the HDR sky becomes a small ordinary picture that
# paint, glass and water reflect (the visible sky stays the town's own).
import sys, os, struct, math
from PIL import Image, ImageStat
SRC = sys.argv[1]; OUT = 'assets/textures/'; os.makedirs(OUT, exist_ok=True)
# the last number stretches the light-and-dark variation: stucco and asphalt are so even that at the town's viewing distance they read as flat paint otherwise
for name, out, size, con in [('white_stucco', 'stucco', 512, 3.0), ('clean_asphalt', 'asphalt', 512, 2.2), ('concrete_pavement_02', 'pavement', 512, 1.0), ('sand_03', 'sand', 512, 1.3)]:
    d = Image.open(os.path.join(SRC, name + '_diff_1k.jpg')).convert('RGB'); m = ImageStat.Stat(d).mean
    d = Image.merge('RGB', [c.point(lambda v, mm=mm: max(0, min(255, int(232 + (v - mm) * con * 232.0 / mm + 0.5)))) for c, mm in zip(d.split(), m)])
    d.resize((size, size), Image.LANCZOS).save(OUT + out + '_d.webp', quality=80, method=6)
    Image.open(os.path.join(SRC, name + '_nor_gl_1k.jpg')).convert('RGB').resize((size, size), Image.LANCZOS).save(OUT + out + '_n.webp', quality=88, method=6)

def read_hdr(path):
    f = open(path, 'rb'); 
    while f.readline().strip(): pass
    dims = f.readline().split(); H, W = int(dims[1]), int(dims[3]); data = f.read(); p = 0; rows = []
    for y in range(H):
        assert data[p] == 2 and data[p + 1] == 2; p += 4; ch = []
        for c in range(4):
            line = bytearray()
            while len(line) < W:
                n = data[p]; p += 1
                if n > 128: line += bytes([data[p]]) * (n - 128); p += 1
                else: line += data[p:p + n]; p += n
            ch.append(line)
        rows.append(ch)
    return W, H, rows

W, H, rows = read_hdr(os.path.join(SRC, 'qwantani_sunset_puresky_2k.hdr'))
OW, OH, EXP = 1024, 512, 0.9; px = bytearray(OW * OH * 3); best = (0, 0); sx = W // OW
for y in range(OH):
    r, g, b, e = rows[y * 2]
    for x in range(OW):
        i = x * sx; ee = e[i]; f = math.ldexp(1.0, ee - 136) if ee else 0.0; o = (y * OW + x) * 3; lum = (r[i] + g[i] + b[i]) * f
        if lum > best[0]: best = (lum, x)
        for k, c in enumerate((r[i], g[i], b[i])):
            v = c * f * EXP; v = v / (1 + v); px[o + k] = int(255 * v ** (1 / 2.2) + 0.5)
im = Image.frombytes('RGB', (OW, OH), bytes(px)); sh = OW // 2 - best[1]            # turn it so the sun sits in the middle, like the town's sky picture
out = Image.new('RGB', (OW, OH)); out.paste(im, (sh % OW, 0)); out.paste(im, (sh % OW - OW, 0))
os.makedirs('assets/sky', exist_ok=True); out.save('assets/sky/reflect.jpg', quality=82, optimize=True)
for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(OUT + f))
print('reflect.jpg', os.path.getsize('assets/sky/reflect.jpg'), 'sun column', best[1])
