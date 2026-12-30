# Sculpts the Glove Hand (image 5) and the Stitched Frog (image 7) of level 2, with bones.
# /Applications/Blender.app/Contents/MacOS/Blender -b -P art/lab/monsters.py -- <work folder> 1 [hand frog]
# Writes public/models/specimen-<name>.glb and pictures in the work folder. x = right as you look at its face, f = towards you, z = up, in game units.
# Colour is in the corners. The 4th colour number says how much a spot opens when it tears or throbs (src/monsters/rig.js).
import sys, os, json, struct, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + "/../hatchling")
from sculpt import *
names = sys.argv[sys.argv.index("--") + 3:] or ["hand", "frog"]
C = lambda h: A(*[(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)])
flip = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
rnd = random.Random(7)

# ---------- small hard things put on top: thread, pins, needles, ribbon ----------
class Bits:
    def __init__(s): s.v, s.n, s.c, s.w, s.t, s.k = [], [], [], [], [], 0
    def rod(s, a, b, ra, rb, col, bone=None, seg=6):
        a, b = np.array(a, F), np.array(b, F); d = b - a; d /= np.linalg.norm(d) + 1e-9; u = np.cross(d, [0, 0, 1] if abs(d[2]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); w = np.cross(d, u)
        ring = [math.cos(i / seg * math.tau) * u + math.sin(i / seg * math.tau) * w for i in range(seg)]
        v = [a + r * ra for r in ring] + [b + r * rb for r in ring] + [b]; n = ring + ring + [d]; k = s.k
        t = [q for i in range(seg) for j in [(i + 1) % seg] for q in ((k + i, k + j, k + seg + j), (k + i, k + seg + j, k + seg + i), (k + seg + i, k + seg + j, k + 2 * seg))]
        s.v += v; s.n += n; s.c += [col] * len(v); s.w += [bone] * len(v); s.t += t; s.k += len(v)
def grad(fn, p, e=.02):
    b = fn(p); n = np.stack([fn(p + e * np.eye(3, dtype=F)[i]) - b for i in range(3)], -1); return b, n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)
def snap(fn, p, n=12):
    p = np.array(p, F)
    for _ in range(n): d, g = grad(fn, p); p = p - g * np.clip(d, -.25, .25)[:, None] * .8
    return p, grad(fn, p)[1]
def along(pts, step):
    pts = np.array(pts, F); out = []
    for a, b in zip(pts, pts[1:]):
        m = max(1, round(float(np.linalg.norm(b - a)) / step)); out += [a + (b - a) * i / m for i in range(m)]
    return np.array(out + [pts[-1]], F)
def to_lines(p, lines):
    d = np.full(len(p), 9, F)
    for l in lines:
        for a, b in zip(l, l[1:]): d = np.minimum(d, rod(p, a, b, 0, 0))
    return d

# ---------- the Glove Hand ----------
FING = {"thumb": ([(-.95, -.65, 1.0), (-1.75, .0, .92), (-2.25, .62, .82), (-2.5, 1.15, .72)], [.5, .41, .36, .27]), "index": ([(-.95, 1.05, 1.18), (-1.2, 2.1, 1.08), (-1.34, 2.82, .95), (-1.4, 3.38, .8)], [.44, .35, .32, .24]),
        "middle": ([(-.3, 1.22, 1.24), (-.36, 2.42, 1.12), (-.4, 3.2, .97), (-.42, 3.8, .8)], [.45, .36, .33, .25]), "ring": ([(.36, 1.12, 1.2), (.5, 2.22, 1.08), (.6, 2.94, .94), (.65, 3.5, .78)], [.44, .35, .32, .24]), "little": ([(.98, .85, 1.1), (1.3, 1.7, 1.0), (1.5, 2.28, .88), (1.62, 2.75, .75)], [.38, .3, .27, .2])}
TEARS = [((.25, .15, 1.78), (.52, .95, .5), .35), ((-.34, 1.95, 1.5), (.2, .42, .3), .05), ((1.0, -.35, 1.35), (.3, .55, .45), -.4), ((-1.45, -.2, 1.25), (.3, .42, .35), .6)]
def tear_d(p):  # how far from the nearest hole in the glove
    d = np.full(p.shape[:-1], 9, F)
    for c, r, a in TEARS:
        q = p - A(*c); x = q[..., 0] * math.cos(a) + q[..., 1] * math.sin(a); y = -q[..., 0] * math.sin(a) + q[..., 1] * math.cos(a); d = np.minimum(d, egg(np.stack([x + .1 * np.sin(y * 7), y, q[..., 2]], -1), (0, 0, 0), r))
    return d + noise(p * 4.2, 140) * .07
def meat(p, s=1.0):  # raw strands along the hand
    w = p * A(6.2, .75, 5.5) * s + fbm(p * 1.1, 141, 2)[..., None] * 1.3; return np.abs(noise(w, 142))
def hand_shape(p):
    d = join(egg(p, (.02, .15, 1.12), (1.42, 1.5, .62)), egg(p, (-.72, -.5, 1.0), (.72, .95, .56)), .35); d = join(d, egg(p, (.75, -.35, 1.0), (.62, 1.1, .54)), .35)
    d = join(d, chain(p, [(.02, -.8, 1.12), (.02, -1.7, 1.16), (.03, -2.75, 1.2)], [.9, .8, .86], .3), .5)
    for k, (pts, r) in FING.items():
        d = join(d, chain(p, pts, r, .08), .16 if k != "thumb" else .32)
        for i in (1, 2): d = join(d, ball(p, tuple(np.array(pts[i]) + (0, 0, .05)), r[i] * 1.07), .1)
        tip = np.array(pts[3]); d = join(d, egg(p, tuple(tip + (0, .02, .1)), (r[3] * .8, r[3] * 1.0, r[3] * .7)), .06)
        if k != "thumb": d = join(d, egg(p, tuple(np.array(pts[0]) + (0, .02, .2)), (.32, .36, .3)), .16); d = join(d, rod(p, tuple(np.array(pts[0]) + (0, 0, .33)), (.02 + pts[0][0] * .25, -.9, 1.66), .07, .06), .2)  # knuckles and sinews
    return d
@spread
def hand(p):
    w = p + np.stack([noise(p * 1.3, 143), noise(p * 1.3, 144), noise(p * 1.3, 145)], -1) * .035; d = hand_shape(w)
    fold = 0  # rubber bunches up at every joint
    for k, (pts, r) in FING.items():
        for i in (0, 1, 2):
            q = w - A(*pts[i]); ax = np.array(pts[i + 1], F) - np.array(pts[i], F); ax /= np.linalg.norm(ax); t = (q * ax).sum(-1); near = sm(np.sqrt((q ** 2).sum(-1)), .62, .25); fold = fold + near * np.sin(t * 34 + noise(w * 3, 146) * 3) * .02
    cuffs = sm(w[..., 1], -1.0, -1.7) * np.sin(w[..., 1] * 15 + noise(w * 2, 147) * 3.5) * .03
    glove = d - .05 + fold + cuffs + np.abs(noise(w * A(2.2, 1.1, 2), 148)) * .05; glove = np.maximum(glove, -2.62 - w[..., 1] + noise(p * 3.1, 149) * .16)
    rim = np.sqrt(np.maximum(np.abs(np.sqrt((w[..., 0] - .03) ** 2 + (w[..., 2] - 1.2) ** 2) - .9), 0) ** 2 + (w[..., 1] + 2.5 + noise(p * 2.2, 150) * .1) ** 2) - .075; glove = join(glove, rim, .05)
    t = tear_d(p); lip = np.sqrt(np.maximum(np.abs(t) - .02, 0) ** 2 + (d - .02) ** 2) - .055; glove = cut(glove, np.maximum(t, -(d + .16)), .03); glove = join(glove, lip, .05)   # curled edges round the holes
    flesh = d + .11 + .1 * (1 - sm(meat(p), .0, .3)); stump = np.maximum(chain(p, [(.03, -2.0, 1.18), (.03, -2.95, 1.2)], [.74, .7]) + .07 * noise(p * A(4, 2, 4), 151), -2.98 - p[..., 1] + noise(p * 3.6, 152) * .14); flesh = join(flesh, stump, .1)
    for c in ((-.28, 1.24), (.33, 1.14)): b = np.maximum(np.sqrt((p[..., 0] - c[0]) ** 2 + (p[..., 2] - c[1]) ** 2) - .19, np.abs(p[..., 1] + 2.8) - .5 + noise(p * 6, 153) * .05); b = np.maximum(b, -rod(p, (c[0], -2.9, c[1]), (c[0], -4, c[1]), .1, .1)); flesh = np.minimum(flesh, b)
    return np.minimum(glove, flesh)
def hand_col(p, n):
    d = hand_shape(p); t = tear_d(p); g = fbm(p * 1.5, 160, 4); f = sm(d, .02, -.03) * sm(t, .03, -.03); stump = sm(p[:, 1] + noise(p * 3.1, 149) * -.16, -2.56, -2.68); raw = np.maximum(f, stump)
    r = mix(C("#8db4d0"), C("#4f84b0"), sm(g, -.3, .35)[:, None]); r = mix(r, C("#c3d3da"), (sm(fbm(p * 3, 161, 3), .12, .4) * .35)[:, None]); r = mix(r, C("#2f5a82"), (sm(np.abs(noise(p * A(2.2, 1.1, 2), 148)), .1, 0) * .45)[:, None])
    tips = np.min([ball(p, q[0][3], .1) for q in FING.values()], 0); k = noise(p * A(1.5, .7, 1.4), 162) + fbm(p * 4, 163, 3) * .6 + sm(tips, 1.5, .1) * .55 + sm(p[:, 1], -1.4, -2.5) * .7 + sm(t, .55, .05) * .5 - .18
    r = mix(r, C("#7a0a06"), (sm(k, .22, .36) * .95)[:, None]); r = mix(r, C("#360302"), (sm(k, .6, .9) * .85)[:, None])
    m = meat(p); q = mix(C("#5c0705"), C("#b8392c"), sm(m, .02, .3)[:, None]); q = mix(q, C("#d98a78"), (sm(m, .42, .6) * .5)[:, None]); bone = sm(np.min([np.sqrt((p[:, 0] - a) ** 2 + (p[:, 2] - b) ** 2) for a, b in ((-.28, 1.24), (.33, 1.14))], 0), .23, .2) * (p[:, 1] < -2.86); hole = sm(np.min([np.sqrt((p[:, 0] - a) ** 2 + (p[:, 2] - b) ** 2) for a, b in ((-.28, 1.24), (.33, 1.14))], 0), .12, .09)
    q = mix(q, C("#c9b48a"), bone[:, None]); q = mix(q, C("#4a0a08"), (bone * hole)[:, None]); return np.concatenate([mix(r, q, raw[:, None]), (raw * (1 - bone))[:, None]], 1)
HAND_B = [("palm", None, (0, -.2, 1.12), [((0, -.6, 1.1), (0, .75, 1.15), .95), ((-.7, .3, 1.1), (.7, .3, 1.1), .6)]), ("wrist", "palm", (.02, -1.3, 1.14), [((.02, -1.6, 1.15), (.03, -3.1, 1.2), .85)])]
for k, (q, r) in FING.items():
    for i in range(3): HAND_B.append((f"{k}{i + 1}", f"{k}{i}" if i else "palm", q[i], [(q[i], q[i + 1], r[i])]))
def hand_bits(b):  # the yellow strap, tied too tight
    y = C("#c9a83a"); ring = [(.03 + math.cos(a) * .97, -2.2 + .05 * math.sin(a * 3), 1.19 + math.sin(a) * .95) for a in np.linspace(0, math.tau, 26)]
    for off in np.linspace(-.13, .13, 6):
        for a, c in zip(ring, ring[1:]): b.rod((a[0], a[1] + off, a[2]), (c[0], c[1] + off, c[2]), .035, .035, y, "wrist", 5)
    for s, pts in enumerate(([(.55, -2.2, 1.95), (1.1, -2.35, 2.25), (1.6, -2.7, 1.9), (1.95, -3.1, 1.1), (2.35, -3.3, .5)], [(.55, -2.25, 1.95), (.95, -2.7, 2.2), (1.15, -3.2, 1.7), (1.5, -3.75, .95), (1.6, -4.1, .35)], [(.45, -2.2, 1.98), (.3, -2.05, 2.4), (.75, -1.95, 2.5), (.62, -2.2, 2.02)])):
        for off in np.linspace(-.12, .12, 6):
            for a, c in zip(along(pts, .25), along(pts, .25)[1:]): b.rod(a + A(off * .3, off, 0), c + A(off * .3, off, 0), .034, .034, y * (.8 + .3 * rnd.random()), "wrist", 4)

# ---------- the Stitched Frog ----------
ARM = [(1.2, .75, 1.35), (2.15, 1.0, 1.25), (2.35, 1.75, .42)]; LEG = [(1.15, -1.75, 1.35), (2.7, -1.0, 1.55), (2.45, -2.55, .42)]
FINGERS = [[(2.35, 1.75, .36), (1.9, 2.3, .3), (1.75, 2.75, .1)], [(2.35, 1.8, .36), (2.3, 2.5, .34), (2.28, 3.0, .1)], [(2.38, 1.8, .36), (2.75, 2.4, .34), (2.9, 2.85, .1)], [(2.4, 1.7, .36), (3.0, 1.95, .3), (3.3, 2.2, .1)]]
TOES = [[(2.45, -2.5, .34), (2.5, -1.75, .22), (2.45, -1.1, .09)], [(2.5, -2.5, .34), (3.0, -1.75, .24), (3.15, -.95, .09)], [(2.55, -2.5, .34), (3.45, -1.95, .24), (3.8, -1.25, .09)], [(2.5, -2.6, .34), (3.6, -2.4, .22), (4.1, -1.95, .09)], [(2.5, -2.65, .3), (3.3, -2.8, .2), (3.75, -2.75, .08)]]
@spread
def frog_soft(p):
    q = flip(p); d = join(egg(p, (0, -.75, 1.5), (1.72, 2.05, 1.18)), egg(q, (.55, -.5, 1.05), (1.15, 1.5, .85)), .4); d = join(d, egg(p, (0, 1.25, 1.98), (1.5, 1.42, .72)), .45)
    d = join(d, egg(p, (0, 1.38, .98), (1.38, 1.32, .4)), .22); d = join(d, egg(p, (0, .75, .8), (1.0, 1.0, .5)), .3)
    d = join(d, egg(p, (-.82, 1.5, 2.55), (.52, .55, .48)), .2); d = join(d, egg(p, (.85, 1.45, 2.5), (.43, .46, .4)), .2)             # one eye is too big
    d = join(d, chain(q, ARM, [.52, .42, .26], .16), .28); d = join(d, chain(q, LEG, [.82, .56, .27], .2), .32)
    web = np.maximum(egg(q, (2.98, -2.0, .16), (.85, 1.0, .12)), -9); d = join(d, web, .08); d = join(d, egg(q, (2.4, 2.1, .28), (.42, .5, .17)), .1)
    for c in FINGERS: d = join(d, chain(q, c, [.17, .13, .11], .06), .09); d = join(d, ball(q, c[2], .14), .05)
    for c in TOES: d = join(d, chain(q, c, [.18, .13, .09], .06), .09)
    return d
def cavity(p): return np.maximum(egg(p, (0, 1.95, 1.42 ), (1.27, 1.5, .4)) + .05 * noise(p * 2, 170), .35 - p[..., 1])
SEAMS = [[(-.9, -2.3, 2.1), (-.75, -1.2, 2.75), (-.55, -.1, 2.7), (-.1, .8, 2.75), (.1, 1.5, 2.75)], [(.5, .5, 2.7), (.9, -.2, 2.55), (1.35, -.9, 2.1), (1.6, -1.2, 1.5)], [(1.05, .45, 2.2), (1.5, .1, 1.7), (1.55, -.3, 1.2)], [(-1.2, .5, 2.2), (-1.55, .0, 1.8), (-1.7, -.6, 1.3)],
         [(1.7, 1.2, 1.7), (2.05, 1.5, 1.3), (2.35, 1.6, .85)], [(-1.55, .9, 1.8), (-2.0, 1.1, 1.65), (-2.35, 1.2, 1.2)], [(1.6, -1.2, 2.1), (2.2, -1.1, 2.1), (2.7, -.9, 2.05)], [(-2.0, -1.4, 2.1), (-2.6, -1.4, 1.9), (-2.75, -1.9, 1.2)], [(.35, 2.45, 2.1), (.75, 2.25, 2.25), (1.2, 1.7, 2.2)], [(-.35, -2.6, 1.9), (.45, -2.65, 1.75)], [(-.7, 2.3, .85), (-.2, 2.55, .8), (.3, 2.5, .82)]]
SNAP = None
def seams_on():
    global SNAP
    if SNAP is None: SNAP = [snap(frog_soft, along(s, .1), 14) for s in SEAMS]
    return [[tuple(x) for x in q[0][::2]] for q in SNAP]
@spread
def frog(p):
    d = frog_soft(p); d = cut(d, cavity(p), .07); d = join(d, egg(p + A(0, 0, -.06) * np.sin(p[..., 1:2] * 2), (0, 1.55, 1.12), (.62, 1.1, .16)), .05)          # its tongue
    e1, e2 = ball(p, (-.86, 1.86, 2.68), .37), ball(p, (.92, 1.75, 2.6), .27); d = cut(d, np.minimum(e1, e2), .04)
    for x, f in ((-.24, 2.48), (.26, 2.46)): d = cut(d, ball(p, (x, f, 2.22), .07), .05)
    e, _ = cells(p * 2.0, 171); wart = sm(noise(p * 1.7, 172), .12, .5) * sm(p[..., 2], 1.3, 2.2) * sm(e, .0, .35) * .07; near = to_lines(p.reshape(-1, 3), LINES).reshape(d.shape); d = d - wart + .035 * np.abs(noise(p * 3.2, 173)) + .02 * fbm(p * 6, 174, 3)
    d = d + .07 * sm(near, .07, .0) - .035 * sm(np.abs(near - .13), .1, .0)   # a groove, and swollen edges
    flap = np.maximum(egg(flip(p), (.62, 1.0, .42), (.42, .5, .07)) + .06 * noise(p * 4, 175), -9); d = join(d, flap, .06); return np.maximum(d, .02 - p[..., 2])
def frog_col(p, n):
    g = fbm(p * 1.3, 180, 4); g2 = fbm(p * 5, 181, 3); near = to_lines(p, LINES); r = mix(C("#d6c3a0"), C("#c79a86"), sm(g, -.25, .35)[:, None]); r = mix(r, C("#8f8a5c"), (sm(noise(p * 1.1, 182), .15, .55) * sm(p[:, 2], 1.4, 2.4) * .6)[:, None]); r = mix(r, C("#e6d6b8"), (sm(-n[:, 2], .1, .8) * .5)[:, None])
    v = sm(np.abs(noise(p * 1.8 + g[:, None], 183)), .03, .0); r = mix(r, C("#8a4a58"), (v * .45)[:, None]); q = flip(p); ends = sm(np.min([ball(q, c[2], 0) for c in FINGERS + TOES], 0), .7, .1); r = mix(r, C("#b8685c"), (ends * .6)[:, None])
    r = mix(r, C("#9a3a34"), (sm(near, .34, .07) * (.55 + g))[:, None].clip(0, .9)); mask = sm(near, .1, .03); r = mix(r, C("#4a0706"), mask[:, None]); under = sm(p[:, 2], .75, .4) * (np.abs(p[:, 0]) < 1.25) * (p[:, 1] > .2) * (p[:, 1] < 1.8); r = mix(r, C("#8a1c16"), (under * .9)[:, None])
    c = cavity(p); inn = sm(c, .07, -.01) * (p[:, 1] > .2); deep = sm(p[:, 1], 1.9, .7); r = mix(r, C("#8f2a2a"), inn[:, None]); r = mix(r, C("#1c0303"), (inn * deep)[:, None]); lip = sm(np.abs(c - .06), .07, 0) * (p[:, 1] > .7); r = mix(r, C("#7a2a28"), (lip * .6)[:, None])
    k = noise(p * 1.3, 184) + g2 * .6 + sm(near, .3, 0) * .25; r = mix(r, C("#6a0a06"), (sm(k, .5, .62) * .8)[:, None]); return np.concatenate([r * (.82 + .5 * np.clip(g2 + .35, 0, 1))[:, None], mask[:, None]], 1)
FROG_B = [("body", None, (0, -.6, 1.4), [((0, -1.6, 1.45), (0, .5, 1.6), 1.25), ((0, .6, 2.1), (0, 1.8, 2.1), .7)]), ("jaw", "body", (0, .35, 1.25), [])]
for s, k in ((-1, "R"), (1, "L")):
    m = lambda a: (a[0] * s, a[1], a[2])
    FROG_B += [(f"arm{k}1", "body", m(ARM[0]), [(m(ARM[0]), m(ARM[1]), .45)]), (f"arm{k}2", f"arm{k}1", m(ARM[1]), [(m(ARM[1]), m(ARM[2]), .33)]), (f"hand{k}", f"arm{k}2", m(ARM[2]), [(m(c[0]), m(c[2]), .14) for c in FINGERS])]
    FROG_B += [(f"leg{k}1", "body", m(LEG[0]), [(m(LEG[0]), m(LEG[1]), .66)]), (f"leg{k}2", f"leg{k}1", m(LEG[1]), [(m(LEG[1]), m(LEG[2]), .4)]), (f"foot{k}", f"leg{k}2", m(LEG[2]), [(m(c[0]), m(c[2]), .13) for c in TOES])]
def frog_bits(b):
    black = C("#0d0a0a"); rust = C("#8f7238"); ivory = C("#d9cfa6")
    for pts, nn in SNAP:  # thread: over, across, under
        for i in range(1, len(pts) - 1, 2):
            t = pts[i + 1] - pts[i - 1]; t /= np.linalg.norm(t) + 1e-9; s = np.cross(nn[i], t); s /= np.linalg.norm(s) + 1e-9; w = .15 + rnd.random() * .06; lean = t * (rnd.random() - .5) * .12
            ends, en = snap(frog, [pts[i] + s * w + lean, pts[i] - s * w - lean], 8); mid = pts[i] + nn[i] * .06
            for e, q in zip(ends, en): b.rod(e - q * .05, e + q * .03, .024, .024, black); b.rod(e + q * .025, mid, .024, .024, black)
            if rnd.random() < .16: b.rod(mid, mid + nn[i] * .3 + s * (rnd.random() - .5) * .4, .016, .01, black)  # a loose end
    for at, up in (((1.25, -1.3, 2.3), (.5, -.2, 1)), ((2.3, -1.4, 2.2), (.35, .3, 1)), ((-1.3, -.9, 2.3), (-.4, .3, 1)), ((-2.4, 1.3, 1.6), (-.5, .3, 1)), ((.75, 1.55, .5), (.25, .7, -.12)), ((-.75, 1.55, .5), (-.3, .7, -.1))):  # T-pins
        p, _ = snap(frog_soft, [at], 14); p = p[0]; u = np.array(up, F); u /= np.linalg.norm(u); top = p + u * .62; s = np.cross(u, [.3, 1, .1]); s /= np.linalg.norm(s); b.rod(p - u * .15, top, .026, .026, rust); b.rod(top - s * .2, top + s * .2, .036, .036, rust)
    for up in (1, 0):
        m = 25 if up else 23
        for i in range(m):
            a = (i + .5 * up) / m * 2.9 - 1.45 + (rnd.random() - .5) * .06; long = .16 + rnd.random() ** 2 * .34; r = 1.2 if up else 1.18
            x, f = math.sin(a) * r, 1.42 + math.cos(a) * (1.2 if up else 1.15); z = 1.74 if up else 1.12; z += (.0 if up else .05) * abs(math.sin(a)); d = -1 if up else 1
            b.rod((x, f, z - d * .1), (x * (.97 + rnd.random() * .06), f + (rnd.random() - .4) * .1, z + d * long), .05, .004, ivory * (.7 + .4 * rnd.random()), None if up else "jaw", 6)
def frog_w(p, W, names):  # the jaw: everything under the split of the mouth
    j = sm(p[:, 2], 1.5, 1.3) * sm(p[:, 1], .3, .95) * sm(np.abs(p[:, 0]), 1.75, 1.45); W *= (1 - j)[:, None]; W[:, names.index("jaw")] = j; return W

ITEMS = {"hand": (hand, hand_col, (-3.0, -3.5, .0), (2.2, 4.3, 2.4), .034, 13000, HAND_B, hand_bits, None), "frog": (frog, frog_col, (-4.4, -3.3, -.05), (4.4, 3.4, 3.3), .038, 17000, FROG_B, frog_bits, frog_w)}
def glb(path, v, n, c, J, W, t, bones):  # to the game's axes: y up, face to +z
    sw = lambda a: np.stack([a[:, 0], a[:, 2], a[:, 1]], 1); P = sw(v).astype("<f4"); N = np.concatenate([np.round(sw(n) * 127), np.zeros((len(n), 1))], 1).astype("<i1"); K = np.round(np.clip(c, 0, 1) * 65535).astype("<u2"); names = [b[0] for b in bones]
    H = {b[0]: sw(np.array([b[2]], F))[0] for b in bones}; IB = np.stack([np.array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, *(-H[k]), 1], "<f4") for k in names])
    parts, views, acc, at = [], [], [], 0
    for a, kind, comp, norm, tgt in ((P, "VEC3", 5126, False, 34962), (N, "VEC3", 5120, True, 34962), (K, "VEC4", 5123, True, 34962), (J.astype("u1"), "VEC4", 5121, False, 34962), (W.astype("<f4"), "VEC4", 5126, False, 34962), (t.astype("<u2").reshape(-1, 1), "SCALAR", 5123, False, 34963), (IB, "MAT4", 5126, False, None)):
        b = a.tobytes(); b += b"\0" * (-len(b) % 4); view = {"buffer": 0, "byteOffset": at, "byteLength": len(b)}
        if tgt: view["target"] = tgt
        if tgt == 34962: view["byteStride"] = a.shape[1] * a.dtype.itemsize
        views.append(view); acc.append({"bufferView": len(views) - 1, "componentType": comp, "count": len(a), "type": kind, "normalized": norm}); parts.append(b); at += len(b)
    acc[0]["min"], acc[0]["max"] = P.min(0).tolist(), P.max(0).tolist(); nodes = [{"name": "body_mesh", "mesh": 0, "skin": 0}]
    for i, (k, par, _, _) in enumerate(bones):
        kids = [1 + names.index(b[0]) for b in bones if b[1] == k]; nodes.append({"name": k, "translation": (H[k] - (H[par] if par else 0)).tolist(), **({"children": kids} if kids else {})})
    j = json.dumps({"asset": {"version": "2.0"}, "extensionsUsed": ["KHR_mesh_quantization"], "extensionsRequired": ["KHR_mesh_quantization"], "scene": 0, "scenes": [{"nodes": [0, 1]}], "nodes": nodes, "skins": [{"joints": list(range(1, len(bones) + 1)), "inverseBindMatrices": 6, "skeleton": 1}],
        "meshes": [{"primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1, "COLOR_0": 2, "JOINTS_0": 3, "WEIGHTS_0": 4}, "indices": 5}]}], "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": at}]}).encode(); j += b" " * (-len(j) % 4)
    b = b"".join(parts); open(path, "wb").write(struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(b)) + struct.pack("<I4s", len(j), b"JSON") + j + struct.pack("<I4s", len(b), b"BIN\0") + b)

bpy.ops.wm.read_factory_settings(use_empty=True); LINES = [[tuple(x) for x in snap(frog_soft, along(s, .2), 14)[0]] for s in SEAMS] if "frog" in names else []; seams_on() if "frog" in names else None
from mathutils import Vector
mt = bpy.data.materials.new("m"); mt.use_nodes = True; bs = mt.node_tree.nodes["Principled BSDF"]; at = mt.node_tree.nodes.new("ShaderNodeVertexColor"); at.layer_name = "col"; mt.node_tree.links.new(at.outputs[0], bs.inputs["Base Color"]); bs.inputs["Roughness"].default_value = .32
sc = bpy.context.scene
for x, y, z, e in ((-6, -12, 12, 1500), (9, 4, 6, 900), (8, -10, 2, 260)): l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.size = 2; k = bpy.data.objects.new("l", l); k.location = (x, y, z); k.rotation_euler = (Vector((0, 0, 1)) - k.location).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(k)
sc.world = bpy.data.worlds.new("w"); cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = 9; ck = bpy.data.objects.new("c", cam); sc.collection.objects.link(ck); sc.camera = ck
sc.render.engine = "CYCLES"; pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "METAL"; pr.get_devices()
for d in pr.devices: d.use = True
sc.cycles.device = "GPU"; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.render.resolution_x = 760; sc.render.resolution_y = 560; sc.view_settings.view_transform = "Standard"
for name in names:
    fn, col, lo, hi, h, budget, bones, bits, fix = ITEMS[name]; v, q = mesh(fn, lo, hi, h); o = obj(name, v, q); apply(o, "TRIANGULATE"); apply(o, "DECIMATE", ratio=min(1, budget / len(o.data.polygons)))
    p = co(o); _, n = grad(fn, p); hollow = np.clip(fn(p + n * .22) / .22, 0, 1); c = col(p, n); c[:, :3] *= (.4 + .6 * hollow)[:, None]; t = np.empty(len(o.data.polygons) * 3, np.int32); o.data.polygons.foreach_get("vertices", t); t = t.reshape(-1, 3)
    bn = [b[0] for b in bones]; w = np.zeros((len(p), len(bones)), F)
    for i, (_, _, _, segs) in enumerate(bones):
        if segs: w[:, i] = 1 / (np.maximum(np.min([rod(p, a, b, r, r) for a, b, r in segs], 0), 0) + .1) ** 4
    w /= w.sum(1, keepdims=True); w = fix(p, w, bn) if fix else w
    e = Bits(); bits(e); ev = np.array(e.v, F); ew = np.zeros((len(ev), len(bones)), F); near = np.array([np.argmin(((p - a) ** 2).sum(1)) for a in ev]); ew[:] = w[near]
    for i, k in enumerate(e.w):
        if k: ew[i] = 0; ew[i, bn.index(k)] = 1
    et = np.array(e.t, np.int32) + len(p); et = et if np.sign(1) > 0 else et; ec = np.concatenate([np.array(e.c, F), np.zeros((len(ev), 1), F)], 1)
    V, NN, CC, WW, T = np.concatenate([p, ev]), np.concatenate([n, np.array(e.n, F)]), np.concatenate([c, ec]).clip(0, 1), np.concatenate([w, ew]), np.concatenate([t, et])
    # every triangle must face the way its corners do (the game's axes mirror it once)
    fnn = np.cross(sw3(V[T[:, 1]]) - sw3(V[T[:, 0]]), sw3(V[T[:, 2]]) - sw3(V[T[:, 0]])) if False else None
    S = lambda a: np.stack([a[:, 0], a[:, 2], a[:, 1]], 1); fnn = np.cross(S(V)[T[:, 1]] - S(V)[T[:, 0]], S(V)[T[:, 2]] - S(V)[T[:, 0]]); bad = (fnn * S(NN)[T].sum(1)).sum(1) < 0; T[bad] = T[bad][:, ::-1]
    J = np.argsort(-WW, 1)[:, :4]; W4 = np.take_along_axis(WW, J, 1); W4 /= W4.sum(1, keepdims=True); glb(f"{HERE}/../../public/models/specimen-{name}.glb", V, NN, CC, J, W4, T, bones); say(name, len(V), "corners", len(T), "triangles", "turned", int(bad.sum()))
    bpy.data.objects.remove(o); o = obj(name, V, T); paint(o, "col", CC[:, :3]); o.data.materials.append(mt)
    for i, eye in enumerate(((-7, -13, 8), (9, -12, 7), (0, 3, 20))):
        ck.location = eye; ck.rotation_euler = (Vector((0, 0, 1.2)) - ck.location).to_track_quat("-Z", "Y").to_euler(); sc.render.filepath = f"{out}/{name}-{i}.png"; bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(o)
say("done")
