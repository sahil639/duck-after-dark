// Test helper, only loaded by hand in development. Fast-forwards to a Hatchling scare and takes pictures of it.
import { beastScenes, calm } from "./film.dev.js";
const tap = (code) => { for (const type of ["keydown", "keyup"]) dispatchEvent(new KeyboardEvent(type, { code })); };
export async function stills(g, prefix, at, { w = 1280, h = 720, save = "http://127.0.0.1:5199/" } = {}) {
  g.stop(); g.renderer.setPixelRatio(1); g.camera.aspect = w / h; g.camera.updateProjectionMatrix(); g.composer.setSize(w, h, false);
  if (g.run.phase === "title") g.begin();
  const out = {};
  for (const s of beastScenes(g)) {
    if (!at[s.label]) continue;
    tap("Enter"); tap("KeyR"); tap("Digit2");
    s.start();
    let t = 0, i = 0;
    while (t < s.secs && i < at[s.label].length) {
      s.each(t); g.advance(1 / 60); t += 1 / 60;
      if (g.scares.big === s.label) { s.seen = (s.seen ?? 0) + 1 / 60; if (s.seen >= at[s.label][i]) { g.composer.render(1 / 60); const b = await new Promise((r) => g.renderer.domElement.toBlob(r)); await fetch(`${save}${prefix}-${s.label}-${i++}`, { method: "POST", body: b }); } }
    }
    out[s.label] = [i, g.beast.root.position.toArray().map(Math.round), g.scares.log.map((l) => l[0]).join()];
  }
  return out;
}
// Speed with it on screen, against the same spot without it. Real frames on the graphics card.
export async function speed(g, names = ["watcher", "looming", "behind", "face"], frames = 90) {
  const gl = g.renderer.getContext(), px = new Uint8Array(4), out = {};
  g.stop(); g.renderer.setPixelRatio(1); g.camera.aspect = 16 / 9; g.camera.updateProjectionMatrix(); g.composer.setSize(1920, 1080, false);
  if (g.run.phase === "title") g.begin();
  const time = () => { const ms = []; g.renderer.info.autoReset = false; let calls = 0; for (let i = 0; i < frames; i++) { g.renderer.info.reset(); const a = performance.now(); g.composer.render(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - a); calls = g.renderer.info.render.calls; } g.renderer.info.autoReset = true; ms.sort((a, b) => a - b); return { ms: +ms[frames >> 1].toFixed(1), slow: +ms[Math.floor(frames * 0.95)].toFixed(1), calls }; };
  for (const s of beastScenes(g).filter((q) => names.includes(q.label))) {
    tap("Enter"); tap("KeyR"); tap("Digit2"); s.start();
    let t = 0, seen = 0, without = null;
    while (t < s.secs && seen < 0.3) { s.each(t); g.advance(1 / 60); t += 1 / 60; if (!without && t > 0.35) without = time(); if (g.scares.big) seen += 1 / 60; }
    out[s.label] = { without, with: time() };
    await new Promise((r) => setTimeout(r));
  }
  return out;
}
