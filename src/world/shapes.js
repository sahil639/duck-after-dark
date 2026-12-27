import { RAPIER } from "../core/physics.js";
import { skin } from "./mouse.js";

const C = RAPIER.ColliderDesc;
const box = (w, h, d, x = 0, y = h / 2, z = 0) => C.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z);
const can = (r, h, x = 0, y = h / 2, z = 0) => C.cylinder(h / 2, r).setTranslation(x, y, z);

// Simple physics shapes, one set per kind of prop. Kinds not listed here can be walked through.
export const shapes = {
  book: ([w, h, d]) => [box(w, h, d)],
  openBook: ([w, h, d]) => [box(w, h * 0.85, d)],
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
  keyboard: ([w, h, d]) => [box(w, h + 0.14, d)],
  monitor: ([w, h, d]) => [box(8, 0.5, 5), box(1.6, 3, 0.8, 0, 1.5, -0.8), box(w, h, d, 0, h / 2 + 3)],
  mouse(size) { // the real shell, with fewer points
    const pts = [];
    for (let i = 0; i <= 10; i++) for (let j = 0; j <= 8; j++) { const p = skin(size, j / 8, i / 10); pts.push(p.x, p.y, p.z); if (!(j % 8)) pts.push(p.x, 0, p.z); }
    return [C.convexHull(new Float32Array(pts))];
  },
  mug: ([w, h]) => [can(w / 2, h - 0.2)],
  stapler: ([w, h, d]) => [box(w, h * 0.95, d)],
  tape: ([w, h]) => [can(w / 2, h)],
  lamp: ([w, h]) => [can(w / 2, h), can(0.3, 8, 0, 5, -1.4), can(2.2, 2.6, -5.7, 11.6, 0)],
  sketchbook: ([w, h, d]) => [box(w, h, d)],
  cookie: ([w, h]) => [can(w / 2, h)],
  tumbler: ([w, l]) => [C.cylinder(l / 2, w / 2).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }).setTranslation(0, w / 2, 0)],
  // Six flat sides, like a real one, so it does not roll away by itself
  pencil([w, l]) {
    const pts = [];
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const a = (i + 0.5) / 6 * Math.PI * 2; pts.push(Math.sin(a) * w / 2, (Math.cos(a) + Math.cos(Math.PI / 6)) * w / 2, s * l / 2); }
    return [C.convexHull(new Float32Array(pts))];
  },
};
shapes.stylus = shapes.pencil;
