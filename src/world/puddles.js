import * as THREE from "three";
import { dice, mat } from "./kit.js";

// Liquid nobody wiped up. Each puddle is a low drop with a round edge, so it catches the duck's light and mirrors the bench (render/surface.js, "wet").
// In the level file: { at: [x, z], r, color, seed, bubbles, run: [dx, dz] = which way it ran }
const COLORS = { blood: ["#5a0302", 0.96], acid: ["#5f7a12", 0.78], bruise: ["#33103c", 0.9], amber: ["#8a4a0a", 0.82], water: ["#10181a", 0.55], oil: ["#070504", 0.97], paint: ["#7a100a", 0.97] }, INK = ["#0a0c14", 0.95];
export function createPuddles(list, scene) {
  const pos = [], col = [], index = [], owner = [], c = new THREE.Color(), N = 72, RINGS = [[0, 0.045], [0.6, 0.045], [0.84, 0.042], [0.93, 0.034], [0.98, 0.018], [1, 0.001]];
  const drop = (x, z, r, look, rnd, run = [0, 0], who) => {
    const base = pos.length / 3, w = Array.from({ length: 6 }, (_, k) => [(rnd() - 0.5) * 0.5 / (k + 1), rnd() * 7]); c.set(look[0]);
    for (const [k, y] of RINGS) for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2, wave = r > 0.5 ? w.reduce((s, [h, p], n) => s + h * Math.sin(a * (n + 1) + p), 1) : 1 + 0.12 * Math.sin(a * 2 + w[0][1]), toward = Math.max(0, Math.cos(a - Math.atan2(run[1], run[0]))) ** 6 * Math.hypot(...run);
      const d = (r * Math.max(0.35, wave) + toward) * k; pos.push(x + Math.cos(a) * d, 0.006 + y * Math.min(1, 0.4 + r * 0.5), z + Math.sin(a) * d); col.push(c.r, c.g, c.b, look[1] * (k > 0.99 ? 0.55 : 1)); owner.push(who);
    }
    for (let q = 0; q < RINGS.length - 1; q++) for (let i = 0; i < N; i++) { const a = base + q * N + i, b = base + q * N + (i + 1) % N; index.push(a, b, a + N, b, b + N, a + N); }
  };
  list.forEach((p, i) => {
    const rnd = dice((p.seed ?? i) * 13 + 5), look = COLORS[p.color];
    drop(...p.at, p.r, look, rnd, p.run, p.color);
    for (let k = 0; k < 4 + p.r * 4; k++) { const a = rnd() * 7, d = p.r * (1.25 + rnd() * 1.3); drop(p.at[0] + Math.cos(a) * d, p.at[1] + Math.sin(a) * d, 0.06 + rnd() ** 3 * 0.42, look, rnd, undefined, p.color); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); const paint = new THREE.Float32BufferAttribute(col, 4); g.setAttribute("color", paint); g.setIndex(index); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat("#ffffff", 0.05, { kind: "wet", vertexColors: true, transparent: true, depthWrite: false })); m.receiveShadow = true; m.renderOrder = 1; scene.add(m);
  return { root: m, ink(on) { owner.forEach((who, i) => { if (who !== "blood") return; c.set((on ? INK : COLORS.blood)[0]); paint.setXYZ(i, c.r, c.g, c.b); }); paint.needsUpdate = true; } }; // less gore: ink
}
