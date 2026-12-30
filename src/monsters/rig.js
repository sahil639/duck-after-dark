import * as THREE from "three";
import { surface } from "../render/surface.js";
import { whole } from "../core/slots.js";
import { RAPIER } from "../core/physics.js";
import { mat, paint, dice } from "../world/kit.js";

// Bones for the small monsters of level 2. Everything is said in the monster's own space: "turn this bone like so", "put that foot there".
// It does not matter which way a bone points in the file, so a model from Blender with the same bone names works too (art/lab/monsters.py).
const Q = () => new THREE.Quaternion(), V = () => new THREE.Vector3();
const a = V(), b = V(), c = V(), d = V(), e = V(), q = Q(), m = new THREE.Matrix4(), one = V();
export function createRig(yours, ours, { rough = 0.3, kind = "hatchSkin", coat = 0.7 } = {}) {
  const src = whole(yours) ?? whole(`specimen-${ours}`), own = !whole(yours), gape = { value: 0 }, root = new THREE.Group();
  if (!src) return null;
  const skin = mat("#ffffff", rough, { vertexColors: true, kind, clearcoat: coat, clearcoatRoughness: 0.14 });
  skin.onBeforeCompile = function (s) { // wounds open when "gape" goes up
    surface.call(this, s); s.uniforms.gape = gape;
    s.vertexShader = `uniform float gape;\n${s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_COLOR_ALPHA\ntransformed += objectNormal * color.a * gape;\n#endif")}`;
    s.fragmentShader = `uniform float gape;\n${s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n#ifdef USE_COLOR_ALPHA\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .012, .008), clamp(vColor.a * gape * 7., 0., .85));\n#endif")}`;
  };
  const key = skin.customProgramCacheKey; skin.customProgramCacheKey = function () { return `gape${key.call(this)}`; };
  root.add(src); src.updateMatrixWorld(true);
  let skeleton = null;
  src.traverse((o) => { if (!o.isSkinnedMesh) return; skeleton ??= o.skeleton; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 6.5); o.castShadow = o.receiveShadow = true; if (own) { o.material = skin; if (!o.geometry.attributes.edge) o.geometry.setAttribute("edge", new THREE.BufferAttribute(new Float32Array(o.geometry.attributes.position.count), 1)); } });
  const list = skeleton.bones.map((bone) => { const n = { bone, name: bone.name, at: V(), rest: Q(), before: Q(), turn: Q(), pos: V(), free: true, up: null, inv: new THREE.Matrix4() }; bone.matrixWorld.decompose(n.at, n.rest, one); bone.parent.matrixWorld.decompose(a, n.before, one); n.inv.copy(bone.parent.matrixWorld).invert(); return n; }), by = Object.fromEntries(list.map((n) => [n.name, n]));
  for (const n of list) n.up = by[n.bone.parent.name] ?? null;
  const depth = (n) => (n.up ? 1 + depth(n.up) : 0); list.sort((x, y) => depth(x) - depth(y));
  const first = list[0], shift = V(), find = (n) => { if (!n.up) return n.pos.copy(n.at).add(shift); find(n.up); return n.pos.copy(n.at).sub(n.up.at).applyQuaternion(n.up.turn).add(n.up.pos); };
  return {
    root, own, gape, shift, by,
    clear() { for (const n of list) n.free = true; },
    // Turn a bone, seen from outside. Do the parent first
    turn(name, rotation) { const n = by[name]; if (!n) return; n.turn.copy(rotation); n.free = false; },
    follow(name) { const n = by[name]; if (n?.up) { n.turn.copy(n.up.turn); n.free = false; } return n; },
    // Two bones that reach for a spot. end = where the limb ends at rest, pole = which way the joint bends
    reach(up, low, end, target, pole) {
      const A = by[up], B = by[low]; if (!A || !B) return;
      find(A); const l1 = a.copy(B.at).sub(A.at).length(), l2 = b.copy(end).sub(B.at).length();
      c.copy(target).sub(A.pos); const far = THREE.MathUtils.clamp(c.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.01); c.normalize();
      const cos = THREE.MathUtils.clamp((l1 * l1 + far * far - l2 * l2) / (2 * l1 * far), -1, 1); d.copy(pole).addScaledVector(c, -pole.dot(c)).normalize();
      e.copy(c).multiplyScalar(l1 * cos).addScaledVector(d, l1 * Math.sqrt(1 - cos * cos)); // where the joint goes
      a.applyQuaternion(A.up.turn).normalize(); A.turn.copy(q.setFromUnitVectors(a, d.copy(e).normalize())).multiply(A.up.turn); A.free = false;
      b.applyQuaternion(A.turn).normalize(); c.multiplyScalar(far).sub(e).normalize(); B.turn.copy(q.setFromUnitVectors(b, c)).multiply(A.turn); B.free = false;
    },
    where(name, out) { const n = by[name]; return n ? out.copy(find(n)) : out; },
    apply() {
      for (const n of list) {
        if (n.free) n.up ? n.turn.copy(n.up.turn) : n.turn.identity();
        q.copy(n.turn).multiply(n.rest);
        if (n.up) n.bone.quaternion.copy(n.up.turn).multiply(n.up.rest).invert().multiply(q);
        else { n.bone.quaternion.copy(n.before).invert().multiply(q); n.bone.position.copy(n.at).add(shift).applyMatrix4(n.inv); }
      }
    },
    attach(o, name, x, y, z) { const n = by[name]; root.updateMatrixWorld(true); n.bone.add(o); o.position.set(x, y, z).sub(n.at).applyQuaternion(q.copy(n.rest).invert()); o.quaternion.copy(q); return o; },
    first: first.name,
  };
}

// Something solid for the duck to bump into. It steps aside instead of crushing you
export function createBody(physics, shape) {
  const body = physics.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -50, 0)); physics.createCollider(shape.setFriction(0.4), body);
  return { body, put(x, y, z, turn, on) { if (!on) return body.setTranslation({ x: 0, y: -50, z: 0 }, false); body.setTranslation({ x, y, z }, false); body.setRotation({ x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) }, false); } };
}

// Blood that drips off them, and what they leave on the bench. Old marks dry up first
export function createBlood(scene, { marks = 150, drops = 26, lasts = 26 } = {}) {
  const map = paint(256, 128, (g, w, h) => { const r = dice(3); g.clearRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const x = w * (0.1 + r() * 0.8), y = h * (0.5 + (r() - 0.5) * 0.5 * Math.sin(x / w * Math.PI)); g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.65})`; g.beginPath(); g.ellipse(x, y, 5 + r() * 26, 2 + r() * 9, 0, 0, 7); g.fill(); } for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(w * r(), h * r(), 1 + r() * 4, 0, 7); g.fill(); } });
  const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), wet = mat("#4d0302", 0.1, { map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, clearcoat: 1, clearcoatRoughness: 0.06 });
  const floor = new THREE.InstancedMesh(flat, wet, marks), rain = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), mat("#5a0302", 0.1, { clearcoat: 1 }), drops), o = new THREE.Object3D(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  const all = Array.from({ length: marks }, () => ({ age: 1e9, x: 0, y: 0, z: 0, l: 1, w: 1, t: 0 })), fall = Array.from({ length: drops }, () => ({ on: false, p: V(), v: V(), r: 0.05 })); let n = 0, k = 0;
  for (const x of [floor, rain]) { x.frustumCulled = false; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(x); for (let i = 0; i < x.count; i++) x.setMatrixAt(i, none); }
  floor.receiveShadow = true; floor.renderOrder = 1;
  const blood = {
    mark(x, y, z, l, w = l, t = Math.random() * 6) { Object.assign(all[n], { age: 0, x, y: y + 0.02 + n % 9 * 0.0012, z, l, w, t }); n = (n + 1) % marks; },
    drop(p, speed = 0, r = 0.05 + Math.random() * 0.05) { const f = fall[k]; k = (k + 1) % drops; f.on = true; f.p.copy(p); f.v.set((Math.random() - 0.5) * speed, Math.random() * speed * 0.7, (Math.random() - 0.5) * speed); f.r = r; },
    clear() { for (const i of all) i.age = 1e9; for (const f of fall) f.on = false; },
    draw(dt, heightAt) {
      all.forEach((i, j) => { i.age += dt; const s = i.age > lasts ? 0 : Math.min(1, i.age * 9 + 0.3) * Math.min(1, (lasts - i.age) / 4); if (!s) return floor.setMatrixAt(j, none); o.position.set(i.x, i.y, i.z); o.rotation.set(0, i.t, 0); o.scale.set(i.l * s, 1, i.w * s); o.updateMatrix(); floor.setMatrixAt(j, o.matrix); });
      fall.forEach((f, j) => { if (!f.on) return rain.setMatrixAt(j, none); f.v.y -= 24 * dt; f.p.addScaledVector(f.v, dt); const y = heightAt(f.p.x, f.p.z); if (f.p.y < y + 0.03) { f.on = false; blood.mark(f.p.x, y, f.p.z, f.r * (5 + Math.random() * 5)); } o.position.copy(f.p); o.rotation.set(0, 0, 0); o.scale.set(f.r, f.r * 1.5, f.r); o.updateMatrix(); rain.setMatrixAt(j, o.matrix); });
      floor.instanceMatrix.needsUpdate = rain.instanceMatrix.needsUpdate = true;
    },
  };
  return blood;
}
export const angle = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
