import * as THREE from "three";
import { mat, MONO } from "./kit.js";

// Small things on the lab bench that move by themselves: blood that drips under the microscope, and the scale. Numbers in config.bench
const between = ([a, b]) => a + Math.random() * (b - a);
export function createBenchLife(c, props, scene) {
  const all = new THREE.Group(); scene.add(all);
  const find = (n) => { for (const p of props) { const o = p.group.getObjectByName(n); if (o) return { o, p }; } }, steps = [];

  // One drop at a time: it swells at the edge, stretches, lets go, falls and splashes
  const from = find("dripFrom"), to = find("dripTo");
  if (from && to) {
    const a = from.o.getWorldPosition(new THREE.Vector3()), b = to.o.getWorldPosition(new THREE.Vector3()), wet = mat("#7a0504", 0.05, { clearcoat: 1, clearcoatRoughness: 0.02 }), root = new THREE.Group(); all.add(root);
    const drop = new THREE.Mesh(new THREE.LatheGeometry(Array.from({ length: 15 }, (_, i) => { const k = i / 14; return new THREE.Vector2(Math.sin(Math.PI * Math.sqrt(k)) * (1 - k * 0.35) * 0.62 + 0.001, k * 2.1); }), 18), wet); // round at the bottom, thin at the top
    const pool = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 10, 0, 7, 0, Math.PI / 2), wet), ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 8, 32).rotateX(Math.PI / 2), wet), bits = Array.from({ length: 9 }, () => ({ m: new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), wet), v: new THREE.Vector3(), on: false }));
    pool.position.copy(b); ring.position.copy(b).y += 0.03; root.add(drop, pool, ring, ...bits.map((x) => x.m)); for (const x of bits) x.m.visible = false; ring.visible = false;
    let state = "wait", age = 0, need = 1, v = 0, big = 0.13, hit = 9;
    steps.push((dt) => {
      age += dt; hit += dt; drop.visible = state !== "wait";
      if (state === "wait" && age > need) { state = "grow"; age = 0; need = between(c.drip.grow); big = 0.115 + Math.random() * 0.05; }
      else if (state === "grow") { const k = Math.min(1, age / need), s = big * (0.25 + 0.75 * k ** 0.6), long = 0.55 + 0.75 * k ** 5 + 0.04 * Math.sin(age * 9) * k; drop.scale.set(s, s * long, s); drop.position.copy(a).y -= 2.1 * s * long - 0.04; if (k >= 1) { state = "fall"; v = 0; } } // it hangs from its thin end
      else if (state === "fall") { v += 60 * dt; drop.position.y -= v * dt; const s = big; drop.scale.set(s, s * 0.9, s); if (drop.position.y <= b.y) { state = "wait"; age = 0; need = between(c.drip.wait); hit = 0; for (const x of bits) { const q = Math.random() * 7, k = 0.8 + Math.random() * 1.4; x.on = x.m.visible = true; x.m.position.copy(b); x.v.set(Math.cos(q) * k, 2.4 + Math.random() * 2.6, Math.sin(q) * k); x.m.scale.setScalar(0.02 + Math.random() * 0.03); } } }
      ring.visible = hit < 0.5; if (ring.visible) { const k = hit / 0.5; ring.scale.set(0.1 + k * 0.42, 1 - k, 0.1 + k * 0.42); } const q = hit < 0.7 ? Math.sin(hit * 22) * Math.exp(-hit * 6) : 0; pool.scale.set(0.5 + q * 0.04, 0.05 - q * 0.02, 0.44 + q * 0.04);
      for (const x of bits) if (x.on) { x.v.y -= 40 * dt; x.m.position.addScaledVector(x.v, dt); if (x.m.position.y < b.y - 0.02) x.on = x.m.visible = false; }
    });
  }

  // The scale: 0.00 until the duck stands on it
  const screen = find("scaleScreen");
  if (screen) {
    const cv = document.createElement("canvas"); cv.width = 384; cv.height = 58; const x = cv.getContext("2d"), map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; screen.o.material = new THREE.MeshBasicMaterial({ map });
    let shown = "", on = false, since = 9, next = 0; const p = new THREE.Vector3(), size = c.scale.pan, S = c.scale;
    const show = (s) => { if (s === shown) return; shown = s; x.fillStyle = "#07100a"; x.fillRect(0, 0, 384, 58); x.font = `700 46px ${MONO}, monospace`; x.textAlign = "right"; x.textBaseline = "middle"; x.fillStyle = "rgba(90,208,122,.1)"; x.fillText("888.88", 318, 32); x.shadowColor = "#5ad07a"; x.shadowBlur = 10; x.fillStyle = "#6fe08c"; x.fillText(s, 318, 32); x.fillText(S.unit, 366, 32); x.shadowBlur = 0; map.needsUpdate = true; };
    show("0.00");
    const api = { get shown() { return shown; } }; steps.scale = api;
    steps.push((dt, duck) => {
      screen.p.group.worldToLocal(p.copy(duck)); const now = Math.abs(p.x) < size[0] / 2 + 0.3 && Math.abs(p.z) < size[2] / 2 + 0.3 && p.y > size[1] - 0.25 && p.y < size[1] + 0.12;
      if (now !== on) { on = now; since = 0; next = 0; } since += dt; if (since > S.settle + 0.2 && !next) return; if ((next -= dt) > 0) return; next = 0.05 + Math.random() * 0.05;
      const k = Math.min(1, since / S.settle), away = (1 - k) ** 2, value = on ? S.duck * (1 - Math.exp(-since * 7)) + (Math.random() - 0.5) * S.duck * 0.3 * away : S.duck * Math.exp(-since * 9) * (0.8 + Math.random() * 0.4); if (k >= 1) next = 0;
      show(k >= 1 || (!on && since > 0.5) ? (on ? S.duck : 0).toFixed(2) : Math.max(0, value).toFixed(2));
    });
  }
  return { root: all, scale: steps.scale, step(dt, duck) { for (const s of steps) s(Math.min(dt, 0.05), duck); } };
}
