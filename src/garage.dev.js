// Test helper for level 3, only loaded by hand in development. The same places as pictures, every time
import * as L from "./lab.dev.js";
import * as S from "./shots.dev.js";
export { L, S };
// name: [where the duck stands (x, z), camera from, looks at, how wide]
Object.assign(S.VIEWS, {
  "g-row": [[37.6, 16.6], [38, 7, 27], [33.4, 1, 18.6], 40], "g-solder": [[41.4, 11.6], [40, 6.6, 15.6], [44.4, 1.6, 8.6], 40], "g-lamp": [[31, 12.6], [28.4, 9, 21], [33.4, 5, 8.4], 48], "g-opened": [[40, 1.6], [40.4, 7, 6.4], [43.8, 1.2, -1.4], 40], "g-box": [[45.4, 18.6], [42, 6, 28], [48.6, 1.4, 21.8], 40],
  "g-toolbox": [[33, -10.4], [29, 13.4, -1.6], [38, 3, -18.6], 48], "g-drawers": [[38, -10.6], [36.4, 8, -7.4], [37.4, 2.6, -16.6], 40], "g-cans": [[28.2, -14], [31, 9, -2.6], [23.8, 2.4, -15.4], 46], "g-jars": [[31, -2.8], [33, 5.6, 1.6], [33.6, 1.4, -6.4], 36], "g-parts": [[9, -17], [11, 8, -9.6], [8, 4, -23], 40], "g-shelf": [[0, -16], [6, 14.6, -5], [7, 10, -25], 50],
  "g-grinder": [[-18.4, -14.6], [-14.6, 9.4, -9.4], [-18.4, 3, -21.6], 42], "g-case": [[-25, -14.4], [-22.6, 9, -9.6], [-25.4, 1.6, -21], 40], "g-angle": [[-37.6, -10.4], [-35.4, 6.6, -7.4], [-37.6, 1.2, -15.6], 40], "g-drill": [[-31, -1.6], [-33, 7, 3.6], [-31.6, 2.6, -6.4], 42], "g-jigsaw": [[-41, -3], [-40.4, 7, 2], [-45, 2, -7.2], 42], "g-switch": [[-44.6, -17.4], [-41.4, 6.6, -10.6], [-47, 3.4, -23], 42],
  "g-vise": [[-37, 21.6], [-33.6, 8.6, 27.6], [-42, 2.6, 20], 44], "g-wood": [[-36.6, 11], [-31, 11, 21], [-36.6, 2, 6], 46], "g-drivers": [[-28.4, 21], [-26.6, 7, 26.4], [-30.8, 2, 18.6], 38], "g-wrenches": [[-20.6, 17], [-21.4, 6.4, 22], [-24, 0, 14.4], 40],
  "g-cloth": [[7.6, 5], [9.6, 8.6, 13.6], [0.4, 1.8, 1.8], 44], "g-hammer": [[-4.6, 9], [-6.4, 6, 16.4], [-8.4, 0.4, 9.4], 40], "g-bolts": [[-10.6, -4], [-9.4, 5.6, 1.6], [-13.8, 1.2, -6.2], 38], "g-oil": [[9.4, 13], [11, 6.6, 20], [13, 1.4, 12], 40], "g-clamp": [[-14, 19.4], [-11, 7, 25], [-13, 1, 16.4], 42], "g-tape": [[8.6, -7.6], [10, 5, -2.6], [11, 0.6, -10.4], 40], "g-saw": [[-32, 3], [-34, 7, 9], [-36.6, 0.4, 0], 42],
  "g-wall-left": [[-26, -15], [-30, 14, 4], [-31, 9, -26], 54], "g-wall-right": [[32, -10], [30, 17, 3], [33, 10, -26], 54], "g-wall-mid": [[4, -14], [6, 14, 0], [6, 11.6, -26], 60], "g-all": [[20, 10], [16, 32, 46], [0, 0, -4], 62],
});
export async function boot(names) { for (let i = 0; i < 200 && !(window.game?.advance && window.game.beast?.ready); i++) await new Promise((r) => setTimeout(r, 200)); await new Promise((r) => setTimeout(r, 1500)); const g = window.G = await L.open(); L.calm(g); window.D = await import("./garage.dev.js"); return [names && await S.save(g, "", names), window.errs]; }
// Contact sheets, 9 to a page: smaller to look at
export async function pages(g, name, names, light) {
  const t = document.createElement("canvas"), n = Math.ceil(Math.sqrt(names.length)), w = 1920 / n, h = w * 9 / 16; t.width = 1920; t.height = h * Math.ceil(names.length / n); const c = t.getContext("2d"); g.renderer.setPixelRatio(1); g.post.composer.setSize(1600, 900);
  for (const [i, k] of names.entries()) { S.look(g, k, light); c.drawImage(g.renderer.domElement, i % n * w, Math.floor(i / n) * h, w, h); c.fillStyle = "#8f8"; c.font = "20px sans-serif"; c.fillText(k, i % n * w + 8, Math.floor(i / n) * h + 24); await new Promise((r) => setTimeout(r)); }
  const b = await new Promise((r) => t.toBlob(r, "image/jpeg", 0.9)); await fetch(`http://127.0.0.1:8799/${name}.jpg`, { method: "POST", body: b }); return names.length;
}

// A monster next to the duck, brought to one of its moods. say = (g) => what to wait for
export function meet(g, key, [x, z], until, { secs = 12, mode = "normal" } = {}) { const b = g.monsters[key]; g.beasts?.forEach?.((o) => o.reset()); L.at(g, x, z); g.setMode(mode); for (let t = 0; t < secs; t += 1 / 60) { g.power.charge = 100; g.advance(1 / 60); if (until(b)) return +t.toFixed(2); } return [b.doing, b.pos.toArray().map((v) => +v.toFixed(1))]; }
// Contact sheet of moments, through the real game camera. list: [[name, (g) => sets it up, may return words], ...]
export async function moments(g, name, list, cols = 3) {
  const w = 1920 / cols, h = w * 9 / 16, t = Object.assign(document.createElement("canvas"), { width: 1920, height: h * Math.ceil(list.length / cols) }), c = t.getContext("2d"), out = []; g.renderer.setPixelRatio(1); g.post.composer.setSize(1600, 900); g.camera.aspect = 16 / 9; g.camera.updateProjectionMatrix();
  for (const [i, [k, set]] of list.entries()) { const r = set(g); out.push([k, r]); g.post.composer.render(1 / 60); c.drawImage(g.renderer.domElement, i % cols * w, Math.floor(i / cols) * h, w, h); c.fillStyle = "#8f8"; c.font = "20px sans-serif"; c.fillText(k, i % cols * w + 8, Math.floor(i / cols) * h + 24); await new Promise((q) => setTimeout(q)); }
  const b = await new Promise((r) => t.toBlob(r, "image/jpeg", 0.9)); await fetch(`http://127.0.0.1:8799/${name}.jpg`, { method: "POST", body: b }); return out;
}
export const wakeAll = (g) => Object.defineProperty(g.director, "awake", { get: () => true, configurable: true });
// One monster up close, a little brighter than the game
export function portrait(g, key, [dx, dy, dz] = [4, 4, 7], fov = 38, light = 2.4, up = 1.4) {
  const p = g.monsters[key].pos, hemi = g.scene.children.find((o) => o.isHemisphereLight); hemi.intensity = light; const c = g.camera; c.position.set(p.x + dx, p.y + dy, p.z + dz); c.fov = fov; c.lookAt(p.x, p.y + up, p.z); c.updateProjectionMatrix(); c.updateMatrixWorld(); const lens = g.post.lens; lens.enabled = false; for (const q of g.world.props) for (const m of q.mats?.values() ?? []) m.opacity = m.userData.clear ?? 1; g.warning.draw(0.3, [g.monsters[key]], g.me.at);
}
// Walks along places with real key presses until stop says so
export function drive(g, pts, { stop = () => false, secs = 60, charge = true } = {}) {
  const send = (t, code) => dispatchEvent(new KeyboardEvent(t, { code })), held = new Set(), hold = (c, on) => { if (on !== held.has(c)) { send(on ? "keydown" : "keyup", c); on ? held.add(c) : held.delete(c); } }, a = 36 * Math.PI / 180; let i = 0, t = 0, slow = 0, hit = 0;
  for (; t < secs && i < pts.length; t += 1 / 60) { const [x, z] = pts[i], dx = x - g.me.pos.x, dz = z - g.me.pos.z, l = Math.hypot(dx, dz); if (l < 0.9) { i++; slow = 0; continue; } const sx = (dx * Math.cos(a) - dz * Math.sin(a)) / l, sy = -(dx * Math.sin(a) + dz * Math.cos(a)) / l; hold("KeyD", sx > 0.38); hold("KeyA", sx < -0.38); hold("KeyW", sy > 0.38); hold("KeyS", sy < -0.38); if (charge) { hit += Math.max(0, 100 - g.power.charge); g.power.charge = 100; } g.advance(1 / 60); slow += 1 / 60; if (slow > 7) { i++; slow = 0; } if (stop()) break; }
  [...held].forEach((c) => hold(c, false)); return { secs: +t.toFixed(1), at: i, lost: +hit.toFixed(0) };
}
export const ring = (x, z, r, n = 40, from = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(from + i * 0.45) * r, z + Math.sin(from + i * 0.45) * r]);
// The high way round, hopping (and flapping) when a step says so: [x, z, "hop"]
export function high(g, start, route) {
  const send = (t, code) => dispatchEvent(new KeyboardEvent(t, { code })), held = new Set(), hold = (c, on) => { if (on !== held.has(c)) { send(on ? "keydown" : "keyup", c); on ? held.add(c) : held.delete(c); } }, a = 36 * Math.PI / 180, log = []; L.at(g, ...start);
  for (const [x, z, how] of route) { let k = 0, taps = 0; for (; k < 5; k += 1 / 60) { const dx = x - g.me.pos.x, dz = z - g.me.pos.z, l = Math.hypot(dx, dz); if (l < 0.7 && g.me.grounded) break; const sx = (dx * Math.cos(a) - dz * Math.sin(a)) / l, sy = -(dx * Math.sin(a) + dz * Math.cos(a)) / l; hold("KeyD", sx > 0.38); hold("KeyA", sx < -0.38); hold("KeyW", sy > 0.38); hold("KeyS", sy < -0.38); if (how && ((taps === 0 && k > 0.05) || (taps === 1 && k > 0.4))) { L.tap("Space"); taps++; } g.power.charge = 100; g.advance(1 / 60); } log.push([x, z, k >= 5 ? "FAILED" : "ok", +g.me.pos.y.toFixed(1)]); if (k >= 5) break; }
  [...held].forEach((c) => hold(c, false)); return log;
}
export const setup = (g) => { const q = g.quality; const r = document.querySelector("[data-set=quality][value=high]"), s = document.querySelector("select[data-set=quality]"); if (r) r.click(); else if (s) { s.value = "high"; s.dispatchEvent(new Event("input", { bubbles: true })); s.dispatchEvent(new Event("change", { bubbles: true })); } g.post.composer.setSize(1600, 900); g.camera.aspect = 16 / 9; g.camera.updateProjectionMatrix(); return q.level; };
// Is a monster fair? The duck stands on open bench, and steps aside at the red eyes or not. Returns [strikes, hits]
export function fair(g, key, aside, secs = 60, [x0, z0] = [14, -1]) {
  const b = g.monsters[key], others = Object.values(g.monsters).filter((m) => m !== b), was = others.map((m) => m.step); others.forEach((m) => { m.step = () => {}; m.reset(); }); b.reset();
  const send = (t, c) => dispatchEvent(new KeyboardEvent(t, { code: c })), orig = g.sense.hurt; let hits = 0, strikes = 0, last = "", k = "", down = ""; g.sense.hurt = (...q) => { const r = orig(...q); if (r) hits++; return r; };
  L.at(g, x0, z0); b.pos.set(x0 - 8, 0, z0); for (let t = 0; t < secs; t += 1 / 60) { g.power.charge = 100; const s = b.alarm.state, hot = s === "locked" || s === "attack"; if (s !== last) { if (s === "attack") strikes++; if (s === "locked") { const dx = g.me.pos.x - b.pos.x, dz = g.me.pos.z - b.pos.z, l = Math.hypot(dx, dz) || 1; k = Object.entries({ KeyA: [-0.81, 0.59], KeyD: [0.81, -0.59], KeyW: [-0.59, -0.81], KeyS: [0.59, 0.81] }).map(([c, d]) => [c, Math.abs((d[0] * dx + d[1] * dz) / l)]).sort((p, q) => p[1] - q[1])[0][0]; } last = s; } const want = aside && hot && b.doing !== "holding" ? k : ""; if (want !== down) { if (down) send("keyup", down); if (want) send("keydown", want); down = want; } if (b.doing === "holding" && Math.round(t * 60) % 20 === 0) L.tap("Space"); if (!hot && Math.hypot(g.me.pos.x - x0, g.me.pos.z - z0) > 7) L.at(g, x0, z0); g.advance(1 / 60); }
  if (down) send("keyup", down); g.sense.hurt = orig; others.forEach((m, i) => { m.step = was[i]; }); return { strikes, hits };
}
// The lab boss as the player sees it, from n sides, without its attacks. Draws the sign where the page puts it
export async function bossViews(g, name, phase, spots, before) {
  const f = g.fight, list = spots.map(([a, r]) => [`side ${a}, ${r} away`, () => {
    f.now.rest = [99, 99]; g.power.charge = 100; const s = a * Math.PI / 180 + f.heading; g.walker.place(f.pos.x + Math.sin(s) * r, f.pos.z + Math.cos(s) * r, 0); before?.(g); for (let i = 0; i < 50; i++) { g.power.charge = 100; g.advance(1 / 60); }
    const sign = document.querySelector(".gaze-sign, .sign"); return [f.state, f.gaze.state, +f.far.toFixed(1), f.pos.toArray().map((v) => +v.toFixed(1)), g.mode];
  }]);
  return moments(g, name, list);
}
// The pixel eye in every state, side by side
export async function eyeStates() {
  const { createPixelEye } = await import("./ui/pixel-eye.js"), all = [["you can blind it", { state: "open", look: [0, 0.4] }], ["looks at the duck", { state: "open", look: [0.9, 0.5] }], ["too far", { state: "far" }], ["your light burns it", { state: "burning", k: 0.5 }], ["blinded", { state: "blind", k: 0.9 }], ["recovering", { state: "shut", k: 0.8 }], ["about to strike", { state: "open", warn: 0.5, look: [0, 0.5] }], ["strikes", { state: "open", strike: true, look: [0, 0.5] }]];
  document.querySelector("#eyes")?.remove(); const el = Object.assign(document.createElement("div"), { id: "eyes" }); el.style.cssText = "position:fixed;inset:0;z-index:99;background:#0b0808;display:grid;grid-template-columns:repeat(4,1fr);place-items:center;color:#8f8;font:18px monospace"; document.body.append(el);
  for (const [n, o] of all) { const e = createPixelEye(), d = document.createElement("div"); e.el.style.cssText = "position:static;width:200px;height:200px;image-rendering:pixelated;display:block;margin:0 auto 10px"; d.append(e.el, n); d.style.textAlign = "center"; el.append(d); await new Promise((r) => setTimeout(r, 250)); for (let i = 0; i < 40 + (o.strike ? 1 : 0); i++) e.draw(1 / 12, o); }
}
