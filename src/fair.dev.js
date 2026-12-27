// Test helper. Robot players on a dying battery: is any scare ever unfair?
import { play } from "./bot.dev.js";
export function fair(g, budget = 36000, opts = {}) {
  const t0 = performance.now(), sum = { runs: 0, won: 0, died: 0, stuck: 0, swallow: 0, big: 0, bigInChase: 0, hurtDuringBig: 0, drainInSwallow: 0, diedSoonAfterSwallow: 0 };
  while (performance.now() - t0 < budget) {
    let since = 99, was = null, was2 = 0, first = true;
    const spy = Object.create(g, { advance: { value: (dt) => {
      if (first) { g.power.charge = 26; first = false; }
      const before = g.power.charge, big = g.scares.big;
      g.advance(dt);
      const now = g.scares.big, chase = Object.values(g.monsters).some((b) => b.state === "chase");
      if (now && now !== was) { sum.big++; if (/swallow|slam/.test(now)) { sum.swallow++; since = 0; } }
      if (g.run.phase === "play") was2 = g.power.charge;
      was = now; since += dt;
      if (now && big && chase) sum.bigInChase += 1;
      if (now && big && now !== "reflection" && now !== "watcher" && before - g.power.charge > 1) sum.hurtDuringBig++;
      if (/swallow|slam/.test(now) && now === big && g.power.charge < before) sum.drainInSwallow++;
      if (g.run.phase === "dying" && since < 3) { sum.diedSoonAfterSwallow++; (sum.how ??= []).push([+since.toFixed(2), Math.round(was2)]); since = 99; }
    } } });
    const r = play(spy, { limit: 150, ...opts });
    if (r.end === "play") (sum.late ??= []).push([r.found, r.me, r.left.map((l) => l.slice(0, 2).join("@")), r.batteries]);
    sum.runs++; sum[{ won: "won", boss: "won", dying: "died", dead: "died" }[r.end] ?? "stuck"]++;
  }
  return sum;
}
