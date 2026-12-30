import { RAPIER } from "../core/physics.js";

// The solid bodies of everything on the lab bench. art/lab/map.mjs measures the paths with these
const C = RAPIER.ColliderDesc;
const block = (w, h, d, x = 0, y = h / 2, z = 0) => C.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z);
const can = (r, h, x = 0, y = h / 2, z = 0) => C.cylinder(h / 2, r).setTranslation(x, y, z);
const solid = ([w, h, d]) => [block(w, h, d)], round = ([w, h]) => [can(w / 2, h)];
// Flat things with sloped sides, so you walk over them
const slope = ([w, h, d]) => [C.convexHull(new Float32Array([[0, 0.7], [h * 0.8, -0.1]].flatMap(([y, out]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([x, z]) => [x * (w / 2 + out), y, z * (d / 2 + out)]))))];
// The pile of books, from the bottom up: size = [along the spine, thick, wide], at = from the middle of the pile, turn in radians.
// Every book lies further back than the one below, so its edge is a step. 1.35 is an easy hop
export const STACK = [
  { id: "chemistry", size: [8.6, 1.35, 6.8], at: [-0.1, 1.05], turn: 0.05, slips: 2 },
  { id: "biology", size: [8.1, 1.35, 6.1], at: [0.25, -1.0], turn: -0.075 },
  { id: "magic", size: [7.5, 1.2, 4.9], at: [0.05, -2.75], turn: 0.04, slips: 3 },
];
export const LEAN = { tilt: 0.33, up: 0.62 }; // the open book against it: how steep, and how high its middle is
const tipped = (c, a) => c.setRotation({ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) });
export const labShapes = {
  headJar: round, eyeJar: round, duckJar: round, roundFlask: round, flask: round, beaker: round, jug: round, petriDish: round, mortar: round, weight: round, weightStack: round, stopper: round,
  balance: solid, gloveBox: solid, notebook: slope, fieldBook: slope, powerSwitch: slope, thermometer: () => slope([0.9, 0.24, 4.6]),
  retort: ([w, h, d]) => [block(w, 0.46, d), can(0.3, h, -w * 0.34)], buretteStand: ([w, h, d]) => [block(w, 0.46, d), can(0.3, h, 0, h / 2, -d * 0.24), can(0.75, 2.2, 0.86, 1.3, d * 0.12)], tubeHolder: solid,
  tripod: ([w, h]) => [...[0, 1, 2].map((i) => can(0.24, h, Math.sin(i * 2.0944 + 0.4) * w * 0.43, h / 2, Math.cos(i * 2.0944 + 0.4) * w * 0.43)), can(0.8, 1.6), can(w * 0.38, 0.9, 0, h + 0.4)],
  microscope: ([w, h, d]) => [block(w, h * 0.092, d), block(h * 0.21, h, h * 0.21, 0, h / 2, -h * 0.199), can(h * 0.118, h * 0.62, 0, h * 0.62, h * 0.057)], skull: ([w, h, d]) => [block(w * 0.86, h * 0.86, d * 0.62, 0, h * 0.43, -d * 0.1), block(w * 0.62, h * 0.7, d * 0.3, 0, h * 0.5, d * 0.33)],
  organTray: ([w, , d]) => [block(w, 0.7, d), can(1.98, 5.2, -w / 2 + 2.16, 2.6, -0.25), can(1.45, 5.8, w / 2 - 1.57, 2.9, 0.78)], centrifuge: ([w, h]) => [can(w / 2, h)], crate: solid, ruler: solid,
  bookStairs: () => { let y = 0; return STACK.map(({ size: [w, h, d], at: [x, z], turn }) => { const c = block(w, h, d, x, y + h / 2, z).setRotation({ x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) }); y += h; return c; }); },
  grimoire: ([w, h, d]) => [tipped(block(w, h, d, 0, LEAN.up + h * 0.45, 0), LEAN.tilt)],
  pillBottle: round, whiteBeaker: round,
  tubeRack: ([w, h, d]) => [block(w, h * 0.8, d)], ringStand: ([w, h, d]) => [block(w, 0.5, d), can(0.3, h, -w * 0.36)], burner: ([w, h]) => [can(w / 2, 0.4), can(0.55, h)],
  dissectionTray: ([w, h, d]) => [block(w, 0.42, d), ...[-1, 1].flatMap((s) => [block(w, h, 0.25, 0, h / 2, s * d / 2), block(0.25, h, d, s * w / 2, h / 2, 0)])],
  flaskDown: ([w, l]) => [block(l * 0.6, w * 0.8, w * 0.8, -l * 0.2), block(l * 0.4, 1, 1, l * 0.3)],
};

