import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { mat, paint, place, turn, cyl, ball, donut, tube, write, dice, bake, HAND, MONO } from "./kit.js";
import { labelMap } from "./labels.js";

// The brown acid jugs (image 6). All of them are cracked round the middle, and every sticker is a bit loose.
// So nobody can tell which one is only pretending (src/monsters/acid-jug.js)
const PI = Math.PI, TAU = PI * 2, N = 112;
const M = { clay: mat("#4a2210", 0.3, { kind: "ceramic", clearcoat: 0.75, clearcoatRoughness: 0.2, side: THREE.DoubleSide }), raw: mat("#8a5a3a", 0.95, { kind: "clay", side: THREE.DoubleSide }), cap: mat("#3a2a20", 0.85, { metalness: 0.3, kind: "clay" }), crack: mat("#0a0403", 1) };
const zig = (a, k, p) => Math.abs(((a / TAU * k + p) % 1 + 1) % 1 * 2 - 1) - 0.5;
export const cutAt = (a) => 0.37 + 0.045 * zig(a, 7, 0.2) + 0.03 * zig(a, 17, 0.6) + 0.016 * zig(a, 37, 0.1); // height of the break, going round. 0 = the front
const PROFILE = [[0, 0.9], [0.03, 0.98], [0.08, 1], [0.5, 1], [0.58, 0.985], [0.65, 0.92], [0.71, 0.77], [0.755, 0.56], [0.785, 0.4], [0.81, 0.345], [0.87, 0.33]];
export const wide = (y) => { let i = 1; while (i < PROFILE.length - 1 && PROFILE[i][0] < y) i++; const [a, b] = [PROFILE[i - 1], PROFILE[i]], k = THREE.MathUtils.clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return a[1] + (b[1] - a[1]) * k; };
function shell(w, h, rows) { // rows = (angle) => list of [radius, height], going up
  const list = Array.from({ length: N + 1 }, (_, i) => rows((i % N) / N * TAU)), m = list[0].length, p = [], uv = [], ix = [];
  list.forEach((row, i) => row.forEach(([r, y], j) => { const a = i / N * TAU; p.push(Math.sin(a) * r * w / 2, y * h, Math.cos(a) * r * w / 2); uv.push(i / N, j / (m - 1)); }));
  for (let i = 0; i < N; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j < m; j++) { const a = j, b = N * m + j, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; for (const k of [a, b]) n.setXYZ(k, x / l, y / l, z / l); }
  return g;
}
export const stickerMap = () => (stickerMap.t ??= paint(512, 512, (c, W) => {
  const r = dice(21); c.fillStyle = "#c99a12"; c.fillRect(0, 0, W, W); for (let i = 0; i < 40; i++) { c.fillStyle = r() < 0.5 ? `rgba(90,50,8,${r() * 0.25})` : `rgba(240,205,90,${r() * 0.3})`; c.beginPath(); c.arc(r() * W, r() * W, 10 + r() * 70, 0, 7); c.fill(); }
  c.strokeStyle = c.fillStyle = "#14100a"; c.lineJoin = "round"; c.lineWidth = 24; c.beginPath(); c.moveTo(256, 58); c.lineTo(452, 394); c.lineTo(60, 394); c.closePath(); c.stroke();
  c.save(); c.translate(256, 290); c.lineWidth = 15; for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * TAU / 3); c.beginPath(); c.arc(0, -42, 40, PI * 0.9 - 0.9, PI * 0.1 + 0.9 + PI * 2 - PI * 2, false); c.stroke(); c.beginPath(); c.arc(0, -42, 40, -PI * 0.5 + 0.5, PI * 1.5 - 0.5); c.stroke(); c.restore(); } c.beginPath(); c.arc(0, 0, 34, 0, 7); c.lineWidth = 9; c.stroke(); c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.restore();
  write(c, "CORROSIVE", 256, 456, 62, "#14100a", MONO, "center", 800);
  for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * W, q = 3 + r() ** 3 * 24; c.fillStyle = "rgba(255,226,120,.35)"; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); c.fillStyle = "rgba(60,30,4,.4)"; c.beginPath(); c.arc(x + q * 0.2, y + q * 0.25, q * 0.8, 0, 7); c.fill(); } // blisters
  for (let i = 0; i < 26; i++) { const e = r() * 4 | 0, k = r() * W; c.fillStyle = "#3a1c0c"; c.beginPath(); c.arc(e < 2 ? k : e === 2 ? 0 : W, e === 0 ? 0 : e === 1 ? W : k, 4 + r() * 15, 0, 7); c.fill(); }
}));
// The sticker follows the round wall. peel: 0 = flat, 1 = rolled up to the top edge
export const STICKER = { size: 0.34, angle: -0.3, y: 0.58, tilt: 0.09 };
export function shapeSticker(g, [w, h], peel) {
  const p = g.attributes.position, uv = g.attributes.uv, s = STICKER.size * w * 1.15, rho = 0.13, line = peel * s * 0.97;
  for (let i = 0; i < p.count; i++) {
    let u = (uv.getX(i) - 0.5) * s, k = uv.getY(i) * s, out = 0.022 + 0.012 * Math.sin(uv.getX(i) * 9) * Math.sin(uv.getY(i) * 11); out += 0.4 * Math.max(0, uv.getX(i) - uv.getY(i) - 0.62) ** 1.5 * 2.5; // one corner is always loose
    if (k < line) { const a = (line - k) / rho, r = rho * (1 + a * 0.03); k = line - Math.sin(a) * r; out += r * (1 - Math.cos(a)) + 0.02; u *= 1 - 0.05 * Math.min(a, 3); }
    const c = Math.cos(STICKER.tilt), t = Math.sin(STICKER.tilt), x = u * c - (k - s / 2) * t, y = STICKER.y * h + u * t + (k - s / 2) * c, R = wide(y / h) * w / 2, a = STICKER.angle + x / R; p.setXYZ(i, Math.sin(a) * (R + out), y, Math.cos(a) * (R + out));
  }
  p.needsUpdate = true; g.computeVertexNormals(); return g;
}
const paperOf = (art) => mat("#e8e0d0", 0.42, { map: labelMap("jug", art, stickerMap), kind: "paper", side: THREE.DoubleSide });
let look, made;
export function jug(size, { art } = {}) {
  const [w, h] = size, keep = (o, name) => { o.name = name; o.userData.keep = true; o.traverse((x) => { x.userData.keep = true; }); return o; };
  look ??= paperOf(art);
  made ??= (() => {
    const r = w / 2, up = (a) => { const y = cutAt(a) + 0.002; return Array.from({ length: 20 }, (_, i) => { const k = y + (0.87 - y) * i / 19; return [wide(k), k]; }); }, down = (a) => { const y = cutAt(a) - 0.002; return [[0, 0], ...Array.from({ length: 12 }, (_, i) => { const k = y * i / 11; return [wide(k), k]; })]; };
    const lip = (s) => (a) => { const y = cutAt(a) + s * 0.002; return [[wide(y), y], [wide(y) - 0.045, y + s * 0.008], [wide(y) - 0.09, y + s * 0.02], [wide(y) - 0.095, y + s * 0.035]]; };
    const cap = shell(w, h, (a) => { const k = 1 + 0.035 * Math.sign(Math.sin(a * 28)) * Math.min(1, Math.abs(Math.sin(a * 28)) * 2.4); return [[0.33, 0.855], [0.4, 0.856], [0.41 * k, 0.87], [0.41 * k, 0.965], [0.385, 0.985], [0.35, 0.99], [0, 0.992]]; });
    const seam = (s, d) => { const p = []; let a = s, y = cutAt(s); for (let i = 0; i < 7; i++) { const R = wide(y) * r + 0.004; p.push([Math.sin(a) * R, y * h, Math.cos(a) * R]); a += (((i * 37 + s * 91) % 10) / 10 - 0.42) * 0.16; y += d * (0.018 + ((i * 53) % 7) * 0.003); } return tube(p, 0.014, M.crack, 26); };
    const top = bake(new THREE.Group().add(new THREE.Mesh(shell(w, h, up), M.clay), new THREE.Mesh(lipUp(shell(w, h, lip(1))), M.raw), new THREE.Mesh(cap, M.cap), tube([[r * 0.3, h * 0.835, 0], [r * 0.62, h * 0.862, 0], [r * 0.93, h * 0.825, 0], [r * 1.0, h * 0.74, 0], [r * 0.86, h * 0.67, 0]], 0.17, M.clay, 40), place(donut(r * 0.35, 0.05, M.clay), 0, h * 0.8, 0).rotateX(PI / 2), seam(0.42, 1), seam(-1.1, 1), seam(2.4, 1)));
    const bottom = bake(new THREE.Group().add(new THREE.Mesh(shell(w, h, down), M.clay), new THREE.Mesh(shell(w, h, lip(-1)), M.raw), seam(0.2, -1), seam(-0.7, -1), seam(3, -1)));
    return { top, bottom, sticker: shapeSticker(new THREE.PlaneGeometry(1, 1, 16, 22), size, 0) };
  })();
  const top = made.top.clone(), bottom = made.bottom.clone(), s = new THREE.Mesh(made.sticker, look); s.name = "sticker"; top.add(s);
  return [keep(top, "jugTop"), keep(bottom, "jugBottom")];
}
const lipUp = (g) => g;

// What is inside the one that is not a jug: gums and human teeth along the break, a tongue, stoppers to walk on
export function innards([w, h]) {
  const flesh = mat("#ffffff", 0.16, { vertexColors: true, kind: "tooth", clearcoat: 1, clearcoatRoughness: 0.06 }), r = w / 2, rnd = dice(44), col = new THREE.Color();
  const dye = (g, a, b, k = 0.5) => { const n = g.index ? g.toNonIndexed() : g, p = n.attributes.position, c = new Float32Array(p.count * 3); for (const key of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(key)) n.deleteAttribute(key); for (let i = 0; i < p.count; i++) { col.set(a).lerp(new THREE.Color(b), THREE.MathUtils.clamp(k + Math.sin(p.getX(i) * 9 + p.getY(i) * 7) * 0.25 + Math.sin(p.getZ(i) * 13) * 0.25, 0, 1)); c.set([col.r, col.g, col.b], i * 3); } n.setAttribute("color", new THREE.BufferAttribute(c, 3)); n.setAttribute("edge", new THREE.BufferAttribute(new Float32Array(p.count), 1)); return n; };
  const half = (s) => { // s = 1 above, -1 below
    const pts = Array.from({ length: 90 }, (_, i) => { const a = i / 90 * TAU, y = cutAt(a) + s * 0.028, R = (wide(y) - 0.125 + 0.018 * Math.sin(a * 23)) * r; return new THREE.Vector3(Math.sin(a) * R, y * h + Math.sin(a * 31) * 0.03, Math.cos(a) * R); }), parts = [dye(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 180, 0.19, 9, true), "#5c1420", "#2a060c")];
    const n = 21; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 4.7 - 2.35 + (rnd() - 0.5) * 0.06, y = cutAt(a) + s * 0.015, R = (wide(y) - 0.1) * r, front = Math.cos(a) > 0.55, long = (front ? 0.34 : 0.26) + rnd() * 0.16, fat = 0.15 + rnd() * 0.05; if (rnd() < 0.08) continue; // one is missing
      const t = new THREE.CylinderGeometry(fat * (front ? 0.72 : 0.95), fat * 0.8, long, 9, 4), p = t.attributes.position; for (let k = 0; k < p.count; k++) { const q = (p.getY(k) / long + 0.5); p.setX(k, p.getX(k) * (1 + 0.35 * Math.sin(q * PI))); if (q > 0.9) p.setY(k, p.getY(k) - (Math.hypot(p.getX(k), p.getZ(k)) / fat) ** 2 * 0.07 - rnd() * 0.03); } t.computeVertexNormals();
      t.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(a) * R, y * h - s * long * 0.36, Math.cos(a) * R), new THREE.Quaternion().setFromEuler(new THREE.Euler(s > 0 ? PI : 0, 0, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.25, 0, (rnd() - 0.5) * 0.3))), new THREE.Vector3(1, 1, 0.8))); parts.push(dye(t, "#d8c592", "#8a6a38", 0.25)); }
    const hole = new THREE.CircleGeometry(r * 0.86, 40).rotateX(s * PI / 2).translate(0, (0.37 + s * 0.13) * h, 0); parts.push(dye(hole, "#1a0306", "#050102"));
    if (s < 0) { const t = new THREE.SphereGeometry(1, 30, 18).scale(r * 0.5, 0.26, r * 0.68).translate(0, h * 0.32, r * 0.16); const p = t.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 0.12 * Math.exp(-((p.getX(i) / 0.16) ** 2)) + 0.05 * Math.sin(p.getZ(i) * 6)); t.computeVertexNormals(); parts.push(dye(t, "#8a2a34", "#4a0c14")); }
    const m = new THREE.Mesh(mergeGeometries(parts), flesh); m.castShadow = m.receiveShadow = true; return m;
  };
  const rubber = mat("#17181a", 0.85, { kind: "rubber" }), feet = Array.from({ length: 7 }, (_, i) => { const a = (i + 0.5) / 7 * TAU, f = new THREE.Group().add(place(cyl(0.3, 0.4, 0.62, rubber, 22), 0, 0.31, 0)); f.position.set(Math.sin(a) * r * 0.74, 0, Math.cos(a) * r * 0.74); f.userData.a = a; f.children[0].castShadow = true; return f; });
  return { above: half(1), below: half(-1), feet, flesh, paper: paperOf() };
}
