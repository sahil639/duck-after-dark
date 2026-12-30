import { RAPIER } from "../core/physics.js";
import { DRAWERS } from "./garage-sizes.js";

// The solid bodies of everything on the workbench. art/garage/map.mjs measures the paths with these. What is thinner than 0.4 has none: you walk right over it
const C = RAPIER.ColliderDesc;
const block = (w, h, d, x = 0, y = h / 2, z = 0) => C.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z);
const can = (r, h, x = 0, y = h / 2, z = 0) => C.cylinder(h / 2, r).setTranslation(x, y, z);
const solid = ([w, h, d]) => [block(w, h, d)], round = ([w, h]) => [can(w / 2, h)];
const slope = ([w, h, d]) => [C.convexHull(new Float32Array([[0, 0.7], [h * 0.8, -0.1]].flatMap(([y, out]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([x, z]) => [x * (w / 2 + out), y, z * (d / 2 + out)]))))];
export const garageShapes = {
  toolbox: ([w, h, d]) => { const { low, mid, body, step } = DRAWERS, f = -d / 2 + body; return [block(w, h, body, 0, h / 2, -d / 2 + body / 2), block(w - 0.4, mid, step, 0, mid / 2, f + step / 2), block(w - 0.4, low, step, 0, low / 2, f + step * 1.5)]; },
  paintCan: round, partsOrganizer: solid, drillCase: solid, shippingBox: solid, boltTin: round, shelfThing: solid,
  screwJars: ([w, h, d]) => [can(d * 0.46, h * 0.86, -w * 0.26), can(d * 0.46, h, w * 0.26)], screwdriverTin: ([w, h]) => [can(w / 2, h * 0.9)],
  shelf: ([w, h, d]) => [block(w, 0.5, d, 0, h - 0.25)], oilCan: ([w, h]) => [can(w / 2, h * 0.55), can(0.5, h * 0.7)],
  benchGrinder: ([w, h, d]) => [block(w * 0.94, h * 0.98, d * 0.72)], angleGrinder: ([w, h, d]) => [block(w * 0.94, h * 0.72, d * 0.7), block(w * 0.36, h, d * 0.4, -w * 0.3, h / 2, d * 0.3)],
  drill: ([w, h, d]) => [block(w * 0.5, h * 0.3, d * 0.86, w * 0.2), block(w * 0.4, h * 0.6, d * 0.5, w * 0.2, h * 0.4), block(w * 0.76, h * 0.42, d * 0.62, 0, h * 0.78)],
  jigsaw: ([w, h, d]) => [block(w * 1.5, 0.86, d * 1.1, 0, 0.43, 0.2), block(w * 0.66, h, d * 0.86)], solderStation: ([w, h, d]) => [block(w, 0.6, d), block(w * 0.44, h, d * 0.8, w * 0.2)],
  benchVise: ([w, h, d]) => [block(w * 0.66, h * 0.97, d * 0.66, 0, h * 0.485, -d * 0.02), can(w * 0.43, 0.6, 0, 0.3, -d * 0.12), block(0.9, h * 0.4, d * 0.24, 0, h * 0.42, d * 0.42)],
  clampedBlock: solid, woodSteps: ([w, h, d]) => [block(w, h * 0.38, d), block(w * 0.94, h * 0.72, d * 0.66, 0.2, h * 0.36, -d * 0.14), block(w * 0.9, h, d * 0.6, -0.1, h / 2, -d * 0.02)],
  plank: ([L, h, d], { tilt = 0 } = {}) => { const a = tilt * Math.PI / 360; return [block(L, h, d).setRotation({ x: 0, y: 0, z: Math.sin(a), w: Math.cos(a) })]; },
  magnifier: ([w, h]) => [can(w * 0.35, 0.7, -w * 0.35), can(0.45, h * 0.5, -w * 0.45)], barClamp: ([w, h, d]) => [block(w, h * 0.6, 0.6), block(0.9, h, d * 0.8, -w / 2 + 0.4), block(0.9, h, d * 0.8, w * 0.18)],
  breakerBox: solid, tapeMeasure: solid, cClamp: ([w, h]) => [block(w * 0.4, h, 0.5, -w * 0.28)], ductTape: round,
  duckRow: ([w, , d]) => [...slope([w, 0.26, d]), ...[0, 1, 2, 3].map((i) => can(0.86, 2, -w / 2 + 1.15 + i * 2.18, 1.2, -0.12))],
  openedDuck: ([w, h, d]) => [block(w, 0.36, d), can(1.5, h * 0.82, -0.55), block(2, h * 0.7, 2.4, 1.6, h * 0.35, 0.6)],
  coveredThing: ([w, h, d]) => [can(2.7, h * 0.62, -0.6, h * 0.31, 0.2), can(1.75, h, 1.7, h / 2, -0.5), can(1, h * 0.66, 3.5, h * 0.33, -0.6), ...slope([w * 0.7, 0.8, d * 0.62])],
  hammer: ([w, , d]) => [...slope([0.8, 0.6, d]), block(w * 0.9, 0.7, 0.9, -0.1, 0.35, -d / 2 + 0.6)], hacksaw: ([w, , d]) => slope([w * 0.9, 0.45, d]), chisel: ([w, , d]) => slope([w * 0.7, 0.45, d]), pliers: ([w, , d]) => slope([w * 0.7, 0.45, d]), powerStrip: ([w, h, d]) => slope([w, h, d]), knife: ([w, , d]) => slope([w * 0.7, 0.4, d]),
  socket: round, bigNut: round, bigBolt: ([w, , L]) => [block(w * 0.7, w * 0.8, L, 0, w * 0.42)], allenKeys: ([w]) => slope([w * 0.6, 0.45, 1]),
};
