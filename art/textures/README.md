# Photo textures
All CC0 (free to use, no credit needed). Downloaded 26 Dec 2026.
- Desk wood: polyhaven.com/a/stained_pine (2k)
- ambientcg.com/a/ + Paper001, Cardboard004, Plastic013A, Metal009, Porcelain001, Fabric030, Rubber004, Leather037 (1k)
- Marks: ambientcg.com/a/ + Fingerprints002, Scratches003, SurfaceImperfections013 (1k)

Rebuild: `python3 art/textures/pack.py <downloads> <work folder>`, then `node art/textures/encode.mjs <work folder>`. Results go to public/skins.
The numbers (shine, wear, dust, fingerprints) are in src/config.js under `materials`.

## Drawn, not photographed

`cast`, `ground` and `wear` (the workbench) come from `garage.py`: pure noise, no photos, nothing downloaded.
