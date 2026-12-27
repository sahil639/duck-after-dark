# Moonlight bake
Run again only if you move or add something that never moves (keyboard, monitor, lamp, plant, papers, cables).
1. In the game page (development): `(await import("/src/bake.dev.js")).exportDesk(game, "<your local file receiver>")`
2. `blender -b -P art/bake/bake.py -- <desk-geo file> <output folder>` (about 1 minute)
3. `python3 art/bake/pack.py <output folder>`

Night room reflection: `python3 art/bake/room.py <file.hdr>`. Source: polyhaven.com/a/unfinished_office_night, 1k HDR, CC0.
