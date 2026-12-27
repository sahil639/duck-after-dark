# Jump sounds

`jump.py` makes six screams, the Hatchling's roar and six battery sounds. Scream 1 and the roar are built from your sound. The rest are made in code.

```bash
python3 art/sound/jump.py "<your sound>" public/audio
```

It uses only the first hit (0.4 seconds). To swap the sound, run it again with another file. Nothing else has to change.

In `src/config.js`, under `sound`: `screams` (which ones play), `battery` (which one plays), `hit`, `push`, `roar`, `rest`, `under`.

**Source:** "jump sfx.mp3", made by Sahil (confirmed 26 Dec 2026). The files made from it are fine to publish.
