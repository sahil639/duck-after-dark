# Turns the baked pictures into the three the game uses, at each size. python3 pack.py <work folder> [hatchling-burning], then:
# node art/textures/encode.mjs <work folder>/packed
import os, struct, sys
import numpy as np
from PIL import Image
w = sys.argv[1]; NAME = sys.argv[2] if len(sys.argv) > 2 else "hatchling"; BIG = 2048 if NAME != "hatchling" else 3520; os.makedirs(w + "/packed", exist_ok=True)
def save(name, a): h, W = a.shape[:2]; open(f"{w}/packed/{name}.rgba", "wb").write(struct.pack("<II", W, h) + a.tobytes())
# 3520 is the biggest the compressor takes
for size, src in ((1024, 4096), (2048, 4096), (3520, 4096)):
    if size > BIG or not os.path.exists(f"{w}/normal-{src}.rgb"): continue
    get = lambda n: np.array(Image.fromarray(np.fromfile(f"{w}/{n}-{src}.rgb", np.uint8).reshape(src, src, 3)).resize((size, size), Image.BOX))
    full = np.full((size, size, 1), 255, np.uint8); orm, nor = get("orm"), get("normal")
    save(f"{NAME}-color-{size}", np.concatenate([get("color"), full], 2)); save(f"{NAME}-glowcolor-{size}", np.concatenate([get("glow"), full], 2))
    if size <= 2048: save(f"{NAME}-relief-{size}", np.stack([nor[..., 0], nor[..., 1], orm[..., 1], orm[..., 0]], 2))
