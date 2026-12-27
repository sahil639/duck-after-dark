import * as THREE from "three";
import { mat, paint, place, turn, ball, donut } from "../world/kit.js";

// What is inside the neck. Seen only in the death scene: skin, fat, wet muscle, and a few parts that stick out.
const TAU = Math.PI * 2;
const art = () => paint(512, 512, (c) => {
  const ring = (r, col, rough) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, k = r + Math.sin(a * 5 + r) * rough + Math.sin(a * 13 + 1) * rough * 0.6 + (Math.random() - 0.5) * rough; c.lineTo(256 + Math.cos(a) * k, 256 + Math.sin(a) * k); } c.fill(); };
  c.fillStyle = "#cfb487"; c.fillRect(0, 0, 512, 512);
  ring(240, "#8d2a1c", 3); ring(232, "#c98a45", 4); ring(214, "#5c0a0a", 6); ring(204, "#7d1512", 5);
  c.lineCap = "round"; // muscle, in bundles
  for (let i = 0; i < 900; i++) { const a = Math.random() * TAU, r = 70 + Math.random() * 132, l = 8 + Math.random() * 26; c.strokeStyle = ["#9c2019", "#5a0808", "#b23a2a", "#6e0f0d", "#3a0405"][i % 5]; c.globalAlpha = 0.55; c.lineWidth = 1 + Math.random() * 3; c.beginPath(); c.moveTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); c.lineTo(256 + Math.cos(a + 0.05) * (r + l), 256 + Math.sin(a + 0.05) * (r + l)); c.stroke(); }
  c.strokeStyle = "#d9a07a"; c.lineWidth = 2.5; c.globalAlpha = 0.5;
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + Math.random() * 0.3; c.beginPath(); c.moveTo(256 + Math.cos(a) * 80, 256 + Math.sin(a) * 80); c.quadraticCurveTo(256 + Math.cos(a + 0.2) * 140, 256 + Math.sin(a + 0.2) * 140, 256 + Math.cos(a) * 205, 256 + Math.sin(a) * 205); c.stroke(); }
  c.globalAlpha = 1; ring(78, "#3d0506", 7); ring(60, "#6b100f", 6);
});
const flesh = () => mat("#8f1512", 0.35, { kind: "flesh", clearcoat: 1, clearcoatRoughness: 0.08 });
let map = null;
// The flat cut face. The duck's own light still shines through it a little.
export function woundSkin() {
  map ??= art();
  return new THREE.MeshPhysicalMaterial({ map, emissiveMap: map, emissive: "#ff9a5a", emissiveIntensity: 0, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide });
}
// up: 1 = on the body, -1 = under the head
export function stumps(up) {
  const g = new THREE.Group(), bone = mat("#e6d6b0", 0.4, { kind: "tooth", clearcoat: 0.6, clearcoatRoughness: 0.2 }), red = flesh(), dark = mat("#140101", 0.3), pipe = mat("#d08a78", 0.3, { kind: "flesh", clearcoat: 1, clearcoatRoughness: 0.1 }), tall = up > 0 ? 0.2 : 0.1;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, tall, 18), bone);
  g.add(place(post, 0, tall / 2, -0.32), place(new THREE.Mesh(new THREE.CircleGeometry(0.06, 14).rotateX(-Math.PI / 2), red), 0, tall + 0.003, -0.32)); // spine
  for (const s of [-1, 1]) g.add(turn(place(new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.13, 4, 10), bone), s * 0.17, tall * 0.45, -0.36), 0, s * 0.4, 1.35));
  g.add(turn(place(donut(0.125, 0.045, pipe), 0, 0.05, 0.2), Math.PI / 2), place(new THREE.Mesh(new THREE.CircleGeometry(0.11, 18).rotateX(-Math.PI / 2), dark), 0, 0.03, 0.2)); // windpipe
  for (const s of [-1, 1]) g.add(turn(place(donut(0.045, 0.024, red), s * 0.32, 0.05, 0.06), Math.PI / 2 - 0.2, s * 0.3), place(new THREE.Mesh(new THREE.CircleGeometry(0.04, 10).rotateX(-Math.PI / 2), dark), s * 0.32, 0.035, 0.06)); // arteries
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.3, r = 0.42 + (i % 3) * 0.12, b = ball(0.07 + (i % 4) * 0.018, red, 10); b.scale.y = 0.45; g.add(place(b, Math.cos(a) * r, 0.005, Math.sin(a) * r)); }
  g.scale.y = up;
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return g;
}

// Bite holes in a body that is still in one piece, with blood running out of them. shape: the body's outline. spots: [x, z] seen from above
const outline = new THREE.Raycaster();
export function bites(shape, spots) {
  const g = new THREE.Group(), body = new THREE.Mesh(shape.userData.coarse ?? shape, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), red = mat("#6a0705", 0.12, { clearcoat: 1, clearcoatRoughness: 0.04 }), dark = mat("#120101", 0.25), runs = [], O = new THREE.Vector3(), D = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  const hit = (o, d) => { outline.set(o, d); return outline.intersectObject(body, false)[0]; };
  spots.forEach(([x, z], i) => {
    const top = hit(O.set(x, 9, z), D.set(0, -1, 0));
    if (!top) return;
    const hole = new THREE.Group(), n = top.face.normal.clone();
    if (n.y < 0) n.negate();
    hole.position.copy(top.point); hole.quaternion.setFromUnitVectors(Z, n);
    const pit = ball(0.075, dark, 12), rim = donut(0.085, 0.032, red); pit.scale.z = 0.35; rim.scale.set(1, 1.25, 0.7);
    hole.add(pit, rim); g.add(hole);
    const a = Math.atan2(x, z), path = [top.point.clone()], long = 0.75 + ((i * 7) % 5) * 0.16; // down the side it is on
    for (let k = 1; k <= 14; k++) {
      const y = top.point.y - (k / 14) * long, w = a + Math.sin(k * 0.35 + i * 2) * 0.03;
      if (y < 0.12) break;
      const h = hit(O.set(Math.sin(w) * 5, y, Math.cos(w) * 5), D.set(-Math.sin(w), 0, -Math.cos(w)));
      if (h && h.point.distanceTo(path[path.length - 1]) < 0.7) path.push(h.point.clone());
    }
    if (path.length < 3) return;
    const run = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 48, 0.02 + (i % 3) * 0.011, 8), red), bead = ball(0.042 + (i % 3) * 0.012, red, 12);
    run.userData.path = new THREE.CatmullRomCurve3(path); run.userData.wait = (i % 4) * 0.09; run.userData.bead = bead;
    runs.push(run); g.add(run, bead);
  });
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.layers.enable(1); } });
  // How far the blood has run, 0 to 1
  g.userData.run = (k) => runs.forEach((r) => { const t = Math.min(1, Math.max(0.001, (k - r.userData.wait) / 0.7)); r.geometry.setDrawRange(0, Math.floor(t * 48) * 48); r.userData.path.getPointAt(t, r.userData.bead.position); });
  return g;
}
