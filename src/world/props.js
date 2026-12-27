import { glassLook } from "./spill.js";
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { mat, led, edged, place, turn, box, cyl, ball, donut, lathe, sheet, tube, dice, paint, write, bake, HAND, MONO } from "./kit.js";
import * as art from "./art.js";
import { keyboard } from "./keyboard.js";
import { mouse, receiver } from "./mouse.js";
import { paperback, openBook } from "./books.js";
import { mouthParts, tongue } from "../monsters/models.js";

// Shared paint box
const as = (kind, extra) => ({ kind, ...extra }), glazed = (kind, clearcoat, clearcoatRoughness) => ({ kind, clearcoat, clearcoatRoughness });
const M = {
  cream: mat("#cbbfa6", 0.55, as("plastic")), plate: mat("#1c1a19", 0.6, as("plastic")), black: mat("#17171a", 0.45, as("plastic")), rubber: mat("#201f22", 0.85, as("rubber")),
  steel: mat("#b9b4aa", 0.32, as("metal", { metalness: 0.85 })), red: mat("#b3261a", 0.42, glazed("painted", 0.7, 0.18)), redDark: mat("#6f150e", 0.45, as("painted")),
  green: mat("#2f5d4a", 0.4, as("painted")), greenDark: mat("#1d3a2f", 0.5, as("painted")), sleeve: mat("#1d3a2f", 0.85, as("card")), paper: mat("#e6dcc6", 0.95, as("paper")),
  yellow: mat("#e3a722", 0.42, as("plastic")), pad: mat("#e3a722", 0.92, as("paper")), pink: mat("#d9807a", 0.9, as("eraser")), wood: mat("#d8a66c", 0.85, as("card")), coffee: mat("#1d0d05", 0.08),
  clay: mat("#a9512f", 0.85, as("clay")), soil: mat("#1f130c", 1, as("clay")), leaf: mat("#3f7a4a", 0.55, as("leaf")), leafTip: mat("#a8483d", 0.6, as("leaf")),
  tape: mat("#c99a45", 0.25, as("plastic")), card: mat("#a07a4e", 0.95, as("card")), white: mat("#ded7c8", 0.45, glazed("ceramic", 0.9, 0.07)), knob: mat("#ded7c8", 0.45, as("plastic")),
  white2: mat("#cfc8ba", 0.6, as("rubber")), stem: mat("#4c4a22", 0.8, as("leaf")), wilt: mat("#ffffff", 0.7, as("leaf", { side: THREE.DoubleSide })),
  napkin: mat("#d9d2c4", 0.98, as("paper", { side: THREE.DoubleSide })), cookie: mat("#a86a30", 0.9, as("cookie")), choc: mat("#24120a", 0.4, as("cookie")),
  cushion: mat("#201f22", 0.8, as("pad")),
};
const keep = (o, name) => { o.userData.keep = true; if (name) o.name = name; return o; };

const hidden = (o, name) => { o.visible = false; return keep(o, name); };

// Each builder returns parts standing on y = 0, sized [width, height, depth].
export const build = {
  keyboard, mouse, receiver,

  monitor([w, h, d]) {
    const y = h / 2 + 3, out = [
      place(box(8, 0.5, 5, M.black, 0.24), 0, 0.25, 0), place(box(1.6, 5, 0.8, M.black, 0.2), 0, 2.5, -0.8),
      place(box(w, h, d, M.black, 0.3), 0, y, 0), place(box(w - 5, h - 4, 0.7, M.plate, 0.3), 0, y, -d / 2 - 0.1),
      place(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.9, h - 1.5), mat("#ffffff", 0.16, { map: art.smudges(), kind: "glass" })), 0, y + 0.25, d / 2 + 0.01),
      keep(place(ball(0.09, led("#ff2a12"), 12), w / 2 - 0.8, 3.4, d / 2)),
      hidden(place(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.9, h - 1.5), new THREE.MeshBasicMaterial({ map: art.badSignal() })), 0, y + 0.25, d / 2 + 0.03), "screen"),
    ];
    for (let i = 0; i < 7; i++) out.push(place(box(9, 0.12, 0.12, M.black, 0.04), 0, y - 2 + i * 0.5, -d / 2 - 0.45));
    // Notes stuck along the bottom edge
    [["fix\nspacing", "#ffd95e", -8.6], ["sleep??", "#f58f7c", -5.7], ["who moved\nmy stapler", "#9fd9a8", 6.2]].forEach(([t, col, x], i) => {
      const map = paint(256, 256, (c) => { c.fillStyle = col; c.fillRect(0, 0, 256, 256); t.split("\n").forEach((l, k, a) => write(c, l, 128, 135 + (k - (a.length - 1) / 2) * 62, 70, "#2b2320", HAND)); });
      out.push(turn(place(new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), mat("#fff", 0.95, { map, side: THREE.DoubleSide, kind: "paper" })), x, 3.1, d / 2 + 0.16), -0.13, 0, [0.06, -0.09, 0.04][i]));
    });
    return out;
  },

  mug([w, h], { mugPhoto }) {
    const r = w / 2;
    const cup = lathe([[0, 0.12], [r * 0.8, 0.12], [r * 0.84, 0], [r * 0.95, 0.06], [r, 0.3], [r, h - 0.14], [r - 0.05, h - 0.03], [r - 0.14, h], [r - 0.24, h - 0.05], [r - 0.27, h - 0.2], [r - 0.27, 0.4], [0, 0.4]], M.white);
    const band = place(new THREE.Mesh(new THREE.CylinderGeometry(r + 0.012, r + 0.012, h - 0.75, 48, 1, true), mat("#fff", 0.45, { map: art.mugBand(mugPhoto), ...glazed("ceramic", 0.9, 0.07) })), 0, h / 2 + 0.05, 0);
    band.rotation.y = mugPhoto ? -0.85 : -0.5; // a picture is turned clear of the handle
    return [cup, band, place(cyl(r - 0.26, r - 0.26, 0.05, M.coffee), 0, h - 0.27, 0), place(donut(h * 0.27, 0.24, M.white), r + 0.3, h * 0.52, 0)];
  },

  book: paperback, openBook,

  phone: ([w, h, d]) => [place(box(w, h, d, M.black, 0.18), 0, h / 2, 0), place(sheet(w - 0.3, d - 0.3, mat("#fff", 0.12, { map: art.phoneFace(), kind: "glass" })), 0, h + 0.008, 0), place(box(0.08, 0.14, 0.9, M.steel, 0.03), w / 2, h / 2, -1.4),
    hidden(place(sheet(w - 0.3, d - 0.3, new THREE.MeshBasicMaterial({ map: art.phoneNotice() })), 0, h + 0.02, 0), "notice")],

  notepad([w, h, d], { noteMap }) {
    const out = [];
    for (let i = 0; i < 6; i++) out.push(turn(place(box(w, h / 6, d, M.pad, 0.02), 0, (i + 0.5) * h / 6, 0), 0, Math.sin(i * 2.4) * 0.03, 0));
    return [...out, place(sheet(w, d, mat("#fff", 0.95, { map: noteMap, kind: "paper" })), 0, h + 0.012, 0)];
  },

  // The top half hinges at the back. There is something inside.
  stapler([w, h, d]) {
    const top = bake(new THREE.Group().add(
      place(box(w, 0.62, d * 0.96, M.red, 0.3), 0, 0.42, 0), place(box(w * 0.66, 0.34, d * 0.72, M.red, 0.17), 0, 0.78, -0.2),
      place(box(w * 0.72, 0.2, d * 0.9, M.steel, 0.05), 0, 0.06, 0.05), place(box(w * 0.5, 0.3, 0.35, M.steel, 0.06), 0, 0.08, d * 0.44),
      place(ball(0.17, M.steel, 14), w * 0.5, 0.42, d * 0.28), place(ball(0.17, M.steel, 14), -w * 0.5, 0.42, d * 0.28)));
    const back = d / 2 - 0.5, jaw = turn(place(new THREE.Group(), 0, 0.92 - back * 0.13, -back), -0.13);
    const mouth = place(mouthParts(w, d, 0), 0, 0, back), lick = tongue(w, d);
    mouth.name = "mouth";
    lick.name = "tongue";
    mouth.visible = lick.visible = false;
    jaw.name = "jaw";
    jaw.add(place(top, 0, 0, back), mouth);
    jaw.traverse((o) => { if (o.isMesh) o.userData.keep = true; }); // stays separate so it can move
    lick.userData.keep = true;
    return [place(box(w * 0.94, 0.34, d, M.redDark, 0.16), 0, 0.17, 0), place(box(w * 0.6, 0.08, 0.9, M.steel, 0.03), 0, 0.37, d * 0.36), place(box(w * 0.86, 1.1, 0.95, M.redDark, 0.25), 0, 0.72, -d / 2 + 0.55), jaw, lick];
  },

  tape: ([w, h]) => [
    lathe([[w * 0.34, 0], [w / 2 - 0.04, 0], [w / 2, 0.05], [w / 2, h - 0.05], [w / 2 - 0.04, h], [w * 0.34, h]], M.tape),
    lathe([[w * 0.34, h], [w * 0.34, 0], [w * 0.29, 0], [w * 0.29, h], [w * 0.34, h]], M.card),
    turn(place(box(0.7, h * 0.94, 0.03, M.tape, 0.01), w / 2 + 0.25, h / 2, 0.5), 0, 0.5, 0),
  ],

  lamp([w, h]) {
    const r = w / 2, joint = (x, y, z) => place(ball(0.42, M.steel, 18), x, y, z);
    const lower = turn(place(cyl(0.2, 0.2, 9, M.steel), 0, 5, -1.4), -0.18), upper = turn(place(cyl(0.2, 0.2, 6.6, M.steel), -2.7, 10.6, -1.2), 0.25, 0, 1.1);
    const shade = new THREE.Group().add(
      lathe([[0.7, 2.4], [0.95, 2.35], [1.2, 1.7], [2.55, 0], [2.68, 0], [2.68, 0.1], [1.3, 1.85], [1.0, 2.6], [0, 2.6]], mat("#2f5d4a", 0.4, { side: THREE.DoubleSide, kind: "painted" })),
      keep(place(ball(0.8, led("#000000", 1)), 0, 0.9, 0), "bulb"));
    turn(place(shade, -5.7, 10.4, 0), 0.08, 0, 0.16);
    const rocker = new THREE.Group().add(place(box(1.5, 0.42, 1.05, M.knob, 0.14), 0, 0, 0));
    turn(place(rocker, 0, h + 0.22, 1.75), 0.2);
    return [
      lathe([[0, 0], [r, 0], [r, h * 0.55], [r - 0.14, h * 0.86], [r - 0.42, h], [0, h]], M.green),
      place(box(2.1, 0.16, 1.6, M.greenDark, 0.07), 0, h + 0.04, 1.75), lower, upper, joint(0, 0.95, -0.65), joint(0, 9.45, -2.2), joint(-5.55, 12.9, -0.2),
      shade, keep(rocker, "switch"), keep(place(ball(0.13, led("#ff2a12"), 12), 1.45, h + 0.12, 1.75), "led"),
    ];
  },

  pencil([w, l]) {
    const g = new THREE.Group().add(
      new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, l - 1.7, 6), M.yellow), place(cyl(0.05, w / 2, 0.75, M.wood, 6), 0, l / 2 - 0.48, 0), place(cyl(0.005, 0.055, 0.14, M.plate, 8), 0, l / 2 - 0.05, 0),
      place(cyl(w * 0.52, w * 0.52, 0.42, M.steel, 16), 0, -l / 2 + 0.65, 0), place(cyl(w * 0.46, w * 0.46, 0.45, M.pink, 16), 0, -l / 2 + 0.23, 0));
    return [turn(place(g, 0, w / 2 * Math.cos(Math.PI / 6), 0), Math.PI / 2, Math.PI / 6)]; // lies on a flat side
  },

  cable(_, { path, plug, tangle }) {
    if (tangle) { // loops that nobody will ever untangle. It looks a little like something asleep
      const [tx, tz, r] = tangle, rnd = dice(Math.round(tx * 10)), pts = path.map(([x, z]) => [x, 0.14, z]);
      const n = 58;
      for (let i = 0; i < n; i++) {
        const a = i * 0.62 + Math.atan2(pts[1][2] - tz, pts[1][0] - tx), k = r * (0.62 + 0.3 * Math.sin(i * 0.37) + rnd() * 0.16);
        pts.push([tx + Math.cos(a) * k + Math.sin(i * 0.21) * r * 0.35, 0.14 + 0.62 * Math.abs(Math.sin(i * 0.83 + rnd() * 0.5)) * (0.4 + rnd() * 0.6), tz + Math.sin(a) * k * 0.8 + Math.cos(i * 0.17) * r * 0.3]);
      }
      const [ex, , ez] = pts[pts.length - 1];
      pts.push([ex + 0.7, 0.14, ez + 0.9]);
      const head = new THREE.Group().add(place(box(0.44, 0.24, 0.75, M.white2, 0.09), 0, 0, 0.3), place(box(0.3, 0.1, 0.36, M.steel, 0.04), 0, 0, 0.8));
      return [tube(pts, 0.085, M.white2, 280), turn(place(head, ex + 0.7, 0.15, ez + 0.9), 0, 0.65, 0)];
    }
    const out = [tube(path.map(([x, z]) => [x, 0.16, z]), 0.16, M.rubber, 70)];
    if (plug) {
      const [[x, z], [x2, z2]] = path, tip = new THREE.Group().add(place(box(0.6, 0.34, 0.9, M.rubber, 0.12), 0, 0, 0.3), place(box(0.4, 0.16, 0.5, M.steel, 0.06), 0, 0, 0.95));
      out.push(turn(place(tip, x, 0.18, z), 0, Math.atan2(x - x2, z - z2), 0));
    }
    return out;
  },

  // Slightly dead. Every stem ends in something like a hand.
  plant([w, h]) {
    const r = w / 2, rnd = dice(26), leaves = [], q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), c = new THREE.Color();
    const out = [lathe([[0, 0], [r * 0.72, 0], [r * 0.92, h * 0.72], [r, h * 0.72], [r, h], [r * 0.86, h], [r * 0.84, h * 0.86], [0, h * 0.86]], M.clay), place(cyl(r * 0.85, r * 0.85, 0.1, M.soil), 0, h * 0.87, 0)];
    const leaf = (at, dir, size, dead, roll = 0) => {
      const z = dir.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
      q.setFromRotationMatrix(m4.makeBasis(x, y, z)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll));
      leaves.push([new THREE.Matrix4().compose(at, q, new THREE.Vector3(size * 0.75, size, size)), c.set(dead > 0.6 ? "#6b4a22" : dead > 0.35 ? "#8a7a2c" : "#3d5a2c").multiplyScalar(0.75 + rnd() * 0.5).clone()]);
    };
    // The first ones hang down to the desk, so the duck's light throws their fingers across it.
    const low = [-10, 32, 78, 112].map(THREE.MathUtils.degToRad);
    for (let s = 0; s < 11; s++) {
      const hangs = s < low.length;
      const a = hangs ? low[s] : s * 2.4 + rnd() * 0.4, tall = 3.2 + rnd() * 2.6, lean = 1.1 + rnd() * 1.7, limp = 0.5 + rnd() * 1.7, dead = rnd(), y0 = h * 0.86;
      const at = (d, y) => new THREE.Vector3(Math.cos(a) * d, y, Math.sin(a) * d);
      const pts = [at(0.25, y0), at(0.4 + lean * 0.2, y0 + tall * 0.5), at(0.5 + lean * 0.65, y0 + tall * 0.92), at(0.6 + lean * 1.1, y0 + tall), at(0.7 + lean * 1.5, y0 + tall - limp)];
      if (hangs) { const far = 2.9 + rnd() * 0.8; pts.splice(1, 4, at(0.9, y0 + 1.3), at(1.8, y0 + 1.7 + rnd() * 0.5), at(far * 0.88, y0 + 0.5), at(far, 1.15 + rnd() * 0.5)); }
      const curve = new THREE.CatmullRomCurve3(pts);
      out.push(new THREE.Mesh(new THREE.TubeGeometry(curve, 26, 0.06, 6), M.stem));
      const tip = curve.getPoint(1), way = curve.getTangent(1);
      for (let f = 0; f < 5; f++) { // the fingers
        const spread = (f - 2) * 0.42, d = way.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread).add(new THREE.Vector3(0, -0.15 - Math.abs(f - 2) * 0.06, 0));
        leaf(tip, d, (1.15 - Math.abs(f - 2) * 0.17 + rnd() * 0.25) * (hangs ? 0.68 : 1), dead + rnd() * 0.3, spread * 0.4);
      }
      for (let k = 0; k < 3; k++) { const u = 0.35 + rnd() * 0.45, side = rnd() * 6.28; leaf(curve.getPoint(u), new THREE.Vector3(Math.cos(side), -0.5 - rnd() * 0.6, Math.sin(side)), 0.45 + rnd() * 0.4, dead + 0.25 + rnd() * 0.4); }
    }
    for (const [x, z] of [[2.6, 1.7], [3.4, -0.9], [1.4, 3], [2.9, 3.1], [4.6, 1]]) leaf(new THREE.Vector3(x, 0.06, z), new THREE.Vector3(rnd() - 0.5, 0.02, rnd() - 0.5), 0.7 + rnd() * 0.4, 1, rnd() * 0.3); // already fell off
    // One long curled finger, folded along the middle
    const g = new THREE.PlaneGeometry(1, 1, 4, 9), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getY(i) + 0.5, x = p.getX(i) * 2, wide = 0.26 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.07)), 0.7) * (1 - u * 0.45);
      p.setXYZ(i, x * wide, Math.abs(x) * wide * 0.5 + 0.22 * Math.sin(u * 2.2) - u * u * 0.6 + Math.sin(u * 14 + x * 2) * 0.012, u * 1.7);
    }
    g.computeVertexNormals();
    const all = new THREE.InstancedMesh(g, M.wilt, leaves.length);
    leaves.forEach(([m, col], i) => { all.setMatrixAt(i, m); all.setColorAt(i, col); });
    all.computeBoundingSphere();
    return [...out, all];
  },

  sketchbook([w, h, d]) {
    const rings = [];
    for (let i = 0; i < 17; i++) rings.push(place(turn(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 6, 14), M.steel), 0, 0, 0), 0, h, -d / 2 + 0.3 + i * (d - 0.6) / 16));
    const page = new THREE.PlaneGeometry(w - 0.16, d - 0.14, 40, 6).rotateX(-Math.PI / 2), p = page.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)) / (w / 2), corner = Math.max(0, p.getX(i) / (w / 2) + p.getZ(i) / (d / 2) - 1.5); p.setY(i, h + 0.012 + 0.05 * Math.sin(Math.min(1, x * 1.05) * Math.PI) + corner * corner * 1.3); }
    page.computeVertexNormals();
    return [place(box(w, 0.06, d, M.black, 0.03), 0, 0.03, 0), ...[-1, 1].map((s) => place(box(w / 2 - 0.12, h - 0.06, d - 0.12, M.paper, 0.02), s * w / 4, 0.06 + (h - 0.06) / 2, 0)),
      new THREE.Mesh(page, mat("#fff", 0.95, { map: art.sketchbook(), side: THREE.DoubleSide, kind: "paper" })), ...rings];
  },

  // A drawing tablet pen
  stylus([w, l]) {
    const r = w / 2, g = new THREE.Group().add(
      lathe([[0, -l / 2], [r * 0.7, -l / 2 + 0.02], [r * 0.85, -l / 2 + 0.12], [r * 0.8, -l * 0.1], [r, l * 0.22], [r * 0.95, l * 0.36], [r * 0.42, l / 2 - 0.12], [r * 0.3, l / 2 - 0.08]], M.black), place(cyl(0.035, 0.05, 0.16, M.white2, 10), 0, l / 2 - 0.04, 0),
      place(box(0.16, 0.95, 0.09, M.plate, 0.04), 0, l * 0.2, r * 0.95), place(cyl(r * 1.01, r * 1.01, 0.05, M.steel, 30), 0, l * 0.235, 0));
    return [turn(place(g, 0, r * Math.cos(Math.PI / 6), 0), Math.PI / 2, Math.PI / 6)];
  },

  napkin([w, , d]) {
    const g = new THREE.PlaneGeometry(w, d, 28, 28).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rim = Math.max(Math.abs(x) / w, Math.abs(z) / d) * 2; p.setY(i, 0.03 + 0.05 * Math.abs(Math.sin(x * 2.1 + z * 0.7) * Math.sin(z * 1.7 - x)) * rim + Math.max(0, rim - 0.85) * 0.9 * Math.abs(Math.sin(x + z * 1.3)) + (Math.abs(x) < 0.09 || Math.abs(z) < 0.09 ? 0.02 : 0)); }
    g.computeVertexNormals();
    return [new THREE.Mesh(g, M.napkin)];
  },
  cookie([w, h]) {
    const r = w / 2, s = new THREE.Shape(), rnd = dice(15), n = 160;
    const bites = [[0.95, 0.5], [0.72, 1.02], [1.15, 0.02]].map(([k, a]) => [Math.cos(a) * r * k, Math.sin(a) * r * k, r * 0.42]);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2; let k = r * (0.93 + Math.sin(a * 5) * 0.012 + Math.sin(a * 11 + 1) * 0.012);
      while (k > 0.1 && bites.some(([x, y, b]) => Math.hypot(Math.cos(a) * k - x, Math.sin(a) * k - y) < b * (1 + Math.sin(a * 47) * 0.035))) k -= 0.02;
      s[i ? "lineTo" : "moveTo"](Math.cos(a) * k, Math.sin(a) * k);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: h * 0.35, bevelSize: 0.1, bevelThickness: h * 0.3, bevelSegments: 5, curveSegments: 4 }).rotateX(-Math.PI / 2).translate(0, h * 0.3, 0);
    const chips = [];
    for (let i = 0; i < 60 && chips.length < 13; i++) { const a = rnd() * 6.28, k = Math.sqrt(rnd()) * r * 0.84, x = Math.cos(a) * k, z = Math.sin(a) * k; if (bites.some(([bx, by, b]) => Math.hypot(x - bx, -z - by) < b + 0.2) || chips.some((o) => Math.hypot(o.position.x - x, o.position.z - z) < 0.36)) continue; const c = place(ball(0.13 + rnd() * 0.08, M.choc, 10), x, h * 0.93, z); c.scale.set(1, 0.7, 1.2); chips.push(turn(c, rnd(), rnd() * 6, rnd())); }
    return [new THREE.Mesh(g, M.cookie), ...chips];
  },

  receipt([w, , d], { seed }) {
    const g = new THREE.PlaneGeometry(w, d, 6, 40).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { // both ends still remember the roll
      const z = p.getZ(i), flat = d * 0.24, over = Math.max(0, Math.abs(z) - flat), R = 0.62 + seed * 0.1, a = over / R;
      p.setZ(i, Math.sign(z) * (Math.min(Math.abs(z), flat) + Math.sin(a) * R)); p.setY(i, 0.03 + (1 - Math.cos(a)) * R * 0.9 + Math.sin(p.getX(i) * 2 + z) * 0.012);
    }
    g.computeVertexNormals();
    return [new THREE.Mesh(g, mat("#fff", 0.8, { map: art.receipt(seed), side: THREE.DoubleSide, kind: "paper" }))];
  },
  sticky([w], { seed }) {
    const g = new THREE.PlaneGeometry(w, w, 10, 10).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / w + 0.5, x = p.getX(i) / w; p.setY(i, 0.04 + z ** 2.4 * (0.45 + x * (seed % 2 ? 0.5 : -0.4))); uv.setXY(i, (uv.getX(i) + (seed % 2)) / 2, (uv.getY(i) + (seed < 2 ? 1 : 0)) / 2); }
    g.computeVertexNormals();
    return [new THREE.Mesh(g, (M.sticky ??= mat("#fff", 0.95, { map: art.stickies(), side: THREE.DoubleSide, kind: "paper" })))];
  },

  // Lies on its side, mouth towards +x
  tumbler([w, l]) {
    const r = w / 2, t = 0.09, g = lathe([[0, 0], [r * 0.8, 0], [r * 0.86, 0.06], [r, l - 0.05], [r - t * 0.5, l], [r - t, l - 0.05], [r * 0.86 - t, 0.42], [r * 0.6, 0.34], [0, 0.32]], glassLook());
    g.userData.keep = true;
    g.renderOrder = 3;
    return [turn(place(g, -l / 2, r - 0.02, 0), 0, 0, -Math.PI / 2)];
  },

  headphones([w, h]) {
    const r = w / 2 - 1.1, out = [turn(place(donut(r, 0.28, M.black, Math.PI), 0, h * 0.5, 0), -Math.PI / 2, 0, 0), turn(place(donut(r - 0.05, 0.36, M.cushion, Math.PI * 0.5), 0, h * 0.5, 0), -Math.PI / 2, 0, Math.PI * 0.25)];
    for (const s of [-1, 1]) out.push(place(cyl(1.1, 1.1, h * 0.55, M.black), s * r, h * 0.36, 0.5), place(donut(0.78, 0.3, M.cushion), s * r, h * 0.7, 0.5), place(cyl(0.72, 0.72, 0.06, M.red), s * r, h * 0.66, 0.5));
    out.slice(2).forEach((m) => { if (m.geometry.type === "TorusGeometry") m.rotation.x = Math.PI / 2; });
    return out;
  },

  eraser: ([w, h, d]) => [place(box(w, h, d, M.pink, 0.12), 0, h / 2, 0), place(box(w * 1.03, h * 1.03, d * 0.55, M.sleeve, 0.05), 0, h / 2, 0.3)],

  // Crumpled paper. Sits on its centre so it rolls.
  scrap([w]) {
    const g = mergeVertices(new THREE.IcosahedronGeometry(w / 2, 14).deleteAttribute("normal").deleteAttribute("uv")), p = g.attributes.position, v = new THREE.Vector3(), rnd = dice(Math.round(w * 100));
    // Many flat sides pressed into a ball, big ones first, leave the sharp ridges of crumpled paper
    const folds = Array.from({ length: 70 }, (_, i) => ({ way: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), at: i < 16 ? 0.76 + rnd() * 0.12 : 0.86 + rnd() * 0.1 }));
    const edge = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      let r = 1, next = 2;
      for (const { way, at } of folds) {
        const d = v.dot(way), side = d > 0.1 ? at / d : 2;
        if (side < r) { next = r; r = side; } else if (side < next) next = side;
      }
      edge[i] = Math.max(0, 1 - (next - r) * 45);
      p.setXYZ(i, ...v.multiplyScalar((r - Math.exp(-(next - r) * 60) * 0.018 + Math.abs(Math.sin(v.x * 8 + v.y * 6) * Math.sin(v.z * 7 - v.x * 5)) * 0.05) * w / 2 * 1.08).toArray());
    }
    g.setAttribute("edge", new THREE.BufferAttribute(edge, 1));
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
    g.computeVertexNormals();
    return [place(new THREE.Mesh(g, M.paper), 0, w / 2, 0)];
  },

  mat: ([w, h, d]) => [place(box(w, h, d, mat("#1b2a23", 0.95, as("rubber")), 0.02), 0, h / 2, 0), place(sheet(w - 0.1, d - 0.1, mat("#fff", 0.92, { map: art.matGrid(), kind: "rubber" })), 0, h + 0.006, 0)],
  paper: ([w, , d], { art: kind }) => [place(sheet(w, d, mat("#fff", 0.95, { map: art.paper(kind), side: THREE.DoubleSide, kind: "paper" })), 0, 0.03, 0)],
  clip: () => [tube([[-0.5, 0.06, 0.2], [0.55, 0.06, 0.2], [0.78, 0.06, 0], [0.55, 0.06, -0.2], [-0.6, 0.06, -0.2], [-0.82, 0.06, 0.02], [-0.6, 0.06, 0.34], [0.4, 0.06, 0.34]], 0.045, M.steel, 60)],
};
