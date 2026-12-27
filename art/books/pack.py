# Puts your cover paintings in the game. Run: python3 art/books/pack.py
# <id>.png = a painting, the game adds the words. <id>-full.png = a whole texture with the words already on it.
import glob, os
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, "../../public/textures/books")
for f in sorted(glob.glob(os.path.join(here, "*.png")) + glob.glob(os.path.join(here, "*.jpg"))):
    os.makedirs(out, exist_ok=True)
    name = os.path.splitext(os.path.basename(f))[0]
    im = Image.open(f).convert("RGB"); im.thumbnail((1024, 1536), Image.LANCZOS)
    im.save(os.path.join(out, name + ".webp"), quality=88, method=6)
    print(name, im.size)
