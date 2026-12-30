// Test helper for the lab notebook. Only loaded by hand in development.
import { at, open, run, tap } from "./lab.dev.js";
import { snap } from "./examiner.dev.js";
export async function film(g, times, prefix = "nb-", [x, z] = [8, 9.4]) {
  tap("Enter"); g.advance(1 / 60); g.director.step = () => {}; g.scares.step = () => {}; g.scares.reset(); g.book.reset(); g.power.charge = 90; at(g, x, z, 0.1, 1.2); for (let i = 0; i < 60; i++) g.advance(1 / 60);
  const cues = []; g.book.onCue = (n) => cues.push([n, +g.book.t.toFixed(2)]); const before = await snap(g, `${prefix}before`);
  let k = 0; at(g, 10.6, 5.1, 0.1, 1.2); while (!g.book.on && k++ < 200) g.advance(1 / 60); const time0 = g.run.time, charge0 = g.power.charge;
  const out = []; let t = 0; for (const n of times) { while (t < n) { g.advance(1 / 60); t += 1 / 60; } out.push(await snap(g, `${prefix}${String(Math.round(n * 10)).padStart(3, "0")}`)); }
  return { started: k, on: g.book.on, out, cues, clock: g.run.time - time0, used: charge0 - g.power.charge, errs: window.errs };
}
export { open, run };
export async function sides(g) { // walk up from every side
  const spots = { front: [16.6, 11.8], left: [10.4, 9.4], right: [18, 3.8], back: [11.2, 2.2] }, out = {};
  for (const [n, [x, z]] of Object.entries(spots)) { tap("Enter"); g.director.step = () => {}; g.scares.step = () => {}; g.scares.reset(); g.book.reset(); g.power.charge = 90; at(g, x, z, 0.1, 1.2); let k = 0; while (!g.book.on && k++ < 60) g.advance(1 / 60); while (g.book.on && g.book.t < 5) g.advance(1 / 60); out[n] = [g.book.on, g.me?.pos && [g.me.pos.x, g.me.pos.z]]; await snap(g, `nbs-${n}-a`); while (g.book.on && g.book.t < 10.9) g.advance(1 / 60); await snap(g, `nbs-${n}-b`); g.hidden = g.world.props.filter((p) => !p.group.visible).length; let safe = 0; while (g.book.on && safe++ < 600) g.advance(1 / 60); out[n].push(g.book.on, g.run.phase); }
  return out;
}
const mid = (l, k) => +[...l].sort((a, b) => a - b)[Math.floor(l.length * k)].toFixed(1);
export async function fps(g, w = 1600, h = 900) { // milliseconds per picture through the whole scene, next to normal play at the same spot
  const gl = g.renderer.getContext(), px = new Uint8Array(4), out = {}, info = g.renderer.info; g.renderer.setPixelRatio(1); g.post.composer.setSize(w, h); g.camera.aspect = w / h; g.camera.updateProjectionMatrix();
  for (const kind of ["play", "scene", "play2", "scene2"]) {
    tap("Enter"); g.director.step = () => {}; g.scares.step = () => {}; g.scares.reset(); g.book.reset(); if (kind[0] === "p") { g.book.wants_ ??= g.book.wants; g.book.wants = () => false; } else if (g.book.wants_) g.book.wants = g.book.wants_;
    g.power.charge = 95; at(g, 11.2, 2.2, 0.1, 1.2); const t = []; let calls = 0, i = 0;
    while (kind[0] === "p" ? i < 200 : g.book.on && i < 760) { g.power.charge = 95; const a = performance.now(); info.autoReset = false; info.reset(); g.advance(1 / 60); g.gloss?.render(); g.post.composer.render(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); calls = Math.max(calls, info.render.calls); if (i++ % 8 === 7) await new Promise((r) => setTimeout(r)); }
    info.autoReset = true; out[kind] = { pictures: t.length, typical: mid(t, 0.5), slow: mid(t, 0.9), slowest: mid(t, 0.99), calls };
  }
  return out;
}
export async function skipTest(g) { g.book.reset(); g.power.charge = 90; at(g, 11.2, 2.2, 0.1, 1.2); for (let i = 0; i < 60 && !g.book.on; i++) g.advance(1 / 60); const was = [g.book.on, g.book.canSkip, g.book.t]; tap("Space"); let n = 0; while (g.book.on && n++ < 900) g.advance(1 / 60); g.advance(1 / 60); return { was, secondsAfterSkip: n / 60, phase: g.run.phase, again: (run(g, 1), g.book.on) }; }
export async function where(g) { // which seconds are slow, and is it the drawing or the view?
  const gl = g.renderer.getContext(), px = new Uint8Array(4), sec = {}; g.renderer.setPixelRatio(1); g.post.composer.setSize(1600, 900); g.camera.aspect = 16 / 9; g.camera.updateProjectionMatrix();
  tap("Enter"); g.director.step = () => {}; g.scares.step = () => {}; g.scares.reset(); g.book.reset(); g.power.charge = 95; at(g, 11.2, 2.2, 0.1, 1.2); let i = 0, was = -1;
  while (g.book.on && i < 760) { const a = performance.now(); g.advance(1 / 60); const b = performance.now(); g.gloss?.render(); g.post.composer.render(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const c = performance.now(), f = Math.floor(g.book.t * 12), k = Math.floor(g.book.t), s = (sec[k] ??= { draw: [], rest: [], cpu: [] }); s[f !== was ? "draw" : "rest"].push(c - a); if (f !== was) s.cpu.push(b - a); was = f; if (i++ % 8 === 7) await new Promise((r) => setTimeout(r)); }
  return Object.entries(sec).map(([k, s]) => `${k}s redraw ${mid(s.draw, 0.5)} (cpu ${mid(s.cpu, 0.5)}) other ${mid(s.rest, 0.5)}`);
}
export async function lowShot(g, stop = 10, rounds = 8) {
  const gl = g.renderer.getContext(), px = new Uint8Array(4), c = g.camera, far = c.far; g.renderer.setPixelRatio(1); g.post.composer.setSize(1600, 900); c.aspect = 16 / 9; c.updateProjectionMatrix();
  tap("Enter"); g.director.step = () => {}; g.scares.step = () => {}; g.scares.reset(); g.book.reset(); g.power.charge = 95; at(g, 11.2, 2.2, 0.1, 1.2); while (g.book.on && g.book.t < stop) g.advance(1 / 60);
  const shot = (mirror, f) => { c.far = f; c.updateProjectionMatrix(); g.gloss.half = false; const a = performance.now(); if (mirror) g.gloss.render(); g.post.composer.render(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - a; };
  const sets = { all: [true, far], noMirror: [false, far], near60: [true, 60], near35: [true, 35], both35: [false, 35] }, t = {}, calls = {};
  for (let r = 0; r < rounds; r++) for (const [k, v] of Object.entries(sets)) { shot(...v); for (let i = 0; i < 5; i++) (t[k] ??= []).push(shot(...v)); g.renderer.info.autoReset = false; g.renderer.info.reset(); shot(...v); calls[k] = g.renderer.info.render.calls; g.renderer.info.autoReset = true; await new Promise((q) => setTimeout(q)); }
  c.far = far; c.updateProjectionMatrix(); return Object.fromEntries(Object.keys(sets).map((k) => [k, [mid(t[k], 0.5), mid(t[k], 0.9), calls[k]]]));
}
export async function movie(g) { // 30 pictures a second, from walking up to walking on
  tap("Enter"); g.director.step = () => {}; g.scares.step = () => {}; g.scares.reset(); g.book.reset(); g.power.charge = 92; at(g, 22, 0.8, 0.1, -1); for (let i = 0; i < 90; i++) g.advance(1 / 60);
  window.shot = 0; window.after = 0; const key = (t) => dispatchEvent(new KeyboardEvent(t, { code: "KeyA" })); key("keydown"); g.film = async (secs) => { const a = performance.now(); while (performance.now() - a < secs * 1000 && window.after < 45) { if (g.book.on) key("keyup"); else if (g.book.spent) window.after++; if (window.shot > 200 && !g.book.spent) break; g.advance(1 / 60); await quick(g, `mv-${String(window.shot++).padStart(4, "0")}`); } return [window.shot, window.after, g.book.t]; };
  return g.film(30);
}
async function quick(g, name) { // like snap, but does not wait for a browser that is half asleep
  g.renderer.setPixelRatio(1); g.camera.aspect = 1280 / 720; if (g.wide !== 1280) { g.composer.setSize(1280, 720, false); g.wide = 1280; } g.advance(1 / 60); g.gloss?.render(); g.composer.render(1 / 60);
  const raw = atob(g.renderer.domElement.toDataURL("image/jpeg", 0.92).split(",")[1]), b = new Uint8Array(raw.length); for (let i = 0; i < b.length; i++) b[i] = raw.charCodeAt(i); await fetch(`http://127.0.0.1:8799/${name}.jpg`, { method: "POST", body: b });
}
