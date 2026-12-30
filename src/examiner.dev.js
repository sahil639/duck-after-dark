// Pictures of The Examiner from the sides of its sheet. Only loaded by hand in development.
import { calm, open } from "./lab.dev.js";
import { STILL } from "./monsters/examiner.js";
const SIDES = { front: [0, 0], side: [-90, 0], back: [180, 0], three: [-38, 10] };
export async function studio(g, folder, { form = 0, pose = {}, sides = Object.keys(SIDES), light = 2.6, far = 47, aim = 8, look = true, own = 0.9 } = {}) {
  const b = g.beast, V = b.root.position.constructor, hemi = g.scene.children.find((o) => o.isHemisphereLight), was = hemi.intensity, saved = []; g.scene.children.forEach((o) => { if (o !== b.root && !o.isLight) { saved.push([o, o.visible]); o.visible = false; } });
  b.show(new V(0, 0, 0), new V(0, 0, 10), { now: true, glow: own, form, held: true }); b.set({ ...STILL, ...pose }, 99); b.turning(0); b.body.spin.rotation.y = 0;
  g.renderer.setPixelRatio(1); g.post.composer.setSize(1600, 900); hemi.intensity = light; const out = [], glare = g.scares.glare, sun = new hemi.constructor("#fff4e0", "#000", 0); g.scene.add(sun);
  for (const s of sides) {
    const [a, up] = (SIDES[s] ?? s).map((x) => (x * Math.PI) / 180), c = g.camera; c.fov = 22; c.aspect = 16 / 9; c.position.set(Math.sin(a) * far * Math.cos(up), aim + Math.sin(up) * far, Math.cos(a) * far * Math.cos(up)); c.lookAt(0, aim, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
    b.look(look ? c.position.clone() : null); for (let i = 0; i < 30; i++) b.update(1 / 30, 1 + i / 30); b.body.spin.rotation.y = 0; b.root.updateMatrixWorld(true); glare.visible = true; glare.position.copy(c.position).multiplyScalar(0.42).add(new V(6 * Math.cos(a), 12, -6 * Math.sin(a))); glare.distance = 80; glare.color.set("#fff0dc"); glare.intensity = 420;
    const lens = g.post.lens, on = lens.enabled; lens.enabled = false; for (let i = 0; i < 2; i++) g.post.composer.render(1 / 60); lens.enabled = on;
    const blob = await new Promise((r) => g.renderer.domElement.toBlob(r, "image/jpeg", 0.92)); await fetch(`http://127.0.0.1:8799/${folder}${Array.isArray(s) ? s.join("_") : s}.jpg`, { method: "POST", body: blob }); out.push(s);
  }
  hemi.intensity = was; saved.forEach(([o, v]) => { o.visible = v; }); b.hide(); let tris = 0; b.root.traverse((o) => { if (o.isMesh) tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; });
  return { out, tris, errs: window.errs };
}
export async function boot() { window.L = await import("./lab.dev.js"); await new Promise((r) => setTimeout(r, 3500)); const g = window.G = await open(); keepStep(g); calm(g); return g.level.number; }
// A picture of the game as it is now
export async function snap(g, name, w = 1280, h = 720) {
  g.renderer.setPixelRatio(1); g.camera.aspect = w / h; g.composer.setSize(w, h, false); g.advance(1 / 60); g.composer.render(1 / 60);
  const blob = await new Promise((r) => g.renderer.domElement.toBlob(r, "image/jpeg", 0.9)); await fetch(`http://127.0.0.1:8799/${name}.jpg`, { method: "POST", body: blob }); return name;
}
// The first scene, or the one in the middle, at these seconds
export async function film(g, prefix, times, phase = 0) {
  const B = window.B ??= await import("./boss.dev.js"); B.enter(g); if (phase) g.toBoss(phase); let t = 0; const out = [];
  for (const at of times) { while (t < at) { g.advance(1 / 60); t += 1 / 60; } out.push([await snap(g, `${prefix}${String(Math.round(at * 10)).padStart(3, "0")}`), g.fight.state]); }
  return { out, errs: window.errs };
}
// Every attack of a phase: just before it lands, and as it lands
export async function moves(g, names, duck = [0, 6]) {
  const f = g.fight, out = [];
  for (const n of names) {
    const a = f.now.attacks, from = f.c.attacks[n].from; f.now.attacks = { [n]: 1 }; f.c.attacks[n].from = [0, 99]; g.walker.place(duck[0], duck[1], 0); let i = 0;
    const go = (until) => { for (i = 0; i < 900 && !until(); i++) { g.power.charge = 95; f.me.health = 100; g.advance(1 / 60); } };
    go(() => f.attack === n && f.state === "tell" && f.attackK > 0.8); await snap(g, `mv-${n}1`); go(() => f.state === "strike"); for (let j = 0; j < (f.c.attacks[n].strike * 60) / 2; j++) g.advance(1 / 60); await snap(g, `mv-${n}2`);
    go(() => f.state !== "strike"); for (let j = 0; j < 45; j++) g.advance(1 / 60); await snap(g, `mv-${n}3`); out.push([n, f.state, i, g.run.phase]); f.now.attacks = a; f.c.attacks[n].from = from; go(() => f.state === "roam");
  }
  return { out, errs: window.errs };
}
// A scare, right now, with pictures at these seconds after it hits
export async function scare(g, name, times, duck, mode = "normal") {
  if (g.run.phase === "title") { g.begin(); dispatchEvent(new KeyboardEvent("keydown", { code: "Enter" })); } for (let i = 0; i < 60; i++) g.advance(1 / 60);
  if (duck) g.walker.place(...duck); g.setMode(mode); for (let i = 0; i < 90; i++) { g.power.charge = 90; g.advance(1 / 60); }
  const S = g.scares, ok = S.force(name, g.sense), n0 = S.log.length, out = []; let k = 0; const f = { found: 0.3, danger: 0, charge: 90, low: false, awake: true, finale: false, chased: false };
  const go = () => { STEP.call(S, 1 / 60, g.sense, f); g.advance(1 / 60); }; while (S.log.length === n0 && k++ < 600) go(); let t = 0;
  for (const at of times) { while (t < at) { go(); t += 1 / 60; } out.push(await snap(g, `sc-${name}${Math.round(at * 10)}`)); }
  for (let i = 0; i < 200 && S.big; i++) go(); return { ok, k, out, left: S.big ?? null, errs: window.errs };
}
let STEP; export const keepStep = (g) => { STEP = g.scares.step; };
export async function die(g, times) {
  g.stop(); if (g.run.phase === "title") { g.begin(); dispatchEvent(new KeyboardEvent("keydown", { code: "Enter" })); } g.scares.reset(); g.advance(1 / 60); g.walker.place(0, 4, 0); g.setMode("normal"); let k = 0; while (g.run.phase !== "dying" && k++ < 40) { g.power.charge = 1; g.sense.hurt("jug", 30, { x: 1, y: 0, z: 4 }); g.power.charge = 0; for (let i = 0; i < 60 && g.run.phase !== "dying"; i++) g.advance(1 / 60); }
  const out = []; let t = 0; for (const at of times) { while (t < at) { g.advance(1 / 60); t += 1 / 60; } out.push([await snap(g, `de-${Math.round(at * 10)}`), g.run.phase]); } return { k, out, errs: window.errs };
}
export async function outro(g, times) {
  const B = window.B; B.enter(g); g.toBoss(1); for (let i = 0; i < 700; i++) g.advance(1 / 60); const f = g.fight, out = []; let i = 0;
  while (f.health > 0 && i++ < 9) { const t = f.traps.all[0]; t.wait = 0; await B.hitWith(g, "burner", [14, 4], [2, 9]); }
  let k = 0; while (f.state !== "scene" && k++ < 900) g.advance(1 / 60); let t = 0; for (const at of times) { while (t < at) { g.advance(1 / 60); t += 1 / 60; } out.push([await snap(g, `ou-${Math.round(at * 10)}`), f.state, g.run.phase]); } return { hp: f.health, k, out, errs: window.errs };
}
// Slow nights: somebody who walks around for a while and finds nothing. Which scares come, and when
export async function stroll(g, secs = 30, long = 150) {
  const L = await import("./lab.dev.js"), F = await import("./finale.dev.js"), count = {}, when = [], t0 = performance.now(), a = Math.PI / 5, hits = {}; let nights = 0;
  while (performance.now() - t0 < secs * 1000) {
    F.begin(g); L.tap("Digit2"); nights++; let goal = null, field = null; const dir = g.me.pos.clone(), held = new Set(), hold = (c, on) => { if (on !== held.has(c)) { dispatchEvent(new KeyboardEvent(on ? "keydown" : "keyup", { code: c })); on ? held.add(c) : held.delete(c); } };
    for (let i = 0; i < 60 * long && g.run.phase === "play"; i++) {
      g.power.charge = 60; const me = g.me.pos; if (!goal || Math.hypot(goal.x - me.x, goal.z - me.z) < 2 || i % 900 === 0) goal = g.nav.spot(me, 8, 30) ?? goal;
      if (goal) { if (i % 15 === 0) field = g.nav.field(goal, field); g.nav.steer(field, me, goal, dir); } const sx = dir.x * Math.cos(a) - dir.z * Math.sin(a), sy = -(dir.x * Math.sin(a) + dir.z * Math.cos(a));
      hold("KeyD", sx > 0.38); hold("KeyA", sx < -0.38); hold("KeyW", sy > 0.38); hold("KeyS", sy < -0.38); if (i % 1500 === 900) L.tap("Digit1"); if (i % 1500 === 1100) L.tap("Digit2"); g.advance(1 / 60);
    }
    [...held].forEach((c) => hold(c, false)); for (const [n] of g.scares.log) count[n] = (count[n] ?? 0) + 1; when.push(g.scares.log.map((l) => l.join("@")).join(" ")); await new Promise((r) => setTimeout(r));
  }
  return { nights, awake: g.director.awake, count, when: when.slice(0, 6), hidden: g.world.props.filter((p) => !p.group.visible).map((p) => p.kind) };
}
