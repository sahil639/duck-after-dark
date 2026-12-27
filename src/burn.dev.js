// Test helper for phase 2, only loaded by hand in development. Contact sheets of the transformation and of each move.
import { run } from "./boss.dev.js";
export async function strip(g, name, times, { cols = 4, w = 800, h = 450, each, save = "http://127.0.0.1:5199/" } = {}) {
  const c = document.createElement("canvas"), x = c.getContext("2d");
  c.width = cols * w; c.height = Math.ceil(times.length / cols) * h;
  let t = 0;
  for (const [i, to] of times.entries()) {
    while (t < to - 1e-4) { each?.(t); g.advance(1 / 60); t += 1 / 60; }
    g.renderer.setPixelRatio(1); g.camera.aspect = w / h; g.camera.updateProjectionMatrix(); g.composer.setSize(w, h, false); g.composer.render(1 / 60);
    x.drawImage(g.renderer.domElement, (i % cols) * w, Math.floor(i / cols) * h, w, h);
    x.font = "22px monospace"; x.fillStyle = "#ffe3a6"; x.fillText(to.toFixed(2), (i % cols) * w + 10, Math.floor(i / cols) * h + 28);
  }
  return (await fetch(save + name, { method: "POST", body: await new Promise((r) => c.toBlob(r)) })).status;
}
// Makes it do one move, seen from a good spot
export async function move(g, name, duck, times, o) {
  const f = g.fight, a = f.now.attacks, from = f.c.attacks[name].from, rest = f.now.rest;
  g.toBoss(1); run(g, 4); // a fresh start: the short transformation
  g.walker.place(duck[0], duck[1], 0);
  f.now.attacks = { [name]: 1 }; f.c.attacks[name].from = [0, 40]; f.now.rest = [0.1, 0.2];
  for (let i = 0; i < 1500 && !(f.state === "tell" && f.attack === name); i++) { g.power.charge = 95; g.advance(1 / 60); }
  f.now.rest = [99, 99];
  const r = await strip(g, `mv-${name}`, times, { each: () => { g.power.charge = 95; }, ...o });
  f.now.attacks = a; f.c.attacks[name].from = from; f.now.rest = rest; run(g, 0.1);
  return r;
}
