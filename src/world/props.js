import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mat, led, place, turn, box, cyl, ball, donut, lathe, sheet, tube, dice, paint, write, bake, HAND, MONO } from "./kit.js";
import * as art from "./art.js";
import { mouthParts, tongue } from "../monsters/models.js";

// Shared paint box
const M = {
  cream: mat("#cbbfa6", 0.55), plate: mat("#1c1a19", 0.6), black: mat("#17171a", 0.45), rubber: mat("#201f22", 0.85),
  steel: mat("#b9b4aa", 0.3, { metalness: 0.75 }), red: mat("#b3261a", 0.32), redDark: mat("#6f150e", 0.4),
  green: mat("#2f5d4a", 0.38), greenDark: mat("#1d3a2f", 0.45), paper: mat("#e6dcc6", 0.95), yellow: mat("#e3a722", 0.5),
  pink: mat("#d9807a", 0.9), wood: mat("#d8a66c", 0.85), coffee: mat("#1d0d05", 0.12), clay: mat("#a9512f", 0.85), soil: mat("#1f130c", 1),
  leaf: mat("#3f7a4a", 0.6), leafTip: mat("#a8483d", 0.6), tape: mat("#c99a45", 0.25), card: mat("#a07a4e", 0.95), white: mat("#ded7c8", 0.4),
};
const keep = (o, name) => { o.userData.keep = true; if (name) o.name = name; return o; };

const hidden = (o, name) => { o.visible = false; return keep(o, name); };

// Each builder returns parts standing on y = 0, sized [width, height, depth].
export const build = {
  keyboard([w, h, d]) {
    const cols = 15, rows = 5, pitch = (w - 0.7) / cols, rowPitch = (d - 0.6) / rows, kw = pitch * 0.9, kd = rowPitch * 0.9;
    const geo = new RoundedBoxGeometry(kw, 0.52, kd, 3, 0.11), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.84); p.setZ(i, p.getZ(i) * 0.84); } // tapered caps
    geo.computeVertexNormals();
    const cell = new Float32Array(cols * rows * 2);
    const caps = mat("#ffffff", 0.5), sheetTex = art.legends();
    caps.onBeforeCompile = (s) => {
      s.uniforms.legend = { value: sheetTex };
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 cell; varying vec3 vLeg; varying vec2 vCell;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>\nvLeg = vec3(position.x/${(kw * 0.84).toFixed(4)}+.5, .5-position.z/${(kd * 0.84).toFixed(4)}, normal.y); vCell = cell;`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D legend; varying vec3 vLeg; varying vec2 vCell;")
        .replace("#include <color_fragment>", `#include <color_fragment>
          float leg = texture2D(legend, (vCell + clamp(vLeg.xy, 0., 1.)) / vec2(15., 5.)).a * step(.8, vLeg.z);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05,.04,.035), leg * .9);`);
    };
    const keys = new THREE.InstancedMesh(geo, caps, cols * rows), m = new THREE.Matrix4(), color = new THREE.Color();
    for (let i = 0; i < cols * rows; i++) {
      const row = Math.floor(i / cols), t = art.keyLabel(i);
      cell.set([i % cols, rows - 1 - row], i * 2);
      m.setPosition(((i % cols) - (cols - 1) / 2) * pitch, h + 0.2, (row - (rows - 1) / 2) * rowPitch);
      keys.setMatrixAt(i, m);
      const mod = t.length > 1 || "←↓→↑".includes(t);
      keys.setColorAt(i, color.set(t === "P" ? "#52d98a" : t === "esc" ? "#d2452c" : t === "ret" ? "#e08a2e" : mod ? "#8f8a80" : "#d9cfba"));
    }
    geo.setAttribute("cell", new THREE.InstancedBufferAttribute(cell, 2));
    keys.userData.pressable = true;
    return [place(box(w, h, d, M.cream, 0.28), 0, h / 2, 0), place(box(w - 0.4, 0.1, d - 0.35, M.plate, 0.05), 0, h, 0), keys];
  },

  monitor([w, h, d]) {
    const y = h / 2 + 3, out = [
      place(box(8, 0.5, 5, M.black, 0.24), 0, 0.25, 0), place(box(1.6, 5, 0.8, M.black, 0.2), 0, 2.5, -0.8),
      place(box(w, h, d, M.black, 0.3), 0, y, 0), place(box(w - 5, h - 4, 0.7, M.plate, 0.3), 0, y, -d / 2 - 0.1),
      place(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.9, h - 1.5), mat("#ffffff", 0.18, { map: art.smudges() })), 0, y + 0.25, d / 2 + 0.01),
      keep(place(ball(0.09, led("#ff2a12"), 12), w / 2 - 0.8, 3.4, d / 2)),
      hidden(place(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.9, h - 1.5), new THREE.MeshBasicMaterial({ map: art.badSignal() })), 0, y + 0.25, d / 2 + 0.03), "screen"),
    ];
    for (let i = 0; i < 7; i++) out.push(place(box(9, 0.12, 0.12, M.black, 0.04), 0, y - 2 + i * 0.5, -d / 2 - 0.45));
    // Notes stuck along the bottom edge
    [["fix\nspacing", "#ffd95e", -8.6], ["sleep??", "#f58f7c", -5.7], ["who moved\nmy stapler", "#9fd9a8", 6.2]].forEach(([t, col, x], i) => {
      const map = paint(256, 256, (c) => { c.fillStyle = col; c.fillRect(0, 0, 256, 256); t.split("\n").forEach((l, k, a) => write(c, l, 128, 135 + (k - (a.length - 1) / 2) * 62, 70, "#2b2320", HAND)); });
      out.push(turn(place(new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), mat("#fff", 0.95, { map, side: THREE.DoubleSide })), x, 3.1, d / 2 + 0.16), -0.13, 0, [0.06, -0.09, 0.04][i]));
    });
    return out;
  },

  mouse([w, h, d]) {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2), M.cream);
    shell.scale.set(w / 2, h, d / 2);
    const seam = donut(1, 0.018, M.plate, Math.PI / 2.1);
    seam.scale.set(d / 2 + 0.01, h + 0.01, 1);
    turn(seam, 0, Math.PI / 2, 0);
    return [shell, seam, turn(place(cyl(0.3, 0.3, 0.24, M.rubber), 0, h * 0.86, -d * 0.22), 0, 0, Math.PI / 2)];
  },

  mug([w, h]) {
    const r = w / 2;
    const cup = lathe([[0, 0.12], [r * 0.8, 0.12], [r * 0.84, 0], [r * 0.95, 0.06], [r, 0.3], [r, h - 0.14], [r - 0.05, h - 0.03], [r - 0.14, h], [r - 0.24, h - 0.05], [r - 0.27, h - 0.2], [r - 0.27, 0.4], [0, 0.4]], M.white);
    const band = place(new THREE.Mesh(new THREE.CylinderGeometry(r + 0.012, r + 0.012, h - 0.75, 48, 1, true), mat("#fff", 0.4, { map: art.mugBand() })), 0, h / 2 + 0.05, 0);
    band.rotation.y = -0.5;
    return [cup, band, place(cyl(r - 0.26, r - 0.26, 0.05, M.coffee), 0, h - 0.27, 0), place(donut(h * 0.27, 0.24, M.white), r + 0.3, h * 0.52, 0)];
  },

  book([w, h, d], { title, color }) {
    const skin = mat(color, 0.7), t = 0.13;
    const front = place(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat("#fff", 0.7, { map: art.spine(title, color) })), 0, h / 2, d / 2 + 0.012);
    return [
      place(box(w, t, d, skin, 0.05), 0, t / 2, 0), place(box(w, t, d, skin, 0.05), 0, h - t / 2, 0), place(box(w, h, 0.16, skin, 0.06), 0, h / 2, d / 2 - 0.08),
      place(box(w - 0.35, h - t * 2, d - 0.35, M.paper, 0.02), 0, h / 2, 0), front,
      place(sheet(w - 0.1, d - 0.1, mat("#fff", 0.7, { map: art.cover(title, color) })), 0, h + 0.012, 0),
    ];
  },

  phone: ([w, h, d]) => [place(box(w, h, d, M.black, 0.18), 0, h / 2, 0), place(sheet(w - 0.3, d - 0.3, mat("#fff", 0.12, { map: art.phoneFace() })), 0, h + 0.008, 0), place(box(0.08, 0.14, 0.9, M.steel, 0.03), w / 2, h / 2, -1.4),
    hidden(place(sheet(w - 0.3, d - 0.3, new THREE.MeshBasicMaterial({ map: art.phoneNotice() })), 0, h + 0.02, 0), "notice")],

  notepad([w, h, d], { noteMap }) {
    const out = [];
    for (let i = 0; i < 6; i++) out.push(turn(place(box(w, h / 6, d, M.yellow, 0.02), 0, (i + 0.5) * h / 6, 0), 0, Math.sin(i * 2.4) * 0.03, 0));
    return [...out, place(sheet(w, d, mat("#fff", 0.95, { map: noteMap })), 0, h + 0.012, 0)];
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
      lathe([[0.7, 2.4], [0.95, 2.35], [1.2, 1.7], [2.55, 0], [2.68, 0], [2.68, 0.1], [1.3, 1.85], [1.0, 2.6], [0, 2.6]], new THREE.MeshStandardMaterial({ color: "#2f5d4a", roughness: 0.38, side: THREE.DoubleSide })),
      keep(place(ball(0.8, led("#000000", 1)), 0, 0.9, 0), "bulb"));
    turn(place(shade, -5.7, 10.4, 0), 0.08, 0, 0.16);
    const rocker = new THREE.Group().add(place(box(1.5, 0.42, 1.05, M.white, 0.14), 0, 0, 0));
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
    return [turn(place(g, 0, w / 2, 0), Math.PI / 2)];
  },

  cable(_, { path, plug }) {
    const out = [tube(path.map(([x, z]) => [x, 0.16, z]), 0.16, M.rubber, 70)];
    if (plug) {
      const [[x, z], [x2, z2]] = path, tip = new THREE.Group().add(place(box(0.6, 0.34, 0.9, M.rubber, 0.12), 0, 0, 0.3), place(box(0.4, 0.16, 0.5, M.steel, 0.06), 0, 0, 0.95));
      out.push(turn(place(tip, x, 0.18, z), 0, Math.atan2(x - x2, z - z2), 0));
    }
    return out;
  },

  plant([w, h]) {
    const r = w / 2, out = [
      lathe([[0, 0], [r * 0.72, 0], [r * 0.92, h * 0.72], [r, h * 0.72], [r, h], [r * 0.86, h], [r * 0.84, h * 0.86], [0, h * 0.86]], M.clay), place(cyl(r * 0.85, r * 0.85, 0.1, M.soil), 0, h * 0.87, 0)];
    const blade = new THREE.ConeGeometry(0.3, 2.6, 5).translate(0, 1.3, 0), rnd = dice(21);
    for (let i = 0; i < 26; i++) {
      const ring = i < 6 ? 0.18 : i < 14 ? 0.55 : 0.95, leaf = new THREE.Mesh(blade, i % 5 ? M.leaf : M.leafTip);
      leaf.rotation.set(0, i * 2.4, 0);
      leaf.rotateX(ring + rnd() * 0.15);
      leaf.scale.set(1, 0.75 + rnd() * 0.45, 0.45);
      out.push(place(leaf, 0, h * 0.86, 0));
    }
    return out;
  },

  headphones([w, h]) {
    const r = w / 2 - 1.1, out = [turn(place(donut(r, 0.28, M.black, Math.PI), 0, h * 0.5, 0), -Math.PI / 2, 0, 0), turn(place(donut(r - 0.05, 0.36, M.rubber, Math.PI * 0.5), 0, h * 0.5, 0), -Math.PI / 2, 0, Math.PI * 0.25)];
    for (const s of [-1, 1]) out.push(place(cyl(1.1, 1.1, h * 0.55, M.black), s * r, h * 0.36, 0.5), place(donut(0.78, 0.3, M.rubber), s * r, h * 0.7, 0.5), place(cyl(0.72, 0.72, 0.06, M.red), s * r, h * 0.66, 0.5));
    out.slice(2).forEach((m) => { if (m.geometry.type === "TorusGeometry") m.rotation.x = Math.PI / 2; });
    return out;
  },

  eraser: ([w, h, d]) => [place(box(w, h, d, M.pink, 0.12), 0, h / 2, 0), place(box(w * 1.03, h * 1.03, d * 0.55, M.greenDark, 0.05), 0, h / 2, 0.3)],

  // Crumpled paper. Sits on its centre so it rolls.
  scrap([w]) {
    const g = new THREE.IcosahedronGeometry(w / 2, 3), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = Math.sin(v.x * 7 + v.y * 4) * Math.cos(v.z * 8 - v.x * 3) + Math.sin(v.y * 13 + v.z * 9) * 0.5;
      p.setXYZ(i, ...v.multiplyScalar(1 + n * 0.11).toArray());
    }
    g.computeVertexNormals();
    return [place(new THREE.Mesh(g, M.paper), 0, w / 2, 0)];
  },

  mat: ([w, h, d]) => [place(box(w, h, d, mat("#1b2a23", 0.95), 0.02), 0, h / 2, 0), place(sheet(w - 0.1, d - 0.1, mat("#fff", 0.95, { map: art.matGrid() })), 0, h + 0.006, 0)],
  paper: ([w, , d], { art: kind }) => [place(sheet(w, d, mat("#fff", 0.95, { map: art.paper(kind), side: THREE.DoubleSide })), 0, 0.03, 0)],
  clip: () => [tube([[-0.5, 0.06, 0.2], [0.55, 0.06, 0.2], [0.78, 0.06, 0], [0.55, 0.06, -0.2], [-0.6, 0.06, -0.2], [-0.82, 0.06, 0.02], [-0.6, 0.06, 0.34], [0.4, 0.06, 0.34]], 0.045, M.steel, 60)],
};
