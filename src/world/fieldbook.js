import * as THREE from "three";
import { mat, paint, dice, HAND, place } from "./kit.js";
import { seenScenes } from "../core/rewards.js";

// The lab notebook. Somebody drew where to cut the duck. Walk up to it and the drawing notices you.
// Same idea as the crayon drawing of level 1 (game/tale.js): one canvas, drawn again a few times a second. All its numbers are in config.notebook.
const { clamp, lerp, smoothstep } = THREE.MathUtils, W = 1024, H = 1456, INK = "#1c2438", RED = "#9c1a12", BLEED = "#24050a";
const CUT = [150, 318, 740, 900], FEET = [500, 1196]; // the part that tears itself out: x, y, width, height. And where it stands
const WORDS = [ // label, where it is written, and what it points at
  ["cranium", 78, 372, 380, 430], ["eye (dark adapted)", 40, 470, 405, 488], ["beak", 76, 586, 318, 536], ["keel", 92, 800, 312, 850], ["foot, webbed", 66, 1092, 420, 1160],
  ["light organ", 762, 640, 520, 800], ["heart, 72/min", 760, 748, 470, 872], ["wing, left", 806, 866, 640, 880], ["gizzard", 800, 980, 560, 985], ["tail", 836, 1082, 742, 905],
];
const NEXT = "YOU'RE NEXT";

// A pen in a hand that shakes. Never the same line twice
function pen(c, seed) {
  const r = dice(seed), j = (k) => (r() - 0.5) * k;
  const line = (pts, wide = 4, colour = INK, shake = 3, passes = 2) => {
    c.strokeStyle = colour; c.lineCap = c.lineJoin = "round";
    for (let n = 0; n < passes; n++) { c.lineWidth = wide * (0.5 + r() * 0.6); c.beginPath(); pts.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x + j(shake), y + j(shake))); c.stroke(); }
  };
  const oval = (x, y, a, b, from = 0, to = 6.45, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const k = from + (to - from) * i / n; return [x + Math.cos(k) * a, y + Math.sin(k) * b]; });
  const curve = (a, b, d, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * d[0], u * u * a[1] + 2 * u * t * b[1] + t * t * d[1]]; });
  const dashes = (pts, wide, colour, gap = 2) => { for (let i = 0; i + 1 < pts.length; i += gap) line([pts[i], pts[i + 1]], wide, colour, 2.4); };
  const words = (s, x, y, size, colour = INK, wild = 1) => { c.font = `${size}px ${HAND}`; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = colour; for (const ch of s) { const w = c.measureText(ch).width; c.save(); c.translate(x + j(1.6 * wild), y + j(3 * wild)); c.rotate(j(0.06 * wild)); c.fillText(ch, 0, 0); c.restore(); x += w; } return x; };
  return { r, j, line, oval, curve, dashes, words };
}

// The paper and everything on it that never moves
const paper = () => paint(W, H, (c) => {
  const p = pen(c, 11), { r } = p; c.fillStyle = "#d9d1b6"; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, q = 80 + r() * 260, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(${r() < 0.6 ? "120,86,40" : "240,232,206"},.10)`); g.addColorStop(1, "rgba(120,86,40,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  for (let i = 0, n = 0; i < H; i += 32, n++) { c.strokeStyle = n % 5 ? "rgba(62,120,116,.2)" : "rgba(52,106,110,.4)"; c.lineWidth = n % 5 ? 1.4 : 2.2; c.beginPath(); c.moveTo(0, i); c.lineTo(W, i); if (i < W) { c.moveTo(i, 0); c.lineTo(i, H); } c.stroke(); } // graph paper
  // Coffee, twice, and three things that were not coffee
  for (const [x, y, q, a0, k] of [[850, 236, 118, 0.4, 0.5], [806, 292, 116, 2.6, 0.26]]) for (let n = 0; n < 5; n++) { c.strokeStyle = `rgba(92,50,14,${k * (0.25 + r() * 0.3)})`; c.lineWidth = 3 + r() * 13; c.beginPath(); c.arc(x + r() * 4, y + r() * 4, q - r() * 7, a0 + r() * 0.3, a0 + 5.2 + r()); c.stroke(); }
  for (const [x, y, q, col] of [[150, 1296, 120, "96,122,20"], [930, 1200, 92, "178,104,10"], [700, 70, 74, "70,40,96"]]) { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, k = q * (1 + 0.12 * Math.sin(a * 3 + x) + 0.07 * Math.sin(a * 7)); c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } const g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(${col},.16)`); g.addColorStop(0.8, `rgba(${col},.24)`); g.addColorStop(1, `rgba(${col},.6)`); c.fillStyle = g; c.fill(); }
  for (let i = 0; i < 5; i++) { const x = 96 + r() * 110, y = 1262 + r() * 80, q = 4 + r() * 13; c.fillStyle = "#3a2410"; c.beginPath(); c.arc(x, y, q + 5, 0, 7); c.fill(); c.fillStyle = "#0c0906"; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); } // acid went through
  // The head of the page
  p.words("SPECIMEN 07", 92, 104, 104); p.line([[90, 122], [492, 116]], 5); p.words("anas domestica  (one duck, warm)", 96, 172, 54); p.words("fig. 3   plan of dissection", 96, 226, 50); p.words("23:40", 846, 92, 60, RED);
  p.words("reacts to light.", 610, 206, 48); p.words("does NOT like the dark", 560, 256, 48);
  // Sums, and what was left of the night
  [["2 H2O2 -> 2 H2O + O2", 262, 1262, 46], ["m = 412 g   V = 0.38 l", 262, 1312, 46], ["E = h f  = one lamp", 262, 1362, 46], ["t(1/2) = 5.4 min. then dark", 262, 1412, 46], ["quack = 412 Hz ??", 684, 1318, 46], ["do not name it", 700, 1372, 48]].forEach(([s, x, y, q]) => p.words(s, x, y, q));
  p.line([[696, 1352], [928, 1366]], 4); p.line([[696, 1366], [930, 1356]], 4);
  for (let i = 0; i < 40; i++) { const q = 1 + r() ** 4 * 9; c.fillStyle = r() < 0.6 ? "rgba(20,26,44,.75)" : "rgba(96,10,8,.75)"; c.beginPath(); c.ellipse(r() * W, r() * H, q, q * 0.8, r() * 3, 0, 7); c.fill(); }
  for (let y = 40; y < H; y += 48) { c.fillStyle = "#17130d"; c.beginPath(); c.arc(26, y, 11, 0, 7); c.fill(); c.strokeStyle = "rgba(255,250,230,.4)"; c.lineWidth = 2; c.stroke(); } // the holes for the wire
});

const headAt = (s) => [lerp(432, 474, s.look) + s.gx * 16 * s.look, 492 + s.gy * 9 * s.look];
// The duck. s: look 0 = it looks away, 1 = at you. mad = how black its eyes are, 0 to 1. bleed = how far the ink has run. gx, gy = where you are, seen from the page
function duck(c, s, frame) {
  const p = pen(c, 90 + (frame % 5) * 7), { line, oval, curve, dashes, r } = p, [hx, hy] = headAt(s);
  // Body, tail, feet
  line(oval(500, 878, 206, 212, -1.1, 4.25), 6); line(oval(500, 878, 206, 212, 0.2, 2.6), 4);
  line([...curve([688, 800], [772, 830], [780, 906]), ...curve([780, 906], [742, 934], [686, 950])], 5); for (const k of [0, 1, 2]) line(curve([700 + k * 14, 846 + k * 18], [744, 866 + k * 14], [770, 890 + k * 8]), 2.6);
  for (const x of [430, 566]) { line([[x, 1078], [x - 4, 1160]], 5); line([[x + 12, 1078], [x + 10, 1160]], 4); line([[x + 4, 1158], [x - 56, 1192], [x - 20, 1184], [x + 6, 1196], [x + 30, 1182], [x + 62, 1186], [x + 8, 1158]], 5); }
  // Neck
  line(curve([hx - 58, hy + 104], [378, 652], [404, 700]), 5); line(curve([hx + 66, hy + 98], [574, 640], [606, 706]), 5);
  // The wing, and the window in its chest
  line(curve([566, 796], [690, 806], [692, 950]), 5); line(curve([692, 950], [606, 978], [566, 796]), 5); for (let k = 0; k < 5; k++) line(curve([590 + k * 14, 838 + k * 12], [640 + k * 8, 860 + k * 14], [676, 900 + k * 10]), 2.6);
  dashes(oval(462, 880, 104, 142, 0, 6.28, 44), 3.4, INK); // what is under the skin
  line(oval(492, 800, 27, 30), 3.6); line([[480, 828], [482, 846], [504, 846], [506, 828]], 3.4); line([[484, 804], [490, 790], [496, 806], [502, 790]], 2.6); for (let k = 0; k < 7; k++) { const a = -2.8 + k * 0.42; line([[492 + Math.cos(a) * 36, 800 + Math.sin(a) * 38], [492 + Math.cos(a) * 48, 800 + Math.sin(a) * 50]], 2.4); }
  const beat = 1 + 0.07 * (frame % 6 < 2 ? 1 : 0); line([...curve([444, 912], [396 / beat, 862], [432, 852]), ...curve([432, 852], [446, 850], [446, 868]), ...curve([446, 868], [454, 844], [474, 856]), ...curve([474, 856], [492 * beat, 878], [444, 912])], 4.2, "#5a1a22");
  line(oval(520, 976, 40, 26), 3.4); for (let k = 0; k < 4; k++) line(curve([434, 936 + k * 18], [470, 950 + k * 18], [482, 930 + k * 18]), 2.8);
  for (let i = 0; i < 24; i++) { const a = 0.35 + i * 0.052; line([[500 + Math.cos(a) * 198, 878 + Math.sin(a) * 204], [500 + Math.cos(a) * (150 - (i % 3) * 14), 878 + Math.sin(a) * (170 - (i % 4) * 12)]], 2, INK, 2, 1); } // shade
  // The head. Turning = everything on its face slides round
  const side = Math.sin((1 - s.look) * Math.PI / 2), tip = s.look * s.gx * 0.1, bx = hx - side * 128, bw = lerp(66, 62, side);
  c.save(); c.translate(hx, hy); c.rotate(tip + (s.twist ?? 0)); c.translate(-hx, -hy);
  c.fillStyle = "rgba(217,209,182,.94)"; c.beginPath(); c.ellipse(hx, hy, 122, 118, 0, 0, 7); c.fill();
  line(oval(hx, hy, 124, 120), 6); for (let i = 0; i < 12; i++) { const a = 0.2 + i * 0.09; line([[hx + Math.cos(a) * 118, hy + Math.sin(a) * 114], [hx + Math.cos(a) * 92, hy + Math.sin(a) * 90]], 2, INK, 2, 1); }
  line(curve([hx - 6, hy - 118], [hx + 8 - side * 20, hy - 162], [hx + 34, hy - 146]), 4.4);
  c.fillStyle = "rgba(217,209,182,1)"; c.beginPath(); c.ellipse(bx, hy + 42, bw, 31, 0, 0, 7); c.fill();
  line(oval(bx, hy + 42, bw, 31), 5); line(curve([bx - bw, hy + 42], [bx, hy + 50 + s.mad * 22], [bx + bw * 0.96, hy + 40]), 4.4); if (side < 0.8) for (const k of [-1, 1]) line([[bx + k * 16, hy + 26], [bx + k * 18, hy + 31]], 4);
  if (s.mad > 0.3) for (let i = 0; i < 9; i++) { const x = bx - bw * 0.8 + i * bw * 0.2, q = 13 * s.mad; line([[x, hy + 46], [x + bw * 0.1, hy + 46 + q], [x + bw * 0.2, hy + 46]], 3, INK, 2, 1); } // teeth
  for (const k of [-1, 1]) {
    const a = k * 0.5 - side * 1.12; if (Math.abs(a) > 1.45) continue; // the far eye is round the corner
    const ex = hx + Math.sin(a) * 112, ey = hy - 20, ew = Math.cos(a) * 17 + 7, big = 1 + s.mad * 0.75;
    if (s.mad < 0.6) { line(oval(ex, ey, ew, 23), 4); c.fillStyle = INK; c.beginPath(); c.ellipse(ex - side * 4 + s.gx * s.look * 6, ey + s.gy * s.look * 5, ew * 0.42, 10, 0, 0, 7); c.fill(); line(curve([ex - ew - 4, ey - 18], [ex, ey - 34], [ex + ew + 4, ey - 18]), 3); }
    if (s.mad > 0) { // scribbled black, round and round
      const q = clamp(s.mad * 1.25, 0, 1), turns = 5 + 34 * q; line(Array.from({ length: Math.round(turns * 6) }, (_, i) => { const n = i / 6, k2 = ((n * 0.37) % 1) ** 0.5 * q; return [ex + Math.cos(n * 6.28) * ew * big * k2, ey + Math.sin(n * 6.28) * 23 * big * k2]; }), 7, "#07070b", 3, 1);
      if (q > 0.9) { c.fillStyle = "#050507"; c.beginPath(); c.ellipse(ex, ey, ew * big, 23 * big, 0, 0, 7); c.fill(); c.fillStyle = "#e9e2ca"; c.beginPath(); c.arc(ex + s.gx * ew * 0.6, ey - 6 + s.gy * 12, 4.4, 0, 7); c.fill(); }
      run(c, ex - 3, ey + 20 * big, 74 * s.bleed, 5, "#07070b"); run(c, ex + 9, ey + 17 * big, 40 * s.bleed, 3.4, "#07070b");
    }
  }
  c.restore();
  // Where to cut
  const neck = curve([356, 656], [496, 690], [636, 640], 22), belly = curve([478, 704], [452, 880], [486, 1086], 30), across = curve([302, 930], [470, 972], [690, 916], 28);
  for (const cut of [neck, belly, across]) dashes(cut, 6.5, RED);
  p.words("x", 336, 668, 50, RED); p.words("1", 650, 640, 48, RED); p.words("2", 494, 736, 48, RED); p.words("3", 706, 914, 48, RED);
  if (s.bleed > 0) { // each line opens, and the ink comes out of it
    const drops = dice(5); for (const [cut, n, far] of [[neck, 13, 330], [across, 11, 210], [belly, 6, 90]]) {
      const open = clamp(s.bleed * 3, 0, 1), some = cut.slice(0, Math.max(2, Math.ceil(cut.length * open))); line(some, 3 + 9 * open, BLEED, 3.5);
      for (let i = 0; i < n; i++) { const at = cut[Math.floor((i + 0.2 + drops() * 0.6) / n * (cut.length - 1))], wait = drops() * 0.5, long = far * (0.3 + drops() * 0.8), wide = 4 + drops() * 6; run(c, at[0], at[1], long * smoothstep(s.bleed, wait, wait + 0.5), wide, BLEED); }
    }
  }
}
// Ink that runs down the paper, with a heavy drop at the end
function run(c, x, y, long, wide, colour) {
  if (long < 3) return; c.fillStyle = c.strokeStyle = colour; c.lineCap = "round"; c.lineWidth = wide * 0.8; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 3, y + long * 0.3, x - 3, y + long * 0.7, x, y + long); c.stroke(); c.beginPath(); c.ellipse(x, y + long, wide * 0.8, wide * 1.25, 0, 0, 7); c.fill();
}
// The labels, the lines to them, and what they turn into. k = 0 to 1
function labels(c, k, frame) {
  const p = pen(c, 300 + (frame % 5) * 13);
  if (k < 0.55) { // measurements
    p.line([[290, 1222], [706, 1222]], 3); for (const x of [290, 706]) { p.line([[x, 1208], [x, 1236]], 3); p.line([[x, 1222], [x + (x < 500 ? 16 : -16), 1212]], 3); p.line([[x, 1222], [x + (x < 500 ? 16 : -16), 1232]], 3); }
    p.words("5.6 cm", 440, 1214, 44); p.line([[966, 330], [966, 1196]], 3); for (const y of [330, 1196]) p.line([[952, y], [980, y]], 3); p.words("8 cm", 890, 602, 44);
  }
  WORDS.forEach(([s, x, y, tx, ty], i) => {
    const wait = (i * 0.37 % 1) * 0.45, q = clamp((k - wait) / 0.4, 0, 1), left = x < 400, wide = s.length * 17; // each in its own time
    if (q < 0.98) p.line([[left ? x + wide + 8 : x - 10, y - 14], [tx, ty]], 2.4, INK, 2, 1);
    if (q < 0.6) p.words(s, x, y, 46);
    if (q > 0) p.line(Array.from({ length: Math.ceil(34 * Math.min(1, q * 2)) }, (_, n) => [x - 6 + (wide + 12) * (n / 33) + p.j(16), y - 16 + (n % 2 ? 17 : -19) + p.j(9)]), q > 0.5 ? 7 : 4.5, "#0e0f18", 5); // crossed out, hard
    if (q > 0.5) { const say = NEXT.slice(0, Math.ceil(NEXT.length * (q - 0.5) * 2)); p.words(say, clamp(x - 14, 48, 770), y + 34 + (i % 3) * 5, 60, i % 3 ? RED : "#0e0f18", 2.4); }
  });
  const big = clamp((k - 0.5) / 0.42, 0, 1); if (big > 0) c.font = `200px ${HAND}`; const size = 200 * 880 / c.measureText(NEXT).width; for (let n = 0; n < 4; n++) p.words(NEXT.slice(0, Math.ceil(NEXT.length * big)), 76 + p.j(7), 1396 + p.j(7), size, n % 2 ? "#7c0f0a" : "#12060a", 2);
}
// The shape that comes out, with a torn edge
const shape = (() => { const r = dice(8), pts = []; const add = (x, y, a, b, from, to, n) => { for (let i = 0; i <= n; i++) { const k = from + (to - from) * i / n, q = 1 + (r() - 0.5) * 0.07; pts.push([x + Math.cos(k) * a * q, y + Math.sin(k) * b * q]); } };
  add(462, 484, 190, 178, 2.75, 6.75, 46); add(500, 880, 272, 246, -0.62, -0.18, 8); add(752, 890, 82, 92, -1.2, 1.3, 12); add(500, 880, 262, 250, 0.35, 0.78, 8); add(582, 1168, 94, 46, -0.4, 1.7, 14); add(430, 1168, 100, 46, 1.4, 3.6, 14); add(500, 880, 262, 256, 2.4, 3.75, 24); return pts; })();
const trace = (c, grow = 0) => { c.beginPath(); shape.forEach(([x, y], i) => { const dx = x - 500, dy = y - 780, l = Math.hypot(dx, dy) || 1; c[i ? "lineTo" : "moveTo"](x + dx / l * grow, y + dy / l * grow); }); c.closePath(); };

export function createFieldbook(c, { level, world }) {
  const prop = world.find("fieldBook"); if (!prop) return null;
  const [w, h, d] = level.props.find((p) => p.kind === "fieldBook").size, unit = w / W, book = prop.group, base = paper().image;
  const sheetOf = (cw, ch) => { const el = Object.assign(document.createElement("canvas"), { width: cw, height: ch }), map = new THREE.CanvasTexture(el); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return { el, map, x: el.getContext("2d") }; };
  const page = sheetOf(W, H), scrap = sheetOf(CUT[2], CUT[3]), px = (x, y) => [(x - W / 2) * unit, (y - H / 2) * unit];
  // The page. A little curl at the free corners
  const flat = new THREE.PlaneGeometry(w * 0.985, d * 0.985, 12, 16).rotateX(-Math.PI / 2), fp = flat.attributes.position; for (let i = 0; i < fp.count; i++) { const a = fp.getX(i) / w + 0.5, b = fp.getZ(i) / d + 0.5; fp.setY(i, 0.012 + 0.16 * Math.max(0, a + b - 1.62) ** 2 * 2.4 + 0.01 * Math.sin(a * 6) * Math.sin(b * 7)); } flat.computeVertexNormals();
  const top = new THREE.Mesh(flat, mat("#ffffff", 0.92, { map: page.map, kind: "paper" })); top.position.y = h; top.receiveShadow = true; book.add(top);
  // The scrap: a strip that bends from the feet up
  const ROWS = 26, tall = FEET[1] - CUT[1], sg = new THREE.PlaneGeometry(1, 1, 8, ROWS), sp = sg.attributes.position, skin = mat("#ffffff", 0.9, { map: scrap.map, side: THREE.DoubleSide, alphaTest: 0.5, kind: "paper", emissive: "#ffd9a0", emissiveMap: scrap.map, emissiveIntensity: 0 }); // the lamp behind it shines through the paper
  const body = new THREE.Mesh(sg, skin); body.castShadow = true; body.receiveShadow = true; body.frustumCulled = false; const walkerOf = new THREE.Group().add(body); walkerOf.visible = false; book.add(walkerOf);
  const [fx, fz] = px(...FEET), foot = new THREE.Vector3(fx, h + 0.03, fz), below = (CUT[3] - tall) / CUT[3]; // below = how much of the scrap is under its feet
  const bend = (k, sway, wild) => { // k: 0 = flat on the page, 1 = standing
    const sw = CUT[2] * unit, sh = CUT[3] * unit, cx = (CUT[0] + CUT[2] / 2 - FEET[0]) * unit, dl = sh / ROWS, rows = [[0, 0]]; let y = 0, z = 0;
    for (let i = 1; i <= ROWS; i++) { const u = i / ROWS, a = clamp(k * 1.7 - (1 - u) * 0.7, 0, 1) * (Math.PI / 2) + (k > 0.98 ? 0.12 * Math.sin(u * 5 + wild) : 0.5 * Math.sin(k * Math.PI) * u); y += Math.sin(a) * dl; z -= Math.cos(a) * dl; rows.push([y, z]); }
    const drop = rows[Math.round(below * ROWS)];
    for (let i = 0; i < sp.count; i++) { const col = i % 9, row = ROWS - Math.floor(i / 9), u = row / ROWS, side = (col / 8 - 0.5); sp.setXYZ(i, cx + side * sw + sway * u * u, Math.max(0, rows[row][0] - drop[0]) + 0.004, rows[row][1] - drop[1] + k * 0.22 * side * side * Math.sin(u * 3)); }
    sp.needsUpdate = true; sg.computeVertexNormals();
  };
  const S = { look: 0, mad: 0, bleed: 0, gx: 0, gy: 0, twist: 0 };
  let t = 0, on = false, spent = false, shown = -1, known = false, words = 0, torn = false, ending = 0, k = 0, dark = 0, shake = 0, cues = new Set(), stamp = 0;
  const drawPage = (frame) => {
    const x = page.x; x.drawImage(base, 0, 0); if (torn) hole(x); else duck(x, S, frame); labels(x, words, frame); if (stamp) for (let i = 0; i < stamp; i++) print(x, i); page.map.needsUpdate = true;
  };
  const hole = (x) => { // the page under it, and a white torn edge
    x.save(); trace(x, 7); x.fillStyle = "#efe8d2"; x.fill(); trace(x); x.clip(); x.fillStyle = "#4c4433"; x.fillRect(0, 0, W, H); x.globalAlpha = 0.34; x.drawImage(base, 40, 60); x.globalAlpha = 1;
    x.strokeStyle = "rgba(8,5,3,.55)"; x.lineWidth = 46; trace(x); x.stroke(); const r = dice(21); for (let i = 0; i < 46; i++) { const q = 2 + r() ** 5 * 74, a = 310 + r() * 420, b = 420 + r() * 740; x.fillStyle = `rgba(18,3,7,${0.5 + r() * 0.45})`; x.beginPath(); for (let n = 0; n <= 18; n++) { const k = n / 18 * 6.283, w = q * (1 + 0.2 * Math.sin(k * 3 + i) + 0.1 * Math.sin(k * 7 + i * 2)); x.lineTo(a + Math.cos(k) * w, b + Math.sin(k) * w * 0.85); } x.fill(); if (q > 14) run(x, a, b, q * 3 + r() * 90, 5, "#120307"); } x.restore(); // ink that soaked through
  };
  const print = (x, i) => { const s = i % 2 ? 1 : -1, y = 1226 + i * 40, q = 0.95 - i * 0.05; x.save(); x.translate(500 + s * 62, y); x.scale(q, q); x.fillStyle = `rgba(16,4,8,${0.86 - i * 0.1})`; x.beginPath(); x.moveTo(0, -26); x.lineTo(-40, 26); x.lineTo(-14, 16); x.lineTo(0, 32); x.lineTo(14, 16); x.lineTo(40, 26); x.closePath(); x.fill(); x.restore(); };
  const drawScrap = (frame) => { const x = scrap.x; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, CUT[2], CUT[3]); x.save(); x.translate(-CUT[0], -CUT[1]); trace(x, 6); x.fillStyle = "#efe8d2"; x.fill(); trace(x); x.clip(); x.drawImage(base, 0, 0); duck(x, S, frame); x.restore(); scrap.map.needsUpdate = true; };
  const cue = (name, at) => { if (t >= at && !cues.has(name)) { cues.add(name); api.onCue?.(name, spot); } };
  const spot = new THREE.Vector3(), aim = new THREE.Vector3(), eye = new THREE.Vector3(), rest = new THREE.Vector3(), turnTo = new THREE.Quaternion(), view = new THREE.Object3D(), local = new THREE.Vector3(), from = new THREE.Vector3(), ahead = new THREE.Vector3();
  // Where the camera is: [second, looks at x y z, stands at x y z], measured from the middle of the page
  const SHOTS = [[0, 0, 0, 0.2, 0, 10.6, 6], [1.7, 0, 0, 0.05, 0, 9.6, 4.6], [3.9, -0.2, 0, -1, -0.1, 5, 1.7], [5, -0.2, 0, -1.1, -0.1, 4.3, 1.3], [6.4, -0.1, 0, -0.1, 0.1, 6.6, 3], [8.2, 0, 0, 0.5, 0, 9.2, 4.6], [9.1, 0, 0.5, 0.6, 0.6, 6.6, 7.4], [10.2, 0, 1.9, 1.6, 0.8, 4.2, 9.4], [11.7, 0, 2.2, 3, 0.4, 3.4, 9.6], [12.1, 0, 2.5, 4, 0.2, 3.1, 9.6]];
  const STAND = 8.3, WALK = [10.1, 10.65, 11.2], LEAP = 11.72, END = 12.05;
  // While the camera is low, everything far away is black and blurred: leave it out, that keeps it smooth
  let away = null; const [bx, bz] = level.props.find((p) => p.kind === "fieldBook").at;
  const farAway = (hide) => { if (hide === !!away) return; if (hide) { away = world.props.filter((p) => p.group.visible && Math.hypot(p.group.position.x - bx, p.group.position.z - bz) > c.clear); for (const p of away) p.group.visible = false; } else { for (const p of away) p.group.visible = true; away = null; } };
  const api = {
    onCue: null, // a hook for sounds: (what, where). what = open, turn, eyes, bleed, scribble, tear, stand, step1, step2, step3, leap, end
    focus: spot, near: prop,
    get on() { return on; }, get t() { return t; }, get spent() { return spent; }, get canSkip() { return on && known && !ending; }, get dark() { return dark; }, get view() { return k; },
    takeShake() { const s = shake; shake = 0; return s; },
    // Is this a good moment? Only once a night
    wants: (at) => c.on && !on && !spent && book.visible && (local.copy(at), book.updateWorldMatrix(true, false), book.worldToLocal(local), Math.hypot(Math.max(0, Math.abs(local.x) - w / 2), Math.max(0, Math.abs(local.z) - d / 2)) < c.near),
    start() { known = seenScenes.has("notebook"); seenScenes.add("notebook"); on = true; spent = true; t = 0; ending = 0; shown = -1; cues.clear(); book.updateWorldMatrix(true, false); book.localToWorld(spot.set(0, h, -0.6)); },
    skip() { if (on) t = Math.max(t, END); },
    reset() { farAway(false); on = false; spent = false; torn = false; words = 0; k = dark = shake = stamp = ending = 0; Object.assign(S, { look: 0, mad: 0, bleed: 0, gx: 0, gy: 0, twist: 0 }); walkerOf.visible = false; drawPage(0); bend(0, 0, 0); drawScrap(0); },
    async ready(renderer) { renderer.initTexture(page.map); renderer.initTexture(scrap.map); },
    update(dt, { camera, duckAt, calm }) {
      if (!on) return;
      if (!ending) t += dt * c.pace;
      local.copy(duckAt); book.worldToLocal(local); const frame = Math.floor(t * c.fps / c.pace), step = frame !== shown;
      for (const [n, at] of [["open", 0.1], ["turn", 1.9], ["eyes", 4.1], ["bleed", 5], ["scribble", 6], ["tear", STAND], ["stand", 9.8], ["step1", WALK[0]], ["step2", WALK[1]], ["step3", WALK[2]], ["leap", LEAP], ["end", END]]) cue(n, at);
      if (step && t < END) { // everything on paper moves in steps
        shown = frame; const l = Math.hypot(local.x, local.z) || 1; S.gx = clamp(local.x / Math.max(l, 2), -1, 1); S.gy = clamp((local.z + 1.2) / Math.max(l, 2), -1, 1);
        S.look = smoothstep(t, 1.9, 3.9); S.mad = smoothstep(t, 4.1, 5); S.bleed = smoothstep(t, 5, 8.2); S.twist = t > 9.9 ? 0.34 * smoothstep(t, 9.9, 10.5) + (frame % 2) * 0.03 : 0; words = smoothstep(t, 6, 8); const was = torn; torn = t > STAND; stamp = t > WALK[0] ? WALK.filter((s) => t > s).length * 2 : 0;
        if (t < STAND || (t < 9.4 && frame % 2) || !was || stamp) drawPage(t > 9.4 ? 1 : frame);
        if (torn) {
          drawScrap(frame); walkerOf.visible = true; const up = smoothstep(t, STAND + 0.1, 9.8), n = WALK.filter((s) => t > s).length, q = n ? clamp((t - WALK[n - 1]) / 0.28, 0, 1) : 0, gone = n ? (n - 1 + q) * 0.72 : 0, jerk = frame % 2 ? 1 : -1;
          skin.emissiveIntensity = up * c.through;
          bend(up, (n % 2 ? 0.34 : -0.3) * (n ? 1 : 0) + jerk * 0.05, frame * 1.7);
          walkerOf.position.set(foot.x + (n ? jerk * 0.03 : 0), foot.y + (q > 0 && q < 1 ? 0.26 : 0) - Math.max(0, gone - 1.1) * 0.1, foot.z + gone); walkerOf.rotation.set(0, 0, n ? (n % 2 ? 1 : -1) * 0.09 : 0);
          if (n && q === 1 && !cues.has("k" + n)) { cues.add("k" + n); shake = 0.28; }
        }
      }
      if (t > LEAP && t < END) { // straight at your face
        const q = clamp((t - LEAP) / (END - LEAP), 0, 1) ** 2; ahead.copy(camera.position); book.worldToLocal(ahead); walkerOf.position.lerpVectors(from.set(foot.x, foot.y, foot.z + 2.16), ahead.add(aim.set(0, -2.9, -1.1)), q); walkerOf.rotation.set(0.25 * q, 0, 0.2 * q); shake = calm ? 0 : 0.5 * q;
      }
      if (t >= END && !ending) { ending = 1e-6; torn = true; words = 1; stamp = 6; S.bleed = 1; walkerOf.visible = false; walkerOf.rotation.set(0, 0, 0); drawPage(1); }
      if (ending) ending += dt;
      dark = ending ? 1 - smoothstep(ending, 0.4, 1.1) : calm ? 0 : t > LEAP + 0.24 ? 0.6 : 0;
      farAway(t > 8.9 && !ending); k = ending ? (ending < 0.35 ? 1 : 0) : smoothstep(t / c.pace, 0, 1.3); if (ending > 1.15) { on = false; k = dark = 0; return; }
      if (!k) return;
      let i = 0; while (i < SHOTS.length - 2 && t > SHOTS[i + 1][0]) i++; const a = SHOTS[i], b = SHOTS[i + 1], q = smoothstep(t, a[0], b[0]), at = (n) => lerp(a[n], b[n], q);
      book.localToWorld(aim.set(at(1), h + at(2), at(3))); book.localToWorld(eye.set(at(4), h + at(5), at(6)));
      rest.copy(camera.position); turnTo.copy(camera.quaternion); view.position.copy(eye); view.up.set(0, 1, 0); camera.position.copy(eye); camera.lookAt(aim); eye.copy(rest).lerp(camera.position, k); turnTo.slerp(camera.quaternion, k); camera.position.copy(eye); camera.quaternion.copy(turnTo); camera.fov = lerp(camera.fov, 40, k); camera.updateProjectionMatrix();
      if (torn && !ending) book.localToWorld(spot.copy(walkerOf.position).setY(h + 3 * smoothstep(t, STAND + 0.1, 9.8))); else spot.copy(aim); // what is sharp
    },
  };
  // The wire, the cover, and all the pages under this one
  const wire = mat("#6d6f70", 0.35, { kind: "metal" }), coil = []; for (let i = 0; i < 30; i++) coil.push(place(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.026, 6, 14), wire), -w / 2 + 0.05, h * 0.62, -d / 2 + 0.2 + i * (d - 0.4) / 29)); const g = new THREE.Group().add(...coil); g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); book.add(g);
  document.fonts?.load(`40px ${HAND}`).then(() => { if (!on && !spent) api.reset(); }).catch(() => {}); api.reset();
  return api;
}
