// Test helper, only loaded by hand in development. Plays the level with key presses, up to the moment the boss comes.
import { begin } from "./finale.dev.js";
export function play(g, { limit = 240, smart = true, blind = false } = {}) {
  const send = (type, code) => dispatchEvent(new KeyboardEvent(type, { code }));
  const tap = (c) => { send("keydown", c); send("keyup", c); }, held = new Set();
  const hold = (c, on) => { if (on !== held.has(c)) { send(on ? "keydown" : "keyup", c); on ? held.add(c) : held.delete(c); } };
  begin(g); tap("Digit2");
  const dir = g.me.pos.clone(), hits = {}, a = (36 * Math.PI) / 180, orig = g.sense.hurt;
  g.sense.hurt = (k, n, p) => { const r = orig(k, n, p); if (r) hits[k] = (hits[k] ?? 0) + 1; return r; };
  let field = null, stuck = 0, hop = 0, bright = 0, t = 0, low = 100, roam = null;
  for (; t < limit && g.run.phase === "play" && g.falling < 0 && !g.fight.on; t += 1 / 60) {
    const me = g.me.pos, at = (p) => Math.hypot(p.x - me.x, p.z - me.z);
    const sees = (p) => !blind || at(p) < (g.mode === "bright" ? 13 : 7);
    const cells = g.pickups.items.filter((i) => i.spot).map((i) => i.group.position).filter(sees).sort((p, q) => at(p) - at(q));
    const things = g.run.list.filter((i) => !i.taken).map((i) => i.outer.position).filter(sees).sort((p, q) => at(p) - at(q));
    low = Math.min(low, g.power.charge);
    const goal = (g.power.charge < 45 && cells[0]) || things[0] || (g.run.finale && g.sense.exit) || cells.find(() => g.power.charge < 70) || (roam = roam && at(roam) > 2 && Math.random() > 0.002 ? roam : g.nav.spot(me, 6, 20)?.clone() ?? g.sense.exit);
    if (Math.round(t * 60) % 15 === 0) field = g.nav.field(goal, field);
    g.nav.steer(field, me, goal, dir);
    if (at(goal) < 0.5) dir.set(0, 0, 0);
    const sx = dir.x * Math.cos(a) - dir.z * Math.sin(a), sy = -(dir.x * Math.sin(a) + dir.z * Math.cos(a));
    hold("KeyD", sx > 0.38); hold("KeyA", sx < -0.38); hold("KeyW", sy > 0.38); hold("KeyS", sy < -0.38);
    hold("ShiftLeft", g.run.finale);
    stuck = g.me.speed < 1.5 && dir.lengthSq() ? stuck + 1 / 60 : 0;
    hop -= 1 / 60;
    if ((stuck > 0.25 || (at(goal) < 3.5 && goal.y > me.y + 1.2)) && hop < 0) { tap("Space"); hop = 0.38; }
    if (smart) {
      const danger = g.monsters.stapler.state === "suspicious";
      if (danger && !bright) { tap("Digit3"); bright = 1; }
      if (bright && (bright += 1 / 60) > 2.2) { tap("Digit2"); bright = 0; }
    }
    if (Math.round(t * 60) % 12 === 0) tap("KeyE");
    g.advance(1 / 60);
  }
  held.forEach((c) => send("keyup", c));
  g.sense.hurt = orig;
  return { end: g.falling >= 0 || g.fight.on ? "boss" : g.run.phase, time: Math.round(g.run.time), found: g.run.found.size, batteries: g.run.batteries, low: Math.round(low), hits, ...(g.run.phase === "play" && { me: g.me.pos.toArray().map((v) => +v.toFixed(1)), left: g.run.list.filter((i) => !i.taken).map((i) => [i.id, i.spot, i.outer.position.toArray().map((v) => +v.toFixed(1))]) }) };
}
