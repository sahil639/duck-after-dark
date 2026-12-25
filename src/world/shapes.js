import { RAPIER } from "../core/physics.js";

const C = RAPIER.ColliderDesc;
const box = (w, h, d, x = 0, y = h / 2, z = 0) => C.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z);
const can = (r, h, x = 0, y = h / 2, z = 0) => C.cylinder(h / 2, r).setTranslation(x, y, z);

// Simple physics shapes, one set per kind of prop. Kinds not listed here can be walked through.
export const shapes = {
  book: ([w, h, d]) => [box(w, h, d)],
  phone: ([w, h, d]) => [box(w, h, d)],
  notepad: ([w, h, d]) => [box(w, h, d)],
  eraser: ([w, h, d]) => [box(w, h, d)],
  scrap: ([w]) => [C.ball(w / 2).setTranslation(0, w / 2, 0)],
  plant: ([w, h]) => [can(w / 2, h)],
  headphones([w, h]) {
    const r = w / 2 - 1.1, out = [can(1.1, h * 0.8, r, h * 0.4, 0.5), can(1.1, h * 0.8, -r, h * 0.4, 0.5)];
    for (let i = 1; i < 6; i++) out.push(can(0.45, h * 0.6, Math.cos(i * Math.PI / 6) * r, h * 0.4, -Math.sin(i * Math.PI / 6) * r));
    return out;
  },
  keyboard: ([w, h, d]) => [box(w, h + 0.45, d)],
  monitor: ([w, h, d]) => [box(8, 0.5, 5), box(1.6, 3, 0.8, 0, 1.5, -0.8), box(w, h, d, 0, h / 2 + 3)],
  mouse([w, h, d]) {
    const pts = [];
    for (let ring = 0; ring < 5; ring++) for (let i = 0; i < 16; i++) {
      const up = (ring / 5) * Math.PI / 2, a = (i / 16) * Math.PI * 2;
      pts.push(Math.cos(a) * Math.cos(up) * w / 2, Math.sin(up) * h, Math.sin(a) * Math.cos(up) * d / 2);
    }
    return [C.convexHull(new Float32Array([...pts, 0, h, 0]))];
  },
  mug: ([w, h]) => [can(w / 2, h - 0.2)],
  stapler: ([w, h, d]) => [box(w, h * 0.95, d)],
  tape: ([w, h]) => [can(w / 2, h)],
  lamp: ([w, h]) => [can(w / 2, h), can(0.3, 8, 0, 5, -1.4), can(2.2, 2.6, -5.7, 11.6, 0)],
  pencil: ([w, l]) => [C.cylinder(l / 2, w / 2).setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }).setTranslation(0, w / 2, 0)],
};
