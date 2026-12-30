# Draws the garage's own surfaces from noise. No photos: python3 art/textures/garage.py <work folder>, then node art/textures/encode.mjs <work folder>
# cast = the pebbly skin of cast iron, ground = steel off a grinding wheel. Both: R,G = direction, B = roughness, A = light and dark
# wear = R where paint lets go first, G rust, B what years of hands and oil did, A pits
import sys, os, struct
import numpy as np
out = sys.argv[1]; os.makedirs(out, exist_ok=True); rng = np.random.default_rng(33)
def save(name, a):
    a = (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8); h, w = a.shape[:2]
    open(f"{out}/{name}.rgba", "wb").write(struct.pack("<II", w, h) + a.tobytes())
def noise(s, keep):  # tiles, because it is made of whole waves
    f = np.fft.fftfreq(s) * s; x, y = np.meshgrid(f, f); n = np.fft.ifft2(np.fft.fft2(rng.standard_normal((s, s))) * keep(np.abs(x), np.abs(y), np.hypot(x, y))).real
    return (n - n.mean()) / n.std()
band = lambda lo, hi: lambda x, y, r: np.exp(-(np.log(np.maximum(r, .5) / np.sqrt(lo * hi)) / np.log(hi / lo) * 1.6) ** 2)
fall = lambda p, lo=1, hi=1e9: lambda x, y, r: np.where((r >= lo) & (r < hi), 1 / np.maximum(r, 1) ** p, 0)
even = lambda x, spread: .5 + (x - x.mean()) / (x.std() + 1e-5) * spread
rank = lambda x: np.argsort(np.argsort(x, axis=None)).reshape(x.shape) / x.size  # 0..1, every value as common as the next
def slope(h):
    dx, dy = np.roll(h, -1, 1) - np.roll(h, 1, 1), np.roll(h, -1, 0) - np.roll(h, 1, 0); k = np.dstack([-dx, dy]); return .5 + k / k.std() * .09
s = 512
h = np.tanh(noise(s, band(26, 60)) * .9) + .35 * noise(s, band(70, 150)); save("cast", np.dstack([slope(h), even(-h, .12), even(h + .5 * noise(s, fall(1.4, 2, 30)), .11)]))
h = noise(s, lambda x, y, r: np.exp(-(x / 5) ** 2) * (y > 6) / np.maximum(y, 1) ** .35); marks = noise(s, lambda x, y, r: np.exp(-(x / 14) ** 2) * (y > 20)); h = h + .8 * np.clip(marks - 1.8, 0, 3)
save("ground", np.dstack([slope(h), even(h, .12), even(h + .8 * noise(s, fall(1.5, 2, 24)), .11)]))
s = 1024
flake = rank(noise(s, fall(1.45, 9, 420)) + .55 * noise(s, fall(1.7, 34, 420)))       # crisp-edged islands
rust = rank(noise(s, fall(1.5, 3, 200)) + .3 * noise(s, fall(.6, 90, 400)))
hands = rank(noise(s, fall(1.9, 1, 60)) + .3 * noise(s, lambda x, y, r: np.exp(-(x / 60) ** 2) * (y < 5) / np.maximum(x, 1) ** .8))
pits = np.clip(noise(s, band(90, 240)) - 1.7, 0, 1.4) / 1.4
save("wear", np.dstack([flake, rust, hands, pits]))
