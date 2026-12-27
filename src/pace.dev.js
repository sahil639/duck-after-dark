// Test helper. Walks around for full-length runs with no monsters, and lists which scares came when.
import { calm, put } from "./film.dev.js";
export function pace(g, budget = 38000, runs = 8, empty = 20) {
  const T0 = performance.now(), res = [], tap = (c) => { for (const t of ["keydown", "keyup"]) dispatchEvent(new KeyboardEvent(t, { code: c })); }, spots = [[8, 9], [-8, 9.8], [-2, 10.5], [12, 3], [3, 1], [-12, 4]];
  g.stop();
  while (performance.now() - T0 < budget - 5000 && res.length < runs) {
    if (g.run.phase === "title") g.begin();
    tap("Enter"); tap("KeyR"); tap("Digit2"); g.scares.reset();
    let t = 0, p = -1, held = 0; const o = res.length;
    while (t < 240 && performance.now() - T0 < budget) {
      if (Math.floor(t / 9) !== p) { p = Math.floor(t / 9); const q = spots[(p + o) % 6]; put(g, q[0], q[1]); }
      if (t % 40 < 1 / 60) g.setMode("off"); if (t % 40 > 5 && t % 40 < 5.02) g.setMode("normal");
      calm(g); g.power.charge = empty < 20 ? Math.max(empty, 100 - ((t * 1.1) % 130)) : Math.max(20, 90 - t * 0.3); g.advance(1 / 60); t += 1 / 60; if (g.scares.holding) held += 1 / 60;
    }
    if (t >= 240) res.push({ n: g.scares.log.length, repeat: g.scares.log.some((l, i, a) => i && a[i - 1][0] === l[0]), big: g.scares.log.filter((l) => ["slam", "swallow", "face", "looming", "behind", "monitor", "reflection", "watcher"].includes(l[0])).map((l) => l.join("@")).join(" "), held: +held.toFixed(1), charge: g.run.phase });
  }
  return res;
}
