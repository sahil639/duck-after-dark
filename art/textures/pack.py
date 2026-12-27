# Packs photo textures into one picture per material: R,G = surface direction, B = roughness, A = brightness (0.5 = no change).
# python3 art/textures/pack.py <folder with the downloads> <work folder>, then: node art/textures/encode.mjs <work folder>
import sys, os, struct
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
def load(p, s, mode="RGB"):
    return np.asarray(Image.open(p).convert(mode).resize((s, s), Image.LANCZOS), np.float32) / 255
def save(name, a):
    a = (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8); h, w = a.shape[:2]
    open(f"{out}/{name}.rgba", "wb").write(struct.pack("<II", w, h) + a.tobytes())
def even(x, spread):  # centre on 0.5 with a known spread, so every material can use the same strength numbers
    x = x - x.mean(); return .5 + x / (x.std() + 1e-5) * spread
A = lambda n, m: f"{src}/{n}/{n}_1K-JPG_{m}.jpg"
SETS = dict(paper="Paper001", card="Cardboard004", plastic="Plastic013A", metal="Metal009", ceramic="Porcelain001", fabric="Fabric030", rubber="Rubber004", leather="Leather037")
for name, n in SETS.items():
    s = 512; nor = load(A(n, "NormalGL"), s); k = nor[..., :2] - .5
    k = .5 + k / (np.abs(k).std() * 1 + 1e-4) * .09          # same bump strength for all
    lum = load(A(n, "Color"), s, "L"); rough = load(A(n, "Roughness"), s, "L")
    save(name, np.dstack([k, even(rough, .12), even(lum, .11)]))
# Grime: R = soft blotches, G = dust and fibres, B = fingerprints, A = scratches. Tiles.
s = 1024; rng = np.random.default_rng(4); f = np.fft.fftfreq(s) * s; r = np.hypot(*np.meshgrid(f, f))
blotch = np.fft.ifft2(np.fft.fft2(rng.standard_normal((s, s))) * np.where(r > 0, 1 / np.maximum(r, 2) ** 1.6, 0) * (r < 90)).real
def op(n): x = load(A(n, "Opacity"), s, "L"); return x / max(np.percentile(x, 99.7), .05)
save("grime", np.dstack([even(blotch, .17), op("SurfaceImperfections013"), op("Fingerprints002"), op("Scratches003")]))
# Desk wood: colour, and direction + depth + roughness
W = f"{src}/stained_pine-"
for s in (1024, 2048):
    c = load(W + "Diffuse.jpg", s); g = c.mean(2, keepdims=True)
    c = np.clip((g + (c - g) * .92) * np.array([1.18, 1.22, 1.12]), 0, 1)
    n = load(W + "nor_gl.jpg", s); h = np.asarray(Image.open(W + "Displacement.jpg").convert("I;16") if Image.open(W + "Displacement.jpg").mode.startswith("I") else Image.open(W + "Displacement.jpg").convert("L").resize((s, s), Image.LANCZOS), np.float32)
    lo, hi = np.percentile(h, [.3, 97]); h = np.clip((h - lo) / (hi - lo), 0, 1)
    lum = c.mean(2); rough = np.clip(.5 + (lum.mean() - lum) * .9, 0, 1)   # its own roughness picture is blank, so dark dry grain is rougher than the worn varnish
    save(f"desk-color-{s}", np.dstack([c, np.ones((s, s))])); save(f"desk-depth-{s}", np.dstack([n[..., :2], h, rough]))
    print(s, "height", h.mean(), "colour", c.mean((0, 1)))
