import * as THREE from "three";
import { noShadow, shadowEgg, mat, led, place, turn, box, cyl, ball, donut, lathe, tube, paint, write, dice, HAND, MONO } from "./kit.js";
import { jars, glassware, sculpt } from "./vessels.js";
import { organJars } from "./organs.js";
import { wrapped, labelLook } from "./labels.js";
import { stands } from "./stands.js";
import { brokenThermometer } from "./thermometer.js";
import { page, table } from "./papers.js";
import { jug } from "./jug.js";
import { bookStairs, grimoire, tornPage } from "./textbooks.js";
import { part } from "../core/slots.js";
import { examinerBody, TALL } from "../boss/examiner-body.js";

// Everything that stands or lies on the lab bench. A file public/models/<kind>.glb replaces any of these with no code changes.
// Jars, flasks and tubes are in vessels.js, pages in papers.js, solid bodies in lab-shapes.js. Things to find are in lab-finds.js
const PI = Math.PI;
const M = {
  enamel: mat("#cfcabb", 0.28, { kind: "ceramic", clearcoat: 0.8, clearcoatRoughness: 0.12 }), rim: mat("#1f3a5c", 0.35, { kind: "ceramic", clearcoat: 0.8, clearcoatRoughness: 0.12 }), cream: mat("#a9a288", 0.5, { kind: "painted" }),
  steel: mat("#aeb2b4", 0.3, { metalness: 0.88, kind: "metal" }), iron: mat("#4a3226", 0.75, { metalness: 0.35, kind: "painted" }), brass: mat("#a5803c", 0.4, { metalness: 0.75, kind: "brass" }), black: mat("#121315", 0.35, { kind: "painted", clearcoat: 0.5, clearcoatRoughness: 0.2 }),
  rust: mat("#6b3a1e", 0.92, { metalness: 0.15, kind: "clay" }), soot: mat("#2a2119", 0.8, { metalness: 0.5, kind: "metal" }), hole: mat("#050404", 1),
  rubber: mat("#1b1c1e", 0.85, { kind: "rubber" }), terra: mat("#7d3f2a", 0.85, { kind: "rubber" }), wood: mat("#7a5230", 0.8, { kind: "card" }), woodDark: mat("#4e321c", 0.85, { kind: "card" }), card: mat("#9a7448", 0.95, { kind: "card" }), pages: mat("#c9b88e", 0.95, { kind: "pages" }),
  jug: mat("#2c1509", 0.22, { kind: "ceramic", clearcoat: 0.9, clearcoatRoughness: 0.1 }), nitrile: mat("#3d78a8", 0.42, { kind: "rubber" }), cork: mat("#a87a48", 0.95, { kind: "clay" }), dark: mat("#24272a", 0.6, { kind: "plastic" }), white: mat("#d6d2c6", 0.4, { kind: "plastic" }),
  wax: mat("#26282a", 0.55, { kind: "rubber" }), wet: mat("#5a0403", 0.08, { clearcoat: 1, clearcoatRoughness: 0.04 }), frog: mat("#7d8a58", 0.35, { kind: "flesh", clearcoat: 0.6, clearcoatRoughness: 0.2 }),
};
const keep = (o, name) => { o.userData.keep = true; if (name) o.name = name; return o; };
const heap = (w, h, parts, m) => parts.map(([x, y, z, r]) => place(ball(r * w, m), x * w, y * h, z * w));
const words = (w, h, lines, { bg = null, color = "#d8c48a", font = MONO, size = 60, weight = "700" } = {}) => { // a flat piece with text on it
  const map = paint(512, Math.max(32, Math.round(512 * h / w)), (c, W, H) => { if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H); } lines.forEach((s, i) => write(c, s, W / 2, H * (i + 0.5) / lines.length, size, color, font, "center", weight)); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat("#ffffff", 0.75, { map, transparent: !bg, kind: "paper" }));
};
let plateMap; const facePlate = () => (plateMap ??= paint(416, 544, (c, W, H) => { // brushed steel: scratches, grime round the edges, ON and OFF stamped in it
  const r = dice(17); c.fillStyle = "#a3a29a"; c.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() < 0.5 ? "255,255,250" : "30,26,20"},${r() * 0.07})`; c.fillRect(0, r() * H, W, 1 + r()); }
  for (let i = 0; i < 70; i++) { c.strokeStyle = r() < 0.6 ? `rgba(245,240,225,${0.15 + r() * 0.5})` : `rgba(40,26,14,${r() * 0.6})`; c.lineWidth = 0.5 + r() * 1.4; const x = r() * W, y = r() * H, a = r() * 7, l = 10 + r() ** 3 * 220; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  for (let i = 0; i < 46; i++) { const e = r() * 4 | 0, k = r(), x = e < 2 ? k * W : (e - 2) * W, y = e < 2 ? e * H : k * H, q = 20 + r() * 80, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(60,28,8,${0.2 + r() * 0.4})`); g.addColorStop(1, "rgba(60,28,8,0)"); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
  write(c, "ON", W * 0.13, H * 0.44, 34, "#1c1812", MONO, "center", 800); write(c, "OFF", W * 0.13, H * 0.68, 34, "#1c1812", MONO, "center", 800); c.fillStyle = "rgba(96,8,5,.7)"; for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(W * (0.6 + r() * 0.4), H * (0.7 + r() * 0.3), 1 + r() ** 3 * 18, 0, 7); c.fill(); }
}));
const NITRILE = mat("#c4ccd4", 0.36, { vertexColors: true, kind: "cover", clearcoat: 0.45, clearcoatRoughness: 0.28 });
const bare = (g) => { if (!g.attributes.edge) g.setAttribute("edge", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); };
const slotWeight = (r, h, grams) => { // a disc with a slit, so it slides on to the hanger
  const s = new THREE.Shape(), a = 0.13 / r, b = Math.min(0.06, h * 0.2); s.absarc(0, 0, r - b, a, PI * 2 - a, false); s.lineTo(0, -0.13); s.absarc(0, 0, 0.13, -PI / 2, PI / 2, true); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 40 }).rotateX(-PI / 2).translate(0, b, 0), t = words(r * 0.95, r * 0.42, [grams + " g"], { color: "#1c1206", size: 150 });
  return new THREE.Group().add(new THREE.Mesh(g, M.brass), turn(place(t, 0, h + 0.008, r * 0.6), -PI / 2));
};
const drip = (pts, r = 0.1) => tube(pts, r, M.wet, 20);

export const labBuild = {
  ...stands, thermometer: () => brokenThermometer(),
  ...jars, headJar: organJars.headJar, flask: glassware.flask, beaker: glassware.beaker, flaskDown: glassware.flaskDown, tubeRack: glassware.tubeRack, petriDish: glassware.petriDish,
  dissectionTray: ([w, h, d]) => [place(box(w, 0.36, d, M.wax, 0.1), 0, 0.22, 0), ...[-1, 1].flatMap((s) => [turn(place(box(w, h, 0.2, M.steel, 0.08), 0, h / 2, s * d / 2), s * 0.16), turn(place(box(0.2, h, d, M.steel, 0.08), s * w / 2, h / 2, 0), 0, 0, -s * 0.16)]), place(cyl(2.4, 2.5, 0.05, M.wet), 0.4, 0.42, 0.3)],
  notebook: ([w, h, d], { page: n = 8 } = {}) => [place(box(w + 0.3, 0.08, d + 0.3, M.woodDark, 0.03), 0, 0.04, 0), ...[-1, 1].map((s) => turn(place(box(w / 2, h * 0.7, d, M.pages, 0.06), s * w / 4, h * 0.6, 0), 0, 0, s * 0.015)), place(page(n, w * 0.98, d * 0.97, 0.03), 0, h * 0.98, 0)],
  fieldBook: ([w, h, d]) => [place(box(w + 0.24, 0.07, d + 0.24, M.woodDark, 0.03), 0.03, 0.035, 0), place(box(w, h - 0.1, d, M.pages, 0.04), 0, h / 2 + 0.02, 0)], // the page itself, and what it does: fieldbook.js
  leaflet: ([w, , d], { page: n = 0 } = {}) => [page(n, w, d)],
  periodicTable: ([w, h, d]) => { // laminated, and one corner has come up
    const g = new THREE.PlaneGeometry(w, d, 24, 16).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.5 * Math.max(0, p.getX(i) / w + p.getZ(i) / d - 0.62) ** 1.6 * 2.4 + 0.012 * Math.sin(p.getX(i) * 1.7)); g.computeVertexNormals();
    return [place(new THREE.Mesh(g, mat("#d8d4c8", 0.35, { map: table(), kind: "paper", side: THREE.DoubleSide, clearcoat: 0.7, clearcoatRoughness: 0.22 })), 0, h + 0.01, 0)];
  },
  // Cast iron that has been wet for years
  ringStand: ([w, h, d]) => {
    const boss = (y, z = 0) => [place(box(0.62, 0.62, 0.62, M.rust, 0.12), -w * 0.36, y, z), turn(place(cyl(0.1, 0.1, 0.7, M.brass), -w * 0.36 - 0.55, y, z), 0, 0, PI / 2), turn(place(box(0.1, 0.62, 0.24, M.brass, 0.05), -w * 0.36 - 0.92, y, z), 0.5)]; // holds an arm, with a wing screw
    const jaw = (s) => tube([[0.35, h * 0.8, 2.2], [0.7, h * 0.8, 2.4 + s * 0.62], [1.15, h * 0.8, 2.4 + s * 0.62], [1.5, h * 0.8, 2.4 + s * 0.3]], 0.11, M.rust, 16);
    return [place(box(w, 0.36, d, M.iron, 0.12), 0, 0.18, 0), place(box(w * 0.92, 0.2, d * 0.86, M.rust, 0.09), 0, 0.42, 0), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => place(cyl(0.2, 0.2, 0.16, M.iron), x * w * 0.4, 0.5, z * d * 0.36))), place(cyl(0.42, 0.52, 0.5, M.iron), -w * 0.36, 0.7, 0), place(cyl(0.2, 0.2, h, M.rust), -w * 0.36, h / 2, 0), place(ball(0.24, M.iron, 16), -w * 0.36, h, 0),
      ...boss(h * 0.45), ...boss(h * 0.8), ...[0.45, 0.8].map((k) => tube([[-w * 0.36, h * k, 0], [-w * 0.16, h * k, 1], [0.35, h * k, k > 0.5 ? 2.2 : 1.7]], 0.13, M.iron, 14)), jaw(1), jaw(-1), turn(place(donut(1.05, 0.13, M.rust), 1, h * 0.45, 2.4), PI / 2), ...glassware.globe(3, 1.9).map((o) => { o.position.x += 1; o.position.y += h * 0.6; o.position.z += 2.4; return o; })];
  },
  // Brass, gone dark. Soot at the top, rust at the foot
  burner: ([w, h]) => [lathe([[0, 0], [w * 0.49, 0], [w * 0.5, 0.1], [w * 0.47, 0.24], [w * 0.3, 0.42], [w * 0.2, 0.62], [0, 0.62]], M.rust), lathe([[0.3, 0.55], [0.36, 0.6], [0.36, 0.84], [0.5, 0.88], [0.52, 1.44], [0.46, 1.52], [0.32, 1.56], [0.3, h - 0.7], [0.3, h - 0.62]], M.brass), lathe([[0.3, h - 0.62], [0.31, h - 0.3], [0.38, h - 0.26], [0.38, h - 0.06], [0.33, h], [0.27, h], [0.25, h - 0.5]], M.soot),
    ...[0.2, 1.8, 3.4, 5].map((a) => { const hole = ball(0.13, M.hole, 14); hole.scale.set(0.75, 1.35, 0.3); return turn(place(hole, Math.sin(a) * 0.51, 1.17, Math.cos(a) * 0.51), 0, a); }), ...Array.from({ length: 16 }, (_, i) => place(cyl(0.035, 0.035, 0.5, M.brass, 8), Math.cos(i * PI / 8) * 0.51, 1.15, Math.sin(i * PI / 8) * 0.51)),
    turn(place(cyl(0.17, 0.17, 0.7, M.brass), 0.55, 0.7, 0), 0, 0, PI / 2), ...[0.7, 0.86, 1.02].map((x) => turn(place(cyl(0.23, 0.17, 0.12, M.brass), x, 0.7, 0), 0, 0, PI / 2)), turn(place(cyl(0.1, 0.1, 0.5, M.brass), -0.45, 0.7, 0.1), 0, 0, PI / 2), turn(place(cyl(0.26, 0.26, 0.12, M.brass), -0.72, 0.7, 0.1), 0, 0, PI / 2), tube([[0.75, 0.7, 0], [1.5, 0.62, -0.1], [2.5, 0.22, -0.9], [3, 0.18, -3], [1.6, 0.18, -6.4], [2.4, 0.18, -9.6], [2.6, -0.2, -11.4]], 0.18, M.terra, 70)],
  // Glazed white, with a dried crust inside. It was not used for salt
  mortar: ([w, h]) => {
    const map = paint(1024, 512, (c, W, H) => { // left to right = around, bottom to top = up the outside, then down the inside
      const q = dice(12); c.fillStyle = "#dcd8ca"; c.fillRect(0, 0, W, H); const rim = H * 0.27;
      const g = c.createLinearGradient(0, 0, 0, rim); g.addColorStop(0, "#2c0503"); g.addColorStop(0.55, "#5e1408"); g.addColorStop(0.8, "rgba(120,70,30,.55)"); g.addColorStop(1, "rgba(150,110,60,0)"); c.fillStyle = g; c.fillRect(0, 0, W, rim);
      for (let i = 0; i < 260; i++) { c.fillStyle = q() < 0.6 ? "rgba(60,10,4,.55)" : "rgba(170,130,70,.4)"; c.beginPath(); c.ellipse(q() * W, q() ** 1.4 * rim, 2 + q() * 16, 1 + q() * 7, 0, 0, 7); c.fill(); }
      for (let i = 0; i < 9; i++) { const x = q() * W, l = H * (0.1 + q() ** 2 * 0.55), s = 5 + q() * 9; c.fillStyle = "rgba(92,12,6,.85)"; c.beginPath(); c.moveTo(x - s, rim * 0.8); c.quadraticCurveTo(x - s * 0.4, rim + l * 0.5, x - s * 0.5, rim + l); c.arc(x, rim + l, s * 0.6, PI, 0, true); c.quadraticCurveTo(x + s * 0.4, rim + l * 0.5, x + s, rim * 0.8); c.fill(); }
      c.lineWidth = 1.2; for (let i = 0; i < 26; i++) { let x = q() * W, y = rim + q() * (H - rim); c.strokeStyle = `rgba(90,60,30,${0.15 + q() * 0.3})`; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 8; k++) c.lineTo(x += (q() - 0.5) * 60, y += (q() - 0.3) * 24); c.stroke(); }
    });
    const bowl = lathe([[0, 0], [w * 0.29, 0], [w * 0.32, 0.12], [w * 0.29, 0.3], [w * 0.27, 0.42], [w * 0.38, h * 0.36], [w * 0.45, h * 0.6], [w * 0.485, h * 0.86], [w * 0.5, h * 0.98], [w * 0.48, h * 1.01], [w * 0.44, h * 0.98], [w * 0.41, h * 0.8], [w * 0.34, h * 0.52], [w * 0.2, h * 0.36], [0, h * 0.32]], mat("#ffffff", 0.22, { map, kind: "ceramic", clearcoat: 0.8, clearcoatRoughness: 0.12 }));
    const p = bowl.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), k = Math.max(0, Math.cos(Math.atan2(z, x) - 2.6)) ** 14 * Math.max(0, y / h - 0.72) * 2.2; p.setXYZ(i, x * (1 + k * 0.5), y - k * 0.12, z * (1 + k * 0.5)); } bowl.geometry.computeVertexNormals(); // the lip you pour from
    const pestle = new THREE.Group().add(lathe([[0, -1.3], [0.34, -1.2], [0.46, -0.92], [0.4, -0.55], [0.24, -0.1], [0.23, 0.9], [0.3, 1.25], [0.24, 1.5], [0, 1.56]], M.enamel), lathe([[0, -1.31], [0.35, -1.21], [0.475, -0.92], [0.42, -0.62]], M.wet)); pestle.scale.setScalar(h * 0.5);
    return [bowl, turn(place(pestle, w * 0.12, h * 1.02, 0.1), 0.1, 0, -0.72), place(cyl(w * 0.3, w * 0.24, 0.1, M.wet), 0, h * 0.46, 0), ...heap(w, h, [[-0.14, 0.52, 0.12, 0.05], [-0.05, 0.54, 0.17, 0.045], [-0.18, 0.52, 0, 0.04], [0.02, 0.52, 0.2, 0.035]], mat("#cdbb8a", 0.4, { kind: "tooth" }))]; // teeth, half ground
  },
  // Old brass and black iron, with something red still on the glass
  // The Examiner, asleep (boss/examiner-body.js). Its eyes are shut. For now
  microscope: ([, h]) => {
    const b = examinerBody({ changes: false }), k = h / TALL; b.look(9, 0, null, { shut: 1, glow: 0 }); b.eyes.forEach((e, i) => { e.eye.name = `examiner-eye-${i}`; }); b.root.scale.setScalar(k); b.root.userData.body = b;
    const mark = (n, x, y, z) => keep(place(new THREE.Object3D(), x * k, y * k, z * k), n);
    return [b.root, mark("dripFrom", 0.02, 5.95, 1.86), mark("dripTo", 0.02, 5.3, 2.2), shadowEgg(0, h * 0.36, 0, [0.2, 0.2, 0.2])];
  },
  skull: ([, , d]) => { // lies on the back of its head and stares at the ceiling. d = how long it is from crown to chin
    const s = sculpt("skull", d, mat("#ffffff", 0.5, { vertexColors: true, kind: "hatchBone" })), o = new THREE.Group().add(s); s.position.y = -d * 0.5;
    turn(o, -1.02, 0.1, 0.06); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o, true); o.position.set(0, 0.015 - b.min.y, -(b.min.z + b.max.z) / 2); // sits exactly on what is under it
    return [noShadow(keep(o)), shadowEgg(0, 1.8, 0, [1.55, 1.7, 2.2])];
  },
  organTray: ([w, h, d], extras = {}) => organJars.organTray([w, h, d], { ...extras, tray: [place(box(w, 0.24, d, M.enamel, 0.1), 0, 0.14, 0), ...[-1, 1].flatMap((s) => [turn(place(box(w, h, 0.16, M.enamel, 0.07), 0, h / 2, s * d / 2), s * 0.2), turn(place(box(0.16, h, d, M.enamel, 0.07), s * w / 2, h / 2, 0), 0, 0, -s * 0.2), place(box(w + 0.3, 0.14, 0.2, M.rim, 0.06), 0, h, s * (d / 2 + 0.1)), place(box(0.2, 0.14, d + 0.3, M.rim, 0.06), s * (w / 2 + 0.1), h, 0)]), place(box(w * 0.94, 0.1, d * 0.92, M.wet, 0.04), 0, 0.31, 0), drip([[w * 0.1, h, d * 0.5], [w * 0.11, h * 0.9, d * 0.56], [w * 0.1, h * 0.3, d * 0.55], [w * 0.13, 0.05, d * 0.7]], 0.14), drip([[-w * 0.3, h, d * 0.5], [-w * 0.3, h * 0.8, d * 0.56], [-w * 0.31, h * 0.35, d * 0.55]], 0.1)] }),
  centrifuge: ([w, h], { art } = {}) => { // a drum you can stand on. It was still turning when they left
    const r = w / 2;
    return [lathe([[0, 0], [r * 0.94, 0], [r, 0.16], [r, h * 0.8], [r * 0.97, h * 0.86], [0, h * 0.86]], M.cream), lathe([[0, h * 0.86], [r * 0.95, h * 0.86], [r * 0.96, h * 0.93], [r * 0.9, h], [0, h]], M.steel), ...[0, 2.1, 4.2].map((a) => place(cyl(0.24, 0.24, 0.12, M.brass), Math.cos(a) * r * 0.8, h, Math.sin(a) * r * 0.8)), wrapped("centrifuge", art, [4.6, 1.5], r, { angle: 0.35, y: h * 0.46, tilt: 0.035, lift: 0.11, corner: 0.34, crease: 0.18 }),
      ...[1.25, 1.55].map((a) => turn(place(cyl(0.34, 0.34, 0.3, M.dark), Math.sin(a) * r, h * 0.42, Math.cos(a) * r), PI / 2, 0, -a)), ...[-0.8, -0.52, 1.28, 1.9].map((a, i) => drip([[Math.sin(a) * r * 0.97, h * 0.9, Math.cos(a) * r * 0.97], [Math.sin(a) * r * 1.02, h * 0.82, Math.cos(a) * r * 1.02], [Math.sin(a) * r * 1.02, h * (0.6 - i * 0.16), Math.cos(a) * r * 1.02], [Math.sin(a + 0.01) * r * 1.02, h * (0.5 - i * 0.15), Math.cos(a + 0.01) * r * 1.02]], 0.1))];
  },
  // Somebody nailed it shut. Two holes to breathe through
  crate: ([w, h, d]) => {
    const n = 4, out = [place(box(w - 0.4, h - 0.3, d - 0.4, mat("#070505", 1), 0.05), 0, h / 2 - 0.1, 0)], r = dice(6);
    for (let i = 0; i < n; i++) { const y = (i + 0.5) * (h - 0.3) / n, t = (h - 0.3) / n - 0.13; for (const s of [-1, 1]) out.push(turn(place(box(w, t, 0.22, i % 2 ? M.wood : M.woodDark, 0.05), 0, y, s * (d / 2 - 0.1)), 0, 0, (r() - 0.5) * 0.02), place(box(0.22, t, d, i % 2 ? M.woodDark : M.wood, 0.05), s * (w / 2 - 0.1), y, 0)); }
    for (let i = 0; i < 5; i++) out.push(place(box(w, 0.26, d / 5 - 0.08, i % 2 ? M.wood : M.woodDark, 0.05), 0, h - 0.13, (i - 2) * d / 5));
    for (const x of [-1, 1]) for (const z of [-1, 1]) out.push(place(box(0.45, h - 0.2, 0.45, M.woodDark, 0.06), x * (w / 2 - 0.2), h / 2 - 0.1, z * (d / 2 - 0.2)));
    out.push(place(words(w * 0.72, h * 0.36, ["LIVE SPECIMEN", "do not feed"], { color: "#b9a06c", size: 62 }), 0, h * 0.58, d / 2 + 0.03));
    for (const x of [-0.5, 0.45]) out.push(keep(place(ball(0.13, led("#ff5a2a", 0.5), 12), x, h * 0.245, d / 2 - 0.14), "peek")); // they are not always there
    return out;
  },
  ruler: ([w, h, d]) => { const map = paint(1024, 256, (c, W, H) => { c.fillStyle = "#b9bcbc"; c.fillRect(0, 0, W, H); for (let i = 0; i <= 300; i++) { c.fillStyle = "#17191a"; const l = i % 10 ? (i % 5 ? 26 : 40) : 62; c.fillRect(i / 300 * W, 0, 2, l); } for (let i = 1; i < 30; i++) write(c, `${i}`, i / 30 * W, 88, 28, "#17191a"); write(c, "it is longer than yesterday", W * 0.5, 190, 60, "#7a0d08", HAND); }); return [place(box(w, h, d, M.steel, 0.04), 0, h / 2, 0), place(turn(new THREE.Mesh(new THREE.PlaneGeometry(w * 0.99, d * 0.97), mat("#ffffff", 0.35, { map, metalness: 0.6, kind: "metal" })), -PI / 2), 0, h + 0.012, 0)]; },
  bookStairs, grimoire, tornPage,
  whiteBeaker: ([w, h]) => [lathe([[0, 0], [w * 0.45, 0], [w * 0.48, 0.08], [w * 0.5, h], [w * 0.55, h + 0.04], [w * 0.5, h + 0.06], [w * 0.46, h - 0.05], [w * 0.44, 0.14], [0, 0.14]], M.enamel), place(cyl(w * 0.45, w * 0.45, 0.05, M.wet), 0, h * 0.7, 0), drip([[w * 0.47, h + 0.02, 0.1], [w * 0.54, h * 0.9, 0.12], [w * 0.52, h * 0.4, 0.12]], 0.07)],
  pillBottle: ([w, h], { label = "pill-1", art } = {}) => [lathe([[0, 0], [w * 0.47, 0], [w / 2, 0.08], [w / 2, h * 0.7], [w * 0.4, h * 0.76]], M.white), place(cyl(w * 0.45, w * 0.45, h * 0.24, M.dark), 0, h * 0.87, 0), wrapped(label, art, [w * PI * 0.44, h * 0.38], w * 0.5, { y: h * 0.37, lift: 0.03, corner: 0.09 })],
  jug,
  weight: ([w, h], { slotted } = {}) => slotted ? [slotWeight(w / 2, h, slotted)] : [lathe([[0, 0], [w * 0.47, 0], [w / 2, 0.06], [w / 2, h * 0.55], [w * 0.46, h * 0.61], [w * 0.2, h * 0.64], [w * 0.13, h * 0.7], [w * 0.13, h * 0.78], [w * 0.26, h * 0.85], [w * 0.28, h * 0.92], [w * 0.2, h], [0, h]], M.brass)],
  weightStack: ([w, h]) => [lathe([[0, 0], [w * 0.5, 0], [w * 0.51, 0.08], [w * 0.5, 0.2], [0, 0.2]], M.brass), place(cyl(0.1, 0.1, h, M.brass), 0, h / 2, 0), place(donut(0.26, 0.07, M.brass), 0, h + 0.2, 0), ...[[0.5, "500"], [0.44, "200"], [0.38, "100"], [0.31, "50"], [0.24, "20"]].map(([r, g], i) => turn(place(slotWeight(w * r, h * 0.15, g), 0, 0.2 + i * h * 0.16, 0), 0, [0.5, 2.6, -0.7, 1.6, 4][i]))], // slotted, on their hanger
  // The screen is drawn by bench-life.js. It only shows a number when somebody stands on it
  balance: ([w, h, d]) => [place(box(w, h * 0.62, d, M.cream), 0, h * 0.36, 0), place(box(w * 0.94, 0.12, d * 0.9, M.dark, 0.04), 0, h * 0.68, 0), place(cyl(w * 0.4, w * 0.42, 0.14, M.steel, 60), 0, h * 0.93, -d * 0.1), place(cyl(w * 0.3, w * 0.3, h * 0.2, M.dark), 0, h * 0.78, -d * 0.1), turn(place(donut(w * 0.4, 0.05, M.steel), 0, h, -d * 0.1), PI / 2), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => place(cyl(0.26, 0.3, 0.14, M.rubber), x * w * 0.4, 0.07, z * d * 0.4))),
    turn(place(box(w * 0.92, 0.5, 0.16, M.dark, 0.05), 0, h * 0.74, d * 0.45), -0.75), keep(turn(place(new THREE.Mesh(new THREE.PlaneGeometry(w * 0.52, 0.42), new THREE.MeshBasicMaterial({ color: "#ffffff" })), -w * 0.12, h * 0.74 + 0.062, d * 0.45 + 0.064), -0.75), "scaleScreen"), ...[0.24, 0.33, 0.42].map((x, i) => turn(place(cyl(0.12, 0.12, 0.09, i ? M.white : M.wet, 20), w * x, h * 0.74 + 0.07, d * 0.45 + 0.07), PI / 2 - 0.75)), drip([[w * 0.3, h * 0.98, d * 0.2], [w * 0.33, h * 0.8, d * 0.4], [w * 0.34, h * 0.5, d * 0.52], [w * 0.33, 0.05, d * 0.6]], 0.055)],
  powerSwitch: ([w, h, d], { art } = {}) => { // the way out. It fell off the wall and lies on its back
    const top = h * 0.72, plate = mat("#ffffff", 0.42, { map: facePlate(), metalness: 0.72, kind: "metal" }), red = mat("#8f1f16", 0.42, { kind: "plastic", clearcoat: 0.4 }), white = mat("#d8d0bc", 0.6), cap = box(w * 0.42, 0.3, d * 0.34, red, 0.09);
    const rocker = new THREE.Group().add(cap, place(box(w * 0.4, 0.06, 0.05, M.dark, 0.02), 0, 0.14, 0), ...[-1, 1].flatMap((s) => [0.36, 0.42, 0.48].map((k) => place(box(w * 0.34, 0.05, 0.045, red, 0.02), 0, 0.155, s * d * 0.34 * k * 0.98))), place(box(0.045, 0.02, 0.2, white, 0.005), 0, 0.152, -d * 0.085), turn(place(donut(0.095, 0.018, white), 0, 0.152, d * 0.085), PI / 2)); rocker.rotation.x = 0.16;
    const screw = (x, z, a) => { const g = place(new THREE.Group().add(cyl(0.15, 0.17, 0.08, M.steel, 20), place(box(0.24, 0.03, 0.045, M.hole, 0.005), 0, 0.035, 0), place(cyl(0.2, 0.2, 0.02, M.rust, 20), 0, -0.035, 0)), x, top + 0.07, z); g.rotation.y = a; return g; };
    return [place(box(w * 0.92, top, d * 0.92, M.iron, 0.1), 0, top / 2, 0), place(box(w, 0.09, d, M.steel, 0.045), 0, top, 0), turn(place(new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, d * 0.96), plate), 0, top + 0.047, 0), -PI / 2), screw(-w * 0.41, -d * 0.42, 0.4), screw(w * 0.41, -d * 0.42, 1.9), screw(-w * 0.41, d * 0.42, 2.6), screw(w * 0.41, d * 0.42, 1.1),
      place(box(w * 0.54, 0.16, d * 0.44, M.dark, 0.06), 0, top + 0.09, d * 0.06), keep(place(rocker, 0, top + 0.2, d * 0.06), "switch"), place(cyl(0.2, 0.23, 0.12, M.steel, 24), w * 0.3, top + 0.09, -d * 0.3), turn(place(donut(0.17, 0.035, M.brass), w * 0.3, top + 0.15, -d * 0.3), PI / 2), keep(place(ball(0.14, led("#ff2a12"), 16), w * 0.3, top + 0.15, -d * 0.3), "led"), keep(place(box(w * 0.3, 0.04, 0.08, led("#000000", 1), 0.02), 0, top + 0.05, -d * 0.44), "bulb"),
      turn(place(new THREE.Mesh(new THREE.PlaneGeometry(w * 0.56, w * 0.187), labelLook("switch", art)), -w * 0.12, top + 0.058, -d * 0.3), -PI / 2, 0, 0.03), turn(place(cyl(0.2, 0.2, 0.34, M.rubber, 18), 0, 0.2, -d / 2 - 0.1), PI / 2), ...[0, 1, 2].map((i) => turn(place(donut(0.2, 0.035, M.rubber), 0, 0.2, -d / 2 - 0.02 - i * 0.09), 0)),
      tube([[0, 0.2, -d / 2], [0.3, 0.14, -d / 2 - 0.9], [2.8, 0.12, -2.5], [5.2, 0.12, -1.2], [7, 0.12, -0.5], [7.7, -0.2, -0.2], [7.9, -2.6, -0.1]], 0.12, M.rubber, 60), turn(place(box(0.5, 0.1, 0.24, M.steel, 0.04), 4.1, 0.2, -1.85), 0, -0.55)];
  },
  // Image 5: a printed box, torn open. Something wants out
  gloveBox: ([w, h, d]) => {
    const stain = (c, W, H, q, n) => { for (let i = 0; i < n; i++) { const x = q() * W, y = q() * H, s = 2 + q() ** 3 * 34; c.fillStyle = `rgba(${84 + q() * 26 | 0},6,4,.85)`; c.beginPath(); c.ellipse(x, y, s, s * (0.5 + q() * 0.5), q() * 3, 0, 7); c.fill(); if (q() < 0.4) c.fillRect(x - s * 0.2, y, s * 0.4, s * (1 + q() * 4)); } for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(120,96,60,${q() * 0.3})`; c.lineWidth = 1 + q() * 2; c.beginPath(); const x = q() * W, y = q() * H; c.moveTo(x, y); c.lineTo(x + (q() - 0.5) * 120, y + (q() - 0.5) * 60); c.stroke(); } };
    const fingers = (c, x, y, s, a) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.fillStyle = c.strokeStyle = "#7fb0d2"; c.lineCap = "round"; c.beginPath(); c.ellipse(0, 0, 30, 36, 0, 0, 7); c.fill(); c.fillRect(-23, 10, 46, 66); c.lineWidth = 15; for (const [i, u, k] of [[-22, -34, 48], [-8, -10, 62], [8, 8, 60], [23, 32, 46]]) { c.beginPath(); c.moveTo(i, -18); c.lineTo(u, -30 - k); c.stroke(); } c.beginPath(); c.moveTo(-24, 10); c.lineTo(-56, -22); c.stroke(); c.restore(); };
    const face = (a, b, seed, big) => paint(1024, Math.round(1024 * b / a), (c, W, H) => { const q = dice(seed); c.fillStyle = "#cfcabb"; c.fillRect(0, 0, W, H); c.fillStyle = "#2f6796"; c.fillRect(0, H * 0.74, W, H * 0.26); c.fillStyle = "#6f9fc0"; c.fillRect(0, H * 0.69, W, H * 0.05); if (big) { write(c, "NITRILE", 60, H * 0.26, 118, "#24527c", MONO, "left", 800); write(c, "DISPOSABLE GLOVES", 60, H * 0.5, 50, "#24527c", MONO, "left", 600); write(c, "100 pcs", 60, H * 0.87, 54, "#dfe6e4", MONO, "left", 700); c.strokeStyle = "#8f120c"; c.lineWidth = 7; c.beginPath(); c.moveTo(54, H * 0.89); c.lineTo(290, H * 0.84); c.stroke(); write(c, "99", 330, H * 0.86, 120, "#c22a1c", HAND, "left"); fingers(c, W * 0.8, H * 0.52, H / 260, 0.35); } else fingers(c, W / 2, H * 0.42, H / 300, -0.2); stain(c, W, H, q, 16); });
    const top = paint(1024, Math.round(1024 * d / w), (c, W, H) => { const q = dice(5); c.fillStyle = "#cfcabb"; c.fillRect(0, 0, W, H); c.fillStyle = "#6f9fc0"; c.fillRect(0, H * 0.9, W, H * 0.04); for (const [k, col] of [[1.12, "#9a7a4c"], [1.05, "#e2dccb"], [1, "#060504"]]) { const z = dice(8); c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 44; i++) { const a = i / 44 * PI * 2, s = k * (0.86 + (i % 44 ? z() : 0.5) * 0.24); c.lineTo(W * 0.5 + Math.cos(a) * W * 0.34 * s, H * 0.52 + Math.sin(a) * H * 0.36 * s); } c.fill(); } stain(c, W, H, q, 12); }); // cardboard, white paper, then black
    const print = (map) => mat("#ffffff", 0.75, { map, kind: "paper" }), side = (a, b, m) => new THREE.Mesh(new THREE.PlaneGeometry(a, b), m), s = 0.97, ends = print(face(d, h, 9));
    const out = new THREE.Group().add(part("gloveheap") ? new THREE.Mesh(part("gloveheap"), NITRILE) : new THREE.Group()); out.children[0].userData.keep = true; if (out.children[0].isMesh) bare(out.children[0].geometry);
    const flap = (x, z, a, t) => turn(place(box(1.1, 0.05, 0.7, M.card, 0.02), x, h + 0.14, z), t, a, 0);
    return [place(box(w, h, d, M.card, 0.07), 0, h / 2, 0), place(side(w * s, h * s, print(face(w, h, 4, true))), 0, h / 2, d / 2 + 0.012), turn(place(side(w * s, h * s, print(face(w, h, 6, true))), 0, h / 2, -d / 2 - 0.012), 0, PI), turn(place(side(d * s, h * s, ends), w / 2 + 0.012, h / 2, 0), 0, PI / 2), turn(place(side(d * s, h * s, ends), -w / 2 - 0.012, h / 2, 0), 0, -PI / 2), turn(place(side(w * s, d * s, print(top)), 0, h + 0.012, 0), -PI / 2),
      flap(-2.1, 0.5, 1.3, 0.5), flap(1.9, -0.9, -0.7, -0.6), flap(2, 0.8, 2.2, 0.4), keep(place(out, 0, h + 0.05, 0.02)), drip([[-0.6, h - 1.1, d / 2 + 0.3], [-0.6, h - 1.5, d / 2 + 0.12], [-0.58, 0.05, d / 2 + 0.06], [-0.5, 0.04, d / 2 + 0.5]], 0.07)];
  },
  glove: ([, , d], { look = "glove", flip } = {}) => { const g = part(look); if (!g) return []; bare(g); const m = new THREE.Mesh(g, NITRILE), o = new THREE.Group().add(m); m.userData.keep = true; m.scale.set(flip ? -d / 4.4 : d / 4.4, d / 4.4, d / 4.4); return [keep(o)]; },
  stopper: ([w, h], { turn: a = 0 } = {}) => [lathe([[0, 0], [w * 0.46, 0], [w * 0.49, 0.05], [w * 0.4, h - 0.05], [w * 0.36, h], [0, h]], a % 80 ? M.rubber : M.terra), place(cyl(w * 0.09, w * 0.09, 0.02, M.hole, 14), 0, h - 0.004, 0)],
};
