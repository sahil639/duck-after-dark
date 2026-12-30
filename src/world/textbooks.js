import * as THREE from "three";
import { mat, place, turn, box, tube, paint, write, dice, HAND } from "./kit.js";
import { STACK, LEAN } from "./lab-shapes.js";

// The heavy books on the lab bench: one picture goes all the way around (back, spine, front). art/lab/covers.py makes the pictures from the real covers.
// Without public/textures/lab/<id>.webp a plain cover is painted here. Size, place and turn of every book are in STACK (lab-shapes.js)
const V = THREE.Vector3, PLAIN = { chemistry: ["#0a0d10", "#42b2d0", "INORGANIC CHEMISTRY"], biology: ["#201c32", "#f7d05c", "CELL BIOLOGY"], magic: ["#131213", "#d6b678", "BLACK MAGIC"] };
const shots = new Map();
export function picture(img, key = img) { // an image file as a texture, made once
  if (!shots.has(key)) { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; shots.set(key, t); }
  return shots.get(key);
}
const plain = (id, front, spine) => paint(1200, 768, (c, W, H) => { const [bg, ink, name] = PLAIN[id], r = dice(id.length), k = W / (front * 2 + spine), s = spine * k; c.fillStyle = bg; c.fillRect(0, 0, W, H); write(c, name.split(" ")[0], W - front * k / 2, H * 0.3, 72, ink); write(c, name.split(" ")[1] ?? "", W - front * k / 2, H * 0.42, 72, ink); c.save(); c.translate(front * k + s / 2, H * 0.4); c.rotate(Math.PI / 2); write(c, name, 0, 0, 40, ink); c.restore(); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(200,184,150,${r() * 0.5})`; c.fillRect(r() * W, r() < 0.5 ? r() * 9 : H - r() * 9, 2 + r() * 12, 2 + r() * 6); } });

function grid(nx, ny, at, uv, edge = () => 0) {
  const p = [], t = [], e = [], idx = [], q = new V();
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { at(i / nx, j / ny, q); p.push(q.x, q.y, q.z); t.push(...uv(i / nx, j / ny)); e.push(edge(i / nx, j / ny)); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(t, 2)); g.setAttribute("edge", new THREE.Float32BufferAttribute(e, 1)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// The edges of hundreds of pages: yellow, wavy, and one corner drank something red
const leaves = (seed) => paint(1024, 128, (c, W, H) => {
  const r = dice(seed), g = c.createLinearGradient(0, 0, W, 0); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, ["#c2a566", "#cdb47a", "#b89552", "#c9ad70"][Math.floor(r() * 4)]); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 1.4) { c.strokeStyle = `rgba(${r() < 0.7 ? "74,48,16" : "255,240,200"},${0.08 + r() * 0.3})`; c.lineWidth = 0.6 + r(); c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= W; x += 64) c.lineTo(x, y + (r() - 0.5) * 1.6); c.stroke(); }
  for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(110,64,20,${r() * 0.2})`; c.beginPath(); c.ellipse(r() * W, r() * H, 4 + r() * 50, 3 + r() * 20, 0, 0, 7); c.fill(); }
  const x = W * (0.2 + r() * 0.6); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${70 + r() * 30 | 0},8,4,.34)`; const a = (r() - 0.5) * 190; c.beginPath(); c.ellipse(x + a, H * r() * (1 - Math.abs(a) / 130), 12 + r() * 26, 6 + r() * 22, 0, 0, 7); c.fill(); }
});

// Lies on its back, front cover up. The spine looks at you (+z), the top of the cover is on the left (-x)
export function textbook({ id, size: [long, thick, deep], slips = 0 }, img) {
  const map = img ? picture(img) : plain(id, deep, thick), r = dice(id.length * 31 + 5), print = mat("#ffffff", 0.36, { map, kind: "cover", side: THREE.DoubleSide }), inside = mat("#b9a57c", 0.9, { kind: "paper", side: THREE.DoubleSide }), sides = mat("#ffffff", 0.95, { map: leaves(id.length * 7), kind: "paper" });
  const round = 0.16, spine = thick, all = deep * 2 + spine, hinge = 0.34, t = 0.075, curl = 0.05 + r() * 0.05, far = r() < 0.5 ? 1 : -1, dents = Array.from({ length: 5 }, () => [r(), 0.02 + r() * 0.03, 0.02 + r() * 0.05]);
  // One line across the book, from the free edge of the back cover, around the spine, to the free edge of the front
  const way = (s, q, inner = 0) => {
    if (s < deep) return q.set(0, inner, -deep / 2 + s - inner * 0.2);
    if (s < deep + spine) { const k = (s - deep) / spine, a = Math.sin(k * Math.PI); return q.set(0, inner + k * (thick - inner * 2), deep / 2 + a * round - inner); }
    const back = s - deep - spine, dip = Math.exp(-(((back - hinge) / 0.1) ** 2)) * 0.05; return q.set(0, thick - inner - dip, deep / 2 - back - inner * 0.2);
  };
  const shape = (inner) => (u, v, q) => {
    const s = u * all; way(s, q, inner); q.x = (v - 0.5) * long; const free = Math.max(0, (s - deep - spine) / deep), end = Math.abs(v - 0.5) * 2;
    if (free > 0) { const c = Math.max(0, free + Math.max(0, (far * (v - 0.5)) * 2) - 1.72) / 0.28; q.y += c * c * curl * 1.6 - 0.018 * free * Math.sin(v * 9); } // the corner that everybody bends
    for (const [at, w, deepness] of dents) { const k = Math.exp(-(((v - at) / w) ** 2)); if (s > deep && s < deep + spine) q.z -= k * deepness; else if (u > 0.985 || u < 0.015) q.z += k * deepness; }
    if (end > 0.97 && s > deep && s < deep + spine) q.z -= 0.05; // the ends of a spine are always crushed
  };
  const rubbed = (u, v) => { const s = u * all, a = Math.min(Math.min(s, all - s), Math.min(v, 1 - v) * long, Math.abs(s - deep) + 0.05, Math.abs(s - deep - spine) + 0.05); return Math.max(0, 1 - a / 0.12); };
  const out = [new THREE.Mesh(grid(96, 40, shape(0), (u, v) => [u, 1 - v], rubbed), print), new THREE.Mesh(grid(96, 12, shape(t), (u, v) => [u, v]), inside)];
  // The rims, so the boards have a thickness
  const a = new V(), b = new V(), rim = (n, f) => out.push(new THREE.Mesh(grid(n, 1, (u, k, q) => { f(u); shape(0)(a.x, a.y, q); b.copy(q); shape(t)(a.x, a.y, q); q.lerp(b, 1 - k); }, (u, k) => [u, k], () => 1), inside));
  rim(96, (u) => a.set(u, 0, 0)); rim(96, (u) => a.set(u, 1, 0)); rim(24, (u) => a.set(0, u, 0)); rim(24, (u) => a.set(1, u, 0));
  // The block of pages, a little smaller than its cover, hollow at the front edge
  const pw = long / 2 - 0.13, z0 = deep / 2 - 0.05, z1 = -deep / 2 + 0.15, y0 = t, y1 = thick - t, wall = (n, f) => out.push(new THREE.Mesh(grid(n, 6, (u, v, q) => f(u, v, q), (u, v) => [u, v]), sides));
  wall(30, (u, v, q) => q.set((0.5 - u) * 2 * pw, y0 + (y1 - y0) * v, z1 + 0.1 * Math.sin(v * Math.PI) + 0.018 * Math.sin(u * 40 + v * 5)));
  for (const s of [-1, 1]) wall(20, (u, v, q) => q.set(s * (pw + 0.012 * Math.sin(u * 31 + v * 7)), y0 + (y1 - y0) * v, s < 0 ? z1 + (z0 - z1) * u + 0.1 * Math.sin(v * Math.PI) * (1 - u) : z0 + (z1 - z0) * u + 0.1 * Math.sin(v * Math.PI) * u));
  // A few pages came loose, and somebody marked a place
  for (let i = 0; i < 3; i++) { const y = y0 + (y1 - y0) * (0.2 + r() * 0.6), s = r() < 0.6 ? 1 : -1; out.push(turn(place(box(1.6 + r() * 1.4, 0.012, 1.2 + r(), inside, 0.004), s * (pw - 0.86 - r() * 0.2), y, (r() - 0.5) * deep * 0.5), 0, (r() - 0.5) * 0.3, 0)); }
  const slip = ["#b8a13a", "#a3482e", "#6d8a5a"].map((c) => mat(c, 0.85, { kind: "note" })); for (let i = 0; i < slips; i++) out.push(turn(place(box(0.6, 0.014, 0.26, slip[i % 3], 0.004), pw + 0.12, y0 + (y1 - y0) * (0.25 + i * 0.2), -deep * 0.25 + i * 0.7), 0, (r() - 0.5) * 0.3, -0.08));
  return new THREE.Group().add(...out);
}

// Three of them, piled up by somebody in a hurry
export const bookStairs = (_, { art = {} } = {}) => { let y = 0; return STACK.map((b) => { const o = turn(place(textbook(b, art[b.id]), b.at[0], y, b.at[1]), 0, b.turn, 0); y += b.size[1]; return o; }); };

// The old book of demons, open, thrown against the pile
const leather = mat("#5d3416", 0.7, { kind: "cloth" }), brass = mat("#7d7462", 0.45, { metalness: 0.75, kind: "brass" }), cord = mat("#9a7d3c", 0.8, { kind: "cloth" });
const oldPages = (art) => mat("#ffffff", 0.82, { map: art.grimoire ? picture(art.grimoire) : paint(640, 480, (c, W, H) => { const r = dice(3); c.fillStyle = "#6a3c18"; c.fillRect(0, 0, W, H); c.fillStyle = "#cfc2a0"; c.fillRect(W * 0.07, 20, W * 0.4, H - 56); c.fillRect(W * 0.49, 20, W * 0.4, H - 56); for (let i = 0; i < 26; i++) write(c, "ᛟᚨᛉᛞ"[i % 4], W * (0.12 + r() * 0.72), H * (0.1 + r() * 0.75), 40, "#3a1a10", HAND); }), kind: "paper", side: THREE.DoubleSide });
export function grimoire([w, h, d], { art = {} } = {}) {
  const S = THREE.MathUtils.smoothstep, book = new THREE.Group();
  const high = (u, v) => { const left = S(u, 0.07, 0.085) * (1 - S(u, 0.462, 0.485)), right = S(u, 0.488, 0.51) * (1 - S(u, 0.895, 0.912)), tall = S(v, 0.032, 0.05) * (1 - S(v, 0.875, 0.9)), bulge = 1 - 0.35 * Math.abs(u < 0.486 ? (u - 0.36) / 0.3 : (u - 0.62) / 0.3) ** 2; return 0.1 + (h - 0.1) * Math.max(left * 0.85, right) * tall * bulge - 0.05 * Math.exp(-(((u - 0.486) / 0.012) ** 2)); };
  book.add(new THREE.Mesh(grid(110, 60, (u, v, q) => q.set((u - 0.5) * w, high(u, v), (v - 0.5) * d), (u, v) => [u, 1 - v]), oldPages(art)), place(box(w * 0.495, 0.1, d, leather, 0.04), -w * 0.252, 0.045, 0), place(box(w * 0.495, 0.1, d, leather, 0.04), w * 0.252, 0.045, 0));
  book.add(place(box(0.42, 0.05, 0.4, brass, 0.02), w * 0.54, 0.08, 0.05), place(box(0.1, 0.07, 0.24, leather, 0.02), w * 0.57, 0.09, 0.05), place(box(0.3, 0.05, 0.26, brass, 0.02), -w * 0.52, 0.08, 0.05), tube([[-w * 0.014, h * 0.7, -d * 0.52], [-w * 0.012, h * 0.75, -d * 0.2], [-w * 0.016, h * 0.72, d * 0.2], [-w * 0.01, h * 0.6, d * 0.47], [0.1, 0.12, d * 0.56], [0.25, 0.05, d * 0.66]], 0.028, cord, 40));
  return [turn(place(book, 0, LEAN.up, 0), LEAN.tilt, 0, 0)];
}
// One picture from that book, torn out. n = which of the four
const QUADS = [[205, 120, 865, 628], [205, 632, 862, 1160], [915, 118, 1570, 632], [915, 640, 1568, 1158]].map(([a, b, c, d]) => [(a - 84) / 1686, (b - 62) / 1264, (c - 84) / 1686, (d - 62) / 1264]);
export function tornPage([w, , d], { n = 0, art = {} } = {}) {
  const [x0, y0, x1, y1] = QUADS[n], r = dice(n * 9 + 2), rag = Array.from({ length: 30 }, () => r()), up = 0.25 + r() * 0.3, side = n % 2 ? 1 : -1;
  return [new THREE.Mesh(grid(29, 14, (u, v, q) => { const k = Math.max(0, side * (u - 0.5) * 2 + v - 1.1); q.set((u - 0.5) * w, 0.025 + k * k * up + 0.012 * Math.sin(u * 7 + n) * Math.sin(v * 5), (v - 0.5) * d - (v < 0.01 ? (rag[Math.round(u * 29)] - 0.5) * 0.16 : 0)); }, (u, v) => [x0 + (x1 - x0) * u, 1 - (y0 + (y1 - y0) * v)]), oldPages(art))];
}
