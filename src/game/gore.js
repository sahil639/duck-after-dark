import * as THREE from "three";
import { surface } from "../render/surface.js";

// Blood for the death scene. All of it lives in the stage's own space: y 0 is the desk.
const FALL = 13, TAU = Math.PI * 2, R = Math.random, JETS = 72;
const wetRed = (extra = {}) => new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setRGB(0.3, 0.004, 0.003), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04, ...extra });

// Drops. The graphics card works out where each one is from its start, its speed and the time, and flattens it into a stain when it lands.
export function createSpray(most = 1500) {
  const now = { value: 0 }, from = { value: Array.from({ length: JETS }, () => new THREE.Vector3()) }, look = wetRed();
  look.onBeforeCompile = function (s, r) {
    surface.call(this, s, r);
    Object.assign(s.uniforms, { now, from });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute vec3 speed; attribute vec4 how; uniform float now; uniform vec3 from[${JETS}];`)
      .replace("#include <beginnormal_vertex>", `
        float age = now - how.x; vec3 start = from[int(how.z + .5)];
        float land = (speed.y + sqrt(speed.y * speed.y + ${(2 * FALL).toFixed(1)} * max(start.y, .01))) / ${FALL.toFixed(1)}, T = clamp(age, 0., land), down = smoothstep(0., .05, age - land);
        vec3 v = speed - vec3(0., ${FALL.toFixed(1)} * T, 0.), dir = normalize(v + 1e-4), at = start + speed * T - vec3(0., ${(FALL / 2).toFixed(1)} * T * T, 0.);
        vec2 slide = normalize(speed.xz + 1e-4);
        vec3 objectNormal = normalize(mix(normal, vec3(normal.x * .35, 1., normal.z * .35), down));
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`)
      .replace("#include <begin_vertex>", `
        vec3 air = position * how.y; air += dir * dot(air, dir) * min(length(v) * .34, 3.2);
        vec3 flat_ = position * how.y * (1.9 + how.w * 1.6); flat_.xz += slide * dot(flat_.xz, slide) * (.25 + min(length(speed.xz) * .16, 1.)); flat_.y = max(0., position.y) * .012 + .012 + how.w * .006;
        vec3 transformed = at * vec3(1., 1. - down, 1.) + mix(air, flat_, down); transformed *= step(0., age) * step(.0001, how.y);`);
  };
  const geo = new THREE.SphereGeometry(1, 7, 5), speed = new Float32Array(most * 3), how = new Float32Array(most * 4), mesh = new THREE.InstancedMesh(geo, look, most), one = new THREE.Matrix4();
  geo.setAttribute("speed", new THREE.InstancedBufferAttribute(speed, 3));
  geo.setAttribute("how", new THREE.InstancedBufferAttribute(how, 4));
  for (let i = 0; i < most; i++) mesh.setMatrixAt(i, one);
  mesh.frustumCulled = false; mesh.receiveShadow = true;
  let used = 0;
  return {
    mesh,
    set now(v) { now.value = v; },
    clear() { used = 0; how.fill(0); geo.attributes.how.needsUpdate = true; mesh.count = 1; },
    // jet: which start point it uses. aim: middle of the stream. wide: how far it fans out. over: seconds it keeps coming
    burst(jet, at, birth, n, { aim = [0, 5, 0], wide = 1, over = 0.12, size = 1, flat = 0 }) {
      from.value[jet].copy(at);
      for (let i = 0; i < n && used < most; i++, used++) {
        const a = R() * TAU, k = Math.sqrt(R()) * wide, f = 0.72 + R() * 0.4;
        speed.set([aim[0] * f + Math.cos(a) * k, Math.max(flat ? -9 : 0.2, aim[1] * f + (R() - 0.5) * wide * (flat || 1)), aim[2] * f + Math.sin(a) * k], used * 3);
        how.set([birth + (i / n) * over, (0.009 + R() ** 5 * 0.042) * size, jet, R()], used * 4);
      }
      mesh.count = Math.max(1, used);
      geo.attributes.speed.needsUpdate = geo.attributes.how.needsUpdate = true;
    },
  };
}

// A puddle that creeps outwards, with a wobbly, slightly raised rim
export function createPool(seed) {
  const grow = { value: 0 }, look = wetRed({ transparent: true, roughness: 0.09, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  look.onBeforeCompile = function (s, r) {
    surface.call(this, s, r);
    s.uniforms.grow = grow; s.uniforms.seed = { value: seed };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 q;").replace("#include <begin_vertex>", "#include <begin_vertex>\nq = position.xz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 q; uniform float grow, seed;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        float ang = atan(q.y, q.x), edge_ = grow * (.74 + .11 * sin(ang * 3. + seed) + .07 * sin(ang * 5. - seed * 2.) + .04 * sin(ang * 11. + seed * 5.) + .025 * sin(ang * 23.)), inside_ = edge_ - length(q);
        if (inside_ < 0. || grow < .01) discard;
        diffuseColor.a = smoothstep(0., .015, inside_); diffuseColor.rgb *= mix(1.25, .6, smoothstep(.0, .22, inside_));`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        normal = normalize(normal + mat3(viewMatrix) * vec3(cos(ang), 0., sin(ang)) * smoothstep(.09, 0., inside_) * 1.1);`)
      .replace("#include <clearcoat_normal_fragment_maps>", "#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\nclearcoatNormal = normal;\n#endif");
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 1, 1).rotateX(-Math.PI / 2), look);
  mesh.position.y = 0.02; mesh.receiveShadow = true;
  return { mesh, set size(v) { grow.value = v; } };
}

// Thick drips that hang from teeth, stretch, let go and fall
export function createDrips(n = 9) {
  const geo = new THREE.LatheGeometry([[0, 0], [0.018, -0.02], [0.012, -0.3], [0.014, -0.62], [0.034, -0.8], [0.05, -0.9], [0.036, -0.98], [0, -1]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 9), mesh = new THREE.InstancedMesh(geo, wetRed({ side: THREE.DoubleSide }), n), o = new THREE.Object3D();
  mesh.frustumCulled = false; mesh.castShadow = true;
  const all = Array.from({ length: n }, (_, i) => ({ age: 0, secs: 0.5 + ((i * 7) % 5) * 0.16, most: 0.5 + ((i * 5) % 4) * 0.28, from: new THREE.Vector3(), free: -1 }));
  return {
    mesh, n,
    reset() { all.forEach((d, i) => { d.age = -i * 0.07; d.free = -1; }); mesh.visible = false; },
    // points: where each one hangs. wet: how much is left, 0 to 1
    update(dt, points, wet) {
      mesh.visible = wet > 0.02;
      all.forEach((d, i) => {
        d.age += dt;
        const k = Math.max(0, d.age / d.secs), p = points[i % points.length];
        let long = Math.min(1, k) ** 1.7 * d.most * wet;
        if (k >= 1 && d.free < 0) { d.free = 0; d.from.copy(p); }
        if (d.free >= 0) { d.free += dt; o.position.copy(d.from); o.position.y -= 6.5 * d.free * d.free; long *= Math.max(0.35, 1 - d.free * 2); if (o.position.y - long < 0.02 || d.free > 1.4) { d.free = -1; d.age = 0; } } else o.position.copy(p);
        o.scale.set(1 + wet * 0.4, Math.max(0.001, long), 1 + wet * 0.4); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
