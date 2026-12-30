// Test helper, only loaded by hand in development. The way into the boss fight and out of it again.
const tap = (code) => { for (const type of ["keydown", "keyup"]) dispatchEvent(new KeyboardEvent(type, { code })); };
export const run = (g, secs, each) => { for (let i = 0; i < secs * 60; i++) { each?.(i / 60); g.advance(1 / 60); } };
export function begin(g) { // a fresh normal night
  g.stop();
  if (g.run.phase === "title") { g.begin(); tap("Enter"); } else { if (g.fight?.on) tap("F10"); g.run.to("dead"); tap("KeyR"); }
  run(g, 0.3);
}
export function findAll(g) { // walks onto every object and picks it up
  for (const it of g.run.list) { if (g.run.found.has(it.id)) continue; const p = it.outer.position; g.walker.body.setTranslation({ x: p.x, y: p.y + 0.3, z: p.z }, true); g.walker.body.setLinvel({ x: 0, y: 0, z: 0 }, true); for (let i = 0; i < 40 && !g.run.found.has(it.id); i++) { g.advance(1 / 60); tap("KeyE"); } }
  return [g.run.found.size, g.falling];
}
export const until = (g, ok, most = 60, each) => { let t = 0; for (; t < most && !ok(); t += 1 / 60) { each?.(t); g.advance(1 / 60); } return +t.toFixed(2); };
export function lastHit(g) { // makes the next trap the last one
  const f = g.fight, t = f.traps.all.find((o) => o.id === "water");
  until(g, () => f.live, 12); f.health = 0.5; f.fire.clear(); f.now.rest = [99, 99];
  g.setMode("bright"); f.pos.set(-3, 0, 4); g.walker.place(-5.5, 9.5, 0);
  until(g, () => f.stunned, 14, () => { g.power.charge = 90; if (f.shut) g.setMode("normal"); else g.setMode("bright"); });
  g.setMode("normal"); f.traps.fire(t, f);
  return until(g, () => f.health <= 0, 3);
}
export async function setup() { // after a page load, by hand
  window.errs = []; const ce = console.error; console.error = (...a) => { window.errs.push(a.map(String).join(" ").slice(0, 300)); ce(...a); };
  for (let i = 0; i < 80 && !window.game?.beast?.ready; i++) await new Promise((r) => setTimeout(r, 200));
  window.S = await import("/src/burn.dev.js"); window.B = await import("/src/boss.dev.js");
  const s = window.game.settings; window.orig = { name: s.name, duck: s.duck, quality: s.quality, hat: s.hat };
  return window.game.beast.ready;
}
