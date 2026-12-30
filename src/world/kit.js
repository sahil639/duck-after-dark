import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Small building blocks shared by every prop and object.
export const HAND = '"Reenie Beanie"', MONO = '"Geist Mono"';

// kind = which photo texture and wear it gets, from config.materials. clearcoat = wet or glazed.
export const mat = (color, roughness = 0.7, { kind, ...extra } = {}) => {
  const m = extra.clearcoat || extra.sheen ? new THREE.MeshPhysicalMaterial({ color, roughness, ...extra }) : new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  if (kind) m.userData.skin = kind;
  if (extra.clearcoat) m.userData.coat = extra.clearcoat;
  return m;
};
// Marks which corners stick out, so they can look rubbed
export const edged = (g, how = (x, y, z) => 1 - Math.max(Math.abs(x), Math.abs(y), Math.abs(z))) => {
  const n = g.attributes.normal, e = new Float32Array(n.count);
  for (let i = 0; i < n.count; i++) e[i] = Math.min(1, how(n.getX(i), n.getY(i), n.getZ(i), i) * 3.4);
  return g.setAttribute("edge", new THREE.BufferAttribute(e, 1));
};
export const led = (c, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
export const place = (o, x = 0, y = 0, z = 0) => (o.position.set(x, y, z), o);
export const turn = (o, x = 0, y = 0, z = 0) => (o.rotation.set(x, y, z), o);
export const box = (w, h, d, m, r = 0.12) => new THREE.Mesh(edged(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1))), m);
export const cyl = (top, bottom, h, m, seg = 36) => {
  const b = Math.min(0.05, top * 0.2, h * 0.25);
  if (seg < 30 || top !== bottom || b < 0.012) return new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, seg), m);
  // Real edges are never razor sharp
  const y = h / 2, e = 0.004, pts = [[0, -y], [top - b - e, -y], [top - b, -y], [top, b - y], [top, b - y + e], [top, y - b - e], [top, y - b], [top - b, y], [top - b - e, y], [0, y]];
  return new THREE.Mesh(edged(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg), (x, ny) => 1 - Math.max(Math.sqrt(1 - ny * ny), Math.abs(ny))), m);
};
export const ball = (r, m, seg = 24) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), m);
export const donut = (r, tube, m, arc = Math.PI * 2) => new THREE.Mesh(new THREE.TorusGeometry(r, tube, 14, 40, arc), m);
export const lathe = (pts, m) => new THREE.Mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 48), m);
export const sheet = (w, d, m) => turn(new THREE.Mesh(new THREE.PlaneGeometry(w, d), m), -Math.PI / 2);
export const tube = (pts, r, m, seg = 50) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 10), m);

// Same "random" every time, so the desk always looks the same.
export function dice(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function paint(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function write(ctx, text, x, y, size, color, font = MONO, align = "center", weight = "") {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

// Joins all parts that share a material into one mesh, which keeps the game fast.
export function bake(group) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert(), byMat = new Map(), gone = [];
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.keep) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "edge"].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.edge) g.setAttribute("edge", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    g.clearGroups();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(g);
    gone.push(o);
  });
  gone.forEach((o) => o.removeFromParent());
  for (const [m, geos] of byMat) { const one = new THREE.Mesh(mergeGeometries(geos), m); one.renderOrder = m.userData.order ?? 0; group.add(one); }
  return group;
}
// A detailed thing that throws the shadow of a simple egg. size = half sizes. Saves a lot of work in every shadow
const ghost = new THREE.MeshStandardMaterial({ colorWrite: false, depthWrite: false });
export const noShadow = (o) => { o.traverse((x) => { x.userData.noShadow = true; }); return o; };
export const shadowEgg = (x, y, z, [a, b, c]) => { const m = place(new THREE.Mesh(new THREE.SphereGeometry(1, 14, 9), ghost), x, y, z); m.scale.set(a, b, c); m.userData.keep = true; m.renderOrder = -5; return m; };
