// Test helper: the death scene as a contact sheet. who: stapler, crawler, postits or hatchling. times: seconds after the scene starts
const tap = (code) => { for (const type of ["keydown", "keyup"]) dispatchEvent(new KeyboardEvent(type, { code })); };
export const TIMES = [0.3, 0.55, 0.68, 0.74, 0.77, 0.85, 1, 1.15, 1.25, 1.4, 1.6, 1.8, 2, 2.3, 2.6, 2.75, 2.95, 3.15, 3.35, 3.45];
export function begin(g, who, { gore = true, at = { x: 0, y: 0, z: 0 } } = {}) {
  g.stop(); g.renderer.setPixelRatio(1);
  if (g.run.phase === "title") { g.begin(); tap("Enter"); }
  g.deathScene.stop(); g.run.to("play"); tap("KeyR"); tap("Digit2");
  for (const b of Object.values(g.monsters)) { b.reset(); b.draw(9, 0); }
  for (let i = 0; i < 30; i++) g.advance(1 / 60);
  g.run.to("dying"); g.power.hit(200); g.deathScene.start(who, at, 0, gore);
}
export async function sheet(g, name, who, { times = TIMES, cols = 4, w = 960, h = 540, save = "http://127.0.0.1:5199/", ...o } = {}) {
  begin(g, who, o);
  g.camera.aspect = w / h; g.camera.updateProjectionMatrix(); g.composer.setSize(w, h, false);
  const c = document.createElement("canvas"), x = c.getContext("2d");
  c.width = cols * w; c.height = Math.ceil(times.length / cols) * h;
  let t = 0;
  for (const [i, to] of times.entries()) {
    while (t < to - 1e-4) { const d = Math.min(1 / 60, to - t); g.advance(d); t += d; }
    g.composer.render(1 / 60);
    x.drawImage(g.renderer.domElement, (i % cols) * w, Math.floor(i / cols) * h, w, h);
    x.font = "28px monospace"; x.fillStyle = "#ffe3a6"; x.fillText(to.toFixed(2), (i % cols) * w + 14, Math.floor(i / cols) * h + 36);
  }
  return (await fetch(save + name, { method: "POST", body: await new Promise((r) => c.toBlob(r)) })).status;
}

// Goes through a real death, from the battery running out to the score. Returns how long it took and the slowest frames.
export function real(g, { bite, skipAt } = {}) {
  g.stop(); g.renderer.setPixelRatio(1); g.camera.aspect = 1280 / 720; g.composer.setSize(1280, 720, false);
  if (g.run.phase === "title") { g.begin(); tap("Enter"); }
  g.deathScene.stop(); g.run.to("play"); tap("KeyR"); tap("Digit2");
  const gl = g.renderer.getContext(), px = new Uint8Array(4), ms = [], calm = () => Object.values(g.monsters).forEach((b) => b.reset());
  for (let i = 0; i < 60; i++) { calm(); g.advance(1 / 60); }
  if (bite) g.sense.hurt(bite, 1, { x: 0, z: 0 });
  g.power.hit(200);
  let t = 0, hint = 0, black = 0, skipped = 0;
  for (; t < 12 && g.run.phase !== "dead"; t += 1 / 60) {
    if (g.run.phase === "play") calm();
    const s = performance.now();
    g.advance(1 / 60); g.composer.render(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    ms.push([+(performance.now() - s).toFixed(1), +t.toFixed(2)]);
    if (!document.querySelector(".skip").hidden && !hint) hint = +t.toFixed(2);
    if (g.deathScene.dark && !black) black = +t.toFixed(2);
    if (skipAt && t > skipAt && !skipped) { skipped = 1; tap("Space"); }
  }
  const mid = ms.map((m) => m[0]).sort((a, b) => a - b);
  return { secs: +t.toFixed(2), phase: g.run.phase, black, hint, middle: mid[mid.length >> 1], slowest: ms.sort((a, b) => b[0] - a[0]).slice(0, 4) };
}
