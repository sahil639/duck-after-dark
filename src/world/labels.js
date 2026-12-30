import * as THREE from "three";
import { mat, paint, write, dice, HAND, MONO } from "./kit.js";

// Every label in the lab. To use your own picture, save it as public/textures/lab/label-<id>.png (or .webp, .jpg). See-through parts stay see-through.
// Without a picture, a stand-in is painted here. size = the picture size to make, w x h. how: hand = handwritten, type = typewriter
export const LABELS = {
  "head-jar":   { size: [768, 1072], how: "type", lines: ["SUBJECT 01", "DR. HALE", "KEEP SHUT"], red: 2, hole: true },
  "duck-jar":   { size: [704, 1072], how: "type", lines: ["SUBJECT 06", "a duck", "still warm"], red: 2, hole: true },
  "eye-jar":    { size: [576, 1024], how: "hand", lines: ["E.", "RAVEN"], hole: true },
  "heart-jar":  { size: [1024, 640], how: "type", lines: ["HEART", "72 per minute"], red: 1 },
  "brain-jar":  { size: [1024, 640], how: "hand", lines: ["BRAIN", "still thinking"], red: 1 },
  "pill-1":     { size: [1024, 448], how: "hand", lines: ["take one"] },
  "pill-2":     { size: [1024, 448], how: "hand", lines: ["take two"] },
  "pill-3":     { size: [1024, 448], how: "hand", lines: ["don't"], red: 0 },
  "pill-4":     { size: [1024, 448], how: "hand", lines: ["for the duck"], red: 0 },
  "jug":        { size: [1024, 1024] }, // the yellow sticker, painted in jug.js
  "centrifuge": { size: [1536, 512], how: "sticker", lines: ["DO NOT OPEN", "WHILE IT SPINS"] },
  "switch":     { size: [768, 256], how: "warning", lines: ["MAIN POWER"] },
};
const TOP = 768, made = new Map(); // bigger pictures are made smaller, to save memory
const TYPE = '"Courier New", Courier, monospace';
function standIn(id) {
  const { size: [W0, H0], how, lines, red, hole } = LABELS[id], k = Math.min(1, 640 / Math.max(W0, H0));
  return paint(Math.round(W0 * k), Math.round(H0 * k), (c, W, H) => {
    const r = dice(id.length * 13 + id.charCodeAt(0)), sticker = how === "sticker", warn = how === "warning", m = Math.min(W, H);
    c.beginPath(); const n = 26; for (let s = 0; s < 4; s++) for (let i = 0; i < n; i++) { const q = i / n, o = 2 + r() ** 5 * m * 0.09, [x, y] = [[q * W, o], [W - o, q * H], [W - q * W, H - o], [o, H - q * H]][s]; c.lineTo(x, y); } c.closePath(); c.save(); c.clip(); // a ragged edge
    c.fillStyle = sticker ? "#8a1a12" : warn ? "#b98a16" : "#c9b88e"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 34; i++) { const x = r() * W, y = r() * H, q = m * (0.08 + r() * 0.4), g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(84,48,12,${r() * 0.16})`); g.addColorStop(0.85, `rgba(84,48,12,${r() * 0.2})`); g.addColorStop(1, "rgba(84,48,12,0)"); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
    if (how === "type") { c.strokeStyle = "rgba(60,30,16,.55)"; c.lineWidth = m * 0.008; c.strokeRect(m * 0.06, m * 0.06, W - m * 0.12, H - m * 0.12); }
    if (sticker) { c.strokeStyle = "#e6d8b6"; c.lineWidth = m * 0.03; c.strokeRect(m * 0.08, m * 0.08, W - m * 0.16, H - m * 0.16); }
    if (warn) { c.fillStyle = "#14110a"; for (let i = -2; i < W / m * 5; i++) { const x = i * m * 0.24; c.beginPath(); c.moveTo(x, H); c.lineTo(x + m * 0.12, H); c.lineTo(x + m * 0.3, H * 0.76); c.lineTo(x + m * 0.18, H * 0.76); c.fill(); } }
    const top = hole ? H * 0.2 : 0, room = (warn ? H * 0.76 : H) - top; lines.forEach((s, i) => {
      const big = i === (lines.length > 2 ? 1 : 0), y = top + room * (i + 0.5) / lines.length, font = how === "hand" ? HAND : sticker || warn ? MONO : TYPE; let q = room / lines.length * (big ? 0.72 : 0.56) * (how === "hand" ? 1.35 : 1); c.font = `700 ${q}px ${font}`; q *= Math.min(1, W * 0.82 / c.measureText(s).width); c.font = `700 ${q}px ${font}`;
      const ink = red === i ? "#7e130c" : sticker ? "#ece0c2" : "#1a120a"; let x = W / 2 - c.measureText(s).width / 2; for (const ch of s) { const w = c.measureText(ch).width; c.save(); c.translate(x + w / 2, y + (r() - 0.5) * q * (how === "type" ? 0.05 : 0.03)); c.rotate((r() - 0.5) * 0.05); c.globalAlpha = 0.72 + r() * 0.28; write(c, ch, 0, 0, q, ink, font, "center", how === "hand" ? "" : 700); c.restore(); x += w; }
    });
    for (let i = 0; i < 60; i++) { c.strokeStyle = r() < 0.6 ? `rgba(230,214,170,${r() * 0.4})` : `rgba(50,24,8,${r() * 0.35})`; c.lineWidth = 0.6 + r() * 1.6; const x = r() * W, y = r() * H, a = r() * 7, l = m * (0.03 + r() ** 3 * 0.6); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    const x = W * (0.25 + r() * 0.5); c.strokeStyle = "rgba(255,240,200,.4)"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + W * 0.06, H); c.stroke(); c.strokeStyle = "rgba(40,20,6,.45)"; c.beginPath(); c.moveTo(x + 2, 0); c.lineTo(x + W * 0.06 + 2, H); c.stroke(); // it was folded once
    for (let i = 0; i < 26; i++) { const q = 1 + r() ** 4 * m * 0.09; c.fillStyle = `rgba(${74 + r() * 24 | 0},7,4,.8)`; c.beginPath(); c.ellipse(r() * W, r() * H, q, q * (0.6 + r() * 0.4), r() * 3, 0, 7); c.fill(); }
    c.restore(); if (hole) { c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(W / 2, H * 0.08, m * 0.035, 0, 7); c.fill(); }
  });
}
export function labelMap(id, art = {}, other) {
  if (made.has(id)) return made.get(id);
  const img = art[`label-${id}`]; let t;
  if (img) { const k = Math.min(1, TOP / Math.max(img.width, img.height)); t = paint(Math.round(img.width * k), Math.round(img.height * k), (c, w, h) => { c.imageSmoothingQuality = "high"; c.drawImage(img, 0, 0, w, h); }); } else t = other?.() ?? standIn(id);
  made.set(id, t); return t;
}
export const labelLook = (id, art, more = {}) => mat("#ffffff", 0.85, { map: labelMap(id, art), kind: "paper", side: THREE.DoubleSide, alphaTest: 0.5, ...more });

export function tag(id, art, w = 0.95, h = 1.7) { // on a string, a little curled
  const g = new THREE.PlaneGeometry(w, h, 6, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * (p.getX(i) / w) ** 2 + 0.16 * Math.max(0, -p.getY(i) / h - 0.1) ** 1.5); g.computeVertexNormals();
  return new THREE.Mesh(g, labelLook(id, art));
}
// Glued on something round: r = how round, angle = where (0 = front), y = how high. Its edges came loose, one corner more, and it has a crease
export function wrapped(id, art, [w, h], r, { angle = 0, y = 0, tilt = 0, lift = 0.05, corner = 0.22, crease = 0.3, more } = {}) {
  const g = new THREE.PlaneGeometry(w, h, 44, 16), p = g.attributes.position, c = Math.cos(tilt), s = Math.sin(tilt);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), k = p.getY(i), u = Math.abs(x) / w * 2, v = Math.abs(k) / h * 2, cu = Math.max(0, x / w + k / h - 0.62) / 0.38;
    const out = 0.012 + lift * Math.max(0, u - 0.86) / 0.14 * (0.6 + 0.4 * Math.sin(k * 9)) + lift * 0.5 * Math.max(0, v - 0.84) / 0.16 * (0.5 + 0.5 * Math.sin(x * 7)) + corner * cu * cu + 0.03 * Math.exp(-(((x / w - crease + k / h * 0.12) / 0.012) ** 2)) + 0.012 * Math.max(0, Math.sin(x * 5 + k * 3)) * Math.max(0, Math.sin(k * 6 - x));
    const a = angle + (x * c - k * s) / r, R = r + out; p.setXYZ(i, Math.sin(a) * R, y + x * s + k * c, Math.cos(a) * R);
  }
  g.computeVertexNormals(); return new THREE.Mesh(g, labelLook(id, art, more));
}
