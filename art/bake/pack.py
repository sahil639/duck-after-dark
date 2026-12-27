# Turns the raw bake into small web files. python3 art/bake/pack.py <bake folder> [<night hdri>]
import json, os, shutil, sys
import numpy as np
from PIL import Image

src, out = sys.argv[1], os.path.join(os.path.dirname(__file__), "../../public/light")
os.makedirs(out, exist_ok=True)
MOON, SKY, LED = 1.0, 0.55, 0.05   # how strong each light is in the mix. Overall strength lives in src/config.js (light.moon)
b = {k: v.astype(np.float32) for k, v in np.load(os.path.join(src, "bake.npz")).items()}

def soft(a):  # a gentle blur, for the noisy passes only
    k = np.array([1, 4, 6, 4, 1], np.float32) / 16
    for ax in (0, 1): a = sum(w * np.roll(a, i - 2, ax) for i, w in enumerate(k))
    return a
srgb = lambda x: np.where(x <= 0.0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - 0.055)
rng = np.random.default_rng(1)
def write(a, name, size=None, q=86):  # a little noise hides banding in the dark
    im = Image.fromarray((np.clip(a * 255 + rng.random(a.shape) - 0.5, 0, 255) + 0.5).astype(np.uint8))
    if size: im = im.resize(size, Image.LANCZOS)
    im.save(os.path.join(out, name), quality=q, method=6)

info = json.load(open(os.path.join(src, "corners.json")))
for tag, key in (("desk", "scale"), ("air", "ambientScale")):
    mix = MOON * b[tag + "_moon"] + SKY * soft(b[tag + "_sky"]) + LED * np.minimum(soft(b[tag + "_led"]), 3)
    top = float(np.percentile(mix.max(2), 99.9)); info[key] = round(top, 5)
    v = srgb(np.clip(mix / top, 0, 1))
    if tag == "desk": write(v, "desk-2048.webp"); write(v, "desk-1024.webp", (1024, 1024))
    else: write(v, "ambient.webp")
write(soft(b["desk_ao"])[:, :, 0], "desk-ao.webp", (1024, 1024), 80)
shutil.copy(os.path.join(src, "desk-uv.bin"), out)
json.dump(info, open(os.path.join(out, "desk.json"), "w"))
print({f: os.path.getsize(os.path.join(out, f)) // 1024 for f in os.listdir(out)}, info)
