// Test helper, only loaded by hand in development. Puts the boss fight in one state and draws it, with everything on the screen.
import { begin, until, setup } from "./finale.dev.js";
import { run } from "./boss.dev.js";
export async function open(phase) {
  await setup(); const g = window.game; begin(g); g.toBoss(phase); until(g, () => g.fight.live, 14);
  g.fight.now.rest = [99, 99]; g.walker.place(-3, 9, 0); return g;
}
const hold = (g, x, z, charge = 80) => () => { g.pause(false); g.power.charge = charge; g.fight.pos.set(x, 0, z); };
export function view(g) { g.pause(false); dispatchEvent(new Event("resize")); g.advance(1 / 60); g.composer.render(1 / 60); return [g.fight.state, g.fight.attack, g.fight.gaze]; }
export const states = {
  open: (g) => { until(g, () => g.fight.gaze.state === "open", 20, hold(g, 0, 0)); run(g, 0.8, hold(g, 0, 0)); },
  far: (g) => { g.walker.place(-3, 11, 0); until(g, () => g.fight.gaze.state === "far", 20, hold(g, 0, -7)); run(g, 0.5, hold(g, 0, -7)); },
  blind: (g) => { g.pause(false); g.walker.place(-3, 9, 0); g.setMode("bright"); until(g, () => g.fight.stunned, 20, hold(g, -3, 2)); g.setMode("normal"); run(g, 1, hold(g, -3, 2)); },
  shut: (g) => { until(g, () => g.fight.gaze.state === "shut", 20, hold(g, -3, 2)); run(g, 0.4, hold(g, -3, 2)); },
  tell: (g, n = "slam") => { g.pause(false); const f = g.fight, a = f.now.attacks; f.now.attacks = { [n]: 1 }; f.now.rest = [0.2, 0.3]; until(g, () => f.state !== "tell", 6); g.walker.place(-3, 8, 0); until(g, () => f.state === "tell" && f.attackK > 0.6, 25, () => { g.pause(false); g.power.charge = 30; if (f.state === "roam") f.pos.set(0, 0, 0); }); f.now.attacks = a; f.now.rest = [99, 99]; },
};
// how long one picture takes, in milliseconds: [middle, slow ones]
export function speed(g, n = 120) {
  const gl = g.renderer.getContext(), px = new Uint8Array(4), t = [];
  g.renderer.setPixelRatio(1); g.composer.setSize(1600, 900, false);
  for (let i = 0; i < n; i++) { const a = performance.now(); g.pause(false); g.power.charge = 80; g.advance(1 / 60); g.composer.render(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); }
  t.sort((a, b) => a - b); return [t[n >> 1], t[Math.floor(n * 0.95)]].map((v) => +v.toFixed(1));
}
// the film of both phases, for film() in film.dev.js
export function bossScenes(g) {
  const f = () => g.fight, w = (id) => f().traps.all.find((o) => o.id === id);
  const near = (x, z) => { f().pos.set(-3, 0, 2); g.walker.place(x, z, 0); };
  const hit = (id) => { f().traps.fire(w(id), f()); f().trapped(w(id)); };
  let done = 0, k = 0, at = 0;
  const fresh = () => { done = k = at = 0; };
  const blind = (t, wait, id, then = 2) => {
    if (!done && !f().stunned && f().live && t > wait) g.setMode("bright");
    if (!done && f().stunned) { done = 1; k = t; g.setMode("normal"); }
    if (done === 1 && t > k + then) { done = 2; hit(id); }
  };
  return [
    { label: "phase 1: blind it, then use a trap", secs: 9, start() { fresh(); g.toBoss(0); until(g, () => f().live, 14); f().now.rest = [99, 99]; near(-5, 10); }, each(t) { g.power.charge = 90; blind(t, 2, "water"); } },
    { label: "phase 2: the change", secs: 11, start() { fresh(); f().now.rest = [99, 99]; f().health = 0.5; near(-5, 10); }, each(t) { g.power.charge = 90; if (!f().phase) blind(t, 0.3, "coffee", 0.8); } },
    { label: "its eyes roll in and turn white", secs: 9, start() { fresh(); f().now.rest = [99, 99]; }, each(t) { g.power.charge = 90; if (f().live && f().phase && !at) { at = t; near(-5, 10); } if (at) blind(t, at + 2.5, "water", 2.2); if (done) f().now.rest = [0.5, 0.8]; } },
    { label: "phase 2 fights back", secs: 12, start() {}, each() { g.power.charge = Math.max(g.power.charge, 50); } },
  ];
}
