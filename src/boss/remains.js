import * as THREE from "three";
import { mat, ball, dice } from "../world/kit.js";

// What is left of the Hatchling: a cracked skull and a small pile of ash. A piece of the same skull is the hat.
const { smoothstep, lerp, clamp } = THREE.MathUtils, DIRTY = new THREE.Color("#3a2413"), BONE = new THREE.Color("#d9c39a"), HOLE = new THREE.Color("#0a0503");
const dir = (x, y, z) => new THREE.Vector3(x, y, z).normalize(), near = (a, b, r) => Math.exp(-((a.angleTo(b) / r) ** 2));
const SOCKETS = [dir(0.66, 0.16, 0.74), dir(-0.66, 0.16, 0.74)], NOSE = [dir(0.16, -0.16, 1), dir(-0.16, -0.16, 1)], BROKEN = dir(-0.55, 0.8, -0.1);
const CRACKS = [[BROKEN, dir(0.1, 0.9, 0.35), dir(0.35, 0.6, 0.72), SOCKETS[0]], [BROKEN, dir(-0.8, 0.3, 0.1), dir(-0.9, -0.1, 0.3)], [BROKEN, dir(0, 0.75, -0.65), dir(0.3, 0.3, -0.9)]];
const line = CRACKS.flatMap((c, n) => c.slice(1).flatMap((b, i) => Array.from({ length: 16 }, (_, k) => c[i].clone().lerp(b, k / 16).normalize().add(new THREE.Vector3(Math.sin(k * 2.3 + n) * 0.03, Math.cos(k * 3.1 + i) * 0.03, 0)).normalize())));

// hat: only the top half, with a broken edge
export function skull({ hat = false } = {}) {
  const g = new THREE.SphereGeometry(1, 88, 64), p = g.attributes.position, n = new THREE.Vector3(), c = new THREE.Color(), colour = new Float32Array(p.count * 3), cut = new Uint8Array(p.count);
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(p, i).normalize();
    const a = Math.atan2(n.x, n.z), rough = Math.sin(a * 9 + n.y * 7) * 0.5 + Math.sin(a * 23 - n.y * 5) * 0.3 + Math.sin(a * 41) * 0.2;
    const socket = Math.max(...SOCKETS.map((s) => near(n, s, 0.3))), hole = Math.max(...NOSE.map((s) => near(n, s, 0.07))), crack = Math.exp(-((Math.min(...line.map((l) => l.angleTo(n))) / 0.028) ** 2));
    const beak = smoothstep(n.z, 0.45, 1) * smoothstep(-n.y, -0.22, 0.12) * smoothstep(n.y, -0.75, -0.35), brow = SOCKETS.reduce((s, o) => s + near(n, o.clone().setY(o.y + 0.36).normalize(), 0.17), 0);
    const r = 1 + brow * 0.09 - 0.42 * smoothstep(socket, 0.35, 0.8) - hole * 0.12 - crack * 0.05 + rough * 0.008;
    cut[i] = n.angleTo(BROKEN) < 0.36 + rough * 0.07 || (hat ? n.y < -0.06 - 0.3 * smoothstep(n.z, 0.55, 0.95) + rough * 0.1 : n.y < -0.62 + rough * 0.03) ? 1 : 0;
    p.setXYZ(i, n.x * r * 0.92 * (1 - 0.32 * beak), n.y * r * 0.88 - beak * 0.06, n.z * r + beak * 0.72);
    c.copy(BONE).lerp(DIRTY, clamp(0.25 + rough * 0.18 - n.y * 0.35, 0, 0.8)).lerp(HOLE, clamp(smoothstep(socket, 0.3, 0.62) + hole + crack * 0.95, 0, 1));
    colour.set([c.r, c.g, c.b], i * 3);
  }
  const old = g.index.array, left = [];
  for (let i = 0; i < old.length; i += 3) if (!cut[old[i]] && !cut[old[i + 1]] && !cut[old[i + 2]]) left.push(old[i], old[i + 1], old[i + 2]);
  g.setIndex(left); g.setAttribute("color", new THREE.BufferAttribute(colour, 3)); g.computeVertexNormals();
  if (hat) { // it sits right on top of a lamp, so real light would only burn through it from below. Its shading is painted on
    const up = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const k = 0.34 + 0.5 * Math.max(0, up.getY(i)) + 0.22 * Math.max(0, up.getZ(i)) + 0.12 * up.getX(i); for (let n = 0; n < 3; n++) colour[i * 3 + n] *= k; }
  }
  const bone = hat ? new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }) : mat("#ffffff", 0.7, { kind: "hatchBone", vertexColors: true, side: THREE.DoubleSide }), out = new THREE.Group().add(new THREE.Mesh(g, bone));
  // Teeth along the beak, some missing
  const tooth = new THREE.ConeGeometry(0.05, 0.24, 7).rotateX(Math.PI), ivory = hat ? new THREE.MeshBasicMaterial({ color: "#8d7750" }) : mat("#cdb283", 0.5, { kind: "tooth" });
  for (let i = 0; i < 13; i++) {
    if ([3, 8].includes(i)) continue;
    const u = (i / 12) * 2 - 1, t = new THREE.Mesh(tooth, ivory);
    t.position.set(Math.sin(u * 1.25) * 0.5, hat ? -0.36 : -0.52, 0.72 + Math.cos(u * 1.5) * 0.78); t.scale.setScalar(0.75 + 0.5 * ((i * 0.37) % 1)); t.rotation.z = -u * 0.2;
    out.add(t);
  }
  const white = new THREE.Color("#ffffff"), dull = new THREE.Color("#8d7750"), tint = new THREE.Color("#fff0d2");
  if (hat) out.userData.light = (k) => { bone.color.copy(white).multiply(tint).multiplyScalar(k); ivory.color.copy(dull).multiplyScalar(k); }; // as bright as the duck under it
  return out;
}

export function createRemains() {
  const root = new THREE.Group(), rnd = dice(7), g = new THREE.SphereGeometry(1, 64, 26, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position, heat = new THREE.MeshBasicMaterial({ color: "#000" });
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), r = Math.hypot(x, z), wide = 2.7 + Math.sin(a * 3 + 1) * 0.35 + Math.sin(a * 7) * 0.16;
    p.setXYZ(i, x * wide, 0.03 + 1.55 * Math.max(0, 1 - r) ** 1.3 * (1 + 0.2 * Math.sin(x * 9) * Math.sin(z * 8)) + y * 0.05, z * wide);
  }
  g.computeVertexNormals();
  const ash = new THREE.Mesh(g, mat("#8d877e", 1, { kind: "clay" })), bones = skull(), heap = new THREE.Group().add(ash);
  root.add(heap, bones);
  for (let i = 0; i < 26; i++) { const e = ball(0.05 + rnd() * 0.07, heat, 6), a = rnd() * 6.28, r = Math.sqrt(rnd()) * 1.9; e.position.set(Math.cos(a) * r, 0.06 + 1.5 * Math.max(0, 1 - r / 3) ** 1.3, Math.sin(a) * r); heap.add(e); }
  const shell = mat("#2a211c", 0.8, { kind: "hatchSkin", side: THREE.DoubleSide }), bit = new THREE.SphereGeometry(1, 6, 4, 0, 1.3, 0.5, 0.9);
  for (let i = 0; i < 11; i++) { const m = new THREE.Mesh(bit, shell), a = i * 2.4, r = 1.7 + rnd() * 2.2; m.position.set(Math.cos(a) * r, 0.05, Math.sin(a) * r); m.scale.setScalar(0.35 + rnd() * 0.5); m.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3); root.add(m); }
  root.traverse((o) => { if (o.isMesh && o.material !== heat) o.castShadow = o.receiveShadow = true; });
  bones.scale.setScalar(1.15);
  root.visible = false;
  return {
    root,
    // grown: 0 to 1, how much ash has come down. fall: 0 to 1, the skull dropping onto it. glow: the last embers
    set(grown, fall, glow) {
      root.visible = grown > 0;
      heap.scale.set(lerp(0.3, 1, grown), grown || 0.001, lerp(0.3, 1, grown));
      const b = fall < 0.6 ? 1 - (fall / 0.6) ** 2 : 0.16 * Math.sin(((fall - 0.6) / 0.4) * Math.PI); // falls, and bounces once
      bones.position.set(1.15, 1.02 + b * 3.4, 0.95);
      bones.rotation.set(lerp(-0.9, 0.12, Math.min(1, fall / 0.8)), 0, lerp(0.9, -0.24, Math.min(1, fall)));
      heat.color.setRGB(2.4, 0.5, 0.06).multiplyScalar(glow);
    },
  };
}
