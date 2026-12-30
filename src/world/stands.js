import * as THREE from "three";
import { mat, place, turn, box, cyl as can, lathe, tube, dice } from "./kit.js";
import { clear, pour, fluid, standing, LIQUIDS } from "./vessels.js";

// Metal lab hardware: retort stands, burette holders, tripods, a test tube holder and loose parts. Old steel and cast iron
const PI = Math.PI, IRON = mat("#3d2a22", 0.78, { metalness: 0.35, kind: "painted" }), RUST = mat("#6b3a1e", 0.92, { metalness: 0.15, kind: "clay" }), DULL = mat("#77736a", 0.5, { metalness: 0.75, kind: "metal" }), BRASS = mat("#8a6a34", 0.5, { metalness: 0.7, kind: "brass" }), CORK = mat("#8a6238", 0.95, { kind: "clay" }), WET = mat("#5a0403", 0.08, { clearcoat: 1, clearcoatRoughness: 0.04 }), SOOT = mat("#17120e", 0.95, { kind: "clay" });
const donut = (r, t, m) => new THREE.Mesh(new THREE.TorusGeometry(r, t, 7, 22), m), ball = (r, m) => new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), m);
const cyl = (a, b, h, m, n = 18) => can(a, b, h, m, n);
const lie = (o) => turn(o, 0, 0, PI / 2);
const foot = (w, d, x, h, z = 0) => [place(box(w, 0.32, d, IRON, 0.12), 0, 0.16, 0), place(box(w * 0.9, 0.16, d * 0.84, RUST, 0.07), 0, 0.38, 0), place(cyl(0.34, 0.5, 0.42, IRON), x, 0.6, z), place(cyl(0.17, 0.17, h - 0.4, DULL), x, h / 2 + 0.2, z), place(cyl(0.172, 0.172, h * 0.22, RUST), x, h * 0.13 + 0.6, z), place(ball(0.2, IRON, 14), x, h, z)];
// The block that grips the rod, with two wing screws
const boss = () => [box(0.56, 0.6, 0.56, IRON, 0.12), lie(place(cyl(0.09, 0.09, 0.6, BRASS), -0.5, 0.05, 0)), turn(place(box(0.08, 0.56, 0.22, BRASS, 0.04), -0.82, 0.05, 0), 0.5), turn(place(cyl(0.08, 0.08, 0.5, BRASS), 0.1, -0.05, 0.44), PI / 2), turn(place(box(0.5, 0.2, 0.07, BRASS, 0.03), 0.1, -0.05, 0.7), 0, 0, 0.7)];
// A clamp: an arm and two bent fingers lined with cork. open = how far apart
const clamp = (long, open) => [...boss(), turn(place(cyl(0.11, 0.11, long, DULL), 0, 0, long / 2), PI / 2), place(box(0.36, 0.42, 0.44, RUST, 0.1), 0, 0, long), ...[-1, 1].flatMap((s) => [tube([[s * 0.1, 0, long + 0.1], [s * (open + 0.16), 0, long + 0.3], [s * (open + 0.2), 0, long + 0.75], [s * (open * 0.75 + 0.1), 0, long + 1.15]], 0.09, RUST, 16), place(box(0.1, 0.5, 0.55, CORK, 0.04), s * (open + 0.08), 0, long + 0.62)]), turn(place(cyl(0.06, 0.06, open * 2 + 0.9, BRASS), 0, 0.12, long + 0.28), 0, 0, PI / 2)];
const loop = (long, r) => [...boss(), turn(place(cyl(0.11, 0.11, long, DULL), 0, 0, long / 2), PI / 2), turn(place(donut(r, 0.1, RUST), 0, 0, long + r), PI / 2)];
const at = (list, x, y, z, a = 0) => turn(place(new THREE.Group().add(...list), x, y, z), 0, a, 0);
const loaded = (list, x, y, z, tilt = [0, 0, 0]) => { const g = turn(place(new THREE.Group().add(...list), x, y, z), ...tilt); g.userData.keep = true; return g; };
function burette(long, fill) {
  const r = 0.24, g = clear();
  return [pour(place(new THREE.Mesh(standing(r * 0.84, long * 0.62, 0.08), fluid({ ...LIQUIDS[fill], thick: 1.2, split: 1 })), 0, 0.02, 0), 2), pour(lathe([[0.05, -0.75], [0.07, -0.3], [r, 0], [r, long], [r * 1.15, long + 0.05]], g), 3), lie(place(cyl(0.12, 0.16, 0.62, DULL), 0, -0.24, 0)), place(box(0.1, 0.5, 0.14, BRASS, 0.04), 0.36, -0.24, 0)];
}
const flask = (w, h, fill) => { const R = (y) => w * (0.47 - 0.33 * (y / h) / 0.72), a = h * 0.3; return [...(fill ? [pour(lathe([[0, 0.1], [w * 0.43, 0.1], [w * 0.45, 0.24], [R(a), a], [0, a]], fluid({ ...LIQUIDS[fill], split: a })), 2)] : []), pour(lathe([[0, 0.04], [w * 0.45, 0.04], [w / 2, 0.22], [w * 0.15, h * 0.72], [w * 0.15, h * 0.95], [w * 0.2, h]], clear()), 3)]; };

export const stands = {
  // empty: nothing in the clamps any more
  retort([w, h, d], { empty } = {}) {
    const x = -w * 0.34; return [...foot(w, d, x, h), at(clamp(1.5, 0.42), x, h * 0.78, 0, 0.75), at(empty ? clamp(1.1, 0.75) : loop(0.9, 0.85), x, h * 0.42, 0, empty ? 1.9 : 0.9),
      ...(empty ? [] : [loaded(flask(2.1, 2.7), x + Math.sin(0.9) * 1.75, h * 0.42 + 0.1, Math.cos(0.9) * 1.75)]), tube([[x + 0.1, h * 0.78, 0.3], [x + 0.2, h * 0.7, 0.42], [x + 0.18, h * 0.55, 0.36]], 0.06, WET, 14)];
  },
  // Two burettes in one double clamp, dripping into a flask
  buretteStand([w, h, d], { fill = "bruise", one } = {}) {
    const y = h * 0.62, z = d * 0.12, holds = one ? [1] : [-1, 1];
    return [...foot(w, d, 0, h, -d * 0.24), place(new THREE.Group().add(...boss()), 0, y, -d * 0.24), lie(place(cyl(0.11, 0.11, 2.5, DULL), 0, y, -d * 0.24 + 0.4)), ...holds.flatMap((s) => [tube([[s * 0.85, y, 0], [s * 0.6, y, z + 0.2], [s * 0.8, y, z + 0.5]], 0.07, RUST, 12), tube([[s * 1.05, y, 0], [s * 1.4, y, z + 0.2], [s * 1.2, y, z + 0.5]], 0.07, RUST, 12), loaded(burette(h * 0.56, s > 0 ? fill : "blood"), s, h * 0.36, z + 0.1)]), ...(one ? [turn(place(donut(0.3, 0.06, RUST), -1, y, z + 0.1), PI / 2)] : []), loaded(flask(1.5, 1.9, fill), 1 * 0.86, 0.46, z + 0.1)];
  },
  // Three legs, a ring, wire gauze with a burnt patch, and a spirit lamp under it
  tripod([w, h], { dish = true } = {}) {
    const r = w / 2, out = [turn(place(donut(r * 0.72, 0.13, IRON), 0, h - 0.14, 0), PI / 2), turn(place(donut(r * 0.52, 0.06, RUST), 0, h - 0.14, 0), PI / 2)], g = r * 1.5, n = 13;
    for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + 0.4, x = Math.sin(a), z = Math.cos(a); out.push(tube([[x * r * 0.72, h - 0.14, z * r * 0.72], [x * r * 0.8, h * 0.5, z * r * 0.8], [x * r * 0.94, 0.08, z * r * 0.94]], 0.13, i ? RUST : IRON, 12), place(ball(0.2, IRON, 12), x * r * 0.94, 0.12, z * r * 0.94)); }
    for (let i = 0; i < n; i++) { const k = (i / (n - 1) - 0.5) * g, b = 0.05 * Math.sin(i * 1.9); out.push(place(box(g, 0.03, 0.03, DULL, 0.01), 0, h + 0.03 + b, k), place(box(0.03, 0.03, g, DULL, 0.01), k, h + 0.05 + b, 0)); }
    out.push(place(cyl(r * 0.46, r * 0.46, 0.05, SOOT), 0, h + 0.06, 0));
    if (dish) { const p = dice(8), meat = mat("#2a0f0a", 0.4, { kind: "flesh", clearcoat: 0.6, clearcoatRoughness: 0.3 }), bowl = lathe([[0, 0.08], [0.5, 0.1], [0.95, 0.42], [1.12, 0.8], [1.05, 0.8], [0.88, 0.46], [0.46, 0.2], [0, 0.18]], mat("#b9b2a0", 0.35, { kind: "ceramic", side: THREE.DoubleSide })); out.push(place(bowl, 0, h + 0.04, 0), place(cyl(0.86, 0.6, 0.18, WET), 0, h + 0.5, 0)); for (let i = 0; i < 11; i++) { const a = p() * 7, k = p() * 0.55; out.push(place(ball(0.16 + p() * 0.18, meat, 12), Math.cos(a) * k, h + 0.62 + p() * 0.1, Math.sin(a) * k)); } } // it was boiled dry
    return [...out, pour(lathe([[0, 0.05], [0.72, 0.05], [0.8, 0.3], [0.62, 0.8], [0.3, 0.98], [0.3, 1.1]], clear()), 3), place(cyl(0.68, 0.7, 0.36, mat("#4a2a5a", 0.15, { kind: "ceramic", clearcoat: 1 })), 0, 0.27, 0), place(cyl(0.34, 0.34, 0.24, BRASS), 0, 1.16, 0), place(cyl(0.12, 0.14, 0.34, SOOT), 0, 1.42, 0)];
  },
  // A tin rack: two plates with holes, four rods. Most of the tubes are gone
  tubeHolder([w, h, d]) {
    const n = 5, x = (i) => -w / 2 + 0.5 + i * (w - 1) / (n - 1), out = [place(box(w, 0.12, d, IRON, 0.05), 0, 0.12, 0)];
    for (const y of [h * 0.55, h]) { out.push(...[-1, 1].map((s) => place(box(w, 0.1, d * 0.26, RUST, 0.04), 0, y, s * d * 0.37)), ...Array.from({ length: n + 1 }, (_, i) => place(box(0.16, 0.1, d * 0.6, RUST, 0.04), -w / 2 + 0.08 + i * (w - 0.16) / n, y, 0)), ...Array.from({ length: n }, (_, i) => turn(place(donut(0.3, 0.045, DULL), x(i), y + 0.05, 0), PI / 2))); }
    for (const s of [-1, 1]) for (const k of [-1, 1]) out.push(place(cyl(0.09, 0.09, h + 0.12, DULL), s * (w / 2 - 0.14), h / 2 + 0.1, k * d * 0.37), place(ball(0.14, BRASS, 12), s * (w / 2 - 0.14), h + 0.16, k * d * 0.37));
    const tubes = [[1, "blood"], [4, null]]; for (const [i, f] of tubes) { const g = clear(); out.push(loaded([...(f ? [pour(place(new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.8, 6, 16), fluid({ ...LIQUIDS[f], thick: 1, split: 1.6 })), 0, 0.66, 0), 2)] : []), pour(lathe([[0, 0], [0.14, 0.05], [0.24, 0.26], [0.24, h + 0.7], [0.3, h + 0.76]], g), 3)], x(i), 0.2, 0, [0, 0, i === 4 ? 0.05 : -0.03])); }
    return [...out, tube([[x(1) + 0.2, h + 0.1, 0.3], [x(1) + 0.3, h * 0.7, d / 2 + 0.06], [x(1) + 0.25, 0.2, d / 2 + 0.05], [x(1) + 0.4, 0.05, d / 2 + 0.6]], 0.06, WET, 20)];
  },
  // Parts somebody took off and dropped: walk over them
  looseIron(_, { what = 0 } = {}) {
    const flat = (list, x, z, a) => { const g = at(list, x, 0.24, z, a); return g; };
    return what === 0 ? [flat(clamp(1.3, 0.5), 0, 0, 0.4)] : what === 1 ? [turn(place(donut(1, 0.11, RUST), 0, 0.12, 0), PI / 2), place(turn(cyl(0.11, 0.11, 1.6, DULL), 0, 0, PI / 2), -1.8, 0.12, 0), at(boss(), 1.9, 0.3, 0.9, 0.7)] : [turn(place(cyl(0.16, 0.16, 7.2, DULL), 0, 0.17, 0), 0, 0, PI / 2), turn(place(cyl(0.163, 0.163, 1.6, RUST), 2.2, 0.17, 0), 0, 0, PI / 2), at(boss(), -1.2, 0.3, 0.02, 0)];
  },
};
