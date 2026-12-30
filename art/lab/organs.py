# The head, the heart and the brain in their jars. The head is made inside its jar: where it would stick out, the glass has pushed it flat.
# x = left/right, f = towards you, z = up. specimens.py turns these into models.
from sculpt import *
from skull import cranium, teeth, TEETH, flip
smax = lambda a, b, k: -join(-a, -b, k)

# ---------- blood vessels that crawl over a surface ----------
def onto(q, fn, k=3):  # moves a point to the surface, and says which way is out
    for _ in range(k):
        e = .04; v = fn((q + np.concatenate([np.zeros((1, 3), F), np.eye(3, dtype=F) * e]))[None])[0]; g = (v[1:] - v[0]) / e; g = g / max(np.linalg.norm(g), 1e-6); q = q - g * v[0]
    return q, g
def crawl(fn, starts, seed, step=.16, wander=.5, deep=2, chance=.3):  # starts = [(from, towards, how many steps, how thick)]
    r = np.random.default_rng(seed); out, todo = [], [(A(*a), A(*b), n, w, 0) for a, b, n, w in starts]
    while todo:
        q, to, n, w, lvl = todo.pop(); q, g = onto(q, fn); d = to - q; path = [q]
        for i in range(n):
            d = d + r.normal(size=3).astype(F) * wander * np.linalg.norm(d); d = d - g * (d @ g); d = d / max(np.linalg.norm(d), 1e-6); q, g = onto(q + d * step, fn, 2); path.append(q)
            if lvl < deep and i > 1 and r.random() < chance: side = np.cross(g, d) * (1 if r.random() < .5 else -1); todo.append((q, q + d * .7 + side, max(3, int((n - i) * r.uniform(.5, 1))), w * .58, lvl + 1))
        out.append((path, w))
    return out
def near(p, lines, pad=.5): s = p.shape[:-1]; d, w = far(p.reshape(-1, 3), lines, pad); return d.reshape(s), w.reshape(s)

# ---------- the head. Real centimetres inside, bloated by a tenth ----------
SW, UP, FWD, R = A(1.3, 1.22, 1.07), 2.8, .02, 2.69     # how swollen, how high it hangs, how far it leans to the front, the inside of the glass
def squash(g):  # near the glass everything is pressed together: what would stick out half a hand's width further still fits, only flatter
    r = np.sqrt(g[..., 0] ** 2 + g[..., 1] ** 2) + 1e-6; t = np.clip((r - 1.85) / (R - 1.85), 0, 1.3); k = (r + .36 * t ** 2.2) / r
    return np.stack([g[..., 0] * k, g[..., 1] * k, g[..., 2]], -1)
def cm(g): g = squash(g); a = .2; c, s = math.cos(a), math.sin(a); q = g - A(0, FWD, UP); return np.stack([q[..., 0] * c - q[..., 1] * s, q[..., 0] * s + q[..., 1] * c, q[..., 2]], -1) * 4 / SW
def lips(p):  # the hole where they were: torn wider on one side
    x, z = p[..., 0] - .55, p[..., 2] + 5.25 - .1 * np.maximum(p[..., 0], 0); w = np.where(x > 0, 4.1, 3.3); rag = noise(p * 1.1, 300) * .16 + noise(p * 2.7, 301) * .09
    return np.maximum((np.sqrt((x / w) ** 2 + (z / 1.95) ** 2 + 1e-6) - 1 + rag) * 1.9, 3.4 - p[..., 1])
def gums(p):
    d = np.full(p.shape[:-1], 9, F)
    for low_, z in ((0, -3.95), (1, -6.8)):
        t = sorted({(round(x, 2), round(f, 2)) for x, f, _, _, _, _, _, l in TEETH if l == low_}); d = np.minimum(d, chain(p, [(x, f - .12, z) for x, f in t], [.62] * len(t), .25))
    for x, f, z, a, w, h, _, l in TEETH: s = -1 if l else 1; d = join(d, rod(p, (x, f + .02, z + s * h * .42), (x * .97, f * .97, z + s * (h * .5 + .7)), w * .5, w * .32), .16)
    return d
def skin(p):
    w = p + np.stack([noise(p * .35, 310), noise(p * .35, 311), noise(p * .35, 312)], -1) * .4; q = flip(w)
    d = cranium(w, q) - .5; d = join(d, egg(w, (0, 4.4, -3.6), (5.4, 5.0, 6.0)), 1.6)
    d = join(d, egg(w, (-4.4, 5.4, -2.6), (3.0, 3.9, 3.9)), 1.2); d = join(d, egg(w, (4.1, 5.2, -2.2), (2.6, 3.4, 3.3)), 1.2)                 # cheeks, one more swollen
    d = join(d, chain(q, [(0, 8.6, -8.3), (2.6, 6.6, -8.0), (5.0, 2.2, -6.4), (5.6, 1.0, -2.0)], [1.45, 1.4, 1.5, 1.4], .8), 1.0)
    d = join(d, chain(q, [(.4, 9.0, 3.5), (2.4, 9.1, 4.0), (5.0, 7.0, 3.0)], [.95, .95, .8], .5), .8)
    d = cut(d, egg(q, (3.1, 10.6, 1.7), (2.1, 2.4, 1.3)), .7); lid = egg(q, (3.15, 7.9, 1.55), (1.75, 1.6, 1.5)); d = join(d, lid, .3)              # sunk eyes, fat lids
    slit = np.abs(q[..., 2] - 1.15 + .09 * (q[..., 0] - 3.15) ** 2) - np.where(w[..., 0] > 0, .72, .06) * sm(np.abs(q[..., 0] - 3.15), 1.6, .4); d = cut(d, np.maximum(slit, np.maximum(8.6 - q[..., 1], np.abs(q[..., 0] - 3.15) - 1.5)), .12)
    d = np.minimum(d, ball(w, (3.15, 8.15, 1.35), 1.36))                                                                                                # one of them is not shut
    d = join(d, chain(w, [(0, 8.9, 3.0), (.1, 10.4, .6), (.2, 11.2, -1.2)], [1.0, 1.25, 1.6], .6), .8); d = join(d, egg(q, (1.75, 9.9, -1.5), (1.15, 1.3, .95)), .6); d = cut(d, egg(q, (.85, 11.0, -2.5), (.42, 1.4, .5)), .15)
    ear = egg(q, (7.35, -.5, .2), (.55, 1.7, 2.9)); ear = cut(ear, egg(q, (7.9, .1, .5), (.5, 1.0, 1.7)), .2); d = join(d, ear, .4)
    d = join(d, rod(w, (0, -.8, -5), (0, -2.0, -12), 5.3, 5.0), 1.4); d = smax(d, -9.7 - p[..., 2] + noise(p * .8, 313) * .8 + noise(p * 2.2, 314) * .3, .3)     # cut, not neatly
    return d
def rotten(p): return noise(p * .33 + 7, 320) + .5 * noise(p * .9, 321) + .22 * noise(p * 2.3, 322)
def loose(p):  # everything before the glass
    d = skin(p); rot = rotten(p); hole = sm(rot, .42, .62) * sm(p[..., 2], 4.5, 2) ; d = d + hole * .55 + sm(np.abs(noise(p * A(2.2, 1.4, .5), 9)), .25, 0) * hole * .3       # where it came off in patches, strings under it
    d = d + np.abs(noise(p * A(.6, .6, 2.2), 324)) * .14 * sm(p[..., 2], 3, 6.5) + fbm(p * 1.1, 325, 4) * .13                                                              # wrinkles from the wet
    d = cut(d, lips(p), .35); mouth = egg(p, (0, 3.2, -5.2), (3.6, 4.4, 3.2)); return np.minimum(np.minimum(d, np.minimum(gums(p), mouth)), teeth(p))
@spread
def head(g):
    p = cm(g); r = np.sqrt(g[..., 0] ** 2 + g[..., 1] ** 2); d = loose(p) / 4 * .7; return smax(d, r - R, .03)                                                                                                         # it spreads out where the glass stops it
def head_col(g, n):
    p = cm(g); a, b, c = fbm(p * .3, 330, 4), fbm(p * 1.3, 331, 4), noise(p * 4.5, 332); q = flip(p); r = mix(C("#8e8a62"), C("#c3b688"), sm(a, -.3, .3)[:, None]); r = mix(r, C("#6f7a4e"), (sm(b, .0, .35) * .5)[:, None])
    r = mix(r, C("#5d3a52"), (sm(noise(p * .4, 333) + sm(p[:, 2], 0, -9) * .5, .15, .7) * .6)[:, None])                                                                       # the blood sank to the bottom
    v = np.abs(noise(p * .62 + noise(p * 1.5, 334)[:, None] * .3, 335)); r = mix(r, C("#3f5a48"), (sm(v, .045, .008) * .7 * sm(np.abs(noise(p * .3, 336)), .05, .3))[:, None])       # marbled veins
    hole = sm(rotten(p), .4, .6) * sm(p[:, 2], 4.5, 2); r = mix(r, C("#6a1c14"), (hole * .9)[:, None]); r = mix(r, C("#c49a70"), (hole * sm(np.abs(noise(p * A(2.2, 1.4, .5), 9)), .1, .0) * .7)[:, None])
    e = lips(p); r = mix(r, C("#5c1a18"), (sm(e, 1.0, .15) * .85)[:, None]); s = skin(p); inside = sm(s, -.1, -.6) * (p[:, 1] > 2); r = mix(r, C("#1a0505"), (inside * .97)[:, None])
    gu = gums(p); on = sm(gu, .1, .0) * (e < .3); gum = mix(C("#8a3a3c"), C("#5a2838"), sm(b, -.2, .3)[:, None]); r = mix(r, gum, on[:, None])
    t = teeth(p); on = sm(t, .09, .02) * (e < .35); up = sm(np.abs(p[:, 2] + 5.28), .2, 1.0); tooth = mix(C("#d2bd78"), C("#8a6420"), up[:, None]); tooth = mix(tooth, C("#3a220c"), (sm(c, .25, .7) * .6)[:, None]); r = mix(r, tooth, on[:, None])
    eye = ball(p, (3.15, 8.15, 1.35), 1.36); on = sm(eye, .1, .0); k = np.sqrt((p[:, 0] - 3.0) ** 2 + (p[:, 2] - 1.25) ** 2); ball_ = mix(C("#b9b79a"), C("#7f8c8a"), sm(k, .75, .6)[:, None]); ball_ = mix(ball_, C("#4c5a5c"), sm(k, .34, .24)[:, None]); r = mix(r, ball_, on[:, None])
    slit = sm(np.abs(q[:, 2] - 1.15 + .09 * (q[:, 0] - 3.15) ** 2), .22, .05) * (np.abs(q[:, 0] - 3.15) < 1.4) * (p[:, 1] > 8) * (p[:, 0] < 0); r = mix(r, C("#20100c"), (slit * .9)[:, None])
    scalp = sm(p[:, 2] - .5 * np.maximum(p[:, 1] - 3, 0), 4.5, 7); r = mix(r, C("#3a3020"), (scalp * (.35 + .4 * sm(b, 0, .3)))[:, None])
    rr = np.sqrt((g[:, 0] ** 2 + g[:, 1] ** 2)); was = loose(p) / 4; flat = sm(R - rr, .1, .02) * (n[:, 0] * g[:, 0] + n[:, 1] * g[:, 1] > .8 * rr); ring = sm(R - rr, .4, .12) * (1 - flat)
    pale = mix(C("#dcd6b4"), C("#c7c69a"), sm(b, -.2, .3)[:, None]); r = mix(r, C("#7a4a48"), (ring * .45)[:, None]); r = mix(r, pale, (flat * (1 - on * 0) * np.where(t < .12, .0, .82))[:, None])           # squeezed white where it touches
    return r * (.82 + .4 * np.clip(b + .4, 0, 1))[:, None]

# ---------- the brain: 17 long, 13 wide ----------
def brain_base(p):
    q = flip(p); d = join(egg(q, (.78, .15, 1.95), (1.0, 2.0, 1.12)), egg(q, (.85, 1.1, 1.6), (.78, .95, .85)), .4); d = join(d, egg(q, (1.12, .55, 1.12), (.62, 1.15, .52)), .14)        # two halves, and the lobe under them
    return np.maximum(d, .03 - np.abs(p[..., 0]))
def gyri(p):
    side = (p[..., :1] > 0) * 5.0; w = p + side; w = w + np.stack([fbm(w * .9, 60, 3), fbm(w * .9, 61, 3), fbm(w * .9, 62, 3)], -1) * 1.15
    a = np.abs(noise(w * 1.75, 63)); b = np.abs(noise(w * 2.6 + 3, 64)); return np.minimum(a * 1.25, b * 1.1 + .035)
@spread
def brain(p):
    k = gyri(p); d = brain_base(p); d = d - .1 + .23 * np.power(np.clip(1 - k / .3, 0, 1), 1.6) + .1 * sm(k, .06, 0)
    c = egg(flip(p), (.55, -1.35, .85), (.85, .72, .56)); leaf = np.sin((p[..., 2] * 1.0 + .35 * p[..., 1] + .06 * noise(p * 3, 66)) * 44); d = join(d, c - .03 + .035 * leaf, .06)
    d = join(d, chain(p, [(0, -.5, 1.0), (0, -.85, .55), (0, -1.1, .05)], [.42, .34, .26], .2), .12); d = join(d, egg(p, (0, -.55, .72), (.42, .4, .34)), .1)
    v, w = near(p, BV); return join(d, v - w * .8, .05) + fbm(p * 7, 67, 2) * .012
BV = crawl(lambda p: brain_base(p) - .07, [((s * .15, f, 3), (s * 1.6, f + g, 1.6), 13, .045) for s in (-1, 1) for f, g in ((1.5, .4), (.8, .2), (.1, -.1), (-.6, -.3), (-1.3, -.5))] + [((s * 1.5, .9, 1.3), (s * 1.6, -1.2, 2.2), 15, .05) for s in (-1, 1)], 5, .17, .35, 2, .3)
def brain_col(p, n):
    k = gyri(p); g = fbm(p * 1.6, 66, 4); f2 = fbm(p * 6, 68, 3); r = mix(C("#c79a8a"), C("#a4675c"), sm(g, -.3, .4)[:, None]); r = mix(r, C("#cbb49a"), (sm(g, .05, .4) * .5)[:, None]); r = mix(r, C("#451014"), (sm(k, .17, .02) * .9)[:, None])
    fine = np.abs(noise(p * 5.5 + g[:, None] * 2, 69)); r = mix(r, C("#8a2a28"), (sm(fine, .07, .01) * .5)[:, None]); v, w = near(p, BV); r = mix(r, C("#3a0a18"), (sm(v - w, .05, -.01) * .95)[:, None])
    c = egg(flip(p), (.55, -1.35, .85), (.85, .72, .56)); leaf = np.sin((p[:, 2] + .35 * p[:, 1] + .06 * noise(p * 3, 66)) * 44); on = sm(c, .08, .0) * (p[:, 1] < -.6) * (p[:, 2] < 1.45); r = mix(r, mix(C("#5a2420"), C("#b07a6a"), sm(leaf, -.6, .6)[:, None]), on[:, None])
    bruise = sm(noise(p * .8 + 3, 70) + .4 * f2, .25, .6); r = mix(r, C("#4c1a30"), (bruise * .55)[:, None]); return r * (.8 + .5 * np.clip(f2 + .4, 0, 1))[:, None]

# ---------- the heart: 12 high ----------
def heart_base(p):
    w = p + np.stack([noise(p * 1.1, 70), noise(p * 1.1, 71), noise(p * 1.1, 72)], -1) * .08; d = join(egg(w, (.05, 0, 1.6), (1.28, 1.08, 1.4)), egg(w, (.5, .12, .72), (.82, .78, .82)), .5)
    d = join(d, egg(w, (-.62, .28, 1.75), (.8, .8, 1.05)), .3); d = join(d, egg(w, (-.85, .1, 2.6), (.68, .72, .6)), .16); d = join(d, egg(w, (.95, -.1, 2.6), (.58, .64, .52)), .16)                                      # four rooms
    fl = np.abs(noise(w * 3.2, 73)) * .1; d = join(d, chain(w, [(-.7, .75, 2.75), (-.25, .95, 2.65), (.05, .95, 2.45)], [.3, .24, .1], .12) + fl, .08); return join(d, chain(w, [(1.15, .45, 2.75), (.85, .8, 2.55)], [.28, .14], .1) + fl, .08)                            # its two little ears
def pipes(w):
    ao = chain(w, [(-.05, -.05, 2.5), (-.2, 0, 3.4), (.15, -.15, 4.0), (.8, -.4, 3.95), (1.1, -.55, 3.3)], [.44, .4, .39, .36, .32], .15); pul = chain(w, [(.3, .45, 2.5), (.4, .5, 3.15), (.95, .25, 3.5), (1.55, .15, 3.45)], [.4, .37, .32, .27], .12); vc = chain(w, [(-.95, -.05, 2.7), (-1.0, -.1, 4.0)], [.33, .31], .1)
    d = np.minimum(np.minimum(ao, pul), vc)
    for a, b, r in (((-.1, -.05, 3.95), (-.2, -.05, 4.65), .17), ((.25, -.2, 4.1), (.28, -.2, 4.8), .14), ((.6, -.3, 4.1), (.72, -.32, 4.7), .15), ((-.95, -.4, 2.6), (-1.55, -.75, 2.75), .2), ((1.1, -.5, 2.7), (1.6, -.8, 2.9), .19)): d = join(d, rod(w, a, b, r, r * .95), .08)
    return d
HV = crawl(heart_base, [((.45, 1.0, 2.35), (.62, .8, -.2), 15, .1), ((.45, 1.0, 2.3), (1.6, .3, 1.0), 12, .075), ((-.35, 1.0, 2.35), (-1.5, .2, 1.6), 10, .095), ((-1.35, .3, 2.0), (-.3, .6, .0), 12, .075), ((.9, -.8, 2.2), (.5, -.9, 0), 13, .09), ((-.5, -.9, 2.2), (.1, -.9, .2), 12, .08), ((-.1, 1.05, 2.2), (.2, 1.1, .3), 11, .06)], 9, .17, .3, 3, .42)
@spread
def heart(p):
    d = join(heart_base(p), pipes(p), .14)
    for a, b, r in (((-.2, -.05, 4.4), (-.22, -.05, 5.1), .1), ((.28, -.2, 4.5), (.28, -.2, 5.2), .08), ((.71, -.32, 4.45), (.76, -.33, 5.1), .09), ((-1.0, -.1, 3.6), (-1.0, -.1, 4.6), .2), ((1.35, .17, 3.47), (2.0, .1, 3.45), .17), ((1.1, -.55, 3.45), (1.18, -.6, 2.7), .2), ((-1.4, -.67, 2.72), (-1.9, -.9, 2.8), .12), ((1.45, -.71, 2.84), (1.9, -.93, 2.95), .11)): d = smax(d, -rod(p, a, b, r, r), .03)     # cut pipes are hollow
    v, w = near(p, HV); d = join(d, v - w * .75, .07); return d + np.abs(noise(p * A(2.6, 2.6, 6.5) + p[..., :1] * 2.5, 84)) * .035 + fbm(p * 5, 75, 3) * .025
def heart_col(p, n):
    g = fbm(p * 1.5, 80, 4); f2 = fbm(p * 5.5, 81, 3); fib = np.abs(noise(p * A(2.6, 2.6, 6.5) + p[:, :1] * 2.5, 84)); r = mix(C("#5e0f0d"), C("#97291f"), sm(g, -.3, .35)[:, None]); r = mix(r, C("#c0604a"), (sm(fib, .15, .5) * .35)[:, None])
    v, w = near(p, HV); groove = sm(np.abs(p[:, 2] - 2.35 + .12 * p[:, 0]), .55, .1); fat = sm(sm(v - w, .3, .02) * .75 + groove * .8 + fbm(p * 2.6, 82, 3) * .9 - .58, 0, .3) * sm(p[:, 2], 3.1, 2.7); r = mix(r, mix(C("#c9a052"), C("#e0c684"), sm(f2, -.2, .3)[:, None]), (fat * .85)[:, None])
    red = noise(p * .6, 86) > 0; r = mix(r, np.where(red[:, None], C("#8a0c10"), C("#2a1236")), (sm(v - w, .045, -.015) * .97)[:, None])
    pipe = sm(pipes(p), .12, .0) * sm(p[:, 2], 2.55, 2.95); r = mix(r, mix(C("#b8685a"), C("#d8a890"), sm(g, -.2, .3)[:, None]), (pipe * .9)[:, None]); blue = sm(p[:, 0], -.6, -.75) * pipe; r = mix(r, C("#57405e"), (blue * .7)[:, None])
    clot = sm(noise(p * 1.4 + 9, 87) + f2 * .5, .42, .62); r = mix(r, C("#240306"), (clot * .8)[:, None]); return r * (.74 + .55 * np.clip(f2 + .4, 0, 1))[:, None]
