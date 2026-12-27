import * as THREE from "three";
import { mat, led, place, turn, box, ball, donut, tube, paint, dice, bake } from "../world/kit.js";

// Dull rubber with bright metal pins, and things that are still wet
const rubber = mat("#4a4450", 0.8, { kind: "cord" }), grey = mat("#d9d2c4", 0.65, { kind: "cord" }), orange = mat("#d9601c", 0.65, { kind: "cord" }), steel = mat("#d2cec4", 0.24, { metalness: 0.9, kind: "pins" });
const flesh = mat("#8f1f1c", 0.4, { kind: "flesh", clearcoat: 1, clearcoatRoughness: 0.12 }), gum = mat("#5b1214", 0.45, { kind: "flesh", clearcoat: 1, clearcoatRoughness: 0.16 }), tooth = mat("#efe3c2", 0.35, { kind: "tooth", clearcoat: 1, clearcoatRoughness: 0.1 });
export const N = 24; // body segments of the crawler
const TAU = Math.PI * 2;

/* ---------- Cord Crawler ---------- */
function crawlerHead() {
  const g = new THREE.Group(), knot = new THREE.Group();
  knot.add(new THREE.Mesh(new THREE.TorusKnotGeometry(0.42, 0.17, 80, 8, 3, 4), rubber), place(ball(0.44, gum, 18), 0, 0, 0.18), turn(place(donut(0.4, 0.13, flesh), 0, 0, 0.46)));
  for (let i = 0; i < 9; i++) knot.add(turn(place(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.24, 6), tooth), Math.cos(i / 9 * TAU) * 0.3, Math.sin(i / 9 * TAU) * 0.3, 0.6), Math.PI / 2 - Math.sin(i / 9 * TAU) * 0.5, 0, Math.cos(i / 9 * TAU) * 0.5));
  g.add(bake(knot));
  // Charging plugs that open like a flower
  const petals = [];
  for (let i = 0; i < 6; i++) {
    const spin = new THREE.Group(), hinge = new THREE.Group(), plug = new THREE.Group();
    plug.add(place(box(0.28, 0.17, 0.5, i % 2 ? rubber : grey, 0.07), 0, 0, 0.28), place(box(0.2, 0.08, 0.34, steel, 0.03), 0, 0, 0.66));
    hinge.add(bake(plug));
    hinge.position.y = 0.46;
    spin.rotation.z = (i / 6) * TAU;
    spin.position.z = 0.34;
    spin.add(hinge);
    g.add(spin);
    petals.push(hinge);
  }
  const light = place(ball(0.055, led("#52ff80", 1.6), 10), 0, 0.62, 0.12);
  g.add(light);
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return { group: g, open(k, t = 0) { petals.forEach((p, i) => (p.rotation.x = 0.42 - k * 1.25 + Math.sin(t * 17 + i * 2) * 0.07)); }, blink: (on) => (light.visible = on) };
}
export function crawlerParts(scale = 1) {
  const root = new THREE.Group(), head = crawlerHead();
  const loop = (r, w, m) => new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 18), m); // few triangles: there are many of these
  const coil = bake(new THREE.Group().add(loop(0.36, 0.14, rubber), turn(place(loop(0.33, 0.1, grey), 0, 0.03, 0.14), 0.35, 0.3), turn(place(loop(0.3, 0.12, orange), 0.03, 0, -0.16), -0.3, -0.25), ball(0.3, gum, 10)));
  const leg = bake(new THREE.Group().add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.2, 0, 0], [0.75, 0.42, 0], [1.05, 0.1, 0], [1.12, -0.38, 0]].map((p) => new THREE.Vector3(...p))), 9, 0.05, 6), rubber), place(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.08), steel), 1.12, -0.46, 0)));
  const inst = (src, n) => src.children.map((m) => { const i = new THREE.InstancedMesh(m.geometry, m.material, n); i.frustumCulled = false; i.castShadow = i.receiveShadow = true; root.add(i); return i; });
  const body = inst(coil, N), legs = inst(leg, N * 2);
  root.add(head.group);
  const o = new THREE.Object3D(), l = new THREE.Object3D(), a = new THREE.Vector3(), b = new THREE.Vector3();
  o.add(l);
  return {
    root, head,
    // trail: where the head has been, newest first, 0.2 apart
    pose(trail, walk, t, anger) {
      const step = 0.6 / 0.2;
      const sample = (d, out) => { const i = Math.min(d, trail.length - 1.001), k = Math.floor(i); return out.lerpVectors(trail[k], trail[Math.min(k + 1, trail.length - 1)], i - k); };
      sample(0, head.group.position);
      sample(3, b);
      head.group.position.y += 0.18 + anger * 0.25 + Math.sin(t * 5) * 0.05;
      a.copy(head.group.position).multiplyScalar(2).sub(b);
      if (a.distanceToSquared(head.group.position) > 0.001) head.group.lookAt(a);
      head.group.rotation.z += Math.sin(t * 23) * 0.12 * anger;
      head.group.scale.setScalar(1.15 * scale);
      head.open(0.15 + anger * 0.85, t);
      head.blink(Math.sin(t * 3.2) > -0.2);
      for (let i = 0; i < N; i++) {
        const d = (i + 1) * step * 0.9, w = walk * 3.4 - i * 0.75, thin = (1 - (i / N) ** 2 * 0.65) * scale;
        sample(d, a); sample(d - 1, b);
        o.position.copy(a);
        o.position.y += Math.abs(Math.sin(w)) * 0.07;
        if (a.distanceToSquared(b) > 1e-5) o.lookAt(b);
        o.scale.setScalar(thin);
        o.updateMatrix();
        o.updateMatrixWorld();
        body.forEach((m) => m.setMatrixAt(i, o.matrix));
        for (const s of [0, 1]) {
          l.rotation.set(0, (s ? Math.PI : 0) + Math.sin(w + s * Math.PI) * 0.5, Math.max(0, Math.cos(w + s * Math.PI)) * 0.35);
          l.updateMatrixWorld();
          legs.forEach((m) => m.setMatrixAt(i * 2 + s, l.matrixWorld));
        }
      }
      [...body, ...legs].forEach((m) => (m.instanceMatrix.needsUpdate = true));
    },
  };
}

/* ---------- Post-it Faces ---------- */
const PAPER = ["#ffd95e", "#f58f7c", "#9fd9a8", "#ffd95e", "#f2a85c", "#a9cfe0", "#ffd95e", "#f58f7c"];
// Stand-in faces. Each gets worse than the last. face-01.png to face-08.png replace them.
function scrawl(c, i) {
  const r = dice(i * 77 + 5), j = () => (r() - 0.5) * 7;
  c.strokeStyle = c.fillStyle = "#1d1714"; c.lineCap = "round"; c.lineJoin = "round";
  const line = (pts, w) => { c.lineWidth = w; for (let k = 0; k < 2; k++) { c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x + j(), y + j())); c.stroke(); } };
  const eye = (x, y, s, fill) => { c.lineWidth = 9; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x + j(), y + j(), s, s * (0.9 + r() * 0.3), r(), 0, TAU); c.stroke(); } if (fill) c.fill(); else { c.beginPath(); c.arc(x + j(), y + j(), s * 0.24, 0, TAU); c.fill(); } };
  const grin = (x0, x1, y, drop, teeth) => {
    const top = [], low = [];
    for (let k = 0; k <= 14; k++) { const u = k / 14, x = x0 + (x1 - x0) * u, s = Math.sin(u * Math.PI); top.push([x, y + s * drop * 0.35]); low.push([x, y + s * drop]); }
    c.beginPath(); [...top, ...[...low].reverse()].forEach(([x, y2]) => c.lineTo(x, y2)); c.closePath(); if (teeth) c.fill();
    line(top, 9); line(low, 9);
    if (teeth) { c.fillStyle = "#efe6cf"; for (let k = 0; k < teeth; k++) { const u = (k + 0.5) / teeth, x = x0 + (x1 - x0) * u, s = Math.sin(u * Math.PI), w = (x1 - x0) / teeth * 0.4; for (const [e, d] of [[y + s * drop * 0.35, 1], [y + s * drop, -1]]) { c.beginPath(); c.moveTo(x - w, e); c.lineTo(x + w, e); c.lineTo(x + j() * 0.5, e + d * s * drop * 0.33); c.fill(); } } c.fillStyle = "#1d1714"; }
  };
  [
    () => { eye(175, 200, 34, true); eye(340, 200, 34, true); grin(150, 365, 310, 90); },
    () => { eye(150, 190, 58); eye(362, 205, 30); grin(110, 410, 310, 130, 9); },
    () => { eye(70, 220, 46); eye(440, 210, 46); line([[230, 380], [285, 380]], 11); },
    () => { eye(180, 170, 40, true); eye(330, 170, 40, true); line([[180, 210], [175, 330], [182, 470]], 12); line([[330, 210], [336, 350], [330, 500]], 12); grin(190, 330, 330, -60); },
    () => { eye(256, 190, 88); grin(60, 455, 330, 150, 16); },
    () => { for (const [x, y, s] of [[130, 130, 30], [250, 90, 24], [370, 150, 36], [180, 240, 26], [320, 250, 30]]) eye(x, y, s); grin(170, 350, 360, 60, 6); },
    () => { eye(170, 180, 50, true); eye(345, 180, 50, true); grin(-20, 530, 250, 240, 20); },
    () => { line([[120, 150], [220, 250]], 14); line([[220, 150], [120, 250]], 14); line([[300, 150], [400, 250]], 14); line([[400, 150], [300, 250]], 14); c.beginPath(); c.ellipse(256, 385, 74, 98, 0, 0, TAU); c.fill(); },
  ][i % 8]();
}
export const faceMaps = (images) => PAPER.map((col, i) => paint(512, 512, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "rgba(0,0,0,.16)"); g.addColorStop(0.2, "transparent"); g.addColorStop(1, "rgba(255,255,255,.12)");
  c.fillStyle = col; c.fillRect(0, 0, 512, 512); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  if (images[i]) c.drawImage(images[i], 0, 0, 512, 512); else scrawl(c, i);
}));
export function noteFace(map, i = 0) {
  const g = new THREE.PlaneGeometry(1.9, 1.9, 8, 8).translate(0, 0.95, 0), p = g.attributes.position;
  for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k); p.setZ(k, 0.16 * (y / 1.9) ** 2 * (i % 2 ? 1 : -0.6) + 0.12 * x * x - 0.05 * x * y); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat("#ffffff", 0.95, { kind: "note", map, side: THREE.DoubleSide, emissive: "#ffcf9a", emissiveMap: map, emissiveIntensity: 0 }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

/* ---------- Stapler mouth insides ---------- */
export function mouthParts(w, d, along) {
  const g = new THREE.Group();
  const spikes = new THREE.Group(), geo = new THREE.ConeGeometry(0.075, 0.42, 6);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) spikes.add(turn(place(new THREE.Mesh(geo, tooth), s * w * 0.34, -0.2, along + d * 0.42 - i * d * 0.075), Math.PI, 0, s * 0.12));
  for (let i = -2; i <= 2; i++) spikes.add(turn(place(new THREE.Mesh(geo, tooth), i * w * 0.16, -0.24, along + d * 0.45), Math.PI));
  // The roof of the mouth: wet folds, like the inside of a dog's mouth
  const roof = new THREE.PlaneGeometry(w * 0.62, d * 0.8, 20, 90).rotateX(Math.PI / 2), p = roof.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (w * 0.31), z = p.getZ(i), fold = z * 7 + Math.abs(x) * 2.2 + Math.sin(x * 5 + z) * 0.35;
    p.setY(i, -0.09 - Math.pow(Math.abs(Math.sin(fold)), 0.6) * 0.07 * (1 - x * x * 0.5) - x * x * 0.06 + Math.exp(-x * x * 60) * 0.06 + Math.sin(z * 19 + x * 13) * 0.006);
  }
  roof.computeVertexNormals();
  spikes.add(place(new THREE.Mesh(roof, gum), 0, 0, along));
  g.add(bake(spikes));
  for (const s of [-1, 1]) g.add(place(ball(0.23, mat("#f3ecd8", 0.2, { kind: "tooth", clearcoat: 1, clearcoatRoughness: 0.03, emissive: "#7a6a48", emissiveIntensity: 0.5 }), 18), s * w * 0.25, -0.14, along + d * 0.22), place(ball(0.075, mat("#050505", 0.1), 10), s * w * 0.25, -0.24, along + d * 0.22 + 0.17));
  return g;
}
export function tongue(w, d) {
  return tube([[0, 0.45, -d * 0.2], [0, 0.55, 0], [0.12, 0.75, d * 0.2], [-0.1, 0.5, d * 0.45], [0.1, 0.42, d * 0.62]], w * 0.16, flesh, 24);
}
