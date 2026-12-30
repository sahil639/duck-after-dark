import * as THREE from "three";
import { alive } from "../render/alive.js";
import { mat, place, turn, box, cyl, donut, ball, bake, dice, edged, noShadow, paint } from "../world/kit.js";

// The body of The Examiner, boss of level 2: an old brass microscope that somebody mended with skin. 16 units tall, +z is its front.
// The same body stands on the bench, asleep (world/lab.js), hunts in the boss fight (boss/examiner.js) and does the jump scares (monsters/examiner.js).
// Measured from the two turnaround sheets: 36 pixels = 1 unit. Moving parts:
//   root > hop > foot, stage, upper + jaw (only when it has changed) and head (the arm leans on the bolt) > rack (slides) > turret (turns)
const PI = Math.PI, { lerp, clamp, damp } = THREE.MathUtils, V = (...n) => new THREE.Vector3(...n);
export const TALL = 16, ASLEEP = 9.42; // ASLEEP = how high it is while it is only a microscope on the bench
const iron = mat("#1d2023", 0.42, { metalness: 0.25, kind: "castiron" }), brass = mat("#8a6a36", 0.42, { metalness: 0.8, kind: "oldbrass" }), dark = mat("#4a3a22", 0.5, { metalness: 0.75, kind: "oldbrass" }), steel = mat("#9b9c98", 0.3, { metalness: 0.9, kind: "metal" });
const hose = mat("#0c0c0d", 0.4, { kind: "rubber" }), thread = mat("#0d0907", 0.8), sore = mat("#7a1a1a", 0.25, { clearcoat: 0.8, clearcoatRoughness: 0.15 }), ooze = mat("#5a2a04", 0.06, { clearcoat: 1, clearcoatRoughness: 0.03 }), ivory = mat("#c4b590", 0.45, { kind: "tooth" }), hole = mat("#040303", 1), GUM = mat("#3a1410", 0.3, { clearcoat: 0.6, clearcoatRoughness: 0.2 });
const keep = (o, name) => { o.userData.keep = true; if (name) o.name = name; return o; };
const bare = (g) => (g.attributes.edge ? g : g.setAttribute("edge", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)));
const alongZ = (o) => { o.geometry.rotateX(PI / 2); return o; }, alongX = (o) => { o.geometry.rotateZ(PI / 2); return o; };

// A round grip with a milled edge
function milled(r, h, m, teeth = 60) {
  const pts = [[0, -h / 2], [r * 0.94, -h / 2], [r, -h / 2 + 0.05], [r, h / 2 - 0.05], [r * 0.94, h / 2], [0, h / 2]], g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), teeth * 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const row = i % pts.length, col = Math.floor(i / pts.length), k = (row === 2 || row === 3) && col % 2 ? 0.965 : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  const flat = g.toNonIndexed(); flat.computeVertexNormals();
  return new THREE.Mesh(edged(flat), m);
}
// A brass knob with a slot for a screwdriver, on the side of the body
const knob = (r, x, y, z, side, m = brass) => { const g = new THREE.Group().add(alongX(milled(r, 0.42, m, 44)), place(alongX(donutX(r * 0.72, 0.045, dark)), side * 0.2, 0, 0), place(alongX(cyl(r * 0.36, r * 0.36, 0.16, dark)), side * 0.24, 0, 0), place(box(0.06, r * 0.56, 0.08, hole, 0.01), side * 0.32, 0, 0), place(alongX(cyl(0.2, 0.2, 0.8, dark, 16)), -side * 0.5, 0, 0)); g.children[3].rotation.x = 0.6; return place(g, x, y, z); };
// Round things with fewer corners than in kit.js: it has a hundred of them, and they are small
const lathe = (pts, m) => new THREE.Mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 30), m);
const tube = (pts, r, m, seg = 40) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), Math.ceil(seg * 0.6), r, 6), m);
const donutX = (r, t, m) => new THREE.Mesh(new THREE.TorusGeometry(r, t, 6, 26).rotateX(PI / 2), m);

// A lump of mended skin. Pale and fatty, red where the stitches pull
function skin(size, seed, seam = null) {
  const g = new THREE.SphereGeometry(1, 54, 38), p = g.attributes.position, c = new Float32Array(p.count * 3), v = V(), col = new THREE.Color(), PALE = new THREE.Color("#c9a294"), FAT = new THREE.Color("#cdb48f"), RED = new THREE.Color("#8d3434"), BLUE = new THREE.Color("#6d4452"), r = dice(seed), lumps = Array.from({ length: 11 }, () => [V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), 0.3 + r() * 0.32, 0.08 + r() * 0.13]);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); let up = 0, dip = 0;
    for (const [d, w, h] of lumps) { const a = v.angleTo(d); up += h * Math.exp(-((a / w) ** 2)); dip += Math.exp(-(((a - w * 1.25) / 0.09) ** 2)) * 0.05; }
    const fine = Math.sin(v.x * 13 + seed) * Math.sin(v.y * 11 + v.z * 5) * 0.012 + Math.sin(v.y * 27 + v.x * 9) * Math.sin(v.z * 23) * 0.006, near = seam ? Math.exp(-((seam(v) / 0.16) ** 2)) : 0, k = 1 + up - dip - near * 0.1 + fine;
    p.setXYZ(i, v.x * k * size[0], v.y * k * size[1], v.z * k * size[2]);
    const n = 0.5 + 0.5 * Math.sin(v.x * 4 + seed) * Math.sin(v.y * 5 + 1) * Math.sin(v.z * 4 + 2); col.copy(PALE).lerp(FAT, clamp(up * 3.2 + n * 0.3 - 0.2, 0, 0.85)).lerp(BLUE, clamp(0.35 - up * 2 + n * 0.2 - 0.1, 0, 0.4)).lerp(RED, clamp(dip * 9 + near * 0.8 + Math.max(0, 0.55 - Math.abs(v.y) * 0.4 - up * 5) * 0.25, 0, 0.85)); c.set([col.r, col.g, col.b], i * 3);
  }
  g.computeVertexNormals(); g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return new THREE.Mesh(bare(g), alive(mat("#ffffff", 0.34, { vertexColors: true, kind: "hatchSkin", clearcoat: 0.55, clearcoatRoughness: 0.25 }), "examinerSkin", { beat: { value: seed, type: "float" } }, "{ float k = pow(.5 + .5 * sin(t * 2.1 + beat + position.y * .8), 3.); transformed += objectNormal * (k * .055 - .01); }"));
}
// Black thread through the edge of the skin. ring = points around it, out = which way is off the skin
const stitches = (ring, seed) => { const r = dice(seed); return ring.flatMap(([a, b, n]) => { const j = 0.7 + r() * 0.6, A = V(...a), B = V(...b), N = V(...n), m = A.clone().lerp(B, 0.5).addScaledVector(N, 0.16 * j); A.addScaledVector(N, -0.05); B.addScaledVector(N, -0.05); return [tube([A.toArray(), m.toArray(), B.toArray()], 0.032, thread, 6), place(ball(0.075, sore, 7), ...A.toArray())]; }); };

const drop = (x, y, z, long) => { const o = []; if (long > 0.35) o.push(tube([[x, y + 0.05, z], [x + 0.01, y - long * 0.5, z], [x, y - long, z]], 0.035, ooze, 5)); const b = ball(0.09, ooze, 9); b.scale.set(1, 1.7, 1); o.push(place(b, x, y - long, z)); return o; };
// A bloodshot eye, painted from the middle of the pupil (top) to its back (bottom)
let eyeMap; const eyePaint = () => (eyeMap ??= paint(1024, 512, (c, w, h) => {
  const r = dice(77), y = (k) => k * h, g = c.createLinearGradient(0, 0, 0, h); for (const [at, col] of [[0, "#d9cbbd"], [0.22, "#dccabd"], [0.34, "#cf9d92"], [0.48, "#a84c48"], [0.62, "#7a1c1e"], [1, "#3c0708"]]) g.addColorStop(at, col); c.fillStyle = g; c.fillRect(0, 0, w, h); c.lineCap = "round";
  const vein = (x, from, to, thick, a, dark) => { c.strokeStyle = `rgba(${dark ? 96 : 150},${dark ? 8 : 20},18,${a})`; let q = y(from), bend = 0; c.beginPath(); c.moveTo(x, q); while (q > y(to)) { bend = bend * 0.8 + (r() - 0.5) * 1.4; x += Math.sin(bend) * 8; q -= 5; c.lineTo(x, q); if (thick > 1.2 && r() < 0.05) { const sx = x, sq = q; c.stroke(); vein(x + 2, q / h, Math.max(0.17, q / h - 0.12), thick * 0.45, a * 0.8, dark); c.strokeStyle = `rgba(150,20,18,${a})`; c.beginPath(); c.moveTo(sx, sq); } } c.lineWidth = thick; c.stroke(); };
  for (let i = 0; i < 150; i++) vein(r() * w, 0.62, 0.17 + r() ** 1.5 * 0.25, 0.8 + r() ** 3 * 3.6, 0.3 + r() * 0.5, r() < 0.4);
  const iris = c.createLinearGradient(0, 0, 0, y(0.165)); iris.addColorStop(0.3, "#120f0c"); iris.addColorStop(0.5, "#5c564b"); iris.addColorStop(0.8, "#7a7262"); iris.addColorStop(1, "#15110e"); c.fillStyle = iris; c.fillRect(0, 0, w, y(0.165));
  for (let i = 0; i < 420; i++) { const x = r() * w; c.strokeStyle = r() < 0.5 ? "rgba(214,200,170,.28)" : "rgba(12,9,6,.4)"; c.lineWidth = 1 + r() * 1.4; c.beginPath(); c.moveTo(x, y(0.07)); c.lineTo(x + (r() - 0.5) * 12, y(0.1 + r() * 0.06)); c.stroke(); }
  const ring = c.createLinearGradient(0, y(0.15), 0, y(0.2)); ring.addColorStop(0, "rgba(14,10,9,.95)"); ring.addColorStop(1, "rgba(120,60,52,0)"); c.fillStyle = ring; c.fillRect(0, y(0.15), w, y(0.05)); c.fillStyle = "#030202"; c.fillRect(0, 0, w, y(0.074));
}));
// A mirror with fire in it: bright in the middle, scratched and stained
const lampPaint = () => paint(256, 256, (c, w) => { const r = dice(9), g = c.createRadialGradient(w * 0.5, w * 0.42, 4, w / 2, w / 2, w / 2); g.addColorStop(0, "#fff4d8"); g.addColorStop(0.25, "#ffcf80"); g.addColorStop(0.6, "#c26a1c"); g.addColorStop(1, "#4a1c04"); c.fillStyle = g; c.fillRect(0, 0, w, w); for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(${r() < 0.5 ? "255,236,190" : "60,20,0"},${r() * 0.4})`; c.lineWidth = 0.5 + r() * 2; c.beginPath(); c.arc(w / 2, w * 0.45, r() * w * 0.5, r() * 7, r() * 7 + 0.7); c.stroke(); } for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(40,14,2,${0.2 + r() * 0.5})`; c.beginPath(); c.arc(r() * w, r() * w, 1 + r() ** 3 * 14, 0, 7); c.fill(); } });
const HEAT = () => new THREE.MeshBasicMaterial({ color: "#000000" });

// An eye held open by steel wire, at the end of a brass barrel that points to +z. Returns a group; the eye itself is in eyes[]
function barrel(eyes, r, long, { black = 0, cracked = 0, seed = 1, glow } = {}) {
  const g = new THREE.Group(), R = r * 1.14, z = long, rnd = dice(seed * 31 + 7);
  if (black) { const h = lathe([[0, 0], [R * 1.4, 0], [R * 1.62, long * 0.1], [R * 1.64, long * black - 0.3], [R * 1.56, long * black - 0.06], [R * 1.3, long * black], [0, long * black]], iron); g.add(alongZ(h), place(alongZ(donutX(R * 1.33, 0.07, brass)), 0, 0, long * black)); }
  const from = long * black, L = long - from, at = (k) => from + L * k;
  g.add(alongZ(lathe([[0, at(0)], [R * 1.1, at(0)], [R * 1.1, at(0.1)], [R * 1.02, at(0.14)], [R * 0.98, at(0.2)], [R * 0.95, at(0.66)], [R * 1.05, at(0.7)], [R * 1.05, at(0.76)], [R, at(0.78)], [R, at(0.98)], [R * 0.86, at(1)], [R * 0.86, at(0.9)], [0, at(0.88)]], brass)));
  const grip = alongZ(milled(R * 1.12, L * 0.16, brass, 34)); g.add(place(grip, 0, 0, at(black ? 0.52 : 0.18)));
  // The steel clamp: a band, four bent wires over the rim, two screws
  g.add(place(alongZ(donutX(R * 1.03, 0.055, steel)), 0, 0, at(0.93)), place(alongZ(donutX(R * 1.03, 0.055, steel)), 0, 0, at(0.8)));
  for (const s of [-1, 1]) {
    g.add(place(box(0.14, 0.2, L * 0.16 + 0.06, steel, 0.03), s * R * 1.06, 0, at(0.87)));
    for (const u of [-1, 1]) g.add(tube([[s * R * 1.06, u * 0.08, at(0.93)], [s * R * 1.1, u * r * 0.3, z + r * 0.35], [s * r * 0.86, u * r * 0.62, z + r * 0.62], [s * r * 0.42, u * r * 0.8, z + r * 0.72], [0, u * r * 0.84, z + r * 0.7]], 0.036, steel, 16));
  }
  // Raw lids, pulled back round the eye
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, r * 0.19, 9, 34), sore), q = rim.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getY(i), q.getX(i)), k = 1 + 0.05 * Math.sin(a * 5 + seed) + 0.03 * Math.sin(a * 11); q.setXYZ(i, q.getX(i) * k, q.getY(i) * k * 0.96, q.getZ(i)); } rim.geometry.computeVertexNormals(); g.add(place(rim, 0, 0, z + 0.02));
  const eye = new THREE.Group(), look = mat("#ffffff", 0.13, { map: eyePaint(), clearcoat: 1, clearcoatRoughness: 0.03, emissive: "#ffb27a", emissiveMap: eyePaint(), emissiveIntensity: 0 }), e = new THREE.Group().add(new THREE.Mesh(new THREE.SphereGeometry(r, 30, 20).rotateX(PI / 2), look), place(new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 20, 8, 0, 7, 0, 1).rotateX(PI / 2), WET), 0, 0, r * 0.555));
  const lids = [1, -1].map((s) => { const o = new THREE.Mesh(bare(new THREE.SphereGeometry(r * (s > 0 ? 1.07 : 1.045), 28, 12, 0, PI * 2, 0, PI / 2)), LID); return keep(o, "lid"); });
  eye.add(e, ...lids); place(eye, 0, 0, z + r * 0.08); keep(eye); e.traverse((o) => keep(o)); noShadow(eye);
  g.add(eye); eyes.push({ eye, ball: e, m: look, lids, r, blink: 0, wait: rnd() * 5, wander: V(), next: 0, shut: 0, dart: 0 });
  if (cracked) for (let n = 0; n < cracked; n++) { let a = rnd() * 6.3, y = at(0.25 + rnd() * 0.12); const p = [], edge = [], wide = 0.05 + rnd() * 0.05; for (let i = 0; i < 7; i++) { p.push([Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97, y]); a += (rnd() - 0.5) * 0.55; y += L * 0.055; } g.add(tube(p, wide * 1.25, hole, 18), tube(p.map(([x, w, k]) => [x * 1.05, w * 1.05, k]), wide * 0.8, glow, 18)); }
  return g;
}
const WET = mat("#0a0806", 0.02, { transparent: true, opacity: 0.12, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.01 }), LID = mat("#a8716a", 0.35, { kind: "hatchSkin", clearcoat: 0.5, clearcoatRoughness: 0.25, side: THREE.DoubleSide });

// One big uneven fang, bent a little inwards
function fang(w, h, seed) {
  const g = new THREE.ConeGeometry(w, h, 9, 5).translate(0, h / 2, 0), p = g.attributes.position, r = dice(seed), bend = 0.1 + r() * 0.14, side = (r() - 0.5) * 0.16;
  for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h; p.setX(i, p.getX(i) * (1 + 0.3 * Math.sin(k * 7)) + side * k * k * h); p.setZ(i, p.getZ(i) * 0.75 - bend * k * k * h); }
  g.computeVertexNormals(); return new THREE.Mesh(bare(g), ivory);
}
// Half of the iron jaw: a bent band from hinge to hinge with teeth. up = which way the teeth point
function jawHalf(up, seed) {
  const g = new THREE.Group(), W = 2.12, L = 3.75, N = 56, pos = [], ix = [], thick = 0.2, r = dice(seed);
  const at = (u) => { const a = (u - 0.5) * PI, k = Math.cos(a) ** 0.62; return [Math.sign(a) * Math.abs(Math.sin(a)) ** 0.8 * W, k * L, a]; }; // u = 0 to 1, from one hinge to the other
  const high = (u) => lerp(0.42, 1.12, Math.sin(u * PI) ** 1.4) * (1 + 0.05 * Math.sin(u * 31)), out = (u) => { const [x0, z0] = at(Math.max(0, u - 0.01)), [x1, z1] = at(Math.min(1, u + 0.01)), n = V(-(z1 - z0), 0, x1 - x0).normalize(); return n.z < 0 ? n.negate() : n; };
  for (let i = 0; i <= N; i++) { const u = i / N, [x, z] = at(u), n = out(u), h = high(u); for (const [t, y] of [[0, 0], [thick, 0.05], [thick * 1.6, -h * 0.5], [thick, -h + 0.05], [0, -h]]) pos.push(x + n.x * t, y * up, z + n.z * t); }
  for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) { const a = i * 5 + j, b = i * 5 + (j + 1) % 5, c = a + 5, d = b + 5; if (up < 0) ix.push(a, b, c, b, d, c); else ix.push(a, c, b, b, c, d); }
  let geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(ix); geo = geo.toNonIndexed(); geo.computeVertexNormals(); geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  g.add(new THREE.Mesh(edged(geo), iron));
  for (let i = 0; i < 9; i++) { const u = 0.1 + i * 0.1, [x, z] = at(u), n = out(u); const b = ball(0.085, dark, 9); g.add(place(b, x + n.x * thick * 1.5, -up * high(u) * 0.62, z + n.z * thick * 1.5)); } // rivets
  const many = 13, tips = [];
  for (let i = 0; i < many; i++) { const u = 0.13 + (i / (many - 1)) * 0.74, [x, z] = at(u), n = out(u), front = Math.sin(u * PI), h = (0.4 + 0.72 * front ** 2) * (0.5 + r() * 0.95), f = fang(0.13 + 0.07 * front + r() * 0.07, h, seed + i), hold = place(new THREE.Group().add(f), x + n.x * 0.06, 0, z + n.z * 0.06); hold.rotation.y = Math.atan2(n.x, n.z); if (up < 0) f.rotation.z = PI; f.rotation.x = up * (r() - 0.6) * 0.14; g.add(hold); const gum = ball(0.15 + 0.05 * front, GUM, 9); gum.scale.y = 0.4; g.add(place(gum, x + n.x * 0.06, 0.02 * up, z + n.z * 0.06)); tips.push([x + n.x * 0.02, up * h, z]); }
  for (const s of [-1, 1]) g.add(place(alongX(milled(0.46, 0.4, iron, 20)), s * (W + 0.08), 0, 0), place(alongX(cyl(0.24, 0.24, 0.5, dark, 18)), s * (W + 0.12), 0, 0));
  return { g, tips };
}

const flatUV = (g) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) * 0.49, 0.5 - p.getZ(i) * 0.49); return g; };
const Z = (px) => (500 - px) / 36, Y = (py) => (680 - py) / 36; // from the side view of the sheet
export function examinerBody({ changes = true } = {}) {
  const root = new THREE.Group(), hop = new THREE.Group(), head = new THREE.Group(), rack = new THREE.Group(), turret = new THREE.Group(), eyes = [], lamp = new THREE.MeshBasicMaterial({ color: "#000000", map: lampPaint() }), cracks = HEAT(), old = [], fresh = [], drips = [];
  root.add(hop); head.name = "head"; const BOLT = [0, Y(557), Z(540)]; place(head, ...BOLT); const H = (x, y, z) => [x - BOLT[0], y - BOLT[1], z - BOLT[2]];

  /* ---------- What stands still: foot, pillar, lamp, stage ---------- */
  const foot = new THREE.Group();
  { // a horseshoe: two prongs to the front, a heavy heel
    const s = new THREE.Shape(); s.moveTo(-1.7, -3.6); s.quadraticCurveTo(0, -4.1, 1.7, -3.6); s.quadraticCurveTo(2.5, -3.2, 2.35, -1.6); s.quadraticCurveTo(2.2, 0.2, 2.95, 2.4); s.lineTo(3.05, 3.55); s.quadraticCurveTo(2.95, 3.8, 2.6, 3.8); s.lineTo(1.75, 3.7); s.quadraticCurveTo(1.45, 3.65, 1.4, 3.3); s.quadraticCurveTo(1.2, 0.8, 0.7, -0.2); s.quadraticCurveTo(0, -0.9, -0.7, -0.2); s.quadraticCurveTo(-1.2, 0.8, -1.4, 3.3); s.quadraticCurveTo(-1.45, 3.65, -1.75, 3.7); s.lineTo(-2.6, 3.8); s.quadraticCurveTo(-2.95, 3.8, -3.05, 3.55); s.lineTo(-2.95, 2.4); s.quadraticCurveTo(-2.2, 0.2, -2.35, -1.6); s.quadraticCurveTo(-2.5, -3.2, -1.7, -3.6);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.14, bevelSegments: 4, curveSegments: 14 }).rotateX(PI / 2).translate(0, 0.86, 0);
    foot.add(new THREE.Mesh(edged(g), iron));
  }
  for (const s of [-1, 1]) { // two cheeks that hold the arm
    const c = new THREE.Shape(); c.moveTo(Z(500), 0.7); c.quadraticCurveTo(Z(512), 2.4, Z(518), Y(525)); c.quadraticCurveTo(Z(540), Y(500), Z(562), Y(520)); c.quadraticCurveTo(Z(578), 2.6, Z(612), 0.7); c.lineTo(Z(500), 0.7);
    const g = new THREE.ExtrudeGeometry(c, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 3, curveSegments: 16 }).rotateY(-PI / 2).translate(s * 1.02 + 0.25, 0, 0); foot.add(new THREE.Mesh(edged(g), iron));
    foot.add(place(alongX(milled(0.44, 0.24, brass, 6)), s * 1.42, BOLT[1], BOLT[2]), place(alongX(cyl(0.26, 0.26, 0.2, dark, 20)), s * 1.56, BOLT[1], BOLT[2]), place(alongX(cyl(0.16, 0.16, 0.2, iron, 12)), s * 1.4, 1.35, Z(585)));
    foot.add(place(box(0.95, 0.5, 1.9, iron, 0.2), s * 1.75, 1.0, -1.5), place(box(0.6, 0.34, 0.9, iron, 0.14), s * 2.3, 1.0, 2.7));
  }
  foot.add(place(box(1.9, 0.8, 1.5, iron, 0.2), 0, 1.15, -1.7));
  { // the lamp in its foot, in a fork, looking up at an angle
    const dish = new THREE.Group().add(lathe([[0, -0.34], [0.5, -0.3], [0.95, -0.06], [1.08, 0.12], [1.08, 0.24], [0.98, 0.26], [0.94, 0.12], [0, 0.02]], iron), place(donutX(1.02, 0.07, brass), 0, 0.22, 0)), glass = new THREE.Mesh(bare(flatUV(new THREE.SphereGeometry(1, 40, 10, 0, 7, 0, PI / 2)).scale(0.93, 0.2, 0.93)), lamp); keep(glass, "lamp"); noShadow(glass); dish.add(place(glass, 0, 0.12, 0));
    const spots = dice(5); for (let i = 0; i < 9; i++) { const b = ball(0.03 + spots() * 0.06, dark, 6), a = spots() * 6.3, k = spots() * 0.8; b.scale.y = 0.3; dish.add(place(b, Math.cos(a) * k, 0.31 - k * k * 0.18, Math.sin(a) * k)); }
    turn(place(dish, 0, Y(607), Z(432)), 0.62); foot.add(dish);
    for (const s of [-1, 1]) foot.add(tube([[s * 0.3, Y(640), Z(478)], [s * 1.1, Y(632), Z(460)], [s * 1.2, Y(607), Z(432)]], 0.1, iron, 14), place(alongX(cyl(0.17, 0.17, 0.3, brass, 16)), s * 1.24, Y(607), Z(432)));
    foot.add(place(box(1.2, 0.3, 1.8, iron, 0.1), 0, 1.0, Z(480)));
  }
  // Under the stage: the condenser, and a post down to the foot
  foot.add(place(box(0.9, 2.9, 0.7, iron, 0.12), 0, 2.9, Z(488)), place(cyl(0.98, 0.98, 0.3, iron), 0, Y(522), Z(433)), place(cyl(0.72, 0.62, 0.55, dark), 0, Y(535), Z(433)), place(milled(1.05, 0.22, dark, 46), 0, Y(548), Z(433)), place(cyl(0.78, 0.58, 0.3, iron), 0, Y(558), Z(433)));
  for (const s of [-1, 1]) foot.add(place(alongX(milled(0.36, 0.4, brass, 20)), s * 1.6, Y(560), Z(468)), place(alongX(cyl(0.1, 0.1, 2, steel, 10)), s * 0.8, Y(560), Z(468)));
  { // the stage: two plates, a hole in the middle, spring clips
    const s = new THREE.Shape(), w = 2.55, a = Z(515), b = Z(350); s.moveTo(-w, a); s.lineTo(w, a); s.lineTo(w, b); s.lineTo(-w, b); s.lineTo(-w, a); const h = new THREE.Path(); h.absellipse(0, Z(433), 0.62, 0.62, 0, PI * 2, true); s.holes.push(h);
    const slab = (deep, y, k) => new THREE.Mesh(edged(new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 24 }).rotateX(PI / 2).scale(k, 1, 1).translate(0, y + deep, 0)), iron);
    foot.add(slab(0.28, Y(497), 1), slab(0.26, Y(511), 0.95), place(cyl(0.6, 0.6, 0.06, hole, 24), 0, Y(505), Z(433)));
    for (const x of [-1, 1]) foot.add(tube([[x * 1.55, Y(478), Z(490)], [x * 1.5, Y(470), Z(470)], [x * 1.3, Y(486), Z(430)], [x * 1.05, Y(488), Z(400)], [x * 0.98, Y(482), Z(388)]], 0.075, steel, 20), place(cyl(0.2, 0.2, 0.5, dark, 18), x * 1.55, Y(481), Z(490)), place(box(0.42, 0.05, 1.5, steel, 0.02), x * 1.22, Y(486), Z(425)));
    for (const [x, z, r] of [[0.5, 2.6, 0.5], [-0.7, 3.3, 0.42], [1.5, 3.7, 0.36], [-1.9, 1.7, 0.4]]) { const o = ball(r, ooze, 16); o.scale.set(1.3, 0.09, 1); foot.add(place(o, x, Y(487) + 0.05, z)); }
    for (const [x, l] of [[-0.75, 1.1], [1.5, 0.7], [2.05, 0.35], [-2.0, 0.5]]) foot.add(tube([[x, Y(486), b - 0.3], [x, Y(488), b + 0.06], [x, Y(500), b + 0.1], [x + 0.02, Y(512), b + 0.07]], 0.1, ooze, 12), ...drop(x + 0.02, Y(512), b + 0.07, l));
  }

  /* ---------- The arm: a big black C ---------- */
  const arm = new THREE.Group();
  {
    const P = (list) => list.map(([x, y]) => new THREE.Vector2(Z(x) - BOLT[2], Y(y) - BOLT[1])), c = new THREE.Shape(), start = P([[478, 222]])[0]; c.moveTo(start.x, start.y);
    c.splineThru(P([[506, 222], [514, 236], [558, 268], [594, 318], [616, 374], [623, 430], [613, 500], [592, 560], [570, 598]])); c.lineTo(...P([[528, 598]])[0].toArray()); c.splineThru(P([[508, 556], [514, 524], [536, 506], [554, 474], [558, 430], [545, 386], [520, 356], [500, 349]])); c.lineTo(...P([[478, 349]])[0].toArray()); c.closePath();
    const g = new THREE.ExtrudeGeometry(c, { depth: 0.96, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.13, bevelSegments: 4, curveSegments: 14 }).rotateY(-PI / 2).translate(0.48, 0, 0); arm.add(new THREE.Mesh(edged(g), iron));
    arm.add(place(box(1.5, 3.6, 0.5, iron, 0.1), ...H(0, Y(285), Z(474))));
    for (const s of [-1, 1]) {
      arm.add(knob(0.88, ...H(s * 1.62, Y(260), Z(479)), s), place(alongX(gear(0.55, 0.36, brass)), ...H(s * 1.2, Y(324), Z(500))), place(alongX(cyl(0.22, 0.22, 0.3, dark, 14)), ...H(s * 1.42, Y(324), Z(500))), place(alongX(cyl(0.2, 0.2, 2, dark, 14)), ...H(s * 0.4, Y(324), Z(500))));
      arm.add(tube([H(s * 1.1, Y(334), Z(512)), H(s * 0.86, Y(312), Z(552)), H(s * 0.82, Y(328), Z(580)), H(s * 0.86, Y(366), Z(592)), H(s * 0.95, Y(408), Z(596))], 0.12, hose, 36), place(turn(box(0.16, 0.3, 0.34, dark, 0.04), 0.6), ...H(s * 0.74, Y(313), Z(552))), place(cyl(0.19, 0.24, 0.4, dark, 16), ...H(s * 0.96, Y(414), Z(596))), place(donutX(0.2, 0.05, brass), ...H(s * 0.96, Y(424), Z(596))));
      // The mended joint, and a knob pushed into it
      const seam = (v) => v.x * s < 0.25 ? 0.05 : 9, m = turn(place(skin([0.66, 1.62, 1.02], 21 + s, seam), ...H(s * 0.86, Y(485), Z(588))), -0.12); keep(m, "skin"); arm.add(m, knob(0.72, ...H(s * 1.82, Y(490), Z(598)), s));
      arm.add(...stitches(Array.from({ length: 17 }, (_, i) => { const a = (i / 17) * PI * 2, y = Math.sin(a), z = Math.cos(a), k = (q) => H(s * (0.62 + (q > 1 ? 0 : 0.28)), Y(485) + y * 1.62 * q, Z(588) + z * 1.02 * q); return [k(0.86), k(1.14), [s * 0.8, y * 0.4, z * 0.4]]; }), 40 + s));
    }
  }
  /* ---------- The head: tube, two eyes on stalks, and what turns under it ---------- */
  const R = (x, y, z) => H(x, y, z), top = new THREE.Group();
  top.add(place(box(1.75, 3.7, 1.95, iron, 0.16), ...R(0, Y(275), Z(434))), place(cyl(1.02, 1.02, 0.24, iron), ...R(0, Y(208), Z(433))));
  top.add(place(lathe([[0, 0], [0.78, 0], [0.78, 0.14], [0.7, 0.2], [0.66, 0.34], [0.61, 0.4], [0.61, 2.5], [0.7, 2.54], [0.71, 2.72], [0.62, 2.76], [0.52, 2.76], [0.52, 2.4], [0, 2.38]], brass), ...R(0, Y(205), Z(433))), place(cyl(0.5, 0.5, 0.04, hole, 24), ...R(0, Y(205) + 2.6, Z(433))));
  { // the swollen neck between the head and the two barrels
    const seam = (v) => v.z + 0.55, m = turn(place(skin([1.78, 1.62, 1.02], 7, seam), ...R(0, Y(287), Z(408))), -0.38); keep(m, "skin"); top.add(m);
    top.add(...stitches(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * PI * 2, x = Math.cos(a), y = Math.sin(a), k = (q, z) => { const v = V(x * 1.72 * q, y * 1.5 * q, z).applyEuler(new THREE.Euler(-0.38, 0, 0)); return R(v.x, v.y + Y(287), v.z + Z(408)); }; return [k(0.98, 0.02), k(1.0, -0.6), [x * 0.7, y * 0.7, 0.1]]; }), 60));
    top.add(...stitches(Array.from({ length: 7 }, (_, i) => { const x = -1.2 + i * 0.4, y = 0.9 + 0.25 * Math.sin(i * 1.7); return [R(x - 0.05, Y(287) + y + 0.16, Z(408) + 0.62), R(x + 0.08, Y(287) + y - 0.18, Z(408) + 0.86), [0, 0.3, 0.9]]; }), 61));
    top.add(turn(place(box(2.5, 1.5, 1.5, iron, 0.4), ...R(0, Y(292) + 0.35, Z(392) + 0.62)), -0.52));
    for (const s of [-1, 1]) { const b = turn(place(barrel(eyes, 0.62, 3.55, { black: 0.46, seed: s + 3 }), ...R(s * 1.2, Y(292), Z(392))), -0.52, s * 0.03); top.add(b); const e = R(s * 1.2, Y(292) + Math.sin(0.52) * 3.55, Z(392) + Math.cos(0.52) * 3.55); fresh.push(...drop(e[0] - 0.2, e[1] - 0.62, e[2] + 0.15, 1.4), ...drop(e[0] + 0.25, e[1] - 0.6, e[2], 0.8)); }
  }
  // The turret: a tilted brass plate that turns. Its own axis is y
  const TILT = 0.34; place(turret, ...R(0, Y(346), Z(411))); const tip = new THREE.Group(); tip.rotation.x = -TILT; turret.add(tip); const spin = new THREE.Group(); tip.add(spin);
  const plate = [milled(1.98, 0.3, brass, 84), place(lathe([[0, 0], [1.7, 0], [1.84, -0.1], [1.84, -0.24], [1.5, -0.5], [0.9, -0.78], [0, -0.84]], dark), 0, -0.12, 0), place(cyl(1.5, 1.7, 0.22, dark), 0, 0.24, 0)];
  spin.add(...plate);
  const lens = (list, az, down, r, long, o = {}) => { const b = barrel(eyes, r, long, { seed: Math.round(az * 10) + 12, ...o }), dir = V(Math.sin(az) * Math.cos(down), -Math.sin(down), Math.cos(az) * Math.cos(down)), hold = place(new THREE.Group().add(b), Math.sin(az) * (o.out ?? 0.95), o.y ?? -0.42, Math.cos(az) * (o.out ?? 0.95)); b.quaternion.setFromUnitVectors(V(0, 0, 1), dir); if (o.eyes) eyes.at(-1).only = o.eyes; hold.userData.end = hold.position.clone().addScaledVector(dir, long + r * 0.4); list.push(hold, ...drop(hold.userData.end.x, hold.userData.end.y - r * 0.7, hold.userData.end.z, 0.35 + (Math.abs(az * 7) % 1) * 0.6)); return hold; };
  for (const [az, down] of [[-0.92, 0.72], [0, 0.72], [0.92, 0.72]]) lens(old, az, down, 0.56, 1.95, { eyes: 1 });
  // The plain one in the middle, that drips. It hangs straight down
  const needle = new THREE.Group(); place(needle, ...R(0, Y(392), Z(433)));
  needle.add(lathe([[0, 1], [0.62, 1], [0.62, 0.1], [0.56, 0], [0.56, -0.55], [0.6, -0.6], [0.6, -0.8], [0.5, -0.86], [0.44, -1.25], [0.5, -1.3], [0.5, -1.5], [0.36, -1.66], [0.26, -1.86], [0, -1.88]], brass), place(milled(0.63, 0.2, brass, 34), 0, -0.25, 0), ...drop(0.02, -1.86, 0, 0.5), ...drop(0.3, -1.5, 0.3, 0.3));
  const all = { old: new THREE.Group().add(...old) }; spin.add(all.old);
  let upper = null, jaw = null, tips = [];
  if (changes) { // what it turns into: more eyes, longer barrels, and a mouth
    const flesh = keep(place(skin([1.72, 0.95, 1.72], 33), 0, -0.62, 0), "skin"), more = new THREE.Group().add(flesh); rack.add(all.drips = bake(new THREE.Group().add(...fresh)));
    for (const [az, down, r, long] of [[-1.05, 0.5, 0.6, 3], [-0.05, 0.86, 0.66, 2.7], [0.62, 0.9, 0.64, 3.7], [1.45, 0.42, 0.58, 2.7], [2.3, 0.75, 0.52, 2.3], [-2.2, 0.8, 0.52, 2.3]]) { const list = []; lens(list, az, down, r, long, { cracked: 2, glow: cracks, eyes: 2, out: 0.8, y: -0.62 }); more.add(...list); const e = V(Math.sin(az), 0, Math.cos(az)); more.add(...stitches(Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * PI * 2, u = V(e.z, 0, -e.x).multiplyScalar(Math.cos(a) * r * 1.35).add(V(0, Math.sin(a) * r * 1.35, 0)), at = e.clone().multiplyScalar(1.45).add(V(0, -0.72 - down * 0.3, 0)); return [at.clone().add(u).toArray(), at.clone().addScaledVector(u, 0.72).addScaledVector(e, 0.22).toArray(), e.toArray()]; }), Math.round(az * 9) + 80)); }
    all.more = more; spin.add(more);
    const mouth = place(new THREE.Group(), 0, Y(557), Z(473)); upper = jawHalf(-1, 200); jaw = jawHalf(1, 300); upper.g.rotation.x = -0.36; jaw.g.name = "jaw"; tips = [...upper.tips.filter((_, i) => i % 3 === 1).map((p) => [upper.g, p]), ...jaw.tips.filter((_, i) => i % 4 === 2).map((p) => [jaw.g, p])];
    for (const [i, p] of upper.tips.entries()) if (i % 3 !== 0) upper.g.add(...drop(p[0], p[1] + 0.1, p[2], 0.2 + (i * 0.37 % 1) * 0.9)); for (const [i, p] of jaw.tips.entries()) if (i % 4 === 1) jaw.g.add(...drop(p[0] * 1.09, -0.9, p[2] * 1.06, 0.4 + (i * 0.61 % 1) * 0.7));
    mouth.add(upper.g, jaw.g); all.mouth = mouth; hop.add(mouth);
  }

  // Join what never moves against each other. Eyes and skin stay on their own
  const solid = (g) => { bake(g); return g; };
  hop.add(solid(foot), head); head.add(solid(arm), rack); rack.add(solid(top), solid(needle), turret);
  if (all.more) solid(all.more); solid(all.old); { const p = bake(new THREE.Group().add(...plate)); spin.add(p); } if (jaw) { solid(jaw.g); solid(upper.g); }
  const body = {
    root, hop, head, rack, turret, spin, needle, jaw: jaw?.g ?? null, upper: upper?.g ?? null, mouth: all.mouth, eyes, lamp, cracks, tips, old: all.old, more: all.more, drips: all.drips, open: 0.42,
    // 0 = as it was made, 1 = what it became. In between it grows
    form(k) {
      const a = k < 0.5, show = clamp(k * 1.4 - 0.2, 0, 1); body.k = k;
      if (all.more) { all.old.visible = a; all.more.visible = !a; all.more.scale.setScalar(lerp(0.55, 1, show)); all.mouth.visible = k > 0.08; all.mouth.scale.set(lerp(0.86, 1, show), lerp(0.3, 1, show), lerp(0.62, 1, show)); all.drips.visible = !a; }
      for (const e of eyes) e.on = !e.only || (e.only === 1) === a;
    },
    // Every eye looks at a point. blind = squeezed shut, wide = how much it wants you. Each blinks when it likes
    look(dt, t, at, { shut: shutAll = 0, glow = 1, roll = 0, keen = 0 } = {}) {
      for (const e of eyes) {
        if (!e.on) continue; const shut = Math.max(shutAll, e.hold ?? 0); // hold = this one stays shut
        if ((e.wait -= dt) < 0) { e.wait = 1.5 + Math.random() * 6; e.blink = 1; } e.blink = Math.max(0, e.blink - dt * 5.5);
        if ((e.next -= dt) < 0) { e.next = 0.15 + Math.random() * 1.3; e.wander.set(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar(0.4 * (1 - keen)); }
        e.shut = damp(e.shut, shut, shut > e.shut ? 26 : 9, dt); const k = Math.max(e.shut, Math.sin(e.blink * PI));
        e.lids[0].rotation.x = lerp(-1.02, 0.22, k); e.lids[1].rotation.x = lerp(PI + 0.95, PI - 0.22, k);
        if (at) { e.eye.updateWorldMatrix(true, false); const p = e.eye.worldToLocal(tmp.copy(at)), y = clamp(Math.atan2(p.x, p.z), -0.62, 0.62), x = clamp(-Math.atan2(p.y, Math.hypot(p.x, p.z)), -0.55, 0.55); e.ball.rotation.x = damp(e.ball.rotation.x, x + e.wander.y - roll * 1.1, 13, dt); e.ball.rotation.y = damp(e.ball.rotation.y, y + e.wander.x, 13, dt); }
        e.m.emissiveIntensity = glow * (1 - k * 0.8);
      }
    },
  };
  if (!changes) for (const e of eyes) e.on = true; else body.form(0);
  return body;
}
const tmp = V();
function gear(r, h, m) { const s = new THREE.Shape(), n = 18; for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * PI * 2, k = i % 4 < 2 ? r : r * 0.84; s[i ? "lineTo" : "moveTo"](Math.cos(a) * k, Math.sin(a) * k); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).translate(0, 0, -h / 2).rotateX(PI / 2); return new THREE.Mesh(edged(g), m); }

// One that got out: it rolls after you by itself (boss/fire.js)
export function looseEye(i = 0) {
  const g = new THREE.Group(), look = mat("#ffffff", 0.13, { map: eyePaint(), clearcoat: 1, clearcoatRoughness: 0.03, emissive: "#ff8a4a", emissiveMap: eyePaint(), emissiveIntensity: 0.1 }), ballOf = new THREE.Group().add(new THREE.Mesh(new THREE.SphereGeometry(1.05, 30, 22).rotateX(PI / 2), look));
  ballOf.add(...[0, 1, 2].map((n) => tube([[0, 0, -0.95], [0.1 * n - 0.1, 0.12, -1.05], [0.2 - 0.2 * n, 0.05 * n, -1.35 - n * 0.12]], 0.09 - n * 0.02, sore, 10)));
  ballOf.position.y = 1.05; g.add(ballOf); g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.userData = { roll: ballOf, look, r: 1.05 }; return g;
}
