# Turns a Poly Haven night room into our 3AM room: ceiling lights off, window kept, turned to where our moon is.
# python3 art/bake/room.py <file.hdr>      Source used: polyhaven.com/a/unfinished_office_night (CC0)
import os, sys
import numpy as np
from PIL import Image

f = open(sys.argv[1], "rb")
while f.readline().strip(): pass
_, h, _, w = f.readline().split(); h, w = int(h), int(w)
raw = f.read(); at = 0; px = np.empty((h, w, 4), np.uint8)
for y in range(h):
    at += 4
    for c in range(4):
        x = 0
        while x < w:
            n = raw[at]; at += 1
            if n > 128: px[y, x:x + n - 128, c] = raw[at]; at += 1; x += n - 128
            else: px[y, x:x + n, c] = np.frombuffer(raw[at:at + n], np.uint8); at += n; x += n
a = px[..., :3].astype(np.float32) * np.ldexp(1.0, px[..., 3:].astype(int) - 136).astype(np.float32)
light = a.mean(2, keepdims=True)
print("room", a.shape, "typical", float(np.median(light)), "max", float(light.max()))
y, x = np.mgrid[0:h, 0:w]; u, v = x / w, y / h
win = np.clip(1 - np.maximum(np.abs(u - 0.59) / 0.042, np.abs(v - 0.5) / 0.115), 0, 0.15)[..., None] / 0.15   # the window and its door
room = np.minimum(a, np.median(light)) / np.median(light) * np.array([0.5, 0.7, 1.0]) * 0.05                       # walls, almost black, a little blue
glow = np.array([0.55, 0.76, 1.0]) * (0.35 + 0.65 * np.clip(a / np.percentile(a[(win[..., 0] > 0.9)], 80), 0, 1.3))   # moonlit glass, frame still visible
m = room * (1 - win) + glow * win
m = np.roll(m, int((0.048 - 0.59) * w), 1)
m = m.reshape(h // 2, 2, w // 2, 2, 3).mean((1, 3))
s = np.where(m <= 0.0031308, m * 12.92, 1.055 * np.maximum(m, 1e-9) ** (1 / 2.4) - 0.055)
Image.fromarray((np.clip(s, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(os.path.dirname(__file__), "../../public/light/room.webp"), quality=88)
