"""Turn the WMAP nine-year map of the oldest light into the picture behind the "oldest light" scene.
  python3 -I scripts/sky/oldest.py wmap_ilc_9yr_v5.fits public/textures/sky/oldest.jpg
Input from https://lambda.gsfc.nasa.gov (NASA), HEALPix, nested, galactic, thousandths of a degree from the average.
Output is plate carree, J2000, right ascension 0 in the middle and growing leftward. Mid grey is the average, and black and
white are 0.35 thousandths of a degree below and above. Needs Pillow.
"""
import array, math, sys
from PIL import Image
W, H, N, SPAN = 1024, 512, 512, 0.35
b = open(sys.argv[1], 'rb').read()
at = b.index(b'XTENSION'); end = at
while not b[end:end + 80].startswith(b'END '): end += 80
start = (end + 80 + 2879) // 2880 * 2880
a = array.array('f'); a.frombytes(b[start:start + 12 * N * N * 8])
if sys.byteorder == 'little': a.byteswap()
T = a[0::2]
assert len(T) == 12 * N * N and max(abs(t) for t in T) < 2, 'not the map expected'
JR, JP = [2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4], [1, 3, 5, 7, 0, 2, 4, 6, 1, 3, 5, 7]
SPREAD = [sum(((i >> k) & 1) << (2 * k) for k in range(9)) for i in range(N)]
def pixel(z, phi):
    """Nested HEALPix number of a direction (Gorski and others 2005)."""
    tt = (phi % (2 * math.pi)) / (math.pi / 2)
    if abs(z) <= 2 / 3:
        t1, t2 = N * (0.5 + tt), N * z * 0.75
        jp, jm = int(t1 - t2), int(t1 + t2)
        fp, fm = jp // N, jm // N
        face = (fp % 4) + 4 if fp == fm else fp % 4 if fp < fm else (fm % 4) + 8
        x, y = jm % N, N - 1 - jp % N
    else:
        n = min(3, int(tt)); tp = tt - n; tmp = N * math.sqrt(3 * (1 - abs(z)))
        jp, jm = min(N - 1, int(tp * tmp)), min(N - 1, int((1 - tp) * tmp))
        face, x, y = (n, N - 1 - jm, N - 1 - jp) if z >= 0 else (n + 8, jp, jm)
    return face * N * N + SPREAD[x] + 2 * SPREAD[y]
# Equatorial J2000 to galactic.
G = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]]
out = bytearray(W * H)
for j in range(H):
    dec = (0.5 - (j + 0.5) / H) * math.pi
    for i in range(W):
        ra = (0.5 - (i + 0.5) / W) * 2 * math.pi
        v = (math.cos(dec) * math.cos(ra), math.cos(dec) * math.sin(ra), math.sin(dec))
        x, y, z = (sum(r[k] * v[k] for k in range(3)) for r in G)
        out[j * W + i] = int(max(0, min(255, 127.5 + 127.5 * T[pixel(max(-1, min(1, z)), math.atan2(y, x))] / SPAN)))
Image.frombytes('L', (W, H), bytes(out)).save(sys.argv[2], quality=90, progressive=True)
mean = sum(T) / len(T); print('average', mean, 'typical difference', math.sqrt(sum((t - mean) ** 2 for t in T) / len(T)))
