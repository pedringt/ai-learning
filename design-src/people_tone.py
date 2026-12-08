# Tunes the people's texture sheets for the town's strong, warm sun. Run from the repo root: python3 design-src/people_tone.py
# (after design-src/people.py has written the sheets; safe to run twice).
#  - skin: pale skin burned out to white in sunlight, so any sheet whose skin is brighter than TARGET is brought down to it,
#    with a little colour put back
#  - eyes: the brown iris read as red once the sunset grade was on it, so saturated red-brown is pulled to a dark brown
# Sheet layout (people.py TILE, origin bottom-left): skin is the top-right quarter, eyes the 256 px tile under its left half.
import glob
from PIL import Image, ImageStat, ImageEnhance
TARGET = 0.50
for f in sorted(glob.glob('assets/models/people/*.webp')):
    im = Image.open(f).convert('RGBA'); note = ''
    box = (512, 0, 1024, 512); t = im.crop(box); al = t.getchannel('A'); rgb = t.convert('RGB')
    m = ImageStat.Stat(rgb.convert('L')).mean[0] / 255
    if m > TARGET + 0.01:
        rgb = ImageEnhance.Color(ImageEnhance.Brightness(rgb).enhance(TARGET / m)).enhance(1.18)
        rgb.putalpha(al); im.paste(rgb, box); note += ' skin %.2f->%.2f' % (m, TARGET)
    px = im.load(); n = 0
    for y in range(512, 768):
        for x in range(512, 768):
            r, g, b, a = px[x, y]
            if r > g * 1.6 and r > b * 1.6 and r > 64:
                px[x, y] = (int(r * 0.42), int(r * 0.27), int(r * 0.17), a); n += 1
    if n > 600: note += ' iris'
    if note:
        im.save(f, quality=86, method=6, exact=True); print(f.split('/')[-1], note)
