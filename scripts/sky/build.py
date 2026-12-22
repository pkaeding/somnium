"""Turn all-sky survey maps into the pictures behind the "other light" scene.
  python3 -I scripts/sky/build.py <folder of downloads> public/textures/sky
Inputs are 2048x1024 plate carree maps, J2000, right ascension 0 in the middle and growing to the left,
from the hips2fits service of CDS, Strasbourg. See docs/CREDITS.md. Needs Pillow.
"""
import array, math, os, sys
from PIL import Image
W, H = 2048, 1024
src, out = sys.argv[1:3]

def fits(name):
    b = open(f'{src}/{name}.fits', 'rb').read()
    head, p = {}, 0
    while True:
        card = b[p:p + 80].decode('ascii', 'replace'); p += 80
        if card.startswith('END'): break
        if card[8:10] == '= ': head[card[:8].strip()] = card[10:].split('/')[0].strip()
    p = (p + 2879) // 2880 * 2880
    a = array.array({'-64': 'd', '-32': 'f', '16': 'h', '32': 'i'}[head['BITPIX']]); a.frombytes(b[p:p + W * H * a.itemsize])
    if sys.byteorder == 'little': a.byteswap()
    k, z = float(head.get('BSCALE', 1)), float(head.get('BZERO', 0))
    return [v * k + z if v == v else 0.0 for v in a]

def spread(v, lo, hi, log=True, gamma=1.0):
    """0 to 255 between two percentiles."""
    s = sorted(v[::37]); a, b = s[int(lo * (len(s) - 1))], s[int(hi * (len(s) - 1))]
    f = (lambda x: math.log(max(x, a if a > 0 else 1e-9))) if log else (lambda x: x)
    if log and a <= 0: a = next(x for x in s if x > 0)
    A, B = f(a), f(b)
    print('   from', a, 'to', b)
    return bytes(int(255 * min(1, max(0, (f(x) - A) / (B - A))) ** gamma) for x in v)

def grey(b): return Image.frombytes('L', (W, H), b).transpose(Image.FLIP_TOP_BOTTOM)  # FITS rows start at the south
def paint(im, stops):
    """False colour: a ramp through the given colours."""
    n = len(stops) - 1; tab = [[], [], []]
    for i in range(256):
        t = i / 255 * n; k = min(n - 1, int(t)); f = t - k
        for c in range(3): tab[c].append(int(stops[k][c] * (1 - f) + stops[k + 1][c] * f))
    return Image.merge('RGB', [im.point(tab[c]) for c in range(3)])
def save(name, im, size=(W, H), q=84):
    im = im.convert('RGB').resize(size, Image.LANCZOS) if im.size != size else im.convert('RGB')
    p = f'{out}/{name}.jpg'; im.save(p, quality=q, progressive=True); print(name, os.path.getsize(p) // 1024, 'KB')

os.makedirs(out, exist_ok=True)
save('radio', paint(grey(spread(fits('radio'), .02, .998)), [(0, 0, 0), (60, 16, 40), (170, 50, 40), (250, 160, 60), (255, 250, 225)]))
save('hydrogen', paint(grey(spread(fits('hydrogen'), .02, .995)), [(0, 0, 0), (16, 30, 70), (40, 110, 150), (140, 215, 200), (255, 255, 240)]))
save('microwave', paint(grey(spread(fits('wmap'), .004, .985, log=False)).resize((1024, 512), Image.BOX), [(12, 24, 90), (60, 130, 190), (225, 225, 200), (225, 120, 50), (130, 20, 10)]), (1024, 512))
save('far', paint(grey(spread(fits('far'), .02, .995)), [(0, 0, 0), (50, 10, 50), (160, 40, 50), (245, 150, 60), (255, 250, 220)]))
save('near', Image.open(f'{src}/near2.jpg').point(lambda v: int(255 * (v / 255) ** .75)))
save('visible', Image.open(f'{src}/visible.jpg').point(lambda v: int(255 * (v / 255) ** 1.7)))
# Counts say little until divided by how long the telescope watched each spot.
watched = fits('exp')
def rate(name):
    r = [c / e if e > 25 else 0.0 for c, e in zip(fits(name), watched)]
    good = sorted(x for x in r[::37] if x > 0); fill = good[len(good) // 4]
    return [x if x > 0 else fill for x in r]
soft, hard = (grey(spread(rate(n), .04, .997, gamma=1.5)) for n in ('soft', 'hard'))
save('xray', Image.merge('RGB', [soft, Image.blend(soft, hard, .5), hard]))
save('gamma', Image.open(f'{src}/gamma2.jpg'))
