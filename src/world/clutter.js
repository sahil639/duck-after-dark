import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { config } from "../config.js";
import { quality } from "../render/quality.js";
import { mat, dice, place, turn, box, cyl, ball, bake } from "./kit.js";

// Hundreds of tiny things nobody cleaned up. Each kind is drawn in one go. Too small to bump into.
// Where they lie is in the level file: { kind, at: [x, z], spread, count }
const V = (a) => new THREE.Vector3(...a);
const wire = (pts, r, seg) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), seg, r, 5);
const lumpy = (r, detail, k, seed) => {
  const round = new THREE.IcosahedronGeometry(r, detail); round.deleteAttribute("uv"); round.deleteAttribute("normal");
  const g = mergeVertices(round), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 9 / r + seed) * Math.sin(v.y * 7 / r) + Math.sin(v.z * 8 / r - seed) * 0.6; p.setXYZ(i, ...v.multiplyScalar(1 + n * k).toArray()); }
  g.computeVertexNormals();
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  return g;
};
const one = (...parts) => bake(new THREE.Group().add(...parts)).children[0].geometry;
const m = new THREE.MeshBasicMaterial();

function fly() {
  const parts = [turn(place(new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), m), 0, 0.11, 0.12)), place(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), m), 0, 0.1, -0.03), place(new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), m), 0, 0.1, -0.14)];
  parts[0].scale.set(0.9, 0.8, 1.35);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { // on its back, legs curled up
    const z = -0.08 + i * 0.07;
    parts.push(new THREE.Mesh(wire([[s * 0.04, 0.15, z], [s * 0.13, 0.27, z + (i - 1) * 0.05], [s * 0.05, 0.31, z + (i - 1) * 0.08], [s * 0.01, 0.26, z + (i - 1) * 0.08]], 0.007, 9), m));
  }
  return one(...parts);
}
function wings() { // spread flat under it
  const s = new THREE.Shape().moveTo(0, 0).bezierCurveTo(0.09, 0.08, 0.13, 0.3, 0.03, 0.4).bezierCurveTo(-0.06, 0.4, -0.06, 0.12, 0, 0);
  return mergeGeometries([-1, 1].map((k) => new THREE.ShapeGeometry(s, 10).rotateX(Math.PI / 2).rotateY(k * 0.75).translate(k * 0.04, 0.025, -0.02)));
}
function shaving() { // a curl of pencil wood
  const g = new THREE.PlaneGeometry(1, 1, 22, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = (p.getX(i) + 0.5) * 7.5, y = p.getY(i) + 0.5, r = 0.09 + a * 0.012 + y * 0.09, wave = Math.sin(a * 5) * 0.02 * y;
    p.setXYZ(i, Math.cos(a) * r, 0.1 + Math.sin(a) * r, y * 0.2 + a * 0.02 + wave);
  }
  g.computeVertexNormals();
  return g;
}
function fluff(rnd) { // a dust bunny: a ball of hair
  const parts = [];
  for (let i = 0; i < 16; i++) {
    const pts = Array.from({ length: 6 }, () => { const a = rnd() * 6.28, h = rnd(), r = 0.42 * Math.sqrt(1 - (h - 0.4) ** 2) * (0.5 + rnd() * 0.6); return [Math.cos(a) * r, h * 0.42 + 0.02, Math.sin(a) * r]; });
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), 16, 0.007, 3));
  }
  parts.push(lumpy(0.2, 3, 0.25, 3).translate(0, 0.15, 0).toNonIndexed());
  return mergeGeometries(parts.map((g) => { const n = g.index ? g.toNonIndexed() : g; return n; }));
}

const KINDS = {
  clip: () => ({ geo: wire([[-0.5, 0.045, 0.2], [0.55, 0.045, 0.2], [0.78, 0.045, 0], [0.55, 0.045, -0.2], [-0.6, 0.05, -0.2], [-0.82, 0.06, 0.02], [-0.6, 0.07, 0.34], [0.4, 0.07, 0.34]], 0.04, 44), mat: mat("#ffffff", 0.32, { metalness: 0.85, kind: "metal" }), colors: ["#b9b4aa", "#b9b4aa", "#c98d3a", "#a8322a", "#3f6f8c"], size: [0.9, 1.05], shadow: true }),
  staple: () => ({ geo: one(place(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.035), m), 0, 0.02, 0), place(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.17), m), 0.17, 0.02, 0.08), place(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.17), m), -0.17, 0.02, 0.08)), mat: mat("#c4c0b6", 0.3, { metalness: 0.85, kind: "metal" }), size: [0.8, 1.1], tilt: 0.12 }),
  crumb: () => ({ geo: lumpy(0.07, 1, 0.3, 1).translate(0, 0.03, 0), mat: mat("#ffffff", 0.95, { kind: "crumb" }), colors: ["#b98445", "#d0a265", "#8c5a2a", "#e0bd86"], size: [0.3, 1.7], shadow: true, tilt: 3 }),
  rubbing: () => ({ geo: new THREE.CapsuleGeometry(0.018, 0.13, 2, 5).rotateZ(Math.PI / 2).translate(0, 0.02, 0), mat: mat("#ffffff", 0.95, { kind: "crumb" }), colors: ["#6b4a4c", "#8d6467", "#4a3d3e"], size: [0.5, 1.5] }),
  shaving: () => ({ geo: shaving(), mat: mat("#ffffff", 0.85, { side: THREE.DoubleSide, kind: "card" }), colors: ["#d8a66c", "#c99254", "#e3a722"], size: [0.8, 1.9], tilt: 0.5, shadow: true }),
  penCap: () => ({ geo: one(turn(place(cyl(0.19, 0.19, 1.25, m, 30), 0, 0.19, 0), Math.PI / 2), place(box(0.09, 0.07, 0.95, m, 0.03), 0, 0.4, 0.12), turn(place(ball(0.18, m, 14), 0, 0.19, 0.6), 0)), mat: mat("#ffffff", 0.4, { kind: "plastic" }), colors: ["#22252c", "#234a7a", "#8c2018"], size: [0.95, 1.05], shadow: true }),
  fluff: () => ({ geo: fluff(dice(8)), mat: mat("#6a625a", 1), size: [0.6, 1.5] }),
  wings: () => ({ geo: wings(), mat: mat("#c9c2ae", 0.25, { side: THREE.DoubleSide, transparent: true, opacity: 0.34, depthWrite: false }), size: [1.15, 1.15] }),
  fly: () => ({ geo: fly(), mat: mat("#0e1114", 0.28, { kind: "tooth" }), size: [1.15, 1.15], shadow: true }),
};

export function createClutter(level) {
  const root = new THREE.Group(), meshes = [], o = new THREE.Object3D(), c = new THREE.Color();
  // Never on top of something you have to find, or it gets confusing.
  const keepClear = [...level.hiding, ...level.batteries.spots, level.batteries.first].map(([x, , z]) => [x, z]);
  const by = new Map();
  for (const s of level.clutter ?? []) by.set(s.kind, [...(by.get(s.kind) ?? []), s]);
  if (by.has("fly")) by.set("wings", by.get("fly"));
  for (const [kind, spots] of by) {
    const { geo, mat: look, colors, size, tilt = 0, shadow } = KINDS[kind](), rnd = dice(kind.length * 97 + 3), all = [];
    for (const { at: [x, z], spread = 0, count = 1, turn: deg } of spots) for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2, r = spread * rnd() ** 0.8, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (Math.abs(px) > level.desk[0] / 2 - 0.6 || Math.abs(pz) > level.desk[1] / 2 - 0.6) continue;
      if (geo.boundingSphere === null) geo.computeBoundingSphere();
      if (geo.boundingSphere.radius > 0.3 && keepClear.some(([kx, kz]) => Math.hypot(kx - px, kz - pz) < 1.3)) continue;
      all.push([px, pz, deg !== undefined ? THREE.MathUtils.degToRad(deg) : rnd() * 6.28]);
    }
    for (const one of all) one.push(size[0] + (size[1] - size[0]) * rnd() ** 1.6);
    all.sort((p, q) => q[3] - p[3]); // biggest first: Low quality keeps those, and only they are worth a shadow
    const mesh = new THREE.InstancedMesh(geo, look, all.length);
    all.forEach(([px, pz, ry, big], i) => {
      o.position.set(px, 0.006, pz);
      o.rotation.set((rnd() - 0.5) * tilt, ry, (rnd() - 0.5) * tilt, "YXZ");
      o.scale.setScalar(big);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      if (colors) mesh.setColorAt(i, c.set(colors[Math.floor(rnd() * colors.length)]).multiplyScalar(0.8 + rnd() * 0.35));
    });
    mesh.computeBoundingSphere();
    mesh.receiveShadow = true;
    mesh.castShadow = !!shadow;
    mesh.userData.full = all.length;
    if (all.length > 60) {
      let shown;
      mesh.onBeforeShadow = () => { shown = mesh.count; mesh.count = Math.min(shown, Math.ceil(all.length * 0.22)); };
      mesh.onAfterShadow = () => { mesh.count = shown; };
    }
    meshes.push(mesh);
    root.add(mesh);
  }
  const jumpy = ["clip", "penCap", "staple"].map((k) => meshes[[...by.keys()].indexOf(k)]).filter(Boolean);
  return {
    root,
    // Metal and plastic bits hop, as if something heavy took a step
    rattle(k, t = 0) { jumpy.forEach((m, i) => m.position.set(Math.sin(t * 71 + i * 2) * 0.035 * k, Math.abs(Math.sin(t * 47 + i * 1.7)) * 0.13 * k, Math.cos(t * 63 + i) * 0.035 * k)); },
    // Low quality keeps fewer of them
    thin() { for (const x of meshes) x.count = x.userData.full > 12 ? Math.ceil(x.userData.full * quality.now.clutter * config.clutter) : x.userData.full; },
  };
}
