// Test helper for the microscope on the bench. Only loaded by hand in development.
import { at, open, run, climb, rings, calm, tap } from "./lab.dev.js";
import { look } from "./shots.dev.js";
import { snap } from "./examiner.dev.js";
export { open, calm, rings, run, tap };
export async function shoot(g, name, view, light) { g.renderer.setPixelRatio(1); g.camera.aspect = 1280 / 720; g.composer.setSize(1280, 720, false); look(g, view, light); const raw = atob(g.renderer.domElement.toDataURL("image/jpeg", 0.92).split(",")[1]), b = new Uint8Array(raw.length); for (let i = 0; i < b.length; i++) b[i] = raw.charCodeAt(i); await fetch(`http://127.0.0.1:8799/${name}.jpg`, { method: "POST", body: b }); return name; }
export const wide = [[-22.6, -10.2], [-25.6, 7.6, 1.4], [-25.2, 4.4, -13.8], 42], side = [[-22.6, -10.2], [-16.6, 6, -8.6], [-25.4, 4.2, -13.8], 50], close = [[-22, -9.4], [-23, 5.4, -9.4], [-25.3, 3.5, -13], 30];
export async function sizes(g) { const p = g.world.find("microscope").group; p.scale.setScalar(1 / 1.24); await shoot(g, "ms-old", wide, 2); await shoot(g, "ms-old2", side, 2); p.scale.setScalar(1); await shoot(g, "ms-new", wide, 2); await shoot(g, "ms-new2", side, 2); }
export function spots(g) { const T = g.camera.position.constructor, p = g.world.find("microscope").group, of = (n) => p.getObjectByName(n).getWorldPosition(new T()).toArray().map((v) => +v.toFixed(3)); return { from: of("dripFrom"), to: of("dripTo") }; }
export async function drops(g) { // follow one drop: does it start at the glass and end on the slide?
  const s = spots(g), log = []; let last = null; const root = g.benchLife.root.children[0], [drop, pool] = root.children; at(g, -22, -9.4); let i = 0;
  for (; i < 1500 && log.length < 3; i++) { g.power.charge = 90; g.advance(1 / 60); if (last && !drop.visible) { log.push(last); last = null; } if (drop.visible) last = [drop.position.x, drop.position.y, drop.position.z].map((v) => +v.toFixed(2)); }
  return { ...s, landed: log, pool: pool.position.toArray().map((v) => +v.toFixed(2)) };
}
export const foot = (g) => ({ front: climb(g, [-23.4, -8.6], [[-24.9, -12.2]]), side: climb(g, [-20.4, -13.6], [[-24.4, -12.6]]), around: climb(g, [-22, -9.6], [[-21.2, -14.4], [-23.8, -18.9], [-28.6, -18.4], [-30, -13.4], [-28.4, -9.4], [-22, -9.6]]) });
export async function play(g) { g.power.charge = 90; at(g, -22.2, -9.8, 0.1, 3.8); run(g, 2.5); await snap(g, "ms-play"); at(g, -24.7, -11.8, 1.2, 3.4); run(g, 1); await snap(g, "ms-foot"); return g.me.pos.toArray(); }
export async function drip(g) { // a drop hanging, and the puddle under it
  at(g, -23.6, -10.4); const drop = g.benchLife.root.children[0].children[0]; let i = 0; while (i++ < 1200 && !(drop.visible && drop.scale.y > 0.13)) { g.power.charge = 90; g.advance(1 / 60); }
  return [i, await shoot(g, "ms-drip", [[-23.6, -10.4], [-22.6, 4.6, -10.6], [-25.3, 3.25, -13], 22], 2.6), drop.visible];
}
