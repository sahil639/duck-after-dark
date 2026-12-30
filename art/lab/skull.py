# A human skull, built from real measurements. Everything here is in centimetres:
# x = its left/right, f = forwards, z = up. 0 is halfway between the ear holes, level with the lower rim of the eye sockets.
# 18.5 long, 14 wide, 13 across the cheekbones, 20.5 high with the jaw. specimens.py turns it into a model.
from sculpt import *
flip = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)

# ---------- teeth: along the arch, from the middle to the back. (width, height, depth) ----------
UP = [(.86, 1.05, .7), (.68, .95, .62), (.78, 1.1, .8), (.7, .85, .9), (.68, .8, .9), (1.0, .72, 1.1), (.95, .68, 1.05)]
LOW = [(.55, .95, .6), (.6, .95, .62), (.7, 1.1, .78), (.7, .85, .8), (.72, .8, .82), (1.08, .7, 1.02), (1.02, .66, 1.0)]
def arch(sizes, wide, front, long, z):  # places on half an ellipse, so the teeth stand shoulder to shoulder
    t = np.linspace(0, math.pi / 2, 600); x, f = wide * np.sin(t), front - long + long * np.cos(t); s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(f)))])
    out, at = [], .02
    for w, h, d in sizes: i = np.searchsorted(s, at + w / 2); j = min(i + 1, 599); out.append((x[i], f[i], z, math.atan2(-(f[j] - f[i - 1]), x[j] - x[i - 1]), w, h, d)); at += w
    return out
rnd = random.Random(4); TEETH = []
for low_, row in ((0, arch(UP, 3.05, 9.1, 5.3, -4.62)), (1, arch(LOW, 2.8, 8.72, 5.2, -5.92))):
    for i, (x, f, z, a, w, h, d) in enumerate(row):
        for s in (-1, 1):
            if (low_, i, s) in ((0, 3, 1), (1, 4, -1), (1, 0, 1)): continue                                      # lost long ago
            TEETH.append((s * x, f, z + rnd.uniform(-.07, .07), s * a + rnd.uniform(-.09, .09), w, h * (.55 if (low_, i, s) == (0, 1, -1) else 1), d, low_))   # and one broke off
def one_tooth(p, t):
    x, f, z, a, w, h, d, low_ = t; q = p - A(x, f, z); c, s = math.cos(a), math.sin(a); u = q[..., 0] * c - q[..., 1] * s; v = q[..., 0] * s + q[..., 1] * c
    k = np.clip(q[..., 2] / h * (1 if low_ else -1) + .5, 0, 1); wide = .5 * w * (.8 + .22 * k); deep = .5 * d * (1 - (.45 * k if w < .8 and d < .85 else .08 * k))     # wider at the biting edge, and front teeth are chisels
    b = np.stack([np.abs(u) - wide + .13, np.abs(v) - deep + .13, np.abs(q[..., 2]) - h / 2 + .13], -1)
    return np.sqrt((np.maximum(b, 0) ** 2).sum(-1)) + np.minimum(b.max(-1), 0) - .13
def teeth(p):
    d = np.full(p.shape[:-1], 9, F)
    for t in TEETH: d = np.minimum(d, one_tooth(p, t))
    return d
def roots(p, d):  # the bone swells over every root
    for x, f, z, a, w, h, _, low_ in TEETH:
        s = -1 if low_ else 1; d = join(d, rod(p, (x * .99, f * .985, z + s * h * .5), (x * .96, f * .95, z + s * (h * .5 + 1.05)), w * .42, w * .2), .22)
    return d

# ---------- the seams between the plates ----------
def wiggle(p, s): return noise(p * 1.9, s) * .24 + noise(p * 4.3, s + 1) * .17 + noise(p * 9, s + 2) * .06
def seams(p):
    x, f, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; far = np.full(x.shape, 9, F)
    crown = f - np.interp(x, [0, 2, 4, 5, 6], [2.6, 2.9, 3.6, 4.2, 4.4]).astype(F) + wiggle(p, 200) * 1.2; coronal = np.where((z > 3.2) & (f > 0), np.abs(crown), far)
    sagittal = np.where((f < 2.6) & (f > -6.6) & (z > 5), np.abs(p[..., 0] + wiggle(p, 210) * 1.7), far)
    lamb = z - np.interp(x, [0, 1.5, 3.5, 5.2, 6.5], [7.6, 6.5, 4.2, 1.6, .6]).astype(F) + wiggle(p, 220) * 1.9; lambdoid = np.where(f < -3.2, np.abs(lamb) * .8, far)
    r = np.sqrt((f - .6) ** 2 + ((z - 1.2) * 1.12) ** 2) + wiggle(p, 230) * .7; squamous = np.where((x > 4.2) & (z > 1.0) & (f < 4.6), np.abs(r - 4.1), far)
    face = np.where((f > 5) & (z < 1.4) & (x > 2.2), np.abs(x - 3.7 - .28 * (z + 1.2) + wiggle(p, 240) * .5), far); nose = np.where((f > 7.6) & (z > 1.2) & (z < 3.4), np.minimum(np.abs(z - 3.0 + .25 * x + wiggle(p, 250) * .3) + np.maximum(x - 1.2, 0), np.abs(p[..., 0]) + np.maximum(z - 2.9, 0)), far)
    return np.minimum(np.minimum(np.minimum(coronal, sagittal), np.minimum(lambdoid, squamous)), np.minimum(face, nose) * 1.4)

ORBIT = ((3.35, 9.0, 1.65), (2.0, 3.6, 1.9))
def socket(q):  # four rounded corners outside, narrowing to a point inside
    a, b = A(*ORBIT[0]), A(*ORBIT[1]); d = b - a; h = np.clip(((q - a) * d).sum(-1) / (d * d).sum(), -.4, 1); w = q - a - h[..., None] * d
    u, v = w[..., 0] + .16 * w[..., 2], w[..., 2] + .16 * w[..., 0]; r = 1 - .78 * np.clip(h, 0, 1) ** 1.25
    return np.maximum((np.power((np.abs(u) / 2.1) ** 3.1 + (np.abs(v) / 2.0) ** 3.1 + 1e-9, 1 / 3.1) - r) * 1.55, 3.7 - q[..., 1])
def nose_hole(p):  # an upside down heart
    x, z = np.abs(p[..., 0]), p[..., 2]; wide = np.interp(z, [-2.6, -2.35, -1.6, -.6, .4, 1.15, 1.35], [.0, .85, 1.22, 1.12, .8, .42, .0]).astype(F)
    return np.maximum(np.maximum((x - wide) * .85, np.abs(z + .6) - 1.98), 5.2 - p[..., 1])

def cranium(p, q):
    d = join(egg(p, (0, -.6, 4.6), (6.7, 8.5, 7.0)), egg(p, (0, 3.7, 4.9), (5.3, 5.2, 5.2)), 1.6)
    d = join(d, egg(q, (2.5, -2.4, 5.2), (4.35, 4.8, 4.3)), 1.4)                                      # the wide part, above and behind the ears
    d = join(d, egg(p, (0, -4.8, 3.3), (5.0, 4.5, 4.6)), 1.1); d = join(d, egg(p, (0, -8.6, 1.4), (1.0, .7, .5)), .7)  # the back of the head, and its bump
    d = cut(d, p[..., 2] + 1.9 + .24 * np.minimum(p[..., 1], 0), 1.0)                                 # flat underneath
    d = cut(d, egg(q, (6.6, 5.2, 2.2), (2.1, 3.0, 3.4)), 1.1)                                        # pinched behind the eyes
    d = cut(d, egg(p, (0, -3.2, -2.6), (1.5, 1.8, 1.4)), .3)                                          # where the spine went in
    return d
def face(p, q, d):
    d = join(d, chain(q, [(.35, 8.6, 3.35), (2.2, 8.6, 3.95), (4.1, 7.7, 3.65), (5.0, 6.75, 2.45)], [.6, .6, .55, .5], .4), .9); d = join(d, egg(q, (3.2, 5.4, 1.7), (2.55, 3.0, 2.5)), .5)    # brow ridge, ending outside the eye
    d = join(d, egg(p, (0, 5.9, 0.2), (3.1, 3.2, 3.2)), .8); d = join(d, egg(p, (0, 5.4, -2.9), (3.05, 3.5, 1.5)), .9)               # upper jaw
    d = join(d, chain(q, [(2.1, 8.15, -1.6), (3.6, 7.5, -.75), (4.9, 6.75, -.95), (5.75, 5.5, -.75)], [.75, .82, .95, .7], .5), .65)     # cheekbone
    d = join(d, rod(q, (5.05, 6.7, 2.3), (5.05, 6.55, -.4), .5, .72), .5)                                                                # its upright, beside the eye
    d = join(d, rod(q, (1.05, 8.65, 2.9), (1.75, 8.0, -.6), .5, .5), .4)                                                               # beside the nose
    d = join(d, chain(p, [(0, 8.5, 3.1), (0, 9.0, 2.3), (0, 9.6, 1.5)], [.78, .7, .56], .3), .45)                               # nose bones
    d = join(d, rod(q, (1.0, 8.9, -2.75), (2.6, 6.6, -3.2), .62, .8), .7)
    d = cut(d, egg(q, (2.95, 8.2, -2.35), (.75, .85, .75)), .7)                                                                         # hollow under the cheek
    d = cut(d, socket(q), .28); d = cut(d, nose_hole(p), .14)
    wall = np.maximum(np.maximum(np.abs(p[..., 0] - .1 - .06 * np.sin(p[..., 2] * 2)) - .09, np.abs(p[..., 2] + .6) - 1.8), np.abs(p[..., 1] - 7.0) - 1.1); d = np.minimum(d, wall)      # the thin wall inside the nose
    d = join(d, rod(q, (.95, 7.6, -1.1), (.75, 5.6, -.9), .27, .25), .08); d = join(d, egg(p, (0, 9.2, -2.55), (.22, .5, .3)), .2)       # shells inside, spine below
    for c in ((3.05, 7.95, -.75), (2.6, 8.55, 3.45)): d = cut(d, ball(q, c, .17), .06)                                                 # holes for the nerves
    d = join(d, chain(q, [(5.75, 5.5, -.75), (6.45, 3.7, -.55), (6.5, 1.9, -.35), (6.0, .2, .05)], [.62, .4, .38, .5], .3), .32)        # the arch to the ear, free of the skull
    d = cut(d, ball(q, (6.4, -.35, -.55), .42), .2); d = join(d, rod(q, (5.35, -1.5, -.6), (5.0, -1.0, -3.0), 1.15, .5), .6)            # ear hole, and the bump behind it
    d = join(d, egg(q, (5.5, -4.6, .9), (.9, 1.2, .8)), .8)
    return cut(d, egg(p, (0, 4.8, -4.6), (2.05, 3.4, 1.35)), .3)                                                                        # roof of the mouth
def jaw(p, q):
    d = chain(q, [(0, 8.0, -7.6), (1.5, 7.65, -7.55), (2.9, 5.7, -7.2), (4.0, 3.6, -6.9), (4.85, 1.6, -6.3)], [.85, .85, .8, .78, .75], .5)
    d = join(d, chain(q, [(0, 8.35, -8.55), (1.4, 7.9, -8.5), (3.0, 5.6, -8.0), (4.4, 3.0, -7.4)], [.75, .75, .55, .5], .5), .6); d = join(d, egg(p, (0, 8.75, -8.45), (1.25, .7, .8)), .5)   # chin
    d = join(d, chain(q, [(0, 7.95, -6.75), (1.6, 7.45, -6.7), (2.75, 5.2, -6.55), (3.0, 3.6, -6.5)], [.55, .55, .6, .62], .4), .4)      # where the teeth stand
    ramus = np.maximum(egg(q, (5.15, 2.0, -3.7), (.62, 2.0, 4.3)), -9); d = join(d, ramus, .6); d = join(d, egg(q, (5.0, .95, -6.2), (.6, 1.1, 1.0)), .5)
    d = cut(d, egg(q, (5.3, 2.35, -.35), (1.2, .85, 1.35)), .25)                                                                       # the notch between its two horns
    d = join(d, rod(q, (5.2, 3.35, -2.2), (5.35, 3.6, -.75), .42, .22), .3); d = join(d, rod(q, (5.2, .9, -2.2), (5.35, .75, -.75), .5, .5), .3); d = join(d, egg(q, (5.35, .75, -.62), (.95, .45, .42)), .15)
    return cut(d, ball(q, (2.75, 6.6, -7.35), .2), .06)

@spread
def human(g):
    p = g * 4; p = p + np.stack([noise(p * .16, 260), noise(p * .16, 261), noise(p * .16, 262)], -1) * .22; q = flip(p)       # nobody is the same on both sides
    d = face(p, q, cranium(p, q)); d = roots(p, np.minimum(d, jaw(p, q)))
    s = seams(p); d = d + .11 * sm(s, .13, .02); d = d + fbm(p * .55, 263, 3) * .16 + fbm(p * 2.6, 266, 3) * .035
    pits = sm(noise(p * 3.4, 268), .55, .8) * sm(np.abs(noise(p * .5, 269)), .1, .3); d = d + pits * .06
    t = teeth(p); return np.where(t < d, t, join(d, t, .05)) / 4
def human_col(g, n):
    p = g * 4; p = p + np.stack([noise(p * .16, 260), noise(p * .16, 261), noise(p * .16, 262)], -1) * .22; q = flip(p); a, b, c = fbm(p * .42, 270, 4), fbm(p * 1.9, 271, 4), noise(p * 5.5, 272)
    r = mix(C("#a9854c"), C("#dcc592"), sm(a, -.32, .3)[:, None]); r = mix(r, C("#8a6230"), (sm(b, .02, .34) * .6)[:, None]); r = mix(r, C("#e6d6ab"), (sm(n[:, 2], .55, 1) * sm(a, -.1, .3) * .35)[:, None])
    r = mix(r, C("#6e4a22"), (sm(p[:, 2], 1, -8) * .22 + sm(p[:, 1], -4, -9) * .2)[:, None])                                                                                      # it lay on its back in the earth
    s = seams(p); r = mix(r, C("#2e1a0c"), (sm(s, .17, .03) * .9)[:, None]); r = mix(r, C("#6b4420"), (sm(s, .75, .1) * .45 * sm(b, -.3, .2))[:, None])
    crack = np.abs(noise(p * .75 + 4, 274) + .35 * noise(p * 2.3, 275)); r = mix(r, C("#2c1a0e"), (sm(crack, .022, .0) * sm(a, .05, .2) * .85)[:, None])
    inside = np.minimum(np.minimum(socket(q) + .85, nose_hole(p) + .3), 9); deep = sm(inside, .35, -.2); r = mix(r, C("#1a0e07"), (deep * .9)[:, None])
    t = teeth(p); on = sm(t, .07, .01); up = sm(np.abs(p[:, 2] + 5.28), .25, 1.05); tooth = mix(C("#cdb27a"), C("#7e5524"), up[:, None]); tooth = mix(tooth, C("#3c2110"), (sm(c, .35, .7) * .5)[:, None]); r = mix(r, tooth, on[:, None])
    gap = sm(np.abs(p[:, 2] + 5.28), .14, .02) * (p[:, 1] > 3) * (q[:, 0] < 3.8); r = mix(r, C("#20100a"), (gap * .8)[:, None])
    stain = sm(noise(p * A(.55, .55, .3), 277) + .4 * b, .3, .55); r = mix(r, C("#4a1a0e"), (stain * .55)[:, None])                                                               # old blood, dried brown
    return r * (.84 + .34 * np.clip(b + .4, 0, 1))[:, None]
