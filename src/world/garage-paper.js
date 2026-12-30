import * as THREE from "three";
import { mat, paint, write, dice, HAND, MONO } from "./kit.js";

// Paper and cardboard that somebody used: folds, torn edges, water, tape
const PI = Math.PI, TAU = PI * 2;
// A slowly wandering line between two points
const wander = (r, x0, y0, x1, y1, n, wild) => { const a = r() * 7, b = r() * 7, L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L; return Array.from({ length: n + 1 }, (_, i) => { const k = i / n, o = wild * (Math.sin(k * 5 + a) * 0.6 + Math.sin(k * 17 + b) * 0.28 + (r() - 0.5) * 0.4); return [x0 + (x1 - x0) * k + nx * o, y0 + (y1 - y0) * k + ny * o]; }); };
const run = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); };
// Pulp fibres and small spots
export function pulpy(c, W, H, r, n = 1500, a = 0.16) { for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, t = r() * TAU, l = 2 + r() * 9; c.strokeStyle = r() < 0.55 ? `rgba(60,42,22,${r() * a})` : `rgba(255,244,218,${r() * a * 1.4})`; c.lineWidth = 0.6 + r() * 0.9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); c.stroke(); } }
// One fold: a shadow on one side, light on the other, and a worn line where the colour has rubbed off
export function fold(c, r, x0, y0, x1, y1, { wide = 26, worn = "rgba(238,232,212,.6)", deep = 0.2, wild = 1.4 } = {}) {
  const L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L * wide, ny = (x1 - x0) / L * wide;
  for (const [s, col] of [[1, "12,10,8"], [-1, "255,246,222"]]) { const g = c.createLinearGradient(x0, y0, x0 + nx * s, y0 + ny * s); g.addColorStop(0, `rgba(${col},${s > 0 ? deep : deep * 0.6})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; run(c, [[x0, y0], [x1, y1], [x1 + nx * s, y1 + ny * s], [x0 + nx * s, y0 + ny * s]]); c.fill(); }
  const pts = wander(r, x0, y0, x1, y1, Math.max(6, Math.round(L / 9)), wild); c.strokeStyle = worn; for (let i = 1; i < pts.length; i++) if (r() < 0.86) { c.lineWidth = 0.7 + r() ** 2 * 2.8; run(c, [pts[i - 1], pts[i]]); c.stroke(); }
}
// Crumpled once, and smoothed out again
export function crumpled(c, W, H, r, n = 9, opts = {}) { for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, a = r() * TAU, l = Math.min(W, H) * (0.16 + r() * 0.42), k = a + (r() - 0.5) * 1.4; fold(c, r, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, { wide: 12 + r() * 26, deep: 0.1 + r() * 0.1, worn: "rgba(238,232,212,.22)", wild: 5, ...opts }); fold(c, r, x, y, x + Math.cos(k) * l * 0.6, y + Math.sin(k) * l * 0.6, { wide: 10 + r() * 18, deep: 0.08, worn: "rgba(30,22,14,.2)", wild: 4 }); } }
// Water got in, and dried: a dark line at the edge of it
export function tide(c, r, x, y, q, { col = "70,44,18", a = 0.12, times = 3 } = {}) { for (let k = 0; k < times; k++) { const p = [r() * 7, r() * 7, r() * 7], R = q * (1 - k * 0.2); run(c, Array.from({ length: 60 }, (_, i) => { const t = i / 60 * TAU, s = R * (1 + 0.16 * Math.sin(t * 2 + p[0]) + 0.09 * Math.sin(t * 5 + p[1]) + 0.04 * Math.sin(t * 13 + p[2])); return [x + Math.cos(t) * s, y + Math.sin(t) * s]; })); c.closePath(); c.fillStyle = `rgba(${col},${a * 0.5})`; c.fill(); c.strokeStyle = `rgba(${col},${a * 2.6})`; c.lineWidth = 1.5 + r() * 2; c.stroke(); } }
// Someone put a mug on it
export function mugRing(c, r, x, y, q) { for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, k = 0.5 + 0.5 * Math.sin(a * 1.3 + 1); if (k < 0.12) continue; c.strokeStyle = `rgba(74,40,14,${0.12 + k * 0.4})`; c.lineWidth = 2 + k * 6 * r(); c.beginPath(); c.arc(x, y, q + (r() - 0.5) * 2, a, a + TAU / 88); c.stroke(); } }
// Bites the edges away. tear = one corner that is gone (0 to 3, or none)
export function ragged(c, W, H, r, deep = 6, tear = -1, size = 0.2) {
  c.save(); c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000";
  for (const [x0, y0, x1, y1, ox, oy] of [[0, 0, W, 0, 0, -1], [W, 0, W, H, 1, 0], [W, H, 0, H, 0, 1], [0, H, 0, 0, -1, 0]]) { const p = [r() * 7, r() * 7], n = 120, pts = Array.from({ length: n + 1 }, (_, i) => { const k = i / n, bite = Math.max(0, deep * (0.3 + 0.3 * Math.sin(k * 21 + p[0]) + 0.2 * Math.sin(k * 57 + p[1]) + r() * 0.3) + (Math.sin(k * 9 + p[1]) > 0.94 ? deep * 1.6 : 0)); return [x0 + (x1 - x0) * k - ox * bite, y0 + (y1 - y0) * k - oy * bite]; }); run(c, [...pts, [x1 + ox * 9, y1 + oy * 9], [x0 + ox * 9, y0 + oy * 9]]); c.closePath(); c.fill(); }
  const q = Math.min(W, H) * size, X = tear % 2 ? W : 0, Y = tear > 1 ? H : 0, sx = tear % 2 ? -1 : 1, sy = tear > 1 ? -1 : 1, edge = tear < 0 ? null : wander(r, X + sx * q * 1.25, Y, X, Y + sy * q, 26, q * 0.12);
  if (edge) { run(c, [...edge, [X, Y]]); c.closePath(); c.fill(); }
  c.restore(); if (edge) { c.save(); c.globalCompositeOperation = "source-atop"; c.strokeStyle = "rgba(244,238,220,.8)"; c.lineWidth = 7; run(c, edge); c.stroke(); c.restore(); } // the white inside of torn paper
}

/* ---------- Cardboard ---------- */
const INK = "rgba(38,20,14,.78)";
function kraft(c, W, H, r, { base = "#a67c4e", up = true } = {}) {
  c.fillStyle = base; c.fillRect(0, 0, W, H); pulpy(c, W, H, r, 5200, 0.2);
  for (let k = 0; k < (up ? W : H); k += 13) { c.fillStyle = `rgba(48,28,10,${0.07 + r() * 0.07})`; up ? c.fillRect(k, 0, 4, H) : c.fillRect(0, k, W, 4); c.fillStyle = `rgba(255,226,176,${0.05 + r() * 0.05})`; up ? c.fillRect(k + 6, 0, 4, H) : c.fillRect(0, k + 6, W, 4); } // the waves inside show through
}
function used(c, W, H, r, { creases = 5, wet = 2, scuffs = 44, blood = 0 } = {}) {
  for (let i = 0; i < wet; i++) tide(c, r, r() * W, H * (0.75 + r() * 0.4), W * (0.1 + r() * 0.16));
  crumpled(c, W, H, r, creases, { worn: "rgba(226,190,140,.5)", wide: 18 });
  for (let i = 0; i < scuffs; i++) { const e = r() * 4 | 0, k = r(), d = r() ** 2 * 26, x = e < 2 ? k * W : e === 2 ? d : W - d, y = e < 2 ? (e ? H - d : d) : k * H; c.fillStyle = r() < 0.6 ? `rgba(232,200,150,${0.2 + r() * 0.35})` : `rgba(34,20,10,${0.1 + r() * 0.25})`; c.beginPath(); c.ellipse(x, y, 4 + r() * 28, 1 + r() * 3.4, e < 2 ? 0 : PI / 2, 0, TAU); c.fill(); } // edges are rubbed pale and dirty
  for (let i = 0; i < 34; i++) { const x = r() * W, y = r() * H, q = 40 + r() * 150, k = r() < 0.7, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, k ? `rgba(34,20,10,${0.08 + r() * 0.2})` : `rgba(238,204,150,${0.06 + r() * 0.12})`); g.addColorStop(1, k ? "rgba(34,20,10,0)" : "rgba(238,204,150,0)"); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
  for (let i = 0; i < blood; i++) { const x = r() * W, y = r() * H * 0.7, q = 1.2 + r() ** 4 * 17; c.fillStyle = "rgba(74,6,4,.85)"; c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); if (r() < 0.4) c.fillRect(x - q * 0.2, y, q * 0.4, q * (2 + r() * 7)); }
}
// The brown top layer came off with the tape. The waves are bare here
function peeled(c, r, x, y, w, h) { const pts = [...wander(r, x, y, x + w, y, 16, h * 0.1), ...wander(r, x + w, y, x + w, y + h, 16, w * 0.12), ...wander(r, x + w, y + h, x, y + h, 16, h * 0.12), ...wander(r, x, y + h, x, y, 16, w * 0.12)]; c.save(); run(c, pts); c.closePath(); c.fillStyle = "#c39a68"; c.fill(); c.clip(); for (let k = 0; k < w; k += 13) { c.fillStyle = "rgba(66,38,14,.5)"; c.fillRect(x + k, y - 20, 5, h + 40); c.fillStyle = "rgba(250,220,170,.4)"; c.fillRect(x + k + 6, y - 20, 4, h + 40); } c.restore(); c.strokeStyle = "rgba(236,208,162,.8)"; c.lineWidth = 3; run(c, pts); c.closePath(); c.stroke(); }
const arrow = (c, x, y, s) => { c.beginPath(); for (const [a, b] of [[0, -1], [0.62, -0.3], [0.24, -0.3], [0.24, 0.8], [-0.24, 0.8], [-0.24, -0.3], [-0.62, -0.3]]) c.lineTo(x + a * s, y + b * s); c.fill(); };
// Ink from a worn rubber stamp: it did not take everywhere
const patchy = (c, r, x, y, w, h) => { for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(166,124,78,${0.3 + r() * 0.5})`; c.fillRect(x + r() * w, y + r() * h, 1 + r() * 7, 1 + r() * 2.4); } };
const LOOKS = {
  front: [1024, 640, (c, W, H, r) => { kraft(c, W, H, r); peeled(c, r, W * 0.43, H * 0.8, W * 0.16, H * 0.2); c.fillStyle = INK; write(c, "RAVEN TOY & LAMP", 40, 52, 34, INK, MONO, "left", 800); patchy(c, r, 30, 30, 400, 44); }],
  side: [768, 640, (c, W, H, r) => { kraft(c, W, H, r); c.fillStyle = INK; arrow(c, 120, 180, 74); arrow(c, 250, 180, 74); c.fillRect(56, 254, 258, 9); write(c, "THIS SIDE UP", 185, 296, 32, INK, MONO, "center", 800); write(c, "FRAGILE", W * 0.68, H * 0.62, 72, "rgba(112,18,12,.8)", MONO, "center", 800); write(c, "IT HEARS YOU SHAKE IT", W * 0.68, H * 0.72, 22, "rgba(112,18,12,.8)", MONO, "center", 700); c.strokeStyle = "rgba(112,18,12,.7)"; c.lineWidth = 6; c.strokeRect(W * 0.42, H * 0.53, W * 0.52, H * 0.25); patchy(c, r, 50, 100, 280, 220); patchy(c, r, W * 0.42, H * 0.53, W * 0.52, H * 0.25); }],
  plain: [1024, 512, (c, W, H, r) => { kraft(c, W, H, r); peeled(c, r, W * 0.4, 0, W * 0.2, H * 0.3); }],
  inside: [1024, 512, (c, W, H, r) => { kraft(c, W, H, r, { base: "#98714a" }); }],
};
const boards = {}; const cardLook = (id) => (boards[id] ??= (() => { const [W, H, draw] = LOOKS[id], map = paint(W, H, (c) => { const r = dice(id.length * 9 + 4); draw(c, W, H, r); used(c, W, H, r, { blood: id === "side" ? 12 : id === "inside" ? 9 : 5, creases: id === "plain" ? 8 : 5 }); }); return mat("#ffffff", 0.94, { map, bumpMap: map, bumpScale: 1, kind: "carton" }); })());
// Cut open: one wave between two sheets
let cutLook; const cut = () => (cutLook ??= (() => { const map = paint(256, 64, (c, W, H) => { c.fillStyle = "#2a1a0c"; c.fillRect(0, 0, W, H); c.strokeStyle = "#b98d5a"; c.lineWidth = 9; c.beginPath(); for (let x = -8; x <= W + 8; x += 4) c.lineTo(x, H / 2 + Math.cos(x / W * TAU * 4) * 19); c.stroke(); c.fillStyle = "#c79c68"; c.fillRect(0, 0, W, 11); c.fillRect(0, H - 11, W, 11); }); map.wrapS = THREE.RepeatWrapping; return mat("#ffffff", 0.95, { map, kind: "carton" }); })());
// A sheet of cardboard, standing up, its outside to +z. a wide, b high
export function panel(a, b, { out = "plain", back = "inside", t = 0.13 } = {}) {
  const g = new THREE.Group(), put = (w, h, m, x, y, z, ax, ay, az = 0) => { const q = new THREE.PlaneGeometry(w, h); if (m === cut()) { const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 1.1); } const o = new THREE.Mesh(q, m); o.position.set(x, y, z); o.rotation.set(ax, ay, az, "YXZ"); g.add(o); };
  put(a, b, cardLook(out), 0, 0, t / 2, 0, 0); put(a, b, cardLook(back), 0, 0, -t / 2, 0, PI);
  put(a, t, cut(), 0, b / 2, 0, -PI / 2, 0); put(a, t, cut(), 0, -b / 2, 0, PI / 2, 0); put(b, t, cut(), a / 2, 0, 0, 0, PI / 2, 0); put(b, t, cut(), -a / 2, 0, 0, 0, -PI / 2, 0);
  for (const i of [4, 5]) { const o = g.children[i]; o.rotation.set(0, 0, 0); o.geometry.rotateX(-PI / 2).rotateZ(i === 4 ? -PI / 2 : PI / 2); }
  return g;
}
// Brown parcel tape. It was torn off by hand
let tapeMap; export const parcelTape = (w, h) => { tapeMap ??= paint(256, 512, (c, W, H) => { const r = dice(8); c.fillStyle = "#8c6434"; c.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { c.fillStyle = r() < 0.5 ? `rgba(230,196,140,${r() * 0.3})` : `rgba(40,22,8,${r() * 0.24})`; c.fillRect(0, r() * H, W, 1 + r() * 5); } for (let i = 0; i < 12; i++) { c.fillStyle = `rgba(226,196,150,${0.1 + r() * 0.2})`; c.beginPath(); c.ellipse(r() * W, r() * H, 6 + r() * 30, 4 + r() * 16, r() * 3, 0, TAU); c.fill(); } ragged(c, W, H, r, 5); c.globalCompositeOperation = "destination-out"; for (let x = 0; x < W; x += 9) c.fillRect(x, 0, 10, 8 + r() * 26 + (x / W) * 40); }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat("#ffffff", 0.24, { map: tapeMap, alphaTest: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.2, kind: "paper", polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide })); };
// Wood wool, for packing. Something round lay in it
export function packing(w, d) {
  const map = paint(768, 768, (c, W, H) => { const r = dice(66); c.fillStyle = "#3a2612"; c.fillRect(0, 0, W, H); c.lineCap = "round"; for (let i = 0; i < 1500; i++) { const x = r() * W, y = r() * H, a = r() * TAU, l = 30 + r() * 90, b = (r() - 0.5) * 80, k = i / 1500, v = 70 + k * 120 + r() * 40; c.strokeStyle = "rgba(20,10,4,.4)"; c.lineWidth = 6; const go = (o) => { c.beginPath(); c.moveTo(x, y + o); c.quadraticCurveTo(x + Math.cos(a) * l / 2 - Math.sin(a) * b, y + o + Math.sin(a) * l / 2 + Math.cos(a) * b, x + Math.cos(a) * l, y + o + Math.sin(a) * l); c.stroke(); }; go(3); c.strokeStyle = `rgb(${v},${v * 0.78 | 0},${v * 0.48 | 0})`; c.lineWidth = 3.4; go(0); } for (let i = 0; i < 14; i++) { c.fillStyle = "rgba(74,6,4,.8)"; c.beginPath(); c.arc(W * (0.4 + r() * 0.3), H * (0.4 + r() * 0.3), 3 + r() ** 2 * 26, 0, TAU); c.fill(); } });
  const g = new THREE.PlaneGeometry(w, d, 34, 28).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = Math.hypot(x / 1.15, z / 0.95); p.setY(i, 0.12 * Math.sin(x * 4.1 + z * 2) + 0.1 * Math.sin(z * 5.3 - x * 3) + 0.05 * Math.sin(x * 11 + z * 9) - 0.75 * Math.exp(-(q ** 4)) + 0.2 * Math.exp(-((q - 1.35) ** 2) * 6)); } g.computeVertexNormals();
  return new THREE.Mesh(g, mat("#ffffff", 1, { map, bumpMap: map, bumpScale: 3, kind: "crumb" }));
}
export { HAND };
