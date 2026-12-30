import * as THREE from "three";
import { mat, paint, write, dice, HAND, MONO } from "./kit.js";

// Every page on the lab bench. All of them are painted on one picture, so they cost one texture.
// Change the words here. The higher the "mad" number, the shakier the hand.
const INK = "#1b2230", RED = "#8f120c", S = 2048, LW = 512, LH = 728, SW = 682, SH = 490;
const PAGES = [
  { mad: 0, head: "DAY 1", lines: ["culture no. 9 took to the", "agar overnight.", "healthy. even pretty.", "", "it has a smell. like a", "warm room someone just left."] },
  { mad: 1, head: "DAY 6", lines: ["it moves toward the lamp.", "", "-no.-", "", "it moves toward whoever is", "*HOLDING* the lamp."] },
  { mad: 2, head: "DAY 11", lines: ["counted the eyes again.", "", "two in the jar.", "two in the jar.", "two in the jar.", "*three in the jar.*"] },
  { mad: 3, head: "", lines: ["*DON'T FEED IT*", "*AFTER DARK*", "", "-i only gave it a little-", "-i only gave it a finger-", "", "it asked so nicely"] },
  { mad: 4, big: ["IT'S", "STILL", "ALIVE"] },
  { mad: 1, draw: "duck", head: "SUBJECT 06" },
  { mad: 2, head: "MISSING", lines: ["1 scalpel", "1 glove (left)", "the frog", "-dr. raven-  *found some*", "my shadow", "", "tonight:  *one duck*"] },
  { mad: 4, head: "", lines: ["the light keeps it asleep", "keep your light on", "keep your light on", "keep your light on", "", "*it is reading this*", "*over your shoulder*"] },
];
const SPREADS = [
  { mad: 1, left: ["the heart on the tray:", "", "9:00   nothing", "10:00  nothing", "11:00  i left the room", "11:01  *72 per minute*"], right: ["it stops when i look.", "", "so i look.", "", "i have not slept", "since tuesday."] },
  { mad: 2, draw: "hand", left: ["it walks on its", "fingers.", "", "it has learned", "door handles."] },
  { mad: 4, left: ["they put the jars", "too close together", "*they talk*", "*they talk*", "*they talk*"], right: ["the head says", "your name first", "", "*DON'T ANSWER*"] },
];
const cells = []; // where each page is on the picture

function hand(c, text, x, y, size, mad, r) { // *red*  -crossed out-
  const parts = text.split(/(\*[^*]+\*|-[^-]+-)/).filter(Boolean); let at = x;
  for (const p of parts) {
    const red = p[0] === "*" && p.length > 2, gone = p[0] === "-" && p.length > 2, s = red || gone ? p.slice(1, -1) : p;
    c.font = `${size}px ${HAND}`; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = red ? RED : INK;
    for (const ch of s) { const w = c.measureText(ch).width; for (let k = 0; k < (red ? 2 : 1); k++) { c.save(); c.translate(at + (r() - 0.5) * mad * 1.6, y + (r() - 0.5) * mad * 4); c.rotate((r() - 0.5) * mad * 0.09); c.fillText(ch, k * 1.3, 0); c.restore(); } at += w; }
    if (gone) { c.strokeStyle = INK; c.lineWidth = 3; for (let k = 0; k < 2 + mad; k++) { c.beginPath(); c.moveTo(at - c.measureText(s).width, y - size * 0.25 + (r() - 0.5) * 12); c.lineTo(at, y - size * 0.25 + (r() - 0.5) * 12); c.stroke(); } }
  }
}
function sheetOf(c, x, y, w, h, r, lines) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y);
  const t = 200 + r() * 20; c.fillStyle = `rgb(${t},${t - 14},${t - 44})`; c.fillRect(0, 0, w, h);
  c.strokeStyle = "rgba(70,90,120,.22)"; c.lineWidth = 1.5; for (let i = 96; i < h; i += lines) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
}
const spill = (c, w, h, r, mad) => { // coffee, damp, and somebody's fingers
  for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, q = 30 + r() * 150, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(96,56,18,${0.05 + r() * 0.1})`); g.addColorStop(0.86, `rgba(96,56,18,${0.08 + r() * 0.1})`); g.addColorStop(1, "rgba(96,56,18,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }
  for (let i = 0; i < 2 + mad * 5; i++) { const x = r() * w, y = r() * h, q = 1.5 + r() ** 4 * 26; c.fillStyle = `rgba(${84 + r() * 30 | 0},6,4,.86)`; c.beginPath(); c.ellipse(x, y, q, q * (0.6 + r() * 0.5), r() * 3, 0, 7); c.fill(); if (r() < 0.4) { c.fillRect(x - q * 0.25, y, q * 0.5, q * (1 + r() * 5)); } }
  if (mad > 1) for (let f = 0; f < 4; f++) { c.save(); c.translate(w * 0.72 + f * 30, h * 0.86 - Math.sin(f) * 14); c.rotate(f * 0.12 - 0.2); c.strokeStyle = "rgba(100,8,6,.7)"; c.lineWidth = 2; for (let k = 1; k < 7; k++) { c.beginPath(); c.ellipse(0, 0, k * 2.1, k * 3.3, 0, 0, 7); c.stroke(); } c.restore(); }
};
const DRAW = {
  duck(c, r) { // where to cut
    c.strokeStyle = INK; c.lineWidth = 3.5; const arc = (x, y, a, b, f = 0, t = 7) => { c.beginPath(); c.ellipse(x, y, a, b, 0, f, t); c.stroke(); };
    arc(250, 420, 118, 128); arc(250, 240, 80, 76); arc(250, 262, 40, 13); arc(222, 226, 8, 9); arc(278, 226, 8, 9); arc(140, 410, 26, 70); arc(360, 410, 26, 70);
    c.strokeStyle = RED; c.setLineDash([12, 9]); c.beginPath(); c.moveTo(250, 316); c.lineTo(250, 540); c.moveTo(178, 300); c.lineTo(322, 300); c.stroke(); c.setLineDash([]); for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(236, 336 + i * 34); c.lineTo(264, 342 + i * 34); c.stroke(); }
    hand(c, "light is in here", 300, 592, 40, 1, r); c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(340, 560); c.lineTo(268, 440); c.stroke(); hand(c, "still warm.", 36, 640, 44, 1, r); hand(c, "*still quacking.*", 36, 690, 50, 2, r);
  },
  hand(c, r) { c.save(); c.translate(SW * 0.73, 210); c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.ellipse(0, 0, 84, 46, 0, 0, 7); c.stroke(); for (let i = 0; i < 5; i++) { const x = -80 + i * 40; c.beginPath(); c.moveTo(x, 20); c.quadraticCurveTo(x - 34 + i * 17, 40, x - 26 + i * 13, 76); c.lineTo(x - 34 + i * 17, 150); c.stroke(); } c.beginPath(); c.moveTo(60, -28); c.lineTo(104, -74); c.moveTo(20, -44); c.lineTo(44, -96); c.stroke(); c.restore(); hand(c, "*torn off here*", SW * 0.62, 96, 36, 2, r); hand(c, "whose?", SW * 0.68, 420, 54, 3, r); },
};
let atlas = null;
const picture = () => atlas ??= paint(S, S, (c) => {
  c.fillStyle = "#6a6250"; c.fillRect(0, 0, S, S);
  PAGES.forEach((p, i) => {
    const x = (i % 4) * LW, y = Math.floor(i / 4) * LH, r = dice(i * 7 + 3); cells.push([x, y, LW, LH]);
    sheetOf(c, x, y, LW, LH, r, 52); c.save(); if (p.lines && !p.head) { c.beginPath(); c.rect(0, 0, LW, 40); c.rect(0, 225, LW, LH); c.clip(); } spill(c, LW, LH, r, p.mad); c.restore(); // the loudest words stay readable
    if (p.big) { p.big.forEach((s, k) => { for (let n = 0; n < 7; n++) { c.save(); c.translate(LW / 2 + (r() - 0.5) * 12, 200 + k * 190 + (r() - 0.5) * 12); c.rotate((r() - 0.5) * 0.06 - 0.05); write(c, s, 0, 0, 240, n % 3 ? RED : "#2a0806", HAND); c.restore(); } }); }
    if (p.head) { hand(c, p.head, 36, 84, 84, p.mad, r); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(32, 100); c.lineTo(300, 96 + r() * 8); c.stroke(); }
    p.lines?.forEach((s, k) => hand(c, s, 32 + (r() - 0.5) * p.mad * 10, (p.head ? 178 : 120) + k * 78, 55 + p.mad * 2, p.mad, r));
    DRAW[p.draw]?.(c, r); c.restore();
  });
  SPREADS.forEach((p, i) => {
    const x = i * SW, y = LH * 2, r = dice(i * 11 + 50); cells.push([x, y, SW, SH]);
    sheetOf(c, x, y, SW, SH, r, 44); spill(c, SW, SH, r, p.mad + 1);
    const g = c.createLinearGradient(SW / 2 - 40, 0, SW / 2 + 40, 0); g.addColorStop(0, "rgba(40,26,10,0)"); g.addColorStop(0.5, "rgba(30,18,8,.6)"); g.addColorStop(1, "rgba(40,26,10,0)"); c.fillStyle = g; c.fillRect(SW / 2 - 40, 0, 80, SH);
    [p.left, p.right].forEach((side, n) => side?.forEach((s, k) => hand(c, s, 24 + n * SW / 2, 76 + k * 66, 43, p.mad, r))); DRAW[p.draw]?.(c, r); c.restore();
  });
});
let look;
// A sheet of paper, w wide and d deep, lying at y = 0. n = which page: 0 to 7 are loose pages, 8 to 10 are open books
export function page(n, w, d, curl = 0.05) {
  look ??= mat("#d8d2c4", 0.92, { map: picture(), kind: "paper", side: THREE.DoubleSide });
  const [x, y, cw, ch] = cells[n], g = new THREE.PlaneGeometry(w, d, 14, 14).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i) / w + 0.5, b = p.getZ(i) / d + 0.5; p.setY(i, 0.02 + curl * (Math.max(0, Math.abs(a - 0.5) * 2 - 0.6) ** 2 * 2 * (n % 2 ? a : b) + 0.12 * Math.sin(a * 7 + n) * Math.sin(b * 5))); uv.setXY(i, (x + 3 + uv.getX(i) * (cw - 6)) / S, 1 - (y + 3 + (1 - uv.getY(i)) * (ch - 6)) / S); }
  g.computeVertexNormals();
  return new THREE.Mesh(g, look);
}

// The table of elements: worn, stained, with a few circled in red
const EL = "H .. .. .. .. .. .. .. .. .. .. .. .. .. .. .. .. He Li Be .. .. .. .. .. .. .. .. .. .. B C N O F Ne Na Mg .. .. .. .. .. .. .. .. .. .. Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og".split(" ");
export const table = () => paint(1024, 684, (c, w, h) => {
  const r = dice(31), u = w / 19, hue = ["#a8503c", "#b98a3a", "#5f7f86", "#6f8a4a", "#8a6a94", "#4f7a6a"]; c.fillStyle = "#c4b78e"; c.fillRect(0, 0, w, h); write(c, "PERIODIC TABLE OF THE ELEMENTS", w / 2, 40, 30, "#2a2418", MONO, "center", 700);
  EL.forEach((s, i) => { if (s === "..") return; const x = (i % 18 + 0.5) * u, y = 76 + Math.floor(i / 18) * u * 1.45; c.fillStyle = hue[(i % 18 * 5 + Math.floor(i / 18)) % 6]; c.globalAlpha = 0.5 + r() * 0.25; c.fillRect(x + 1, y + 1, u - 2, u * 1.45 - 3); c.globalAlpha = 1; write(c, s, x + u / 2, y + u * 0.8, 24, "#1a140c", MONO, "center", 700); });
  spill(c, w, h, r, 1);
  for (const [i, words] of [[EL.indexOf("P"), "it glows"], [EL.indexOf("At"), "eats it"], [EL.indexOf("K"), "stops the heart"], [EL.indexOf("Er") < 0 ? EL.indexOf("Ds") : 0, "NO"]]) { const x = (i % 18 + 1) * u, y = 76 + (Math.floor(i / 18) + 0.5) * u * 1.45; c.strokeStyle = "#a5140c"; c.lineWidth = 6; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x + r() * 5, y + r() * 5, u * 0.72, u * 0.92, r(), 0, 7); c.stroke(); } write(c, words, x - 20, y - u * 1.2, 46, "#a5140c", HAND); }
  c.strokeStyle = "rgba(74,38,10,.55)"; c.lineWidth = 13; c.beginPath(); c.arc(w * 0.3, h * 0.72, 84, 0.3, 6); c.stroke();
});

// Written straight on the bench in marker: [x, z, size, turn, words, colour]
export const SCRAWL = [
  [-37, -8.4, 1.5, 36, "H2SO4 + skin = ?"], [-27, 8.4, 1.3, 30, "wash your hands"], [-27.4, 9.8, 1.3, 26, "wash your hands"], [-26.8, 11.2, 0, 0, ""],
  [-14, 10.4, 1.5, 38, "C8H10 + 2 eyes -> it sees"], [-3, 19.4, 1.6, 34, "one light = one life"], [11, 10, 0, 0, ""],
  [-3.6, -7.2, 1.8, 40, "IT BREATHES", 1], [21, -8.6, 2.1, 32, "IT'S STILL ALIVE", 1], [20.8, -18.4, 1.5, 34, "one jar left. it is duck sized", 1], [36.4, -1.4, 1.7, 44, "don't look at the jars", 1], [27.6, -18.6, 2, 30, "DON'T FEED IT AFTER DARK", 1], [36, 9.6, 1.6, 40, "this way out", 1],
];
