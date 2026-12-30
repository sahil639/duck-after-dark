import * as THREE from "three";
import { mat, paint, place, turn, cyl, dice } from "./kit.js";

// The wall thermometer (reference D), snapped in two. White plastic plate, blue print, a thin glass tube with red alcohol. 1 = as long as the real one, 20 cm
const PI = Math.PI, L = 5, W = 0.92, T = 0.17, BLUE = "#5b86cf", FONT = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif';
let face; // the print is measured from the reference picture
const print = () => (face ??= paint(384, 2087, (c, w, h) => {
  const s = h / 480, X = (x) => (x - 148) / 87 * w, Y = (y) => (y - 13) / 480 * h, r = dice(4); c.fillStyle = "#e6e4dc"; c.fillRect(0, 0, w, h);
  const text = (t, x, y, q, a = "left") => { c.font = `700 ${q * s}px ${FONT}`; c.textAlign = a; c.textBaseline = "middle"; c.fillStyle = BLUE; c.fillText(t, X(x), Y(y)); }, hex = (x, y, q) => { c.fillStyle = BLUE; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(X(x) + Math.sin(i * PI / 3) * q * s, Y(y) + Math.cos(i * PI / 3) * q * s); c.fill(); };
  hex(171, 53, 10.5); hex(167, 69, 5); text("RAVEN", 173, 72, 16); text("LAB", 175, 90, 16);
  const yC = (t) => 385 - (t + 20) * 3.83, yF = (f) => yC((f - 32) / 1.8); c.strokeStyle = BLUE; const dash = (x0, x1, y, q) => { c.lineWidth = q * s; c.beginPath(); c.moveTo(X(x0), Y(y)); c.lineTo(X(x1), Y(y)); c.stroke(); };
  for (let t = -20; t <= 50; t += 2) dash(t % 10 ? 179 : 175, 186, yC(t), t % 10 ? 0.7 : 1.1); for (let f = 0; f <= 120; f += 4) dash(195, f % 20 ? 201 : 205, yF(f), f % 20 ? 0.7 : 1.1);
  for (let t = -20; t <= 50; t += 10) text(t, 173, yC(t), 12.5, "right"); for (let f = 0; f <= 120; f += 20) text(f, 207, yF(f), 12.5); text("°C", 173, 139, 11.5, "right"); text("°F", 208, 139, 11.5); text("Made in", 195, 396, 5.5); text("England", 195, 402, 5.5);
  c.fillStyle = "#c9c6bb"; c.fillRect(X(186), Y(100), X(195) - X(186), Y(420) - Y(100)); c.fillStyle = "#1a1512"; c.beginPath(); c.arc(X(190), Y(442), 11 * s, 0, 7); c.fill(); c.fillStyle = "#dcdad2"; for (const x of [183, 188.6, 194.4]) c.fillRect(X(x), Y(429), 2.6 * s, 26 * s); // the slits over the bulb
  for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(70,50,30,${r() * 0.3})`; c.lineWidth = 0.5 + r() * 1.5; const x = r() * w, y = r() * h, a = r() * 7, l = 8 + r() ** 3 * 160; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = 10 + r() * 70, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(110,70,20,${r() * 0.22})`); g.addColorStop(1, "rgba(110,70,20,0)"); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
  for (let i = 0; i < 20; i++) { c.fillStyle = "rgba(120,8,6,.75)"; c.beginPath(); c.ellipse(X(190) + (r() - 0.5) * w * 0.9, h * (0.48 + (r() - 0.5) * 0.2), 2 + r() ** 3 * 22, 2 + r() ** 3 * 14, r() * 3, 0, 7); c.fill(); }
}));
const look = {}, M = () => (look.face ??= mat("#ffffff", 0.35, { map: print(), kind: "plastic" }), look.red ??= mat("#9a0608", 0.08, { clearcoat: 1, clearcoatRoughness: 0.03 }), look.glass ??= mat("#cfe0dc", 0.06, { transparent: true, opacity: 0.34, clearcoat: 1, clearcoatRoughness: 0.02, side: THREE.DoubleSide, depthWrite: false }), look);
const jag = (u) => 0.52 + 0.022 * Math.sin(u * 9 + 1) + 0.014 * Math.sin(u * 23) + 0.03 * (u - 0.5); // where it broke, from the top
function half(top) { // one piece of the plate: rounded end, ragged break
  const s = new THREE.Shape(), r = W * 0.3, w = W / 2, y = (k) => L / 2 - k * L, n = 16; const edge = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [-w + u * W, y(jag(u))]; });
  if (top) { s.moveTo(...edge[0]); s.lineTo(-w, y(0) - r); s.quadraticCurveTo(-w, y(0), -w + r, y(0)); s.lineTo(w - r, y(0)); s.quadraticCurveTo(w, y(0), w, y(0) - r); for (const p of edge.reverse()) s.lineTo(...p); const h = new THREE.Path(); h.absarc(0, y(0) - 0.2, 0.06, 0, PI * 2); s.holes.push(h); }
  else { s.moveTo(...edge[0]); for (const p of edge) s.lineTo(...p); s.lineTo(w, y(1) + r); s.quadraticCurveTo(w, y(1), w - r, y(1)); s.lineTo(-w + r, y(1)); s.quadraticCurveTo(-w, y(1), -w, y(1) + r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 2, curveSegments: 10 }), p = g.attributes.position, uv = g.attributes.uv, n_ = g.attributes.normal; for (let i = 0; i < p.count; i++) n_.getZ(i) > 0.9 ? uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / L + 0.5) : uv.setXY(i, 0.95, 0.985); // the sides are plain white
  g.clearGroups(); return new THREE.Mesh(g, M().face).rotateX(-PI / 2);
}
const rod = (r, a, b, m) => turn(place(cyl(r, r, Math.abs(b - a), m, 12), 0, T + 0.08, (a + b) / 2), PI / 2);
export function brokenThermometer(shards = 26) {
  const m = M(), r = dice(31), up = new THREE.Group().add(half(true), rod(0.055, -L / 2 + 0.87, -0.12, m.glass)), down = new THREE.Group().add(half(false), rod(0.055, 0.34, L / 2 - 0.76, m.glass), rod(0.06, 0.42, L / 2 - 0.76, m.red)), out = [turn(place(up, 0.1, 0.04, -0.12), 0.02, 0.1, 0.03), turn(place(down, 0.16, 0.05, 0.34), 0, -0.34, -0.05)];
  // a longer piece of the tube, thrown out, and splinters
  out.push(turn(place(cyl(0.055, 0.055, 0.66, m.glass, 12), 0.98, 0.07, 0.1), PI / 2, 0, 0.9), turn(place(cyl(0.05, 0.055, 0.34, m.glass, 12), -0.74, 0.07, 0.46), PI / 2, 0, -0.5));
  for (let i = 0; i < shards; i++) { const a = r() * PI * 2, k = 0.35 + r() ** 1.5 * 1.7, s = 0.05 + r() ** 2 * 0.2, g = new THREE.BufferGeometry(), y = 0.02 + r() * 0.05; g.setAttribute("position", new THREE.Float32BufferAttribute([0, y, 0, s * (1 + r()), y + r() * 0.08, s * 0.3 * r(), s * 0.4, y + r() * 0.1, s * (0.5 + r())], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); g.computeVertexNormals(); out.push(turn(place(new THREE.Mesh(g, m.glass), Math.cos(a) * k, 0, Math.sin(a) * k), 0, r() * 7)); }
  // the red alcohol: a puddle at the break and beads that rolled away
  const pool = new THREE.Shape(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * PI * 2, k = 0.42 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7); return new THREE.Vector2(Math.cos(a) * k * 1.3, Math.sin(a) * k); })); out.push(turn(place(new THREE.Mesh(new THREE.ExtrudeGeometry(pool, { depth: 0.001, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.05, bevelSegments: 4 }), m.red), 0.62, 0.012, 0.28), -PI / 2, 0, 0.4));
  for (let i = 0; i < shards * 0.8; i++) { const a = r() * PI * 2, k = 0.7 + r() * 1.9, q = 0.03 + r() ** 3 * 0.12, b = new THREE.Mesh(new THREE.SphereGeometry(q, 12, 8), m.red); b.scale.y = 0.72; out.push(place(b, 0.5 + Math.cos(a) * k, q * 0.68, 0.3 + Math.sin(a) * k * 0.8)); }
  return out;
}
