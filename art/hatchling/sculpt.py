# Sculpts the Hatchling from the turnaround (art/hatchling/README.md). Units are game units: the duck is 2, this is 14.
# blender -b -P sculpt.py -- <work folder> [fine: 1 or 2]
# x = right as you look at its face, f = towards you, z = up
import bpy, sys, time, math, random
from concurrent.futures import ThreadPoolExecutor
import numpy as np
try: import openvdb as vdb
except ImportError: import pyopenvdb as vdb
out, FINE = sys.argv[sys.argv.index("--") + 1], int((sys.argv[sys.argv.index("--") + 2:] or ["1"])[0])
t0 = time.time(); say = lambda *a: print("##", round(time.time() - t0, 1), *a, flush=True)
A = lambda *v: np.array(v, np.float32)
F = np.float32
POOL = ThreadPoolExecutor(8)

# ---------- noise ----------
def hash3(i, j, k, s):
    n = (i * 73856093) ^ (j * 19349663) ^ (k * 83492791) ^ (s * 2654435)
    n = (n ^ (n >> 13)) * 1274126177 & 0x7fffffff
    return ((n ^ (n >> 16)) & 0xffff).astype(F) / 65535
def spread(fn):
    def run(p, *a, **k):
        if p.ndim != 2 or len(p) < 60000: return fn(p, *a, **k)
        r = list(POOL.map(lambda q: fn(q, *a, **k), np.array_split(p, 24)))
        return tuple(np.concatenate(c) for c in zip(*r)) if isinstance(r[0], tuple) else np.concatenate(r)
    return run
@spread
def noise(p, s=0):
    i = np.floor(p).astype(np.int64); u = (p - i).astype(F); u = u * u * (3 - 2 * u); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                r = r + hash3(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c, s) * (u[..., 0] if a else 1 - u[..., 0]) * (u[..., 1] if b else 1 - u[..., 1]) * (u[..., 2] if c else 1 - u[..., 2])
    return r * 2 - 1
def fbm(p, s=0, n=4):
    r, g = 0, 0.5
    for o in range(n): r = r + noise(p * 2 ** o + o * 7.3, s + o) * g; g *= 0.5
    return r
@spread
def cells(p, s=0):
    """Distance to the border between random cells: 0 on the border. Also a random number per cell."""
    i = np.floor(p).astype(np.int64); d1 = np.full(p.shape[:-1], 9, F); d2 = d1.copy(); idn = d1.copy() * 0
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                x, y, z = i[..., 0] + a, i[..., 1] + b, i[..., 2] + c
                q = np.stack([x + hash3(x, y, z, s), y + hash3(x, y, z, s + 1), z + hash3(x, y, z, s + 2)], -1) - p
                d = np.sqrt((q * q).sum(-1)).astype(F); near = d < d1
                d2 = np.where(near, d1, np.minimum(d2, d)); idn = np.where(near, hash3(x, y, z, s + 3), idn); d1 = np.where(near, d, d1)
    return d2 - d1, idn
sm = lambda v, a, b: (lambda k: k * k * (3 - 2 * k))(np.clip((v - a) / (b - a), 0, 1))
mix = lambda a, b, k: a + (b - a) * k

# ---------- shapes: distance to a surface, minus is inside ----------
def join(a, b, k=0.4): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def cut(a, b, k=0.15): return -join(-a, b, k)
def egg(p, c, r):
    q = p - A(*c); r = A(*r); k0 = np.sqrt(((q / r) ** 2).sum(-1)); k1 = np.sqrt(((q / (r * r)) ** 2).sum(-1)) + 1e-6
    return k0 * (k0 - 1) / k1
def ball(p, c, r): return np.sqrt(((p - A(*c)) ** 2).sum(-1)) - r
def rod(p, a, b, ra, rb):
    a, b = A(*a), A(*b); d = b - a; h = np.clip(((p - a) * d).sum(-1) / (d * d).sum(), 0, 1)
    return np.sqrt(((p - a - h[..., None] * d) ** 2).sum(-1)) - (ra + (rb - ra) * h)
def chain(p, pts, rs, k=0.2):
    d = rod(p, pts[0], pts[1], rs[0], rs[1])
    for i in range(1, len(pts) - 1): d = join(d, rod(p, pts[i], pts[i + 1], rs[i], rs[i + 1]), k)
    return d

@spread
def pear(p):
    d = join(egg(p, (0, 0, 4.55), (6.95, 6.45, 4.75)), egg(p, (0, -0.15, 9.0), (5.15, 5.0, 4.95)), 2.2)
    tail = chain(p, [(0, -5.2, 5.0), (0, -6.9, 5.2), (0, -8.3, 6.1)], [1.7, 0.75, 0.08], 0.5)
    for s in (-1, 1): tail = join(tail, rod(p, (s * 0.35, -6.2, 5.2), (s * 0.55, -7.6, 5.0 + s * 0.2), 0.6, 0.06), 0.2)
    d = join(d, tail, 1.3)
    return -join(-d, p[..., 2] - 0.02, 0.7)  # sits flat on the desk
def tear_x(p):  # where the skin stops on the face and over the top
    z, f = p[..., 2], p[..., 1]
    front = np.interp(z, [7.6, 8.3, 9.0, 9.9, 10.8, 11.8, 12.6, 14], [2.9, 2.7, 1.75, 0.35, 0.15, 0.5, 0.6, 0.0]).astype(F)
    return mix(np.full(z.shape, -0.05, F), front, sm(f, 0, 3)) + fbm(p * 1.3, 11, 4) * 0.42 + np.abs(noise(p * 2.1, 15)) * 0.2
def low_z(p):  # and how far down the skull is bare on its side
    a = np.degrees(np.arctan2(p[..., 1], -p[..., 0]))  # 0 = its side, 90 = front, -90 = back
    z = np.interp(a, [-90, -60, -25, -12, 14, 28, 42, 60, 90], [8.9, 8.7, 8.5, 9.6, 9.6, 8.3, 7.0, 6.0, 5.6]).astype(F)
    return z + fbm(p * 1.2, 21, 4) * 0.6 + np.abs(noise(p * 2.4, 25)) * 0.25
def mouth(p):
    x, f, z = p[..., 0], p[..., 1], p[..., 2]
    q = np.stack([x, np.zeros_like(x), z - 6.75 - 0.08 * x * x], -1)
    return np.maximum(egg(np.where(q > 0, q * A(1.13, 1, 1), q), (0, 0, 0), (4.95, 1, 1.3)) + fbm(p * 1.6, 31, 3) * 0.15, 1.0 - f)
def bare(p): return np.maximum(np.maximum(p[..., 0] - tear_x(p), low_z(p) - p[..., 2]) * 0.8, -9)

EYE_R, EYE_L = (-3.0, 3.55, 9.95), (2.7, 3.95, 9.75)
def flesh(p):
    d = pear(p)
    x, f, z = p[..., 0], p[..., 1], p[..., 2]
    d = join(d, egg(p, (1.7, 2.1, 10.7), (3.4, 2.95, 2.5)), 0.6)                         # forehead
    d = join(d, egg(p, (2.75, 3.6, 9.8), (1.8, 1.25, 1.7)), 0.7)                       # swollen eye
    d = join(d, rod(p, (3.3, 4.5, 6.6), (4.7, 2.7, 8.6), 0.7, 0.75), 0.8)              # cheek fold at the end of the grin
    for s in (-1, 1): d = join(d, chain(p, [(s * 4.9, 0.15, 8.2), (s * 6.4, 0.4, 8.95), (s * 7.5, 0.7, 9.0)], [1.75, 1.05, 0.72], 0.6), 0.9)
    d = cut(d, bare(p), 0.12)
    d = cut(d, mouth(p), 0.3)
    d = cut(d, rod(p, (2.75, 5.6, 9.75), (2.2, 2.4, 9.75), 0.98, 0.8), 0.25)
    return d
def skull(p):
    x, f, z = p[..., 0], p[..., 1], p[..., 2]
    d = egg(p, (0, -0.3, 9.75), (4.72, 4.5, 3.68))
    d = join(d, egg(p, (0, 2.0, 10.6), (3.6, 2.6, 2.1)), 0.8)                             # brow
    bx, bz = np.abs(x), z + 0.075 * x * x - 0.05 * np.clip(f - 6.3, 0, 9) ** 2
    b = np.stack([x, f, bz], -1)
    bill = join(egg(b, (0, 5.0, 8.72), (2.95, 3.55, 0.72)), egg(p, (0, 4.2, 9.35), (1.75, 2.7, 1.15)), 0.9)
    d = join(d, bill, 0.8)
    for s in (-1,):
        c = EYE_R
        d = join(d, ball(p, (c[0] * 0.95, c[1] - 0.75, c[2]), 1.85), 0.35)               # the rim of the socket stands out
        d = join(d, chain(p, [(s * 4.55, 0.4, 8.4), (s * 4.2, 2.6, 8.15), (s * 2.9, 4.9, 8.2)], [0.38, 0.4, 0.42], 0.2), 0.3)  # cheek bone
        d = join(d, rod(p, (s * 4.3, 1.2, 8.3), (s * 4.45, 0.9, 7.7), 0.5, 0.45), 0.3)
    d = d + 0.62 * sm(x, 0.2, 1.1) * (1 - sm(f, 4.4, 5.6))                                # under the skin the skull is a little smaller
    for s in (-1, 1):
        c = EYE_R if s < 0 else (3.0, 3.55, 9.95)
        d = cut(d, rod(p, (c[0] * 1.12, c[1] + 0.9, c[2]), (c[0] * 0.5, 1.2, 9.8), 1.3, 0.95), 0.2)
        d = cut(d, egg(p, (s * 4.75, 1.35, 9.75), (0.85, 1.0, 1.15)), 0.35)              # hollow temple
        d = cut(d, egg(p, (s * 4.4, 1.7, 9.7), (0.9, 0.42, 0.5)), 0.12)
        d = cut(d, ball(p, (s * 4.75, -1.9, 9.15), 0.42), 0.15)                          # ear
        d = cut(d, egg(p, (s * 4.6, -3.0, 9.0), (0.9, 0.9, 0.7)), 0.4)
        d = cut(d, egg(p, (s * 0.86, 6.0, 9.55), (0.36, 0.85, 0.75)), 0.12)              # nostrils
        d = cut(d, egg(p, (s * 1.75, 5.0, 9.0), (0.5, 0.36, 0.45)), 0.1)
        d = cut(d, egg(p, (s * 2.5, 4.7, 8.6), (0.5, 0.3, 0.24)), 0.08)
    d = cut(d, egg(p, (0, 4.4, 7.3), (2.35, 3.2, 0.85)), 0.3)                             # roof of the mouth
    return d
def jaw(p):
    side = lambda s: [(s * 4.5, 1.1, 7.75), (s * 3.95, 3.2, 6.95), (s * 2.95, 5.5, 6.25), (s * 1.5, 7.15, 5.95), (0, 7.6, 5.9)]
    q = p * A(1, 1, 0.8) + A(0, 0, 0.2 * 6.2)
    d = join(chain(q, side(-1), [0.4, 0.47, 0.42, 0.4, 0.4], 0.3), chain(q, side(1), [0.4, 0.47, 0.42, 0.4, 0.4], 0.3), 0.3)
    d = join(d, egg(p, (0, 4.7, 5.85), (2.9, 3.0, 0.4)), 0.4)
    d = join(d, egg(p, (0, 4.6, 6.3), (1.3, 2.5, 0.4)), 0.3)                              # tongue
    for s in (-1, 1): d = cut(d, egg(p, (s * 4.0, 3.1, 7.0), (0.9, 0.42, 0.24)), 0.1)
    return d
def hand(s):
    def fn(p):
        d = join(rod(p, (s * 7.1, 0.6, 9.0), (s * 8.0, 0.85, 9.05), 0.72, 0.66), egg(p, (s * 8.05, 0.9, 9.0), (0.75, 1.05, 0.55)), 0.4)
        for i, (g, l) in enumerate([(-0.25, 0.95), (0.9, 1.08), (2.0, 0.95)]):
            pts = [(s * 8.1, 0.9 + (g - 0.9) * 0.55, 9.1), (s * 8.75, g, 9.2), (s * 9.2, g * 1.05, 8.45), (s * 9.12, g * 1.08, 7.7 - (l - 1))]
            d = join(d, chain(p, pts, [0.46, 0.44, 0.36, 0.3], 0.12), 0.25)
            d = join(d, ball(p, pts[1], 0.47), 0.1); d = join(d, ball(p, pts[2], 0.4), 0.1)
        return d
    return fn
def foot(s):
    def fn(p):
        d = join(chain(p, [(s * 3.9, 4.6, 1.3), (s * 4.7, 6.0, 1.15), (s * 5.0, 6.6, 1.2)], [0.95, 0.75, 0.8], 0.3), egg(p, (s * 5.1, 6.65, 1.5), (0.95, 0.6, 1.2)), 0.4)
        for pts in TOES(s): d = join(d, chain(p, pts, [0.6, 0.55, 0.42], 0.15), 0.3); d = join(d, ball(p, pts[1], 0.58), 0.12)
        return -join(-d, p[..., 2] - 0.02, 0.1)
    return fn
TOES = lambda s: [[(s * 4.8, 6.6, 1.9), (s * 4.5, 6.9, 2.9), (s * 4.45, 7.4, 3.35)], [(s * 5.3, 6.6, 1.8), (s * 5.95, 6.9, 2.8), (s * 6.2, 7.4, 3.2)], [(s * 5.5, 6.6, 1.4), (s * 6.5, 6.9, 1.75), (s * 6.95, 7.35, 1.85)], [(s * 5.0, 6.7, 1.0), (s * 4.9, 7.2, 0.6), (s * 4.85, 7.7, 0.55)]]
def claw_paths():
    for s in (-1, 1):
        for g, l in [(-0.25, 0.95), (0.9, 1.08), (2.0, 0.95)]:
            z = 7.7 - (l - 1)
            yield (f"hand{'L' if s > 0 else 'R'}", [(s * 9.12, g * 1.08, z + 0.15), (s * 9.05, g * 1.1, z - 0.45), (s * 8.75, g * 1.1 - 0.05, z - 1.25)], 0.29)
        for pts in TOES(s):
            a, b = A(*pts[1]), A(*pts[2]); d = (b - a) / np.linalg.norm(b - a); down = A(0, 0.35, -0.75) if pts[2][2] > 1 else A(0, 0.5, -0.12)
            yield (f"foot{'L' if s > 0 else 'R'}", [tuple(b - d * 0.1), tuple(b + d * 0.35 + A(0, 0.35, 0.1)), tuple(b + d * 0.35 + A(0, 0.75, 0) + down * 0.7)], 0.36)

# ---------- cracks and stitches, drawn on the turnaround ----------
def on_skin(x, z, front=True):
    f = np.linspace(8 if front else -7.2, 0, 400); q = np.stack([np.full(400, x), f, np.full(400, z)], -1).astype(F)
    i = np.argmax(pear(q) < 0); return (x, float(f[i]), z)
def around(a, z):  # a = degrees: 0 front, 90 = its left side (your right), 180 back
    r = np.linspace(9, 1, 500); a = math.radians(a); q = np.stack([np.sin(a) * r, np.cos(a) * r, np.full(500, z)], -1).astype(F)
    return tuple(float(v) for v in q[np.argmax(pear(q) < 0)])
CRACKS = [  # [points, width]
    ([around(-52, 7.6), around(-46, 6.4), around(-38, 5.5), around(-31, 5.35), around(-27, 4.5), around(-19, 3.6), around(-17, 2.6)], 0.17),
    ([around(-31, 5.35), around(-40, 5.2), around(-50, 4.6), around(-58, 4.9)], 0.10), ([around(-19, 3.6), around(-10, 3.9), around(-4, 4.3)], 0.07), ([around(-17, 2.6), around(-8, 2.3), around(3, 2.6), around(10, 3.2)], 0.07), ([around(-17, 2.6), around(-24, 1.8), around(-28, 1.1)], 0.06),
    ([around(40, 7.4), around(36, 6.0), around(32, 5.3), around(25, 4.55), around(17, 3.9), around(11, 3.1), around(12, 1.9), around(11, 0.7)], 0.16),
    ([around(25, 4.55), around(33, 4.1), around(38, 3.4), around(42, 2.2)], 0.12), ([around(32, 5.3), around(42, 5.7), around(52, 6.4)], 0.08), ([around(17, 3.9), around(12, 5.0), around(13, 5.7)], 0.07),
    ([around(80, 6.4), around(84, 5.2), around(76, 4.0), around(68, 3.6), around(62, 2.9)], 0.13), ([around(76, 4.0), around(86, 3.5), around(94, 2.6)], 0.09),
    ([around(-80, 6.6), around(-86, 5.4), around(-80, 4.1), around(-72, 3.5), around(-66, 2.6)], 0.13), ([around(-80, 4.1), around(-92, 3.6), around(-97, 2.7)], 0.10),
    ([around(-118, 9.0), around(-124, 7.2), around(-122, 5.6), around(-116, 3.9), around(-110, 2.7), around(-106, 1.4)], 0.16), ([around(-116, 3.9), around(-128, 3.4), around(-138, 3.9)], 0.10), ([around(-110, 2.7), around(-96, 2.0)], 0.07),
    ([around(118, 9.0), around(124, 7.4), around(121, 5.8), around(128, 4.3), around(122, 3.0), around(126, 1.6)], 0.15), ([around(128, 4.3), around(140, 3.7), around(150, 2.6)], 0.09),
    ([around(176, 12.2), around(172, 10.4), around(180, 8.9), around(186, 8.0), around(178, 7.1)], 0.17), ([around(186, 8.0), around(200, 7.6), around(214, 6.6)], 0.12), ([around(172, 10.4), around(158, 9.4), around(146, 9.6)], 0.08), ([around(200, 7.6), around(206, 5.4), around(202, 3.4)], 0.08),
    ([on_skin(2.9, 12.4), on_skin(2.7, 11.6), on_skin(2.75, 10.9)], 0.05), ([on_skin(1.5, 12.7), on_skin(2.9, 12.4), on_skin(3.7, 12.0)], 0.05), ([on_skin(3.7, 9.9), on_skin(4.3, 10.4)], 0.05), ([on_skin(3.6, 9.2), on_skin(4.4, 8.9)], 0.05), ([on_skin(2.0, 9.0), on_skin(1.4, 9.6), on_skin(1.0, 10.6)], 0.05),
]
SEAMS = [(0, 0.95, 0.0), (5, 0.8, 0.0), (1, 1.1, 0.3), (6, 1.0, 0.2), (9, 0.85, 0.0), (11, 0.85, 0.0), (13, 0.75, 0.0), (16, 0.75, 0.0), (18, 0.95, 0.0), (19, 1.0, 0.3), (7, 0.7, 0.2), (23, 0.6, 0.1)]  # which crack is sewn, how far apart, where it starts
def wavy(pts, n=9, seed=0):
    r = random.Random(seed); o = [A(*pts[0])]
    for a, b in zip(pts, pts[1:]):
        a, b = A(*a), A(*b)
        for i in range(1, n + 1):
            q = a + (b - a) * i / n
            if i < n: q = q + A(*[r.uniform(-1, 1) for _ in range(3)]) * 0.16
            # back onto the skin
            for _ in range(3):
                d = float(pear(q[None])[0]); e = 0.05; g = A(*[(float(pear((q + A(*(e * (k == j) for k in range(3))))[None])[0]) - d) / e for j in range(3)]); q = q - g * d / max((g * g).sum(), 0.2)
            o.append(q)
    return o
LINES = [(wavy(p, 7, i), w) for i, (p, w) in enumerate(CRACKS)]
def twigs():  # little side branches
    r = random.Random(5); o = []
    for pts, w in LINES:
        for i in range(3, len(pts) - 1, 4):
            q = pts[i]; d = A(*[r.uniform(-1, 1) for _ in range(3)]); path = [tuple(q)]
            for _ in range(2): q = q + d * r.uniform(0.35, 0.7) + A(*[r.uniform(-0.25, 0.25) for _ in range(3)]); path.append(tuple(q))
            o.append((wavy(path, 4, i), w * 0.35))
    return o
LINES += twigs()

# ---------- from distances to a mesh ----------
def mesh(fn, lo, hi, h, B=20):
    """Measures only near the surface: far away blocks are filled with inside or outside."""
    n = [int((b - a) / h) + 1 for a, b in zip(lo, hi)]; g = np.empty(n, F); starts = [(i, j, k) for i in range(0, n[0], B) for j in range(0, n[1], B) for k in range(0, n[2], B)]
    mid = np.array(starts, F) * h + np.array(lo, F) + B * h / 2; rough = fn(mid[:, None, :])[:, 0]; reach = B * h * 0.87 * 2 + 0.6
    def block(job):
        (i, j, k), r = job; at = np.s_[i:i + B, j:j + B, k:k + B]
        if abs(r) > reach: g[at] = 1 if r > 0 else -0.5; return
        ax = [(np.arange(c, min(m, c + B)) * h + l).astype(F) for c, m, l in zip((i, j, k), n, lo)]
        g[at] = fn(np.stack(np.meshgrid(*ax, indexing="ij"), -1))
    list(POOL.map(block, zip(starts, rough)))
    grid = vdb.FloatGrid(1.0); grid.copyFromArray(np.clip(g, -0.5, 1.0)); r = grid.convertToPolygons(isovalue=0.0); pts, quads = r[0], r[-1]
    return (pts * h + np.array(lo, F)).astype(F), quads.astype(np.int32)[:, ::-1]
def obj(name, v, q, coll=None):  # to Blender's axes: y = -f
    me = bpy.data.meshes.new(name); w = v.copy(); w[:, 1] *= -1
    k = q.shape[1]; me.vertices.add(len(w)); me.vertices.foreach_set("co", w.ravel()); me.loops.add(q.size); me.loops.foreach_set("vertex_index", q.ravel())
    me.polygons.add(len(q)); me.polygons.foreach_set("loop_start", np.arange(len(q), dtype=np.int32) * k); me.polygons.foreach_set("use_smooth", np.ones(len(q), bool)); me.update(calc_edges=True)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def apply(o, kind, **kw):
    m = o.modifiers.new("m", kind)
    for k, v in kw.items(): setattr(m, k, v)
    bpy.context.view_layer.objects.active = o
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]): bpy.ops.object.modifier_apply(modifier="m")
def co(o): v = np.empty(len(o.data.vertices) * 3, F); o.data.vertices.foreach_get("co", v); v = v.reshape(-1, 3); v[:, 1] *= -1; return v
def nor(o): v = np.empty(len(o.data.vertices) * 3, F); o.data.vertices.foreach_get("normal", v); v = v.reshape(-1, 3).copy(); v[:, 1] *= -1; return v
def put(o, v): w = v.copy(); w[:, 1] *= -1; o.data.vertices.foreach_set("co", w.ravel()); o.data.update()
def paint(o, name, rgb): a = o.data.color_attributes.new(name, "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.concatenate([rgb, np.ones((len(rgb), 1))], 1).astype(F).ravel())
def far(p, lines, pad=0.8):
    """Distance to the nearest crack, how wide that crack is, and how close its ends or joints are."""
    d = np.full(len(p), 9, F); w = np.full(len(p), 0.05, F)
    for pts, width in lines:
        pts = np.array(pts, F); near = np.nonzero(((p > pts.min(0) - pad) & (p < pts.max(0) + pad)).all(1))[0]
        if not len(near): continue
        q = p[near]; best = d[near]; bw = w[near]
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            e = b - a; h = np.clip(((q - a) @ e) / max(e @ e, 1e-6), 0, 1); r = np.sqrt(((q - a - h[:, None] * e) ** 2).sum(1)); ends = min(1, (len(pts) - 1 - i) / 5)
            ww = width * (0.35 + 0.65 * ends); better = r - ww < best - bw; best = np.where(better, r, best); bw = np.where(better, ww, bw)
        d[near] = best; w[near] = bw
    return d, w

# ---------- what everything looks like up close ----------
C = lambda h: np.array([(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)], F)
def finish_flesh(o, limb=None):
    p, n = co(o), nor(o); x, f, z = p.T
    warp = p + np.stack([fbm(p * 0.9, 40), fbm(p * 0.9, 41), fbm(p * 0.9, 42)], -1) * 0.55
    d, w = far(warp * 0.25 + p * 0.75, LINES) if limb is None else (np.full(len(p), 9, F), np.full(len(p), .05, F))
    w = w * (0.55 + 0.9 * np.clip(fbm(p * 1.5, 50, 3) + 0.5, 0, 1.3)); inside = sm(d, w, w * 0.25); lip = np.exp(-((d - w * 1.6) / (w * 1.1 + 0.05)) ** 2)
    e, idn = cells(warp * 0.85, 60); fine = sm(e, 0.05, 0.0) * sm(noise(p * 0.45, 61), 0.0, 0.5) * (limb is None)         # hairline cracks in patches
    e2, _ = cells(warp * 2.3 + 5, 64); hair = sm(e2, 0.045, 0.0) * sm(fbm(p * 0.6, 65), 0.05, 0.35)
    torn = np.zeros(len(p), F); edge = np.zeros(len(p), F)
    if limb is None:
        depth = -pear(p); torn = sm(depth, 0.1, 0.32) ; edge = np.exp(-(np.maximum(bare(p), mouth(p) * 0 - 9) / 0.4) ** 2) * (1 - torn)
        eye = np.sqrt((x - 2.72) ** 2 + (z - 9.75) ** 2) + (f < 1) * 9; sock = sm(eye, 1.6, 1.0)
        grin = np.clip(1 - mouth(p) / 0.7, 0, 1) * (f > 1)
    else: sock = grin = np.zeros(len(p), F)
    lumps = fbm(p * 1.1, 70, 4) * 0.13 + fbm(p * 3.7, 74, 4) * 0.035
    wrinkle = np.abs(noise(np.stack([x * 1.2, f * 1.2, z * 5], -1), 78)) * 0.05 * (limb is not None)
    h = lumps + wrinkle - inside * 0.2 + lip * 0.07 - fine * 0.05 - hair * 0.018 + edge * 0.08 + torn * fbm(p * 4, 80, 3) * 0.14 + sock * np.sin(eye * 16) * 0.03 if limb is None else lumps + np.abs(noise(p * A(4, 4, 1.4), 78)) * 0.07 - hair * 0.02
    put(o, p + n * h[:, None])
    # skin colour
    spots = sm(fbm(p * 0.8, 90, 4), -0.25, 0.4); up = sm(z, 6.5, 11)
    skin = mix(C("#c0634a"), C("#b98079"), up[:, None] * 0.85) * (0.7 + 0.5 * spots[:, None])
    if limb is not None:
        k = limb(p); skin = mix(skin, C("#5a332c") * (0.7 + 0.6 * spots[:, None]), k[:, None])
    skin = mix(skin, C("#3a0d0c"), np.clip(lip * 0.75 + fine * 0.8 + hair * 0.45 + sock * 0.97 + edge * 0.5, 0, 0.95)[:, None])
    skin = mix(skin, C("#2a0705"), np.clip(torn * 0.7 + grin * 0.6, 0, 0.9)[:, None])
    drip = np.zeros(len(p), F)
    if limb is None:
        for cx, bot, ww in [(3.25, 7.1, 0.13), (3.55, 7.9, 0.09), (2.9, 8.0, 0.07)]: drip = np.maximum(drip, sm(np.abs(x - cx - 0.12 * np.sin(z * 2.2)), ww * 1.4, ww * 0.5) * (z < 9.2) * sm(z, bot - 0.2, bot + 0.3) * (f > 0))
        skin = mix(skin, C("#25030a"), drip[:, None] * 0.9)
    # the light inside: strongest in the belly, dying towards the head, blotchy like a coal
    belly = np.exp(-((z - 3.4) / 3.6) ** 2); cloud = sm(fbm(p * 0.4, 95, 3), -0.6, 0.5); thin = 0.8 + 0.2 * sm(fbm(p * 2.2, 99, 4), -0.4, 0.3)
    inner = (0.09 + 0.75 * belly) * (0.5 + 0.55 * cloud) * thin
    if limb is not None: inner = inner * (1 - limb(p) * 0.97) * 0.8
    veil = np.clip(1 - lip * 0.8 - fine * 0.55 - hair * 0.35 - sock - drip - grin * 0.6 - edge * 0.55, 0.02, 1)
    glow = mix(C("#c8351c"), C("#ff7a3c"), sm(inner, 0.15, 0.85)[:, None]) * (inner * veil * (1 - torn))[:, None] * 0.8
    heat = sm(fbm(p * 0.75, 97, 2), -0.08, 0.2) * sm(w, 0.05, 0.13); hot = inside * heat; skin = mix(skin, C("#1c0504"), (inside * (1 - heat))[:, None]); glow = glow * (1 - inside[:, None]) + mix(C("#ff3a08"), C("#ffd27a"), (sm(w - d, 0.03, 0.16) * heat)[:, None]) * (inside * (0.05 + 0.95 * hot))[:, None]
    torn = torn * (1 - sm(eye, 1.5, 1.2)) if limb is None else torn; coal = torn * sm(fbm(p * 2.6, 110, 4), -0.15, 0.35) * (sm(-pear(p), 1.3, 0.35) if limb is None else 0); glow = glow + mix(C("#d01c04"), C("#ff9a3a"), sm(fbm(p * 5, 112, 3), -0.1, 0.4)[:, None]) * (coal * 0.75)[:, None]
    rough = np.clip(0.52 + fbm(p * 2, 120, 3) * 0.3 - drip * 0.35 - sock * 0.2 + torn * 0.2, 0.15, 0.95)
    paint(o, "col", skin); paint(o, "glow", glow); paint(o, "rm", np.stack([rough, rough, rough], -1))
def finish_bone(o, kind):
    p, n = co(o), nor(o); x, f, z = p.T
    warp = p + np.stack([fbm(p * 1.1, 140), fbm(p * 1.1, 141), fbm(p * 1.1, 142)], -1) * 0.5
    e, idn = cells(warp * 0.42 + 3, 150); crack = sm(e, 0.022, 0.0) * sm(fbm(p * 0.5, 151), -0.1, 0.25); e2, _ = cells(warp * 1.6, 155); hair = sm(e2, 0.03, 0.0) * sm(fbm(p * 0.7, 156), 0.0, 0.3)
    seam = np.zeros(len(p), F)
    if kind == "skull": seam = sm(np.abs(x + 0.55 - 0.22 * np.sign(np.sin(z * 9 + f * 5)) * np.abs(np.sin(z * 9 + f * 5)) ** 0.4 - noise(p * 1.5, 160) * 0.15), 0.07, 0.02) * (z > 10.9)
    pits = sm(noise(p * 5.5, 165), 0.45, 0.75) * sm(fbm(p * 0.8, 166), -0.1, 0.3)
    put(o, p + n * (fbm(p * 1.2, 170, 5) * 0.09 - np.clip(crack + seam, 0, 1) * 0.085 - hair * 0.02 - pits * 0.05)[:, None])
    stain = sm(fbm(p * 0.9, 175, 5), -0.15, 0.4)
    bone = mix(C("#c9b48c"), C("#7d6644"), stain[:, None] * 0.75)
    deep = np.clip(-skull_out(p) / 0.7, 0, 1) if kind == "skull" else 0 * x
    if kind == "skull": horn = sm(f, 4.6, 6.0) * sm(z + 0.075 * x * x, 8.2, 8.7); bone = mix(bone, mix(C("#c98f35"), C("#7a4d14"), stain[:, None]), horn[:, None] * 0.9)
    if kind == "jaw": bone = mix(bone * mix(A(0.6, 0.5, 0.42), A(0.28, 0.16, 0.13), sm(x, 1.5, 3.4)[:, None]), C("#4a1410"), (sm(np.abs(x), 1.9, 1.2) * sm(z, 5.9, 6.2) * (f < 7))[:, None])
    bone = mix(bone, C("#2a1a10"), np.clip(crack * 0.9 + seam * 0.85 + hair * 0.6 + pits * 0.6, 0, 0.95)[:, None]); bone = mix(bone, C("#160705"), deep[:, None] * 0.95)
    glow = C("#ff2a08") * (deep * sm(fbm(p * 1.6, 180, 4), 0.0, 0.45) * 0.16)[:, None]
    if kind == "jaw": glow = glow + C("#c01406") * (sm(-f, -5.5, -2.5) * sm(np.abs(x), 2.6, 1) * 0.12)[:, None]
    rough = np.clip(0.55 + stain * 0.25 + fbm(p * 3, 185, 3) * 0.2, 0.25, 0.95)
    paint(o, "col", bone); paint(o, "glow", glow); paint(o, "rm", np.stack([rough] * 3, -1))
def skull_out(p):  # the skull without its holes, to know how deep in a hole we are
    x, f, z = p.T; b = np.stack([x, f, z + 0.075 * x * x - 0.05 * np.clip(f - 6.3, 0, 9) ** 2], -1)
    d = np.minimum(egg(p, (0, -0.3, 9.75), (4.72, 4.5, 3.68)), np.minimum(egg(b, (0, 5.0, 8.72), (2.95, 3.55, 0.72)), egg(p, (0, 4.2, 9.35), (1.75, 2.7, 1.15))))
    for c in (EYE_R,): d = np.minimum(d, ball(p, (c[0] * 0.95, c[1] - 0.75, c[2]), 1.85))
    return np.minimum(d, egg(p, (0, 2.0, 10.6), (3.6, 2.6, 2.1))) + 0.12 + 0.62 * sm(x, 0.2, 1.1) * (1 - sm(f, 4.4, 5.6))

# ---------- small parts: teeth, claws, thread, pupils ----------
def spike(path, r, sides, rings, flat=1.0, bulge=0.0, seed=0, tip=0.02):
    """A tapering tube along a curve through three points."""
    a, b, c = [A(*q) for q in path]; v, q = [], []
    up = A(0, 1, 0.01)
    for i in range(rings + 1):
        t = i / rings; at = (1 - t) ** 2 * a + 2 * t * (1 - t) * (2 * b - (a + c) / 2) + t * t * c; d = 2 * (1 - t) * ((2 * b - (a + c) / 2) - a) + 2 * t * (c - (2 * b - (a + c) / 2)); d = d / np.linalg.norm(d)
        s1 = np.cross(d, up); s1 = s1 / max(np.linalg.norm(s1), 1e-4); s2 = np.cross(s1, d); rr = max(r * (1 - t) ** 0.8 * (1 + bulge * math.sin(math.pi * min(1, t * 2.5))), tip)
        for k in range(sides): an = 2 * math.pi * k / sides; v.append(at + (s1 * math.cos(an) + s2 * math.sin(an) * flat) * rr)
    for i in range(rings):
        for k in range(sides): q.append((i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k))
    return np.array(v, F), np.array(q, np.int32)
def teeth():
    r = random.Random(3)
    for up, n, (cx, cf, rx, rf), z0 in [(1, 23, (0, 4.3, 2.62, 3.75), 8.12), (-1, 19, (0, 4.2, 2.5, 3.35), 6.35)]:
        for i in range(n):
            a = math.radians(-118 + 236 * (i + 0.5) / n + r.uniform(-2, 2)); x, f = cx + math.sin(a) * rx, cf + math.cos(a) * rf; big = r.random()
            l = r.uniform(0.6, 1.2) + (0.55 if (i in (6, 16) if up > 0 else i in (4, 14)) else 0); z = z0 - 0.07 * x * x * (1 if up > 0 else -0.55) + (0.02 * max(0, 5 - f) if up < 0 else 0)
            if up < 0: l *= 0.85
            lean = r.uniform(-0.2, 0.2); tipx, tipf = x * 0.97 + lean, f * 0.985 + 0.02
            yield ("head" if up > 0 else "jaw", [(x, f, z + 0.25 * up), (x + lean * 0.3 + math.sin(a) * 0.1, f + math.cos(a) * 0.1, z - up * l * 0.45), (tipx, tipf, z - up * l)], 0.21 + 0.07 * big)
def stitches():
    r = random.Random(9)
    for which, gap, first in SEAMS:
        pts = np.array(LINES[which][0]); seg = np.linalg.norm(np.diff(pts, axis=0), axis=1); s = np.concatenate([[0], np.cumsum(seg)]); at = 0.25 + first
        while at < s[-1] - 0.1:
            i = min(np.searchsorted(s, at) - 1, len(pts) - 2); q = pts[i] + (pts[i + 1] - pts[i]) * (at - s[i]) / seg[i]; d = (pts[min(i + 2, len(pts) - 1)] - pts[max(i - 1, 0)]); d /= np.linalg.norm(d)
            e = 0.05; base = float(pear(q[None])[0]); n = A(*[float(pear((q + e * np.eye(3, dtype=F)[j])[None])[0]) - base for j in range(3)]); n /= np.linalg.norm(n)
            for turn in ([r.uniform(-0.4, 0.4)] if r.random() > 0.22 else [0.65, -0.65]):
                side = np.cross(d, n); side /= np.linalg.norm(side); side = side * math.cos(turn) + d * math.sin(turn); l = r.uniform(0.38, 0.56)
                if float(bare(q[None])[0]) > 0.3 and float(mouth(q[None])[0]) > 0.3: yield [q - side * l - n * 0.05, q + n * r.uniform(0.13, 0.2), q + side * l - n * 0.05]
            at += gap * r.uniform(0.8, 1.2)
def thread(path, r, sides, rings):
    v, q = [], []; a, b, c = path; m = 2 * b - (a + c) / 2
    for i in range(rings + 1):
        t = i / rings; at = (1 - t) ** 2 * a + 2 * t * (1 - t) * m + t * t * c; d = c - a; d = d / np.linalg.norm(d); s1 = np.cross(d, b - (a + c) / 2); s1 /= np.linalg.norm(s1); s2 = np.cross(s1, d); rr = r * (0.55 if i in (0, rings) else 1)
        for k in range(sides): an = 2 * math.pi * k / sides + t * 2; v.append(at + (s1 * math.cos(an) + s2 * math.sin(an)) * rr)
    for i in range(rings):
        for k in range(sides): q.append((i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k))
    return np.array(v, F), np.array(q, np.int32)
def small(rows, coarse):
    """All little parts as one mesh. Returns points, faces, bone names, kinds, and how far along each point is."""
    V, Q, B, K, T, n = [], [], [], [], [], 0
    for bone, kind, v, q, t in rows: V.append(v); Q.append(q + n); B += [bone] * len(v); K += [kind] * len(v); T.append(t); n += len(v)
    return np.concatenate(V), np.concatenate(Q), np.array(B), np.array(K), np.concatenate(T)
def bits(hi):
    rows, m = [], (3 if hi else 1); along = lambda rings, sides: np.repeat(np.linspace(0, 1, rings + 1), sides)
    for bone, path, r in teeth(): s, g = (24, 24) if hi else (6, 3); v, q = spike(path, r, s, g, 0.8, 0.15); rows.append((bone, "tooth", v, q, along(g, s)))
    for bone, path, r in claw_paths(): s, g = (28, 28) if hi else (7, 4); v, q = spike(path, r, s, g, 1.0, 0.1); rows.append((bone, "claw", v, q, along(g, s)))
    for path in stitches(): s, g = (16, 30) if hi else (5, 3); v, q = thread(path, 0.085, s, g); rows.append(("skin", "thread", v, q, along(g, s)))
    return small(rows, not hi)

FLESH = 11500  # triangles the body may use
def tooth_paint(t, g): return mix(C("#5e2f1c"), C("#cdb088"), sm(t, 0.0, 0.55)[:, None]) * (0.8 + 0.3 * g[:, None])
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    H = 0.06
    dark = lambda s: (lambda p: sm(np.abs(p[:, 0]), 6.0, 7.8))
    PARTS = [("flesh", flesh, (-8.6, -8.7, -0.12), (8.6, 7.0, 14.4), 11500), ("skull", skull, (-5.6, -5.2, 5.6), (5.6, 9.0, 13.8), 7000), ("jaw", jaw, (-5.4, 0.2, 4.9), (5.4, 8.6, 8.8), 1900)]
    PARTS[0] = (*PARTS[0][:4], FLESH)
    for s, n in ((-1, "R"), (1, "L")):
        PARTS.append((f"hand{n}", hand(s), (-10, -1.4, 6.8) if s < 0 else (6.0, -1.4, 6.8), (-6.0, 3.2, 10.2) if s < 0 else (10, 3.2, 10.2), 1150))
        PARTS.append((f"foot{n}", foot(s), (-8, 3, -0.12) if s < 0 else (2.4, 3, -0.12), (-2.4, 8.6, 4.4) if s < 0 else (8, 8.6, 4.4), 1350))
    los = []
    for name, fn, lo, hi, budget in PARTS:
        v, q = mesh(fn, lo, hi, H); o = obj(name, v, q); say(name, len(v))
        l = o.copy(); l.data = o.data.copy(); l.name = "lo_" + name; bpy.context.scene.collection.objects.link(l)
        if FINE: apply(o, "SUBSURF", levels=FINE, render_levels=FINE)
        if name == "flesh": finish_flesh(o)
        elif name[:4] in ("hand", "foot"): finish_flesh(o, (lambda p: sm(np.abs(p[:, 0]), 6.3, 7.7)) if name[:4] == "hand" else (lambda p: sm(p[:, 1], 5.0, 6.2)))
        else: finish_bone(o, name)
        apply(l, "TRIANGULATE"); apply(l, "DECIMATE", ratio=budget / len(l.data.polygons)); say(name, "fine", len(o.data.vertices), "game", len(l.data.polygons)); los.append(l)
        w = l.data.attributes.new("part", "INT", "POINT"); w.data.foreach_set("value", np.full(len(l.data.vertices), [p[0] for p in PARTS].index(name), np.int32))
    names = [p[0] for p in PARTS] + ["head", "jawbits", "skin", "eyes"]
    for hi in (True, False):
        v, q, bone, kind, t = bits(hi); o = obj("bits" if hi else "lo_bits", v, q)
        if hi:
            p = co(o); g = fbm(p * 4, 200, 3); cc = np.empty((len(p), 3), F)
            tooth = tooth_paint(t, g); claw = mix(C("#3a241c"), C("#a88f6c"), sm(t, 0.35, 1.0)[:, None]) * (0.8 + 0.4 * g[:, None]); th = C("#33241c") * (0.8 + 0.5 * np.sin(t * 60)[:, None])
            cc = np.where((kind == "tooth")[:, None], tooth, np.where((kind == "claw")[:, None], claw, th)); put(o, p + nor(o) * (g * 0.02 * (1 - t))[:, None])
            paint(o, "col", np.clip(cc, 0, 1)); paint(o, "glow", cc * 0); paint(o, "rm", np.stack([np.where(kind == "thread", 0.8, 0.32) + g * 0.1] * 3, -1))
        else:
            lab = np.array([names.index({"jaw": "jaw", "head": "skull"}.get(b, b)) for b in bone], np.int32); w = o.data.attributes.new("part", "INT", "POINT"); w.data.foreach_set("value", lab); los.append(o)
    say("game triangles", sum(sum(len(p.vertices) - 2 for p in l.data.polygons) for l in los))
    bpy.context.scene["parts"] = names
    bpy.ops.wm.save_as_mainfile(filepath=out + "/sculpt.blend"); say("saved")
if __name__ == "__main__": build()
