# Dark marble for the lab bench, made from noise only. Tiles.
# python3 art/textures/marble.py <work folder>, then: node art/textures/encode.mjs <work folder>
import sys, struct, numpy as np
from PIL import Image
out = sys.argv[1]; S = 2048; rng = np.random.default_rng(11)
f = np.fft.fftfreq(S) * S; r = np.hypot(*np.meshgrid(f, f)); r[0, 0] = 1
def noise(power, low=1, high=S):  # tiling noise. power = how soft
    n = np.fft.ifft2(np.fft.fft2(rng.standard_normal((S, S))) * np.where((r >= low) & (r <= high), r ** -power, 0)).real
    return (n / n.std()).astype(np.float32)
def warp(a, dx, dy):  # bend a picture, wrapping round
    y, x = np.mgrid[0:S, 0:S].astype(np.float32); x += dx; y += dy; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); u = x - x0; v = y - y0; X, Y, X1, Y1 = x0 % S, y0 % S, (x0 + 1) % S, (y0 + 1) % S
    return (a[Y, X] * (1 - u) + a[Y, X1] * u) * (1 - v) + (a[Y1, X] * (1 - u) + a[Y1, X1] * u) * v
bend = lambda k: (noise(1.9, 2, 200) * k, noise(1.9, 2, 200) * k)
def veins(soft, high, wide, k, cover):  # thin lines where the noise crosses zero, and only in some places
    n = warp(noise(soft, 1, high), *bend(k)); gy, gx = np.gradient(n); line = np.exp(-(np.abs(n) / (np.hypot(gx, gy) + 1e-4) / wide) ** 1.3)
    return line * np.clip((noise(1.8, 1, 14) - cover) * 1.1, 0, 1)
big = np.maximum(veins(2, 9, 2.8, 34, -.5), veins(2, 7, 2.2, 40, -.2)); fine = np.maximum(veins(1.7, 16, 1.4, 22, -.2), veins(1.6, 22, 1.2, 20, .1)); hair = np.maximum(veins(1.4, 44, .9, 12, .3), veins(1.3, 60, .8, 9, .5))
cloud = noise(1.7, 1, 60); grain = noise(.6, 60, 900); dust = noise(1.1, 8, 400)
v = np.clip(big * .85 + fine * .6 + hair * .4, 0, 1); halo = np.clip(warp(big, *bend(5)), 0, 1)
for _ in range(3): halo = (halo + np.roll(halo, 3, 0) + np.roll(halo, -3, 0) + np.roll(halo, 3, 1) + np.roll(halo, -3, 1)) / 5
base = np.array([.135, .15, .155]); tone = np.clip(1 + cloud * .17 + grain * .07 + dust * .06, .45, 1.8)[..., None]
col = base * tone * (1 + np.clip(cloud, -1, 1)[..., None] * np.array([-.02, .015, .035])); col = col + halo[..., None] * .05
col = col * (1 - v[..., None]) + np.array([.60, .61, .585]) * v[..., None] * (.75 + dust[..., None] * .12) + col * v[..., None] * .25
pits = np.clip(noise(.9, 40, 700) - 2.15, 0, 1); h = -v * .7 - pits * 2.2 + grain * .06 + cloud * .15
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0))
wear = np.clip(.5 + warp(noise(1.5, 1, 90), *bend(12)) * .2 + dust * .06, 0, 1); rough = np.clip(wear * .75 + v * .3 + pits * .5, 0, 1)
def save(name, a, s):
    a = (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
    if s != S: a = np.dstack([np.asarray(Image.fromarray(a[..., i]).resize((s, s), Image.BOX)) for i in range(4)])
    open(f"{out}/{name}-{s}.rgba", "wb").write(struct.pack("<II", s, s) + a.tobytes()); return a
one = np.ones((S, S))
for s in (1024, 2048):
    c = save("marble-color", np.dstack([col, one]), s); save("marble-depth", np.dstack([.5 + gx * .5, .5 - gy * .5, np.clip(1 - pits * 2 - v * .3, 0, 1), rough]), s)
Image.fromarray(np.tile(c[..., :3], (1, 2, 1))).resize((1600, 800)).save(f"{out}/marble-look.png"); print("vein cover", v.mean(), "colour", col.mean((0, 1)), "rough", rough.mean())
