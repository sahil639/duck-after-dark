// Test helper, only loaded by hand in development. Films the reward screen and the syringe. Loads only what it needs.
import { open, calm, run, tap, at } from "./lab.dev.js";
export { open, calm, run, tap, at };
const D = document, words = (s) => D.querySelector(s)?.innerText?.replace(/\n+/g, " | ") ?? "";
export const quick = async (g, name, w = 1280, h = 720) => { g.renderer.setPixelRatio(1); g.camera.aspect = w / h; g.camera.updateProjectionMatrix(); g.composer.setSize(w, h, false); g.advance(1 / 60); g.composer.render(1 / 60); const raw = atob(g.renderer.domElement.toDataURL("image/jpeg", 0.92).split(",")[1]), b = Uint8Array.from(raw, (c) => c.charCodeAt(0)); return (await fetch(`http://127.0.0.1:8799/${name}.jpg`, { method: "POST", body: b })).status; };
export async function film(g, prefix, times) { let t = 0, i = 0; for (const [when, act] of times) { while (t < when) { g.advance(1 / 60); t += 1 / 60; } act?.(); await quick(g, `${prefix}${String(i++).padStart(2, "0")}`); t += 1 / 60; } }
export const screen = () => ({ phase: window.game.run.phase, end: words(".end:not([hidden])"), prize: words(".prize:not([hidden])"), hud: [...D.querySelectorAll(".owned li")].map((l) => `${l.dataset.id}:${l.className}`), menu: words(".perks:not([hidden])") });
// Robot nights with no rewards, with the Ember Heart, and with both, taking turns
const SETS = { none: [], ember: ["ember"], both: ["ember", "syringe"] };
export async function nights(g, ms, opts = {}, sets = SETS, res = {}) {
  const { play } = await import("./bot.dev.js"), has = g.rewards.has, t0 = performance.now();
  while (performance.now() - t0 < ms) for (const k in sets) { g.rewards.has = (x) => sets[k].includes(x); const r = play(g, { limit: 400, ...opts }); (res[k] ??= []).push([r.end, r.batteries, r.low, r.time, g.spent]); await new Promise((q) => setTimeout(q)); }
  g.rewards.has = has; return res;
}
export const sum = (res) => Object.fromEntries(Object.entries(res).map(([k, v]) => { const av = (i) => +(v.reduce((a, r) => a + r[i], 0) / v.length).toFixed(1), ends = {}; v.forEach((r) => { ends[r[0]] = (ends[r[0]] ?? 0) + 1; }); return [k, { nights: v.length, ends, batteries: av(1), lowest: av(2), secs: av(3), syringes: v.reduce((a, r) => a + r[4], 0) }]; }));
// 30 pictures a second, for a film
export async function movie(g, prefix, secs, acts = []) { for (let i = 0; i < secs * 30; i++) { acts.forEach(([at, f]) => { if (Math.round(at * 30) === i) f(); }); g.advance(1 / 60); await quick(g, `${prefix}${String(i).padStart(4, "0")}`); } }
