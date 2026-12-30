# What grows out of the test tubes: lumps full of holes, like lotus pods and barnacles. pod = with holes, soft = the same lumps without any
# x = left/right, f = towards you, z = up. z = 0 is the rim of the tube
from sculpt import *
def lumps(seed, n, wide, high):
    r = np.random.default_rng(seed); out = [((0, 0, -.5), (.4, .4, .9)), ((0, 0, .25), (wide * .55, wide * .5, .5))]
    for i in range(n):
        a = i * 2.4 + r.uniform(-.4, .4); k = wide * math.sqrt((i + .3) / n) * .72; z = .25 + high * (1 - .55 * (k / wide) ** 2) * r.uniform(.3, .85); q = r.uniform(.3, .5) * (1.15 - .3 * k / wide); out.append(((math.cos(a) * k, math.sin(a) * k, z), (q, q, q * r.uniform(.8, 1.15))))
    return out
def body(p, L):
    d = egg(p, *L[0])
    for c, q in L[1:]: d = join(d, egg(p, c, q), .2)
    return d
def normal(q, L, e=.03): v = body((q + np.concatenate([np.zeros((1, 3), F), np.eye(3, dtype=F) * e]))[None], L)[0]; g = (v[1:] - v[0]) / e; return g / max(np.linalg.norm(g), 1e-6), v[0]
def pits(seed, L, want, small, big):  # holes packed tightly next to each other, all sizes, none in a row
    r = np.random.default_rng(seed + 50); out = []
    for t in range(want * 60):
        if len(out) >= want: break
        c, q = L[r.integers(1, len(L))]; u = r.normal(size=3); u /= np.linalg.norm(u); s = A(*c) + u.astype(F) * A(*q)
        for _ in range(4): n, v = normal(s, L); s = s - n * v
        if s[2] < .12: continue
        R = small + (big - small) * r.random() ** 1.7 * (1 - .75 * t / (want * 60))
        if all(np.linalg.norm(s - o[0]) > (R + o[2]) * 1.07 for o in out): out.append((s, normal(s, L)[0], R, r.random()))
    return out
def tools(name, seed, n, wide, high, want, small, big):
    L = lumps(seed, n, wide, high); P = pits(seed, L, want, small, big)
    def pod(p, holes=True):
        d = body(p, L) + noise(p * 3.2, seed) * .035 + noise(p * 8, seed + 1) * .012
        for a in (0.6, 2.9, 4.6): d = join(d, chain(p, [(math.cos(a) * .3, math.sin(a) * .3, .1), (math.cos(a) * .5, math.sin(a) * .5, -.05), (math.cos(a) * .47, math.sin(a) * .47, -.5 - .25 * math.sin(a * 5))], [.16, .11, .07], .06), .08)      # it runs down over the rim
        if not holes:
            for s, u, R, k in P[::3]: d = join(d, ball(p, tuple(s - u * R * .3), R * 1.0), .12)
            return d
        lo, hi = p.reshape(-1, 3).min(0) - .3, p.reshape(-1, 3).max(0) + .3
        for s, u, R, k in P:
            if ((s < lo - R) | (s > hi + R)).any(): continue
            q = p - s; h = q @ u; rad = np.sqrt(np.maximum((q * q).sum(-1) - h * h, 0) + 1e-8); rim = np.sqrt((rad - R * 1.02) ** 2 + (h + R * .06) ** 2) - R * .2; d = join(d, rim, R * .16)                      # a swollen lip round every hole
            pit = np.maximum(rad - R * (.86 + .16 * np.clip(h / R, -1.5, 1)), -(h + R * 1.5)); d = cut(d, np.maximum(pit, h - R * .8), R * .1)
            if k > .74: d = np.minimum(d, np.sqrt(((q + u * R * (.62 if k < .9 else .25)) ** 2).sum(-1)) - R * .58)                                                                         # something pale sits in it
        return d
    def paint(p, nn, holes=True):
        g, f2 = fbm(p * 1.4, seed + 3, 4), fbm(p * 6, seed + 4, 3); r = mix(C("#d2a09a"), C("#c9b078"), sm(noise(p * 1.1, seed + 5), -.1, .45)[:, None]); r = mix(r, C("#6a3558"), (sm(noise(p * .9 + 5, seed + 6) + .3 * f2, .05, .5) * .8)[:, None]); r = mix(r, C("#a83a3c"), (sm(np.abs(noise(p * 4, seed + 7)), .06, .01) * .5)[:, None]); r = mix(r, C("#e0cfa6"), (sm(p[:, 2], .9, 1.7) * .35)[:, None])
        if holes:
            for s, u, R, k in P:
                q = p - s; near_ = np.nonzero((q * q).sum(1) < (R * 2) ** 2)[0]; q = q[near_]; h = q @ u; rad = np.sqrt(np.maximum((q * q).sum(1) - h * h, 0)); c = r[near_]
                c = mix(c, C("#8a2a34"), (sm(np.abs(rad - R * 1.0), R * .3, R * .05) * .75)[:, None]); deep = sm(rad, R * .97, R * .85) * sm(h, R * .05, -R * .3); c = mix(c, C("#120305"), (deep * .97)[:, None])
                if k > .74: on = sm(np.sqrt(((q + u * R * (.62 if k < .9 else .25)) ** 2).sum(1)), R * .68, R * .6); c = mix(c, mix(C("#d8cfa8"), C("#8a6a4a"), sm(np.sqrt((np.cross(q, u) ** 2).sum(1)), R * .2, R * .12)[:, None]), on[:, None])
                r[near_] = c
        return r * (.8 + .5 * np.clip(f2 + .4, 0, 1))[:, None]
    return {name: (spread(pod), paint), name.replace("pod", "soft"): (spread(lambda p: pod(p, False)), lambda p, n: paint(p, n, False))}
PODS = {**tools("pod1", 3, 9, 1.0, 1.5, 260, .052, .19), **tools("pod2", 11, 12, 1.2, 1.15, 300, .05, .21), **tools("pod3", 27, 8, .85, 1.9, 240, .052, .17)}
BOX = ((-1.75, -1.75, -1.0), (1.75, 1.75, 2.7))
POD_ITEMS = {k: (f, c, *BOX, .021 if k[0] == "p" else .035, 18000 if k[0] == "p" else 5000) for k, (f, c) in PODS.items()}
