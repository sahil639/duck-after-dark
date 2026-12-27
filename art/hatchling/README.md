# The Hatchling

Made in code from the four-view turnaround. Nothing here is downloaded, so there is no licence to track.

- **Use your own model:** save it as `public/models/hatchling.glb`. Face it forward (+Z), feet at the bottom.
  Name its animations `idle`, `tilt`, `lunge` and `step`. If it has its own pictures, those are used.
- **Size, glow, smoke, light:** `hatchling` in `src/config.js`. **When and how often it comes:** `scares` in the same file.

## Making it again
`WORK` is any empty folder. Blender 4.5.

1. `blender -b -P sculpt.py -- WORK 1`  the sculpt
2. `blender -b -P look.py -- WORK/sculpt.blend WORK/look`  pictures of it (add `face` for the monitor picture)
3. `blender -b -P bake.py -- WORK 1 uv`  the unwrap
4. `blender -b -P bake.py -- WORK 4096 maps`  the skin pictures
5. `blender -b -P bake.py -- WORK 1 rig`  bones and animations, saves `hatchling.glb`
6. `python3 pack.py WORK`, then `node art/textures/encode.mjs WORK/packed` from the project folder
7. Copy `WORK/hatchling.glb` to `public/models/`

About 31,000 triangles. Skin pictures: 1K on Low, 2K on Medium and High, 3.5K on Ultra (the compressor cannot take a full 4K picture; bumps stay 2K there, because 3.5K was 10 MB for no visible gain).

## The Burning Hatchling (boss, phase 2)
A second body: `burning.py` changes the flesh, skull, cracks and teeth of the same sculpt. Same steps, with these differences:

1. `blender -b -P burning.py -- WORK 1`  instead of `sculpt.py`
2. `bake.py` then saves `hatchling-burning.glb` by itself. It has no animations of its own: it borrows the Hatchling's.
3. `python3 pack.py WORK hatchling-burning`  names the skin pictures

Its eyes are drawn by the game, not the model: `src/monsters/eyes.js`. Glow, face light, flames and eyes: `hatchling.burning` in `src/config.js`. About 38,000 triangles.
