# Generates the town's sunset sky, assets/sky/sunset.jpg: an equirectangular picture, 1024 x 512, sun in the middle.
#   python3 design-src/sky.py assets/sky/sunset.jpg        (needs Pillow)
# The top half is the sky, from the horizon (row 256) up to straight overhead (row 0); the page stretches the rows near
# the horizon, so a "height" t here is not an even angle: t 0.3 is about 10 degrees up, t 0.5 about 25, t 0.7 about 47.
# Own work: gradients, a sun glow and streaks of cloud made from layered noise. Nothing is traced or sampled from a photo.
import math, random, sys
from PIL import Image, ImageFilter

W, H = 1024, 256
random.seed(7)

# colour at each height: (t, towards the sun, away from the sun)
STOPS = [
    (0.00, (255, 186, 100), (242, 156, 140)),
    (0.08, (255, 144, 82),  (242, 140, 150)),
    (0.17, (250, 108, 98),  (228, 126, 160)),
    (0.27, (234, 100, 126), (200, 122, 164)),
    (0.36, (184, 122, 148), (148, 126, 160)),
    (0.45, (112, 134, 152), (96, 132, 154)),
    (0.56, (64, 130, 148),  (60, 128, 148)),
    (1.00, (36, 102, 126),  (36, 102, 126)),
]

def lerp(a, b, k): return a + (b - a) * k
def mix(a, b, k): return tuple(lerp(a[i], b[i], k) for i in range(3))
def smooth(a, b, x):
    x = max(0.0, min(1.0, (x - a) / (b - a))); return x * x * (3 - 2 * x)

def grad(t, side):
    for i in range(len(STOPS) - 1):
        a, b = STOPS[i], STOPS[i + 1]
        if t <= b[0]:
            k = smooth(a[0], b[0], t)
            return mix(mix(a[2], a[1], side), mix(b[2], b[1], side), k)
    return STOPS[-1][1]

# value noise that wraps left to right, so the picture has no seam
def lattice(px, py): return [[random.random() for _ in range(px)] for _ in range(py + 1)]
LAT = [(lattice(8 * 2 ** o, 12 * 2 ** o), 8 * 2 ** o, 12 * 2 ** o) for o in range(5)]
def noise(u, v, shift=0.0):
    s, amp, tot = 0.0, 1.0, 0.0
    for g, px, py in LAT:
        x = ((u + shift) % 1.0) * px; y = min(max(v, 0.0), 0.9999) * py
        x0, y0 = int(x), int(y); fx, fy = x - x0, y - y0
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
        x1 = (x0 + 1) % px
        s += amp * lerp(lerp(g[y0][x0], g[y0][x1], fx), lerp(g[y0 + 1][x0], g[y0 + 1][x1], fx), fy)
        tot += amp; amp *= 0.5
    return s / tot

def pixel(x, y):
    t = (H - 0.5 - y) / H; u = x / W
    daz = abs(u - 0.5) * 2                      # 0 at the sun, 1 directly behind you
    side = 0.5 + 0.5 * math.cos(daz * math.pi); side = side ** 1.3
    c = grad(t, side)
    # streaks of cloud, thickest a little above the horizon and thinning out overhead
    n = noise(u, t * 0.9) * 0.7 + noise(u, t * 2.3 + 0.2, 0.37) * 0.3
    band = smooth(0.04, 0.18, t) * (1 - smooth(0.45, 0.8, t))
    d = smooth(0.5, 0.68, n) * band
    if d > 0:
        lit = noise(u, t * 1.6 + 0.4, 0.71)        # the sunlit undersides against the shaded tops
        warm = mix((255, 150, 96), (236, 104, 128), smooth(0.08, 0.4, t))
        warm = mix(mix((214, 120, 150), warm, side), warm, 0.35)
        shade = mix((120, 78, 118), (92, 84, 128), smooth(0.1, 0.6, t))
        c = mix(c, mix(shade, warm, smooth(0.36, 0.62, lit)), d * 0.8)
    # the sun, 4 degrees up, and its glow
    dx = (u - 0.5) * W; dy = (t - 0.07) * H
    g1 = math.exp(-(dx * dx / (2 * 150 ** 2) + dy * dy / (2 * 30 ** 2)))
    g2 = math.exp(-(dx * dx + dy * dy * 1.6) / (2 * 26 ** 2))
    g3 = math.exp(-(dx * dx + dy * dy) / (2 * 9 ** 2))
    c = (c[0] + 60 * g1 + 110 * g2 + 120 * g3, c[1] + 26 * g1 + 82 * g2 + 130 * g3, c[2] - 10 * g1 + 30 * g2 + 120 * g3)
    return tuple(int(max(0, min(255, v))) for v in c)

sky = Image.new('RGB', (W, H))
sky.putdata([pixel(x, y) for y in range(H) for x in range(W)])
sky = sky.filter(ImageFilter.GaussianBlur(0.8))
out = Image.new('RGB', (W, 512), (70, 58, 60))     # below the horizon: never seen, the page draws its own ground
out.paste(sky, (0, 0))
out.save(sys.argv[1], quality=88, optimize=True)
