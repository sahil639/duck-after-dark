// Test helper, only loaded by hand in development. A robot that fights the boss, and photos of the fight.
const send = (type, code) => dispatchEvent(new KeyboardEvent(type, { code }));
const tap = (c) => { send("keydown", c); send("keyup", c); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const photo = async (g, name, { w = 1280, h = 720, save = "http://127.0.0.1:5199/" } = {}) => {
  g.renderer.setPixelRatio(1); g.camera.aspect = w / h; g.composer.setSize(w, h, false); g.advance(1 / 60); g.composer.render(1 / 60);
  const b = await new Promise((r) => g.renderer.domElement.toBlob(r, "image/png"));
  return (await fetch(save + name, { method: "POST", body: b })).status;
};
export const enter = (g) => { g.stop(); if (g.run.phase === "title") { g.begin(); tap("Enter"); } if (g.run.phase === "dying") g.run.to("dead"); g.toBoss(0); };
export const run = (g, secs, each) => { for (let i = 0; i < secs * 60; i++) { each?.(i / 60); g.advance(1 / 60); } };

// dull: chance that it wastes a stun without using a trap
// react: seconds before it notices something. slip: chance that it does not dodge at all. clever: knows how the traps work from the start
export function bout(g, { react = 0.35, slip = 0.15, dull = 0, limit = 240, fresh = true, from = 0, assist = false } = {}) {
  if (fresh) { enter(g); if (from) g.toBoss(from); } else tap("KeyR");
  g.fight.assist = assist;
  const f = g.fight, held = new Set(), hold = (c, on) => { if (on !== held.has(c)) { send(on ? "keydown" : "keyup", c); on ? held.add(c) : held.delete(c); } };
  const log = { stuck: 0, low: 100, by: {}, used: {}, blown: 0, deaths1: 0 }, orig = g.sense.hurt;
  g.sense.hurt = (k, n, p) => { const r = orig(k, n, p); if (r) { const b = f.fire.raining && n === f.c.hazards.rain.damage ? "coal" : n === f.c.hazards.faces.damage ? "face" : f.attack ?? "?"; log.by[b] = (log.by[b] ?? 0) + 1; } return r; };
  let t = 0, saw = 0, was = null, dodge = true, side = 1, still = 0, idle = false, blind = false;
  for (; t < limit && g.run.phase === "play"; t += 1 / 60) {
    const me = g.me.pos, B = f.pos, go = { x: 0, z: 0 }, to = (x, z, k = 1) => { const dx = x - me.x, dz = z - me.z, l = Math.hypot(dx, dz) || 1; go.x += (dx / l) * k; go.z += (dz / l) * k; };
    log.low = Math.min(log.low, g.power.charge);
    const key = f.attack && f.state === "tell" ? f.attack : null;
    if (key !== was) { if (key) log.used[key] = (log.used[key] ?? 0) + 1; was = key; saw = 0; dodge = Math.random() > slip; side = Math.random() < 0.5 ? 1 : -1; }
    if (f.stunned !== blind) { blind = f.stunned; idle = Math.random() < dull; }
    saw += 1 / 60;
    const far = f.far, cells = g.arenaCells.items.filter((i) => i.spot).map((i) => i.group.position).sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z));
    const ready = f.traps.all.filter((o) => o.wait <= 0 && o.id !== "fan"), best = ready.sort((p, q) => Math.hypot(p.at.x - B.x, p.at.z - B.z) - p.c.damage * 2 - (Math.hypot(q.at.x - B.x, q.at.z - B.z) - q.c.damage * 2))[0];
    let sprint = false, want = "Digit2";
    // A coal is about to land here
    const drop = f.fire.drops.find((d) => d.at && d.t > react && Math.hypot(d.at.x - me.x, d.at.z - me.z) < f.c.hazards.rain.size + 1.2), fan = f.traps.all.find((o) => o.id === "fan"), paper = f.fire.papers.map((p) => p.pos).sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z))[0];
    if (drop && slip < 0.99) { to(me.x * 2 - drop.at.x + 0.01, me.z * 2 - drop.at.z, 1.5); sprint = true; }
    else if ((f.state === "tell" || f.state === "strike") && ["slam", "bite", "feint", "stomp", "drop", "beam"].includes(f.attack) && saw > react && dodge && !(f.attack === "feint" && f.state === "tell" && f.attackK > 0.42 && f.attackK < 0.55)) {
      if (f.attack === "stomp") { if (far < 11.6) to(me.x * 2 - B.x, me.z * 2 - B.z, 2); to(0, 6, 0.4); }
      else { const a = Math.atan2(me.x - B.x, me.z - B.z), s = side * (Math.hypot(me.x + Math.cos(a) * 6 * side, 0) > 22 || Math.abs(me.z - Math.sin(a) * 6 * side) > 13 ? -1 : 1); go.x = Math.cos(a) * s; go.z = -Math.sin(a) * s; }
      sprint = true;
    } else if (f.state === "strike" && f.attack === "sweep" && dodge) { // hop when the light is nearly here
      const c = f.now.attacks && f.c.attacks.sweep, off = wrap(Math.atan2(me.x - B.x, me.z - B.z) - f.heading), v = c.turns / c.strike; if (Math.abs(off) / v < 0.3 && g.me.grounded) tap("Space");
    } else if (f.stunned && idle) { /* stands and stares */ } else if (f.stunned) { // hurt it
      const T = f.traps.all.filter((o) => o.wait <= 0 && f.traps.inReach(o, f)).sort((p, q) => q.c.damage - p.c.damage)[0];
      if (T) {
        if (T.kind.how === "quack") tap("KeyQ");
        else if (T.kind.how === "use") { to(T.at.x, T.at.z); if (Math.hypot(T.at.x - me.x, T.at.z - me.z) < 4) tap("KeyE"); }
        else { to(T.at.x, T.at.z); sprint = true; if (T.kind.how === "jump" && Math.hypot(T.at.x - me.x, T.at.z - me.z) < 5 && g.me.grounded) tap("Space"); else if (T.kind.how === "jump" && g.me.vel.y < 1 && me.y < 2.4 && Math.random() < 0.2) tap("Space"); }
      }
    } else if (paper && Math.hypot(paper.x - me.x, paper.z - me.z) < 7 && g.power.charge > 15) want = "Digit3";
    else if (f.fire.smoky && fan.wait <= 0) { to(fan.at.x, fan.at.z); if (Math.hypot(fan.at.x - me.x, fan.at.z - me.z) < 5) { tap("KeyE"); log.blown++; } }
    else if (g.power.charge < 45 && cells[0]) to(cells[0].x, cells[0].z);
    else if (best) { // stand so that the trap is between you and it, then blind it when it is close enough
      const near = f.traps.inReach(best, f);
      if (near && !f.shut && far < f.c.stun.reach - 1 && f.live && f.state !== "hurt") want = "Digit3";
      if (Math.hypot(best.at.x - me.x, best.at.z - me.z) > (best.kind.how === "quack" ? 7 : 4)) to(best.at.x, best.at.z);
    }
    // walk around the boss, not through it
    if (far < 7.5 && (go.x || go.z)) { const x = (me.x - B.x) / far, z = (me.z - B.z) / far, into = go.x * x + go.z * z; if (into < 0) { go.x -= x * into * 1.2; go.z -= z * into * 1.2; if (Math.hypot(go.x, go.z) < 0.3) { go.x += z; go.z -= x; } } }
    if (g.mode !== { Digit2: "normal", Digit3: "bright" }[want]) tap(want);
    const a = g.sense.view, l = Math.hypot(go.x, go.z), sx = l ? (go.x * Math.cos(a) - go.z * Math.sin(a)) / l : 0, sy = l ? -(go.x * Math.sin(a) + go.z * Math.cos(a)) / l : 0;
    hold("KeyD", sx > 0.38); hold("KeyA", sx < -0.38); hold("KeyW", sy > 0.38); hold("KeyS", sy < -0.38); hold("ShiftLeft", sprint);
    still = l && g.me.speed < 1 ? still + 1 / 60 : 0;
    if (still > 0.4) { tap("Space"); still = 0; log.stuck++; }
    g.advance(1 / 60);
  }
  held.forEach((c) => send("keyup", c));
  g.sense.hurt = orig;
  const s = f.stats;
  return { end: g.run.phase, half: f.phase, time: Math.round(s.time), hits: s.hits, stuns: s.stuns, struck: s.struck, cells: s.batteries, left: +f.health.toFixed(1), ...log };
}
export function many(g, secs, how) {
  const t0 = performance.now(), all = [];
  while (performance.now() - t0 < secs * 1000) all.push(bout(g, how));
  const used = {}, mean = (k) => +(all.reduce((s, r) => s + r[k], 0) / all.length).toFixed(1), by = {};
  for (const r of all) { for (const k in r.by) by[k] = (by[k] ?? 0) + r.by[k]; for (const k in r.used) used[k] = (used[k] ?? 0) + r.used[k]; }
  return { fights: all.length, won: all.filter((r) => r.end === "home").length, first: all.filter((r) => r.half).length, late: all.filter((r) => r.end === "play").length, time: mean("time"), hits: mean("hits"), struck: mean("struck"), cells: mean("cells"), low: mean("low"), left: mean("left"), stuns: mean("stuns"), blown: mean("blown"), by, used };
}
// Blinds it next to a trap and sets the trap off. Returns what happened
export async function hitWith(g, id, boss, duck, shoot) {
  const f = g.fight, t = f.traps.all.find((o) => o.id === id), rest = f.now.rest;
  f.now.rest = [99, 99];
  for (let i = 0; i < 600 && (f.state !== "roam" || f.shut || t.wait > 0); i++) { g.power.charge = 95; g.advance(1 / 60); }
  f.pos.set(boss[0], 0, boss[1]); g.walker.place(duck[0], duck[1], 0); run(g, 0.5); g.setMode("bright");
  for (let i = 0; i < 200 && !f.stunned; i++) g.advance(1 / 60);
  run(g, 0.5); if (shoot) await photo(g, `${id}0`); g.setMode("normal");
  if (t.kind.how === "jump") { g.walker.place(t.at.x, t.at.z, 0); g.walker.bounce(9); } else f.traps.fire(t, f);
  let k = 0;
  for (; k < 120 && !["hurt", "down"].includes(f.state); k++) g.advance(1 / 60);
  run(g, 0.18); if (shoot) await photo(g, `${id}1`); run(g, 0.5); if (shoot) await photo(g, `${id}2`);
  f.now.rest = rest;
  return [id, f.health, f.state, k];
}
export async function tellOf(g, name, duck) {
  const f = g.fight, a = f.now.attacks, from = f.c.attacks[name].from;
  f.now.attacks = { [name]: 1 }; f.c.attacks[name].from = [0, 40]; g.walker.place(duck[0], duck[1], 0);
  for (let i = 0; i < 900 && !(f.state === "tell" && f.attackK > 0.85); i++) { g.power.charge = 95; g.advance(1 / 60); }
  await photo(g, `${name}1`);
  for (let i = 0; i < 200 && f.state !== "recover"; i++) g.advance(1 / 60);
  await photo(g, `${name}2`);
  f.now.attacks = a; f.c.attacks[name].from = from;
  run(g, 1.3);
}
