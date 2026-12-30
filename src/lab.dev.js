// Test helper for level 2, only loaded by hand in development.
import { begin, run, until } from "./finale.dev.js";
export { begin, run, until };
export const tap = (code) => { for (const t of ["keydown", "keyup"]) dispatchEvent(new KeyboardEvent(t, { code })); };
export async function open() { // a fresh night, stopped, after the page has loaded
  window.errs = []; const ce = console.error; console.error = (...a) => { window.errs.push(a.map(String).join(" ").slice(0, 300)); ce(...a); };
  for (let i = 0; i < 80 && !window.game?.beast?.ready; i++) await new Promise((r) => setTimeout(r, 200));
  const g = window.game; begin(g); g.director.reset(); return g;
}
export const calm = (g) => { g.director.step = () => {}; g.scares.step = () => {}; }; // nothing comes by itself
export const at = (g, x, z, y = 0.1, turn = 0) => { g.walker.place(x, z, turn); if (y > 0.2) g.walker.body.setTranslation({ x, y: y + 0.9, z }, true); run(g, 0.4); };
export const show = (g) => { g.post.composer.render(1 / 60); return g.run.phase; };
// The whole counter, evenly lit
export function plan(g, { height = 78, z = 34 } = {}) { const l = g.scene.children.filter((o) => o.isHemisphereLight)[0], was = l.intensity; l.intensity = 2.6; g.camera.position.set(0, height, z); g.camera.fov = 48; g.camera.lookAt(0, 0, 3); g.camera.updateProjectionMatrix(); g.post.composer.render(1 / 60); l.intensity = was; }
// Several pictures on one page: sheet(g, [[name, function that sets the scene], ...])
export async function sheet(g, list, cols = 3) {
  document.querySelector("#sheet")?.remove();
  const el = Object.assign(document.createElement("div"), { id: "sheet" }); el.style.cssText = `position:fixed;inset:0;z-index:99;background:#000;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;align-content:start`;
  for (const [name, set] of list) {
    const raw = set(g) === "raw"; if (!raw) show(g);
    const c = document.createElement("canvas"), s = g.renderer.domElement; c.width = 900; c.height = 900 * s.height / s.width; c.getContext("2d").drawImage(s, 0, 0, c.width, c.height); c.style.cssText = "position:static;width:100%;height:auto;display:block";
    const x = c.getContext("2d"); x.font = "34px sans-serif"; x.fillStyle = "#8f8"; x.fillText(name, 14, 40); el.append(c);
  }
  document.body.append(el);
}
export function bare(g, from, to, light = 2.6, fov = 46) { // no effects, everything lit
  const l = g.scene.children.find((o) => o.isHemisphereLight), was = l.intensity; l.intensity = light; g.camera.position.set(...from); g.camera.fov = fov; g.camera.lookAt(...to); g.camera.updateProjectionMatrix();
  g.renderer.setRenderTarget(null); g.renderer.render(g.scene, g.camera); l.intensity = was; return "raw";
}
export function glove(g, i, x, z) { const n = g.monsters.gloves.all[i]; Object.assign(n, { out: true, flee: 0, frozen: 0 }); n.pos.set(x, 0, z); n.vel.set(0, 0, 0); return n; }
// Robot nights: how many are won, how long they take, what bites
export async function nights(g, secs = 25, opts = {}) {
  const { play } = await import("./bot.dev.js"), t0 = performance.now(), out = { ends: {}, times: [], hits: {}, batteries: [], glass: 0, stuck: [] };
  while (performance.now() - t0 < secs * 1000) {
    const r = play(g, { limit: 400, ...opts });
    out.ends[r.end] = (out.ends[r.end] ?? 0) + 1; if (r.end === "won") out.times.push(r.time);
    out.batteries.push(r.batteries); out.glass += g.hazards?.broken ?? 0;
    for (const k in r.hits) out.hits[k] = (out.hits[k] ?? 0) + r.hits[k];
    if (r.end === "play") out.stuck.push([r.found, r.me, r.left]);
    await new Promise((r) => setTimeout(r));
  }
  return out;
}
// Milliseconds per picture, with the graphics card really finishing
export async function speed(g, n = 40) { const gl = g.renderer.getContext(), px = new Uint8Array(4), t = []; for (let i = 0; i < n; i++) { const a = performance.now(); g.advance(1 / 60); g.post.composer.render(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); if (i % 8 === 7) await new Promise((r) => setTimeout(r)); } t.sort((a, b) => a - b); return { typical: +t[n >> 1].toFixed(1), slow: +t[Math.floor(n * 0.9)].toFixed(1) }; }
// The duck somewhere on the bench, with the camera and the mirror caught up
export const visit = (x, z, { mode = "normal", secs = 1.6 } = {}) => (g) => { g.power.charge = 100; at(g, x, z); g.setMode(mode); run(g, secs); g.setMode("normal"); g.gloss?.render(); };
// Walks all the way round every standing thing with real key presses. Returns the ones it could not get round
export function round(g) {
  const send = (t, code) => dispatchEvent(new KeyboardEvent(t, { code })), held = new Set(), hold = (c, on) => { if (on !== held.has(c)) { send(on ? "keydown" : "keyup", c); on ? held.add(c) : held.delete(c); } }, a = 36 * Math.PI / 180, bad = [];
  let n = 0;
  for (const p of g.level.props) {
    if (!p.label || p.weight) continue;
    n++;
    const long = p.kind === "flaskDown", w = (long ? p.size[1] : p.size[0]) / 2 + 1.7, d = (p.size[2] ?? p.size[0]) / 2 + 1.7 + (p.kind === "ringStand" ? 1 : 0), r = (p.turn ?? 0) * Math.PI / 180;
    const pts = [[w, 0], [w, d], [0, d], [-w, d], [-w, 0], [-w, -d], [0, -d], [w, -d], [w, 0]].map(([x, z]) => [p.at[0] + x * Math.cos(r) + z * Math.sin(r), p.at[1] - x * Math.sin(r) + z * Math.cos(r)]);
    at(g, ...pts[0]); let slow = 0;
    for (const [x, z] of pts.slice(1)) {
      let t = 0;
      for (; t < 5; t += 1 / 60) {
        g.power.charge = 100;
        const dx = x - g.me.pos.x, dz = z - g.me.pos.z, l = Math.hypot(dx, dz); if (l < 0.6) break;
        const sx = (dx * Math.cos(a) - dz * Math.sin(a)) / l, sy = -(dx * Math.sin(a) + dz * Math.cos(a)) / l;
        hold("KeyD", sx > 0.38); hold("KeyA", sx < -0.38); hold("KeyW", sy > 0.38); hold("KeyS", sy < -0.38);
        g.advance(1 / 60);
      }
      if (t >= 5) { slow = 1; break; }
    }
    [...held].forEach((c) => hold(c, false));
    if (slow) bad.push([p.label, p.at, g.me.pos.toArray().map((v) => +v.toFixed(1))]);
  }
  return { things: n, blocked: bad };
}
// Speed, draw calls and picture memory at every quality level. Needs ?measure in the address
export async function presets(g, levels = ["low", "medium", "high", "ultra"], [w, h] = [1600, 900]) {
  const out = {}, was = [innerWidth, innerHeight], info = g.renderer.info;
  g.menus && document.querySelector(".menu");
  for (const l of levels) {
    g.config; const r = document.querySelector(`[data-set=quality][value="${l}"]`), s = document.querySelector("select[data-set=quality]");
    if (r) r.click(); else if (s) { s.value = l; s.dispatchEvent(new Event("change", { bubbles: true })); s.dispatchEvent(new Event("input", { bubbles: true })); }
    g.post.composer.setSize(w, h); g.camera.aspect = w / h; g.camera.updateProjectionMatrix();
    visit(13, 8)(g); await new Promise((k) => setTimeout(k, 1500));
    const gl = g.renderer.getContext(), px = new Uint8Array(4), t = []; info.autoReset = false; let calls = 0, tris = 0;
    for (let i = 0; i < 50; i++) { info.reset(); const a = performance.now(); g.power.charge = 100; g.advance(1 / 60); g.gloss?.render(); g.post.composer.render(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i > 9) t.push(performance.now() - a); calls = info.render.calls; tris = info.render.triangles; if (i % 8 === 7) await new Promise((k) => setTimeout(k)); }
    info.autoReset = true; t.sort((a, b) => a - b);
    const px2 = g.renderer.getDrawingBufferSize(new g.camera.position.constructor());
    out[l] = { ms: +t[20].toFixed(1), slow: +t[36].toFixed(1), calls, tris: Math.round(tris / 1000) + "k", mem: window.pictureMemory?.().MB, now: g.quality.level, px: [px2.x, px2.y], gloss: g.gloss?.size };
  }
  return out;
}
// Walks straight from one place to another. Returns how close it got and how long it took
export function cross(g, [x0, z0], [x, z]) {
  const send = (t, code) => dispatchEvent(new KeyboardEvent(t, { code })), held = new Set(), hold = (c, on) => { if (on !== held.has(c)) { send(on ? "keydown" : "keyup", c); on ? held.add(c) : held.delete(c); } }, a = 36 * Math.PI / 180; at(g, x0, z0); let t = 0, l = 9, top = 0;
  for (; t < 6; t += 1 / 60) { const dx = x - g.me.pos.x, dz = z - g.me.pos.z; l = Math.hypot(dx, dz); if (l < 0.6) break; const sx = (dx * Math.cos(a) - dz * Math.sin(a)) / l, sy = -(dx * Math.sin(a) + dz * Math.cos(a)) / l; hold("KeyD", sx > 0.38); hold("KeyA", sx < -0.38); hold("KeyW", sy > 0.38); hold("KeyS", sy < -0.38); g.power.charge = 100; g.advance(1 / 60); top = Math.max(top, g.me.pos.y); }
  [...held].forEach((c) => hold(c, false)); return [+l.toFixed(1), +t.toFixed(1), +top.toFixed(2)];
}
// The duck up on something
export const up = (x, z, y) => (g) => { g.power.charge = 100; at(g, x, z, y); run(g, 1.4); g.gloss?.render(); };
// Climbs with real key presses: route = [[x, z], ...], hop = jump when something is in the way. Returns the highest place and where it ended
export function climb(g, start, route) {
  const send = (t, code) => dispatchEvent(new KeyboardEvent(t, { code })), held = new Set(), hold = (c, on) => { if (on !== held.has(c)) { send(on ? "keydown" : "keyup", c); on ? held.add(c) : held.delete(c); } }, a = 36 * Math.PI / 180; at(g, ...start); let t = 0, top = 0, slow = 0, wait = 0, ok = true;
  for (const [x, z] of route) { let k = 0; for (; k < 5; k += 1 / 60) { t += 1 / 60; const dx = x - g.me.pos.x, dz = z - g.me.pos.z, l = Math.hypot(dx, dz); if (l < 0.6) break; const sx = (dx * Math.cos(a) - dz * Math.sin(a)) / l, sy = -(dx * Math.sin(a) + dz * Math.cos(a)) / l; hold("KeyD", sx > 0.38); hold("KeyA", sx < -0.38); hold("KeyW", sy > 0.38); hold("KeyS", sy < -0.38); slow = g.me.speed < 1.5 ? slow + 1 / 60 : 0; wait -= 1 / 60; if (slow > 0.15 && wait < 0) { tap("Space"); wait = 0.36; } g.power.charge = 100; g.advance(1 / 60); top = Math.max(top, g.me.pos.y); } if (k >= 5) { ok = false; break; } }
  [...held].forEach((c) => hold(c, false)); return { ok, secs: +t.toFixed(1), top: +top.toFixed(1), end: g.me.pos.toArray().map((v) => +v.toFixed(1)) };
}

// Walks round every group of standing things, 1.5 units away from it, and tells where the duck got stuck. Things that touch on purpose are one group
export function rings(g) {
  const send = (t, code) => dispatchEvent(new KeyboardEvent(t, { code })), held = new Set(), hold = (c, on) => { if (on !== held.has(c)) { send(on ? "keydown" : "keyup", c); on ? held.add(c) : held.delete(c); } }, a = 36 * Math.PI / 180, bad = [], groups = new Map();
  for (const p of g.level.props) if (p.label && !p.weight) { const k = p.joined ?? p.label + p.at; groups.set(k, [...(groups.get(k) ?? []), p]); }
  const boxes = (p) => { const long = p.kind === "flaskDown", w = (long ? p.size[1] : p.size[0]) / 2, d = (long ? p.size[0] : p.size[2] ?? p.size[0]) / 2, r = (p.turn ?? 0) * Math.PI / 180; return (x, z) => { const X = x - p.at[0], Z = z - p.at[1], u = Math.abs(X * Math.cos(r) - Z * Math.sin(r)) - w, v = Math.abs(X * Math.sin(r) + Z * Math.cos(r)) - d; return p.size[2] || long ? Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(0, Math.max(u, v)) : Math.hypot(X, Z) - w; }; };
  for (const [k, list] of groups) {
    const far = list.map(boxes), dist = (x, z) => Math.min(...far.map((f) => f(x, z))), cx = list.reduce((s, p) => s + p.at[0], 0) / list.length, cz = list.reduce((s, p) => s + p.at[1], 0) / list.length, pts = [];
    for (let i = 0; i <= 28; i++) { const q = i / 28 * Math.PI * 2; for (let R = 14; R > 0; R -= 0.1) if (dist(cx + Math.cos(q) * R, cz + Math.sin(q) * R) < 1.5) { pts.push([cx + Math.cos(q) * (R + 0.1), cz + Math.sin(q) * (R + 0.1)]); break; } }
    at(g, ...pts[0]); let slow = 0;
    for (const [x, z] of pts.slice(1)) { let t = 0; for (; t < 6; t += 1 / 60) { const dx = x - g.me.pos.x, dz = z - g.me.pos.z, l = Math.hypot(dx, dz); if (l < 0.7) break; const sx = (dx * Math.cos(a) - dz * Math.sin(a)) / l, sy = -(dx * Math.sin(a) + dz * Math.cos(a)) / l; hold("KeyD", sx > 0.38); hold("KeyA", sx < -0.38); hold("KeyW", sy > 0.38); hold("KeyS", sy < -0.38); g.power.charge = 100; g.advance(1 / 60); } if (t >= 6 && ++slow) { bad.push([k, [x, z].map((v) => +v.toFixed(1)), g.me.pos.toArray().map((v) => +v.toFixed(1))]); break; } }
    [...held].forEach((c) => hold(c, false));
  }
  return { groups: groups.size, bad };
}

// Real milliseconds at a fixed size: every frame drawn, mirror included. hide = props to leave out, to compare in one run
export async function cost(g, sets = { all: [] }, rounds = 14) {
  const R = g.renderer, gl = R.getContext(), px = new Uint8Array(4), t = {}, out = {}, by = {}; g.post.composer.setSize(1600, 900); visit(13, 8)(g);
  for (const k in sets) { t[k] = []; by[k] = []; for (const p of g.level.props) if (p.at && sets[k].includes(p.kind)) g.scene.traverse((o) => { if (!o.isMesh && o.children.length && Math.abs(o.position.x - p.at[0]) < 1e-4 && Math.abs(o.position.z - p.at[1]) < 1e-4) by[k].push(o); }); }
  for (let r = 0; r < rounds; r++) for (const k in sets) { by[k].forEach((o) => o.visible = false); for (let j = 0; j < 4; j++) { const a = performance.now(); g.power.charge = 100; g.advance(1 / 60); g.gloss?.render(); g.post.composer.render(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (j) t[k].push(performance.now() - a); } by[k].forEach((o) => o.visible = true); await new Promise((r) => setTimeout(r)); }
  const i = R.info; i.autoReset = false; i.reset(); g.gloss?.render(); g.post.composer.render(1 / 60); const calls = i.render.calls, tris = Math.round(i.render.triangles / 1000); i.autoReset = true;
  for (const k in t) { t[k].sort((a, b) => a - b); out[k] = +t[k][t[k].length >> 1].toFixed(1); } return { ...out, calls, tris, mem: window.pictureMemory?.().MB };
}
export const NEW = ["retort", "buretteStand", "tripod", "tubeHolder", "looseIron", "thermometer", "headJar", "organTray", "tubeRack", "bookStairs", "grimoire", "tornPage", "skull"];
