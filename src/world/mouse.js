import * as THREE from "three";
import { mat, led, edged, place, turn, box, paint } from "./kit.js";

// A modern shaped mouse, 12 cm long at the duck's scale. The shell is one smooth surface:
// a goes from the thumb side (0) over the top (0.5) to the little finger side (1), t goes from the front (0) to the palm (1).
const { clamp, lerp } = THREE.MathUtils, FLOAT = 0.1; // it stands on thin feet, so the red light can get out
const HUMP = [[0, 0.3], [0.1, 0.42], [0.28, 0.66], [0.45, 0.88], [0.6, 0.99], [0.7, 0.98], [0.82, 0.85], [0.92, 0.6], [1, 0.3]];
const curve = new THREE.SplineCurve(HUMP.map((p) => new THREE.Vector2(...p)));
const hump = Array.from({ length: 65 }, (_, i) => { let lo = 0, hi = 1; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (curve.getPoint(m).x < i / 64) lo = m; else hi = m; } return curve.getPoint(lo).y; });
const highAt = (t) => { const i = clamp(t, 0, 1) * 64, k = Math.min(63, Math.floor(i)); return lerp(hump[k], hump[k + 1], i - k); };

export function skin([w, h, d], a, t, out = new THREE.Vector3()) {
  const round = Math.min(1, t < 0.16 ? Math.pow(Math.max(0, 1 - (1 - t / 0.16) ** 2.6), 1 / 2.6) : t > 0.6 ? Math.sqrt(Math.max(0, 1 - ((t - 0.6) / 0.4) ** 2.3)) : 1);
  const ang = Math.PI * (1 - a), c = Math.cos(ang), s = Math.sin(ang), up = Math.abs(s) ** 0.66, left = c < 0;
  const half = (w / 2) * (left ? 0.9 + 0.1 * Math.cos((t - 0.78) * 6.2) : 0.9 + 0.08 * Math.cos((t - 0.7) * 5));
  let x = Math.sign(c) * Math.abs(c) ** 0.72 * half * round, y = up * highAt(t) * h * round ** 0.55;
  if (left) x += 0.09 * w * Math.exp(-(((up - 0.42) / 0.26) ** 2)) * Math.exp(-(((t - 0.5) / 0.24) ** 2)); // a hollow for the thumb
  x += -0.05 * w * (y / h);                 // leans over to the thumb
  y -= (x / w) * 0.17 * y;                  // and is higher on that side
  return out.set(x, FLOAT + y, (t - 0.5) * d);
}
const way = (size, a, t) => { const p = skin(size, a, t), u = skin(size, Math.min(1, a + 0.004), t).sub(skin(size, Math.max(0, a - 0.004), t)), v = skin(size, a, Math.min(0.995, t + 0.004)).sub(skin(size, a, Math.max(0.005, t - 0.004))); return [p, v.cross(u).normalize()]; };

function grid(nx, ny, at) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const p = at(i / nx, j / ny); pos.push(p.x, p.y, p.z); uv.push(i / nx, 1 - j / ny); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Seams, the wheel slot and the rubber sides, as lines on the unrolled shell
const W = 1024, H = 1024, X = (a) => a * W, Y = (t) => t * H;
function seams(c) {
  const line = (...pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.quadraticCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3])) : c.moveTo(X(p[0]), Y(p[1])))); c.stroke(); };
  line([0.5, 0], [0.5, 0.2, 0.5, 0.47]);                                    // between the two buttons
  line([0.27, 0], [0.265, 0.2, 0.27, 0.39], [0.38, 0.47, 0.5, 0.47], [0.62, 0.47, 0.73, 0.39], [0.735, 0.2, 0.73, 0]); // round the buttons
  line([0.27, 0.39], [0.27, 0.72, 0, 0.86]); line([0.73, 0.39], [0.73, 0.72, 1, 0.86]); // rubber sides
}
const plain = (t) => { t.colorSpace = THREE.NoColorSpace; return t; };
function look() {
  const sides = (c, fill) => { c.fillStyle = fill; for (const k of [0, 1]) { const m = (a) => X(k ? 1 - a : a); c.beginPath(); c.moveTo(m(0), 0); c.lineTo(m(0.27), 0); c.quadraticCurveTo(m(0.265), Y(0.2), m(0.27), Y(0.39)); c.quadraticCurveTo(m(0.27), Y(0.72), m(0), Y(0.86)); c.fill(); } };
  const slot = (c, fill, grow) => { c.fillStyle = fill; c.beginPath(); c.roundRect(X(0.5) - 38 - grow, Y(0.13) - grow, 76 + grow * 2, Y(0.21) + grow * 2, 38 + grow); c.fill(); };
  const map = paint(W, H, (c) => {
    c.fillStyle = "#6d6b6a"; c.fillRect(0, 0, W, H);
    sides(c, "#2a2a2c");
    c.strokeStyle = "#0b0b0c"; c.lineWidth = 7; seams(c);
    slot(c, "#3a3a3b", 7); slot(c, "#050506", 0);
  });
  const relief = plain(paint(W, H, (c) => {
    c.fillStyle = "#c0c0c0"; c.fillRect(0, 0, W, H);
    c.save(); c.filter = "blur(2px)"; sides(c, "#a8a8a8");
    c.strokeStyle = "#202020"; c.lineWidth = 9; seams(c); slot(c, "#101010", 2); c.restore();
    c.fillStyle = "#d0d0d0"; // ribs on the thumb side
    for (let i = 0; i < 26; i++) for (const k of [0.055, 0.925]) c.fillRect(X(k), Y(0.24 + i * 0.021), X(0.05), 7);
  }));
  const shine = plain(paint(W, H, (c) => { // green = roughness. Dark spots are where a hand polished it
    c.fillStyle = "rgb(0,178,0)"; c.fillRect(0, 0, W, H);
    sides(c, "rgb(0,225,0)");
    const rub = (a, t, rx, ry, v) => { c.save(); c.translate(X(a), Y(t)); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(0,${v},0,.95)`); g.addColorStop(0.55, `rgba(0,${v},0,.6)`); g.addColorStop(1, `rgba(0,${v},0,0)`); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
    rub(0.5, 0.72, 230, 210, 66); rub(0.39, 0.17, 85, 170, 60); rub(0.61, 0.17, 85, 170, 72); rub(0.14, 0.46, 90, 150, 110);
  }));
  const m = mat("#ffffff", 1, { kind: "mouse", map, bumpMap: relief, bumpScale: 2.2, roughnessMap: shine, side: THREE.DoubleSide });
  return m;
}

export function mouse(size) {
  const [w, h, d] = size, dark = mat("#19191b", 0.5, { kind: "plastic" }), tyre = mat("#1d1c1e", 0.8, { kind: "rubber" }), feet = mat("#8a8780", 0.5, { kind: "plastic" });
  const shell = new THREE.Mesh(edged(grid(84, 84, (a, t) => skin(size, a, 0.0005 + t * 0.999)), () => 0), look());
  // Two thumb buttons that follow the shell and sink into it at the edges
  const button = (t0, t1) => new THREE.Mesh(edged(grid(16, 26, (u, v) => {
    const x = u * 2 - 1, y = v * 2 - 1, lift = Math.max(0, 1 - Math.abs(x) ** 5 - Math.abs(y) ** 9) ** 0.4;
    const [p, n] = way(size, lerp(0.15, 0.225, u), lerp(t0, t1, v));
    return p.addScaledVector(n, lift * 0.05 - 0.018);
  }), () => 0), dark);
  // Wheel: rubber with grooves
  const ribs = 34, prof = [[0, -0.085], [0.2, -0.085], [0.245, -0.07], [0.262, -0.035], [0.265, 0], [0.262, 0.035], [0.245, 0.07], [0.2, 0.085], [0, 0.085]];
  const wheelG = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(...p)), ribs * 4), wp = wheelG.attributes.position;
  for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), z = wp.getZ(i), r = Math.hypot(x, z); if (r > 0.22) { const k = 1 - 0.055 * Math.max(0, Math.cos(Math.atan2(z, x) * ribs)) ** 0.6; wp.setX(i, x * k); wp.setZ(i, z * k); } }
  wheelG.computeVertexNormals();
  const slotAt = skin(size, 0.5, 0.235), wheel = turn(place(new THREE.Mesh(edged(wheelG), tyre), slotAt.x, slotAt.y - 0.13, slotAt.z), 0, 0, Math.PI / 2);
  // Underneath: a dark plate, two glide feet, and the eye
  const rim = []; for (let i = 0; i <= 60; i++) rim.push(skin(size, 0, i / 60)); for (let i = 60; i >= 0; i--) rim.push(skin(size, 1, i / 60));
  const floor = new THREE.ShapeGeometry(new THREE.Shape(rim.map((p) => new THREE.Vector2(p.x, -p.z)))).rotateX(Math.PI / 2).scale(1, 1, -1);
  const plate = place(new THREE.Mesh(floor, mat("#19191b", 0.5, { kind: "plastic", side: THREE.DoubleSide })), 0, FLOAT, 0);
  const pads = [-0.34, 0.36].map((z) => place(box(w * 0.42, FLOAT, 0.16, feet, 0.03), 0, FLOAT / 2, z * d));
  // The red light on the desk around it. Drawn, not a real lamp, so it costs nothing.
  const spill = paint(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, 1], [0.42, 0.85], [0.56, 0.4], [0.74, 0.11], [1, 0]].forEach(([k, a]) => g.addColorStop(k, `rgba(255,255,255,${a})`)); c.fillStyle = "#000"; c.fillRect(0, 0, 256, 256); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
  const red = new THREE.MeshBasicMaterial({ color: "#ff1605", map: spill, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const glow = turn(place(new THREE.Mesh(new THREE.PlaneGeometry(w * 2.1, d * 1.62), red), 0, 0.055, 0), -Math.PI / 2);
  const eye = place(new THREE.Mesh(new THREE.CircleGeometry(0.16, 20).rotateX(Math.PI / 2), led("#ff2208", 3)), 0, FLOAT - 0.004, -0.1);
  glow.onBeforeRender = () => { const t = performance.now() / 1000; red.opacity = 0.46 * (0.8 + 0.2 * Math.sin(t * 1.3)) * (Math.sin(t * 0.61) > 0.985 && Math.sin(t * 47) > 0 ? 0.35 : 1); }; // slow, like breathing. Now and then it blinks
  for (const o of [glow, eye]) o.userData.keep = true;
  return [shell, button(0.29, 0.445), button(0.46, 0.615), wheel, plate, ...pads, glow, eye];
}

// The little USB plug it talks to
export const receiver = () => {
  const metal = mat("#b9b4aa", 0.32, { kind: "metal", metalness: 0.85 }), dark = mat("#17171a", 0.45, { kind: "plastic" });
  return [place(box(0.28, 0.11, 0.3, metal, 0.015), 0, 0.06, -0.14), place(box(0.33, 0.16, 0.17, dark, 0.05), 0, 0.08, 0.08), place(box(0.05, 0.02, 0.07, led("#ff3b20", 0.7), 0.01), 0.07, 0.16, 0.08)];
};
