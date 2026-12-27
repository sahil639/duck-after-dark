# Sculpts phase 2 of the boss: the Burning Hatchling, from its own turnaround. Same body, bones and parts as sculpt.py, new skin.
# blender -b -P burning.py -- <work folder> [fine: 0, 1 or 2]
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy, sculpt as S
from sculpt import *
A, C, F = S.A, S.C, S.F

# ---------- finding a spot on its body ----------
base = S.flesh
def hit(start, to):  # the first bit of skin on the way from start to "to"
    k = np.linspace(0, 1, 700)[:, None]; q = (A(*start) * (1 - k) + A(*to) * k).astype(F); i = int(np.argmax(base(q) < 0)); return tuple(float(v) for v in q[i])
front = lambda x, z: hit((x, 9.5, z), (x, -1, z))
back = lambda x, z: hit((x, -9.5, z), (x, 1, z))
side = lambda f, z, s=-1: hit((s * 9.5, f, z), (0, f, z))

# ---------- boils: [where, how big] ----------
SPOTS = [(front(-4.1, 4.0), 1.0), (front(-5.5, 5.8), .5), (front(-4.1, 5.75), .62), (front(-2.45, 5.2), .7), (front(-2.1, 4.25), .5), (front(-5.3, 4.9), .55),
    (front(2.75, 5.35), .8), (front(1.55, 4.3), .6), (front(2.6, 2.65), 1.15), (front(4.8, 4.7), 1.35), (side(.6, 4.7, 1), .9), (side(2.2, 2.9, 1), .7), (side(-1.6, 6.0, 1), .7),
    (front(2.95, 12.9), .95), (front(1.5, 11.95), .75), (front(3.9, 11.6), .5), (front(4.75, 10.7), .45),
    (side(-3.95, 5.5), .95), (side(-2.75, 4.5), 1.1), (side(-3.6, 3.2), .8), (side(-4.3, 2.2), .72), (side(2.5, 5.7), .5), (side(1.0, 2.5), 1.15), (side(-1.5, 5.9), .5),
    (back(1.35, 9.8), 1.25), (back(3.05, 8.5), .75), (back(2.35, 7.6), .85), (back(4.25, 6.6), 1.3), (back(3.05, 11.2), .85), (back(2.6, 12.9), 1.0), (back(2.6, 4.2), .4), (back(5.0, 2.7), .7), (back(4.9, 10.5), .55), (back(5.2, 4.6), .6)]
def lumps():
    r = random.Random(12); o = []
    for at, big in SPOTS:
        q = A(*at); e = .06; g = A(*[float(base((q + e * np.eye(3, dtype=F)[j])[None])[0]) for j in range(3)]) - float(base(q[None])[0]); n = g / max(np.linalg.norm(g), 1e-5)
        o.append((q - n * big * .42, big))
        t1 = np.cross(n, A(.3, .2, 1)); t1 /= np.linalg.norm(t1); t2 = np.cross(n, t1)
        for i in range(0 if big < .55 else 4 if big < .9 else 7):
            a = i * 2.4 + r.uniform(-.4, .4); d = big * r.uniform(.35, .72); s = big * r.uniform(.48, .68); o.append((q + (t1 * math.cos(a) + t2 * math.sin(a)) * d - n * s * r.uniform(.3, .55), s))
    return o
LUMPS = lumps()
@S.spread
def boil(p):  # distance to the nearest boil, and to the border between two of them
    d1 = np.full(p.shape[:-1], 9, F); d2 = d1.copy()
    for c, r in LUMPS: d = np.sqrt(((p - c) ** 2).sum(-1)) - r; d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
    return d1.astype(F), (d2 - d1).astype(F)
def flesh(p):
    shape = p.shape[:-1]; q = p.reshape(-1, 3); d = base(q); b = boil(q)[0]
    lid = np.sqrt((q[:, 0] - 2.72) ** 2 + (q[:, 2] - 9.8) ** 2) # its left eye sits in thick lids
    d = join(d, np.sqrt((lid - 1.12) ** 2 + (q[:, 1] - 4.62) ** 2) - .2, .3)
    b = np.maximum(b, .25 - np.minimum(bare(q), 9)) # not on the bone
    b = np.maximum(b, .2 - S.mouth(q)); b = np.maximum(b, np.where(q[:, 1] > 2, 1.45 - lid, -9))
    return join(d, b, .1).reshape(shape)
S.flesh = flesh; S.FLESH = 17000

# ---------- cracks and where they burn right through ----------
S.CRACKS = [
    ([front(-4.7, 7.0), front(-3.9, 6.5), front(-3.3, 5.6), front(-3.0, 4.7), front(-2.0, 3.5), front(-1.9, 2.65), front(-1.0, 2.05)], .19), ([front(-1.0, 2.05), front(.4, 2.6), front(1.45, 3.2), front(2.1, 3.8), front(2.8, 4.3)], .11),
    ([front(2.8, 4.3), front(3.5, 5.3), front(4.3, 6.3), front(4.9, 7.2)], .19), ([front(1.45, 3.2), front(1.35, 1.9), front(1.5, .5)], .13), ([front(2.8, 4.3), front(3.75, 3.5), front(4.1, 2.4), front(3.4, 1.4)], .14),
    ([front(-1.85, 5.4), front(-1.9, 4.5), front(-2.0, 3.5)], .1), ([front(-2.0, 3.5), front(-1.1, 3.5), front(-.5, 3.9)], .06), ([front(-1.9, 2.65), front(-2.3, 1.9), front(-2.5, 1.1)], .06), ([front(-1.0, 2.05), front(-.4, 1.4), front(-.2, .9)], .06), ([front(-5.4, 6.4), front(-4.7, 5.1), front(-5.2, 4.1), front(-4.9, 3.2)], .11), ([front(.4, 2.6), front(.7, 3.3), front(.4, 4.0)], .05),
    ([front(.9, 12.6), front(1.75, 12.5), front(2.0, 12.1)], .07), ([front(3.1, 12.4), front(2.65, 11.9), front(3.0, 11.1)], .07), ([front(1.1, 11.2), front(1.3, 10.6), front(1.6, 10.2)], .06), ([front(4.0, 9.9), front(4.5, 10.3), front(4.8, 10.0)], .06),
    ([side(-5.2, 8.2), side(-4.7, 6.6), side(-4.9, 5.0), side(-4.6, 3.2), side(-3.5, 1.75), side(-3.1, .7)], .18), ([side(-4.6, 3.2), side(-5.6, 2.6), side(-5.6, 1.6)], .09), ([side(-3.5, 1.75), side(-2.2, 2.2), side(-1.6, 3.0), side(-2.0, 3.6)], .09),
    ([side(.1, 6.4), side(.5, 5.2), side(.9, 4.2), side(1.3, 3.5), side(2.3, 3.1)], .17), ([side(3.0, 6.8), side(3.9, 5.7), side(4.2, 4.8), side(3.6, 4.0)], .13),
    ([side(-4.2, 7.9, 1), side(-3.6, 6.4, 1), side(-3.8, 4.7, 1), side(-3.0, 3.2, 1), side(-2.4, 1.6, 1)], .17), ([side(-3.0, 3.2, 1), side(-1.4, 3.3, 1), side(.4, 3.4, 1), side(1.4, 3.9, 1)], .11), ([side(2.9, 6.2, 1), side(2.4, 5.0, 1), side(1.4, 3.9, 1), side(1.0, 2.2, 1)], .13),
    ([back(.55, 12.4), back(.55, 10.9), back(-.2, 9.2), back(.6, 8.2), back(1.5, 7.2), back(1.9, 6.2)], .2), ([back(-.2, 9.2), back(-1.2, 8.3), back(-2.4, 7.9)], .13), ([back(-1.2, 8.3), back(-.9, 7.4), back(-1.0, 6.7)], .06), ([back(1.5, 7.2), back(1.2, 6.2), back(1.5, 5.5)], .07),
    ([back(-2.4, 7.9), back(-2.6, 6.7), back(-3.7, 5.9), back(-4.3, 4.6), back(-5.1, 3.3), back(-3.6, 2.2), back(-2.6, 1.0)], .13), ([back(4.6, 9.8), back(3.6, 9.6), back(3.4, 7.4), back(3.3, 5.4), back(4.4, 4.3), back(4.3, 2.9), back(4.5, 1.6)], .15), ([back(4.5, 1.6), back(3.4, 1.9), back(2.9, 2.6)], .07), ([back(4.5, 1.6), back(3.4, 1.2), back(2.6, 1.1)], .06),
]
S.SEAMS = [(w, gap * 1.35, first) for w, gap, first in [(0, 1.15, .9), (1, .8, .15), (3, .72, .0), (5, .7, .1), (4, 1.0, .5), (9, .7, .0), (2, .6, 1.6), (11, .4, .1), (14, .3, .1), (15, .85, .0), (18, .5, .1), (19, .6, .2), (17, .8, .4), (20, .85, .0), (22, .7, .2), (21, .8, .3), (23, 1.3, 2.4), (24, .9, .8), (27, .75, .1), (28, .8, .0)]]
S.LINES = [(S.wavy(p, 7, i), w) for i, (p, w) in enumerate(S.CRACKS)]; S.LINES += S.twigs()
HOT = [front(-3.3, 5.6), front(-2.0, 3.5), front(2.8, 4.3), front(3.5, 5.3), side(-4.6, 3.2), side(-3.5, 1.75), side(1.3, 3.5), side(4.2, 4.8), back(.55, 10.9), back(-.2, 9.2), back(1.1, 7.7), back(4.5, 1.6), back(-5.1, 3.3), side(1.4, 3.9, 1), side(-3.0, 3.2, 1)]
def hot(p):
    d = np.full(len(p), 9, F)
    for q in HOT: d = np.minimum(d, np.sqrt(((p - A(*q)) ** 2).sum(-1)))
    return np.exp(-(d / .85) ** 2)

# ---------- its skin ----------
def finish_flesh(o, limb=None):
    p, n = co(o), nor(o); x, f, z = p.T; whole = limb is None
    warp = p + np.stack([fbm(p * .9, 40), fbm(p * .9, 41), fbm(p * .9, 42)], -1) * .4
    zero = np.zeros(len(p), F)
    d, w = far(warp * .22 + p * .78, S.LINES) if whole else (zero + 9, zero + .05)
    burn = hot(p) if whole else zero
    w = w * (.5 + .8 * np.clip(fbm(p * 1.5, 50, 3) + .5, 0, 1.3)) * (1 + .85 * burn); inside = sm(d, w, w * .25); lip = np.exp(-((d - w * 1.6) / (w * 1.1 + .05)) ** 2)
    e, _ = cells(warp * .8, 60); fine = sm(e, .035, 0) * sm(noise(p * .45, 61), .1, .55) * whole
    e2, _ = cells(warp * 2.3 + 5, 64); hair = sm(e2, .04, 0) * sm(fbm(p * .6, 65), .05, .35)
    if whole:
        torn = sm(-base(p) * 0 - pear(p), .1, .32); open_ = bare(p); edge = np.exp(-(open_ / .34) ** 2) * (1 - torn); b, crease = boil(p)
        eye = np.sqrt((x - 2.72) ** 2 + (z - 9.8) ** 2) + (f < 1) * 9; sock = sm(eye, 1.02, .9); ring = sm(eye, 1.9, 1.1) * (1 - sock); grin = np.clip(1 - mouth(p) / .7, 0, 1) * (f > 1)
        torn = torn * (1 - sm(b, .3, .05)); lump = sm(b, .16, .0) * (1 - torn); foot_ = np.exp(-((b - .14) / .12) ** 2) * (1 - torn); gap = sm(crease, .16, .0) * lump
        tail = np.sqrt(x * x + ((z - 4.9) * .95) ** 2) + fbm(p * .9, 130, 3) * .9; ash = sm(tail, 2.3, .7) * sm(-f, 3.8, 5.2); ash = np.maximum(ash, sm(-f, 6.6, 7.4)); an = np.arctan2(z - 4.9, x); rays = np.abs(np.sin(an * 7 + noise(p * 1.1, 131) * 2.4)) ** 3 * ash
    else: torn = edge = sock = ring = grin = lump = foot_ = gap = ash = rays = zero
    lumpy = fbm(p * 1.1, 70, 4) * .1 + fbm(p * 3.7, 74, 4) * .03
    if whole: h = lumpy - inside * .2 + lip * .07 - fine * .045 - hair * .015 + edge * .1 + torn * fbm(p * 4, 80, 3) * .16 + ring * np.sin(eye * 21) * .035 - gap * .09 - foot_ * .05 - rays * .13 + lump * fbm(p * 2.6, 84, 3) * .05
    else: h = lumpy + np.abs(noise(p * A(4, 4, 1.4), 78)) * .08 - hair * .02
    put(o, p + n * h[:, None])
    blot = sm(fbm(p * .8, 90, 4), -.25, .4); high = sm(z, 5.5, 9.5); vein = sm(np.abs(noise(warp * 1.5, 93)), .07, .0) * sm(fbm(p * .5, 94), -.2, .2)
    skin = mix(C("#c2664a"), C("#bd8074"), high[:, None]) * (.72 + .45 * blot[:, None]); skin = mix(skin, C("#8d3f3c"), (vein * .4)[:, None])
    if not whole:
        k = limb(p); dark = C("#b8806f") if abs(float(x.mean())) > 6 else C("#40291c"); skin = mix(skin, dark * (.55 + .8 * blot[:, None]), k[:, None])
    pale = mix(C("#c99a80"), C("#e6cda4"), sm(fbm(p * 1.4, 96, 3), -.2, .3)[:, None]); skin = mix(skin, pale, (lump * .92)[:, None])
    skin = mix(skin, C("#4a1210"), np.clip(lip * .7 + fine * .75 + hair * .4 + ring * .3 + gap * .55 + foot_ * .6, 0, .93)[:, None]); skin = mix(skin, C("#7c1a12"), (edge * .75)[:, None])
    skin = mix(skin, C("#20060a"), np.clip(sock * .97 + grin * .7, 0, .97)[:, None]); skin = mix(skin, C("#5a100a"), (torn * .8)[:, None]); skin = mix(skin, C("#21130f"), np.clip(ash * .85 + rays * .3, 0, .95)[:, None])
    # the fire inside. Brightest in the belly, and right through the tears
    belly = np.exp(-((z - 2.6) / 3.3) ** 2); cloud = sm(fbm(p * .42, 95, 3), -.6, .5); thin = .8 + .2 * sm(fbm(p * 2.2, 99, 4), -.4, .3)
    arm = np.exp(-(((np.abs(x) - 5.9) / 1.5) ** 2 + ((z - 7.6) / 1.5) ** 2)) * .4 # light shines through where the arms begin
    inner = (.07 + .86 * belly + arm) * (.52 + .55 * cloud) * thin
    if not whole: inner = inner * (1 - limb(p) * .96) * .85
    veil = np.clip(1 - lip * .55 - fine * .5 - hair * .3 - sock - ring * .5 - grin * .7 - lump * .72 - gap * .1 - foot_ * .1 - ash * .97 - vein * .2, .015, 1)
    glow = mix(C("#c02a12"), C("#ff6c28"), sm(inner, .15, .85)[:, None]) * (inner * veil * (1 - torn))[:, None] * .95
    glow = glow + C("#e0280c") * (foot_ * (1 - ash) * (.1 + .3 * belly))[:, None] * .5
    fire = np.clip(sm(fbm(p * .75, 97, 2), .1, .35) * .5 + burn * 1.3, 0, 1) * sm(w, .05, .12); skin = mix(skin, C("#1c0504"), (inside * (1 - fire))[:, None])
    glow = glow * (1 - inside[:, None]) + mix(C("#ff3a08"), C("#ffc46a"), (sm(w - d, .05, .26) * fire)[:, None]) * (inside * (.05 + 1.05 * fire))[:, None]; glow = glow + C("#ff3a0a") * (burn * lip * .55 * (1 - inside))[:, None]
    # the raw rim around its skull
    if whole: rim = sm(np.abs(open_ + .02), .42, .05) * (1 - lump); coal = np.maximum(torn * sm(-pear(p), 1.5, .3), rim * .7) * sm(fbm(p * 2.2, 110, 4), -.4, .25); glow = glow + mix(C("#c01804"), C("#ff7a2a"), sm(fbm(p * 4, 112, 3), .0, .4)[:, None]) * (coal * .62 * (1 - sock) * (1 - sm(eye, 1.5, 1.2)))[:, None]
    rough = np.clip(.5 + fbm(p * 2, 120, 3) * .3 - lump * .2 - edge * .15 - sock * .2 + ash * .3 - torn * .12, .16, .95)
    paint(o, "col", np.clip(skin, 0, 1)); paint(o, "glow", glow); paint(o, "rm", np.stack([rough] * 3, -1))
S.finish_flesh = finish_flesh

def finish_bone(o, kind):
    p, n = co(o), nor(o); x, f, z = p.T
    warp = p + np.stack([fbm(p * 1.1, 140), fbm(p * 1.1, 141), fbm(p * 1.1, 142)], -1) * .5
    e, _ = cells(warp * .36 + 9, 150); crack = sm(e, .02, 0) * sm(fbm(p * .5, 151), -.05, .3); e2, _ = cells(warp * 1.5, 155); hair = sm(e2, .025, 0) * sm(fbm(p * .7, 156), .05, .35); zero = np.zeros(len(p), F)
    zig = lambda v, k, s: sm(np.abs(v - .16 * np.sign(np.sin(k)) * np.abs(np.sin(k)) ** .5 - noise(p * 1.5, s) * .22), .06, .015)
    seam = np.maximum(zig(x + .15, z * 11 + f * 4, 160) * (z > 9.9), zig(f + .3, z * 10, 161) * (x < -1) * (z > 10.2)) if kind == "skull" else zero
    pits = sm(noise(p * 5.5, 165), .5, .8) * sm(fbm(p * .8, 166), .0, .35); worn = fbm(p * np.array([.9, .9, 2.2], F), 171, 4)
    put(o, p + n * (fbm(p * 1.1, 170, 5) * .12 + worn * .05 - np.clip(crack + seam, 0, 1) * .08 - hair * .018 - pits * .04)[:, None])
    stain = sm(fbm(p * .8, 175, 5), -.1, .45); deep = np.clip(-S.skull_out(p) / .7, 0, 1) if kind == "skull" else zero; dent = np.clip(-S.skull_out(p) / .3, 0, 1) if kind == "skull" else zero
    bone = mix(C("#e4d6b2"), C("#8a7150"), (stain * .8)[:, None]); bone = mix(bone, C("#4a3522"), (sm(worn, .1, .5) * .35)[:, None])
    if kind == "skull":
        tip = z + .075 * x * x; horn = sm(f, 6.2, 7.6) * .8 + sm(f, 4.6, 5.8) * sm(tip, 8.75, 8.45); horn = np.clip(horn, 0, 1) * sm(tip, 7.9, 8.2)
        bone = mix(bone, mix(C("#cf9140"), C("#8a5420"), stain[:, None]), (horn * .92)[:, None]); low = sm(z, 9.3, 8.1) * (1 - horn); bone = mix(bone, C("#6b5136"), (low * .5)[:, None])
    else:
        bone = bone * mix(A(.62, .52, .42), A(.3, .15, .12), sm(x, 1.2, 3.2)[:, None]); bone = mix(bone, C("#3c3024"), (sm(f, 5.2, 7.0) * .55)[:, None]); bone = mix(bone, C("#4a1410"), (sm(np.abs(x), 1.9, 1.2) * sm(z, 5.9, 6.2) * (f < 7))[:, None])
    bone = mix(bone, C("#20130c"), np.clip(crack * .85 + seam * .9 + hair * .5 + pits * .5, 0, .95)[:, None]); bone = mix(bone, C("#2c1a10"), (dent * .6)[:, None]); bone = mix(bone, C("#0d0403"), (deep * .96)[:, None])
    glow = C("#ff2a08") * (sm(-f, .6, 5) * sm(z, 9.4, 8.2) * .05)[:, None]
    if kind == "jaw": glow = glow + C("#c01406") * (sm(-f, -5.5, -2.5) * sm(np.abs(x), 2.6, 1) * .16)[:, None]
    rough = np.clip(.5 + stain * .25 + fbm(p * 3, 185, 3) * .2 + dent * .2, .25, .95)
    paint(o, "col", np.clip(bone, 0, 1)); paint(o, "glow", glow); paint(o, "rm", np.stack([rough] * 3, -1))
S.finish_bone = finish_bone

# ---------- thin, crowded, uneven teeth, with a long fang on both sides of a gap ----------
def teeth():
    r = random.Random(21)
    for up, n, (cx, cf, rx, rf), z0 in [(1, 25, (0, 4.3, 2.66, 3.75), 8.12), (-1, 21, (0, 4.2, 2.5, 3.35), 6.3)]:
        for i in range(n):
            deg = -118 + 236 * (i + .5) / n; a = math.radians(deg + r.uniform(-2, 2)); x, f = cx + math.sin(a) * rx, cf + math.cos(a) * rf; d = abs(deg)
            l = (1.55 if 24 < d < 33 else .72 if d < 24 else r.uniform(.8, 1.15)) if up > 0 else (1.3 if 22 < d < 33 else .85 if d < 22 else r.uniform(.6, .95)); z = z0 - .07 * x * x * (1 if up > 0 else -.55) + (.02 * max(0, 5 - f) if up < 0 else 0); lean = r.uniform(-.12, .12)
            yield ("head" if up > 0 else "jaw", [(x, f, z + .25 * up), (x + lean * .3 + math.sin(a) * .1, f + math.cos(a) * .1, z - up * l * .45), (x * .97 + lean, f * .985 + .02, z - up * l)], .19 + .09 * (l > 1.2) + .03 * r.random())
S.teeth = teeth
thick = S.thread; S.thread = lambda path, r, *a: thick(path, r * .7, *a)
S.tooth_paint = lambda t, g: mix(C("#4a2320"), C("#c9b8a4"), sm(t, .02, .5)[:, None]) * (.75 + .35 * g[:, None])

if __name__ == "__main__": S.build(); bpy.context.scene["burning"] = 1; bpy.ops.wm.save_as_mainfile(filepath=S.out + "/sculpt.blend")
