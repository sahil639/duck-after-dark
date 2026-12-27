// Sends the still parts of the desk to Blender. Only loaded by hand in development. See art/bake/README.md
import * as THREE from "three";
import { stillMeshes, corners } from "./render/lightmap.js";

export async function exportDesk(g, to = "http://127.0.0.1:5199/desk-geo") {
  const parts = [], floats = [], v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(), m4 = new THREE.Matrix4();
  const push = (o, matrix, blocker) => {
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = geo.attributes.position, q = geo.attributes.normal, m = o.material;
    nm.getNormalMatrix(matrix);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(matrix);
      n.fromBufferAttribute(q, i).applyMatrix3(nm).normalize();
      floats.push(v.x, v.y, v.z, n.x, n.y, n.z);
    }
    const c = m.userData.skin === "desk" ? [0.29, 0.1, 0.036] : m.map ? [0.35, 0.2, 0.11] : m.color.toArray(); // average colours are close enough for bounced light
    parts.push({ corners: p.count, color: c, rough: m.roughness, metal: m.metalness, blocker });
  };
  for (const o of stillMeshes(g.world)) push(o, o.matrixWorld, false);
  g.world.still.forEach((s) => s.traverse((o) => { if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); push(o, m4.premultiply(o.matrixWorld), true); } }));
  const head = new TextEncoder().encode(JSON.stringify(parts)), pad = (4 - (head.length % 4)) % 4;
  const body = new Blob([new Uint32Array([head.length + pad]), head, new Uint8Array(pad).fill(32), new Float32Array(floats)]);
  return { status: (await fetch(to, { method: "POST", body })).status, parts: parts.length, triangles: floats.length / 18 };
}
