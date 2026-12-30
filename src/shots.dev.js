// Before and after pictures of level 2, always from the same places. Only loaded by hand in development.
import { at, run } from "./lab.dev.js";
// name: [where the duck stands (x, z), camera from, looks at, how wide]
export const VIEWS = {
  "1-books": [[-13.6, 6.4], [-11.5, 10.5, 12.5], [-19.4, 2.6, -0.6], 40],
  "1-books-side": [[-12.6, 3], [-8.6, 7, 9], [-19.6, 2.4, 0], 38],
  "1-books-back": [[-25.6, 3.4], [-30, 11, 9], [-19.6, 3, -1.6], 40],
  "1-skull": [[-9.5, 3.4], [-2, 10.4, 8.4], [-5.2, 5.6, -3.2], 32],
  "1-skull-new": [[-14.4, 3.4], [-12.5, 11.6, 7.4], [-19.8, 5.2, -3], 32],
  "2-head": [[37, -7.6], [40, 7.4, 0.5], [33.8, 3.7, -13.6], 34],
  "2-head-left": [[29.2, -8.6], [25, 7, -1.5], [33.8, 3.6, -13.6], 34],
  "2-organs": [[-0.4, -9.4], [2.6, 8.4, -4], [-4.7, 2.4, -14.5], 40],
  "2-corner": [[28.4, -9.6], [27, 13, 4.5], [29, 2.6, -13], 46],
  "2-labels": [[-27.8, -2.4], [-25, 5, 4], [-30.8, 2, -5], 40],
  "3-centrifuge": [[29.4, 15.6], [31.4, 5.6, 19.8], [28.8, 1.4, 10.6], 34],
  "3-switch": [[33.4, 7.6], [38, 5.6, 10.6], [36.2, 0.3, 5], 36],
  "3-microscope": [[-22, -9.4], [-21, 7.4, -4.6], [-25.4, 3, -13.6], 36],
  "3-scale": [[20.4, 14.4], [23.4, 6.6, 18], [22.4, 0.8, 10], 34],
  "3-stand": [[2.4, -8.6], [12.6, 12, 3.4], [6.6, 4.6, -12.6], 44],
  "5-thermometer": [[0.4, -3], [4.4, 5.4, -1.6], [2.2, 0.2, -6.4], 34],
  "5-tripod": [[-7, 11.8], [-5.2, 7.6, 14.4], [-9.8, 2.2, 7.5], 36],
  "5-retort": [[29.6, 1.4], [27, 8.6, 6.6], [32, 4.2, -2.4], 42],
  "5-burettes": [[22.8, 17.6], [28.6, 9, 24], [25.4, 4.6, 13.6], 44],
  "5-holder": [[-17.2, 14.6], [-15.4, 5.4, 17.4], [-19.8, 1, 11.9], 32],
  "4-tubes": [[7.6, 18.6], [12, 9.4, 24], [9, 3.6, 14.2], 42],
  "4-tubes-close": [[10.4, 17.8], [13.4, 7.4, 20], [9.2, 4.6, 14.2], 30],
  "0-all": [[0, 8], [22, 36, 36], [0, 0, 1], 60],
};
const cam = (g, [, from, to, fov]) => { const c = g.camera; c.position.set(...from); c.fov = fov; c.aspect = 16 / 9; c.lookAt(...to); c.updateProjectionMatrix(); c.updateMatrixWorld(); };
export function look(g, name, light = 2.6) { // light = a little extra, so you can see it
  const v = VIEWS[name] ?? name, hemi = g.scene.children.find((o) => o.isHemisphereLight);
  g.power.charge = 100; at(g, ...v[0]); run(g, 1.2);
  for (const p of g.world.props) for (const m of p.mats?.values() ?? []) m.opacity = m.userData.clear ?? 1;
  for (const p of g.world.props) for (const u of p.clears) u.value = 1;
  const was = hemi.intensity; hemi.intensity = light; cam(g, v); g.gloss?.render(); cam(g, v);
  const lens = g.post.lens, on = lens.enabled; lens.enabled = false; // everything sharp
  for (let i = 0; i < 2; i++) g.post.composer.render(1 / 60);
  lens.enabled = on; hemi.intensity = was;
}
export async function save(g, folder, names, light) { // needs tools/catch.py running
  g.renderer.setPixelRatio(1); g.post.composer.setSize(1600, 900); const done = [];
  for (const n of names) {
    look(g, n, light);
    const blob = await new Promise((r) => g.renderer.domElement.toBlob(r, "image/jpeg", 0.9));
    await fetch(`http://127.0.0.1:8799/${folder}${n}.jpg`, { method: "POST", body: blob }); done.push(`${n} ${blob.size >> 10}k`);
  }
  return done;
}

export async function boot(pre = "", names = Object.keys(VIEWS)) { // after a page load: a calm night, then pictures
  const L = await import("./lab.dev.js"); window.L = L; await new Promise((r) => setTimeout(r, 4000)); const g = window.G = await L.open(); L.calm(g); window.S = await import("./shots.dev.js");
  return pre ? [await save(g, pre, names.flatMap((n) => Object.keys(VIEWS).filter((k) => k.startsWith(n)))), window.errs] : window.errs;
}
