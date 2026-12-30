import * as THREE from "three";
import { mat, paint, dice, box, cyl, lathe, tube, place, turn, write, MONO } from "../world/kit.js";

// The things you win, about 2 units tall. Each returns { root, tick(t, dt) }. The name is the same as in config.rewards. No model yet? Then it is a glowing marble
const { clamp } = THREE.MathUtils, lub = (t) => { const b = t % 1.05; return Math.exp(-(((b - 0.12) / 0.07) ** 2)) + 0.6 * Math.exp(-(((b - 0.36) / 0.08) ** 2)); };

// A burnt heart that is still going. Cracks with fire in them
function ember() {
  const root = new THREE.Group(), g = new THREE.SphereGeometry(1, 96, 72), p = g.attributes.position, v = new THREE.Vector3(), r = dice(4);
  const lump = (x, y, z) => Math.sin(x * 5.1 + y * 3.3) * Math.sin(z * 4.7 - y * 2.9) * 0.035 + Math.sin(x * 11 + z * 9) * Math.sin(y * 12) * 0.014;
  for (let i = 0; i < p.count; i++) { // wide at the top, pointed at the bottom, leaning to one side, with a groove between the two halves
    v.fromBufferAttribute(p, i); const y = v.y, wide = 0.86 * (1 - 0.46 * clamp(-y, 0, 1) ** 1.6) * (1 - 0.1 * clamp(y, 0, 1)), a = Math.atan2(v.z, v.x), groove = 0.1 * Math.exp(-((Math.sin(a - 1.1 - y * 0.55) / 0.16) ** 2)) * (1 - Math.abs(y)), k = 1 + lump(v.x, v.y, v.z) - groove;
    p.setXYZ(i, v.x * wide * k + 0.24 * clamp(-y, 0, 1) ** 1.4, y * 1.08 * k, v.z * wide * 0.84 * k);
  }
  g.computeVertexNormals();
  const cracks = paint(1024, 512, (c, w, h) => { c.fillStyle = "#050201"; c.fillRect(0, 0, w, h);
    const branch = (x, y, a, n, wide) => { for (let i = 0; i < n; i++) { const X = x + Math.cos(a) * 15, Y = y + Math.sin(a) * 15; for (const [k, col] of [[4.6, "rgba(120,20,2,.35)"], [2, "rgba(255,90,14,.75)"], [0.8, "#ffd890"]]) { c.strokeStyle = col; c.lineWidth = wide * k; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); } x = X; y = Y; a += (r() - 0.5) * 1.3; wide *= 0.955; if (wide > 1 && r() < 0.2) branch(x, y, a + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.6), Math.round(n * 0.5), wide * 0.7); } };
    for (let i = 0; i < 15; i++) branch(r() * w, h * (0.2 + r() * 0.65), r() * 6.3, 16, 2.6 + r() * 2.4); });
  const coal = mat("#7a3423", 0.46, { emissive: "#ffc08a", emissiveMap: cracks, emissiveIntensity: 2 }), pipe = mat("#8a3a28", 0.42), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.75, 0.14) });
  const beat = new THREE.Group().add(new THREE.Mesh(g, coal)); root.add(beat);
  for (const [pts, w] of [[[[0.05, 0.7, 0], [0.02, 1.2, 0.02], [-0.22, 1.5, 0.02], [-0.55, 1.38, -0.05], [-0.62, 1.02, -0.14]], 0.2], [[[0.28, 0.7, 0.2], [0.34, 1.12, 0.22], [0.62, 1.32, 0.12]], 0.17], [[[-0.42, 0.62, -0.1], [-0.4, 1.16, -0.22]], 0.15]]) {
    beat.add(tube(pts, w, pipe, 30)); const [a, b] = [pts.at(-2), pts.at(-1)].map((q) => new THREE.Vector3(...q)), rim = new THREE.Mesh(new THREE.TorusGeometry(w * 0.94, w * 0.2, 10, 26), pipe), hole = new THREE.Mesh(new THREE.CircleGeometry(w * 0.9, 24), glow);
    for (const m of [rim, hole]) { m.position.copy(b); m.lookAt(b.clone().add(b).sub(a)); beat.add(m); } hole.position.addScaledVector(b.clone().sub(a).normalize(), 0.012);
  }
  beat.position.y = -0.5; root.scale.setScalar(0.58);
  return { root, tick(t) { const b = lub(t); beat.scale.set(1 + b * 0.055, 1 + b * 0.035, 1 + b * 0.055); coal.emissiveIntensity = 0.9 + b * 1.4; glow.color.setRGB(2.4, 0.75, 0.14).multiplyScalar(0.7 + b * 0.6); } };
}

// Glass and steel. The needle points down. set(1) = full, set(0) = pressed all the way in
export function syringe() {
  const root = new THREE.Group(), steel = mat("#aeb2b4", 0.28, { metalness: 0.9 }), rubber = mat("#15130f", 0.7), L = 1.5;
  const glass = new THREE.MeshPhysicalMaterial({ color: "#dbe8ea", roughness: 0.08, transparent: true, opacity: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
  const ink = paint(512, 512, (c, w, h) => { c.clearRect(0, 0, w, h); for (const x of [0, 256]) { // the same on both sides, so you can always read it
    c.strokeStyle = "#f2e9d2"; for (let i = 0; i <= 20; i++) { c.lineWidth = 5; c.beginPath(); c.moveTo(x + 200, 40 + i * 21.6); c.lineTo(x + (i % 5 ? 226 : 244), 40 + i * 21.6); c.stroke(); }
    c.save(); c.translate(x + 100, 256); c.rotate(x ? Math.PI / 2 : -Math.PI / 2); c.fillStyle = "#e9e0c8"; c.fillRect(-206, -40, 412, 80); c.fillStyle = "#c4200c"; c.fillRect(-206, -40, 412, 12); write(c, "ADRENALINE", 0, 8, 56, "#7a1208", MONO, "center", 700); c.restore(); } });
  const drug = new THREE.MeshStandardMaterial({ color: "#c01030", roughness: 0.15, emissive: "#ff1c44", emissiveIntensity: 0.4 }), fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 1, 32).translate(0, 0.5, 0), drug), push = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, L, 40, 1, true), glass), marks = new THREE.Mesh(new THREE.CylinderGeometry(0.304, 0.304, L, 40, 1, true), new THREE.MeshStandardMaterial({ map: ink, transparent: true, roughness: 0.6, depthWrite: false })); marks.rotation.y = 2.1;
  fluid.position.y = -L / 2 + 0.03; body.renderOrder = 5; marks.renderOrder = 4;
  push.add(cyl(0.25, 0.25, 0.13, rubber), place(cyl(0.07, 0.07, 1.4, steel, 16), 0, 0.72, 0), place(cyl(0.3, 0.3, 0.07, steel), 0, 1.44, 0));
  root.add(body, marks, fluid, push, place(lathe([[0.31, -0.05], [0.33, 0], [0.31, 0.05], [0.27, 0.05]], steel), 0, -L / 2, 0), place(box(1.05, 0.07, 0.42, steel, 0.03), 0, L / 2, 0), place(lathe([[0.3, 0], [0.24, -0.08], [0.1, -0.14], [0.085, -0.36], [0.05, -0.4], [0, -0.4]], steel), 0, -L / 2, 0), place(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.006, 0.95, 12), steel), 0, -L / 2 - 0.86, 0));
  const stain = new THREE.Color("#d8586a"), drop = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), drug); root.add(drop);
  const api = { root, tip: new THREE.Vector3(0, -L / 2 - 1.33, 0), set(k) { fluid.visible = k > 0.02; fluid.scale.y = Math.max(0.01, k * 1.16); push.position.y = -L / 2 + 0.1 + k * 1.16; glass.opacity = 0.3 + 0.25 * (1 - k); glass.color.set("#dbe8ea").lerp(stain, 0.6 * (1 - k)); }, tick(t) { const k = (t * 0.55) % 1; drop.visible = k < 0.8; drop.scale.set(k, k * (1 + k * 0.5), k); drop.position.set(0, -L / 2 - 1.35 - 0.03 * k, 0); drug.emissiveIntensity = 0.3 + lub(t) * 0.45; } };
  drop.visible = false; api.set(1); return api;
}

function marble() { const m = mat("#40281a", 0.3, { emissive: "#ff9a3a", emissiveIntensity: 1.2 }), root = new THREE.Group().add(new THREE.Mesh(new THREE.SphereGeometry(0.8, 48, 32), m)); return { root, tick(t) { m.emissiveIntensity = 0.8 + lub(t); } }; }
const ITEMS = { ember, syringe: () => { const s = syringe(), root = new THREE.Group(); s.root.rotation.z = 1.02; s.root.position.set(-0.05, -0.05, 0); s.root.scale.setScalar(0.84); root.add(s.root); return { root, tick: s.tick }; } };
export const rewardItem = (id) => { const o = (ITEMS[id] ?? marble)(); o.root.traverse((m) => { if (m.isMesh) m.castShadow = !m.material.transparent && !m.material.isMeshBasicMaterial; }); return o; };
