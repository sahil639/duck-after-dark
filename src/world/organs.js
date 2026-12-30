import * as THREE from "three";
import { part } from "../core/slots.js";
import { alive } from "../render/alive.js";
import { sculpt, clear, pour, fluid, standing } from "./vessels.js";
import { tag, wrapped } from "./labels.js";
import { noShadow, shadowEgg, mat, place, turn, box, cyl, donut, lathe, tube, dice } from "./kit.js";

// The big specimens: a head, a brain and a heart. Each one fills its jar (art/lab/organs.py makes them).
// The liquid bends what is in it: things look wider in the middle and slide along the wall as you walk past
const PI = Math.PI, keep = (o, name) => { o.userData.keep = true; if (name) o.name = name; return o; };
const steel = mat("#8d8f8e", 0.34, { metalness: 0.85, kind: "metal", }), wetBlood = mat("#6a0504", 0.1, { clearcoat: 1, clearcoatRoughness: 0.05 }), wax = mat("#5a1410", 0.45, { kind: "rubber" });
const bent = (m, name, r, more = "") => alive(m, name, { wall: { value: r, type: "float" } }, `${more}
  { vec3 eye = transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz); vec2 side = normalize(vec2(eye.z, -eye.x) + 1e-5); float s = clamp(dot(transformed.xz, side) / wall, -1., 1.), old = sin(transformed.y * 3.1 + 1.) * .6 + sin(transformed.y * 7.3 + s * 4.) * .4;
    transformed.xz += side * wall * s * (1. - s * s) * (.2 + .05 * old); transformed.y += .035 * sin(s * 9. + transformed.y * 2.) * smoothstep(.55, 1., length(transformed.xz) / wall); }`);

// Hair: a few hundred thin strands that float. They start on the scalp and stay inside the glass
function hair(g, r, top, many) {
  const p = g.attributes.position, n = g.attributes.normal, d = dice(91), pos = [], nor = [], at = [], ix = [], ROWS = 9, a = new THREE.Vector3(), v = new THREE.Vector3(), side = new THREE.Vector3(); let got = 0;
  for (let tries = 0; tries < 60000 && got < many; tries++) {
    const i = Math.floor(d() * p.count), y = p.getY(i), z = p.getZ(i), x = p.getX(i); if (y < 3.2 + Math.max(0, z + 0.2) * 1.15 || n.getY(i) < -0.2 || Math.sin(x * 3.1 + z * 2.3) + Math.sin(z * 4.7) < -0.5 + d() * 0.6) continue; // it fell out in places
    got++; a.set(x, y, z); v.set(n.getX(i), n.getY(i) * 0.6 + 0.25, n.getZ(i)).normalize(); const long = 1.1 + d() ** 1.3 * 2.8, swirl = (d() - 0.5) * 2.4, sink = 0.1 + d() * 0.5, start = pos.length / 3, w = 0.014 + d() * 0.014;
    for (let k = 0; k <= ROWS; k++) { side.set(-v.z, 0, v.x).normalize(); for (const s of [-1, 1]) { pos.push(a.x + side.x * s * w * (1.2 - k / ROWS), a.y, a.z + side.z * s * w * (1.2 - k / ROWS)); nor.push(v.z * 0.3 + n.getX(i), n.getY(i) + 0.4, n.getZ(i)); at.push(k / ROWS, got * 1.7 % 6.28); }
      a.addScaledVector(v, long / ROWS); const R = Math.hypot(a.x, a.z), most = r * 0.985; if (R > most) { a.x *= most / R; a.z *= most / R; } a.y = Math.min(a.y, top); v.x += -a.z * swirl * 0.09; v.z += a.x * swirl * 0.09; v.y -= sink * 0.16; v.x += (d() - 0.5) * 0.25; v.z += (d() - 0.5) * 0.25; v.normalize();
      if (k < ROWS) { const b = start + k * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute("uv", new THREE.Float32BufferAttribute(at, 2)); o.setAttribute("edge", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3), 1)); o.setIndex(ix);
  return o;
}
const MOVE = "{ float k = uv.x * uv.x, a = uv.y; transformed.x += k * .16 * sin(t * .55 + a + transformed.y * 1.3); transformed.y += k * .08 * sin(t * .4 + a * 2.); transformed.z += k * .16 * cos(t * .47 + a * 1.4); float far = length(transformed.xz); transformed.xz *= min(1., wall * .99 / max(far, .01)); }";
const glassJar = (r, h) => pour(lathe([[0, 0.02], [r * 0.9, 0.02], [r * 0.97, 0.1], [r, 0.3], [r, h * 0.86], [r * 0.985, h * 0.89], [r * 0.93, h * 0.91], [r * 0.93, h * 0.95]], clear()), 3);
const lid = (r, h, m) => [lathe([[0, h * 0.925], [r * 1.0, h * 0.925], [r * 1.02, h * 0.935], [r * 1.02, h * 0.985], [r * 0.98, h], [0, h]], m), place(donut(r * 0.99, 0.045, m).rotateX(PI / 2), 0, h * 0.93, 0)];

export const organJars = {
  // It was too big for the jar. Somebody pushed
  headJar([w, h], { art } = {}) {
    const r = w / 2, k = w / 5.6, g = part("head"), wall = 2.69, out = [];
    if (g) { if (!g.attributes.edge) g.setAttribute("edge", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
      const m = new THREE.Mesh(g, bent(mat("#ffffff", 0.3, { vertexColors: true, kind: "hatchSkin" }), "headInJar", wall)), hairs = new THREE.Mesh(hair(g, wall, 5.96, 700), bent(mat("#7a5432", 0.4, { side: THREE.DoubleSide }), "hairInJar", wall, MOVE)); m.scale.setScalar(k); hairs.scale.setScalar(k); hairs.frustumCulled = false; out.push(noShadow(keep(m)), noShadow(keep(hairs)), shadowEgg(0, 3 * k, 0, [2.5 * k, 2.7 * k, 2.5 * k])); }
    const glass = clear(), clip = [[r * 0.72, h * 0.93, r * 0.62], [r * 0.78, h * 0.93, r * 0.8], [r * 0.76, h * 0.72, r * 0.8], [r * 0.7, h * 0.72, r * 0.78]];
    return [...out, pour(new THREE.Mesh(standing(r * 0.978, h * 0.81, 0.16), fluid({ color: "#a8560c", dense: 0.06, thick: 5, shine: 1.1, specks: 1.6 })), 2),
      pour(lathe([[0, 0.02], [r * 0.86, 0.02], [r * 0.95, 0.12], [r, 0.5], [r, h * 0.82], [r * 0.97, h * 0.84]], glass), 3), pour(lathe([[r * 0.97, h * 0.83], [r * 1.05, h * 0.84], [r * 1.05, h * 0.88], [r, h * 0.89], [r * 1.05, h * 0.9], [r * 1.05, h * 0.97], [r * 0.98, h], [0, h]], glass), 3),
      lathe([[r * 1.005, h * 0.845], [r * 1.02, h * 0.85], [r * 1.02, h * 0.885], [r * 1.005, h * 0.89]], steel), tube(clip.map(([x, y, z]) => [x, y + 0.3, z]), 0.05, steel, 30), tube(clip.map(([x, y, z]) => [x - 0.42, y + 0.3, z + 0.34]), 0.05, steel, 30), turn(place(box(0.42, h * 0.16, 0.1, steel, 0.05), r * 0.62, h * 0.76, r * 0.84), -0.05, 0.6), turn(place(donut(0.3, 0.1, steel), r * 0.64, h * 0.66, r * 0.88), 0, 0.6), turn(place(cyl(0.28, 0.28, 0.06, steel), r * 0.64, h * 0.66, r * 0.87), PI / 2, 0, -0.6),
      tube([[-r * 1.02, h * 0.86, 0.2], [-r * 1.1, h * 0.7, 0.7], [-r * 1.0, h * 0.5, 1.4], [-r * 0.93, h * 0.36, 1.7]], 0.035, steel, 30), turn(place(tag("head-jar", art, 1.35, 1.9), -r * 0.86, h * 0.235, r * 0.72), 0.04, -0.86, 0.07), tube([[r * 0.5, h * 0.84, r * 0.9], [r * 0.46, h * 0.6, r * 0.93], [r * 0.44, 0.2, r * 0.93], [r * 0.5, 0.05, r * 1.15]], 0.04, wetBlood, 24)];
  },
  // Two jars standing in the tray they were cut up in
  organTray([w, h, d], { art, tray } = {}) {
    const wet = (coat) => ({ vertexColors: true, kind: "flesh", clearcoat: 1, clearcoatRoughness: coat }), out = [];
    const jar = (x, z, r, high, id, name, tall, color, lookY, spin, tilt) => {
      const o = new THREE.Group(), body = sculpt(name, tall, bent(mat("#ffffff", 0.2, wet(0.08)), `${name}InJar`, r * 0.96)), hang = new THREE.Group().add(body); body.position.y = -tall / 2; turn(hang, tilt, spin, 0); hang.position.y = lookY;
      o.add(noShadow(keep(hang, name === "heart" ? "heart" : "organ")), shadowEgg(0, lookY, 0, name === "heart" ? [1.2, 1.9, 1] : [1.6, 1.3, 1.6]), pour(new THREE.Mesh(standing(r * 0.95, high * 0.82, 0.12), fluid({ color, dense: 0.07, thick: r * 1.9, shine: 1.2, specks: 1.4 })), 2), glassJar(r, high), ...lid(r, high, steel), wrapped(id, art, [r * 1.25, r * 0.78], r, { angle: name === "heart" ? 0.25 : -0.15, y: name === "heart" ? high * 0.2 : high * 0.27, tilt: name === "heart" ? 0.05 : -0.06, lift: 0.04, corner: 0.16 }));
      o.position.set(x, 0.3, z); out.push(o);
    };
    jar(-w / 2 + 2.16, -0.25, 1.98, 4.9, "brain-jar", "brain", 2.85, "#8a7a2c", 2.45, 0.95, 0.1); jar(w / 2 - 1.57, 0.78, 1.45, 5.5, "heart-jar", "heart", 4.1, "#8a2a10", 2.6, 0.1, 0);
    return [...tray, ...out, tube([[w / 2 - 1.17, 5.1, 2.13], [w / 2 - 1.13, 4.2, 2.25], [w / 2 - 1.17, 2.6, 2.23]], 0.05, wetBlood, 20), place(cyl(0.5, 0.56, 0.12, wax), -w / 2 + 2.16, 5.24, -0.2)];
  },
};
