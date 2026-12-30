import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { config } from "../config.js";
import { quality } from "../render/quality.js";
import { maps } from "../render/skins.js";

// A glass that got knocked over, and the water nobody wiped up.
// The water mirrors the duck (a real mirror picture on High and Ultra), ripples when stepped in, and darkens the wood.
// The glass bends the duck's light into bright lines on the desk.
const N = 5; // ripples at once
export const LIGHT = `uniform vec3 lampAt, lampColor; uniform float lampFar;
  float reachOf(float d){ float e = clamp(1. - pow(d / max(lampFar, .01), 4.), 0., 1.); return e * e / (d * d + 1.2); }`;
export const glassLight = { lampAt: { value: new THREE.Vector3() }, lampColor: { value: new THREE.Color() }, lampFar: { value: 1 }, room: { value: 0 } }; // room = the desk lamp at the end

export const glassLook = () => new THREE.ShaderMaterial({
  uniforms: { ...glassLight, grime: maps.grime, fade: { value: 1 }, egg0: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `varying vec3 vP, vN, vO; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vO = position; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `${LIGHT} uniform sampler2D grime; uniform float room, fade, egg0; varying vec3 vP, vN, vO;
    void main(){
      vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N;
      vec3 toLamp = lampAt - vP; float d = length(toLamp); vec3 L = toLamp / d;
      float rim = pow(1. - dot(N, V), 3.), fall = reachOf(d);
      vec3 R = reflect(-V, N); float b = dot(toLamp, R), egg = smoothstep(1.15, .75, length(toLamp - R * b)) * step(0., b); // the duck, mirrored in the glass
      float shine = pow(max(dot(N, normalize(L + V)), 0.), 260.) * 5. + pow(max(dot(N, normalize(L + V)), 0.), 30.) * .12;
      float through = pow(max(dot(refract(-V, N, .72), L), 0.), 10.) * .5 + rim * .5;     // light bent through the wall
      float smear = texture2D(grime, vO.xy * .16 + vO.z * .1).b * .035;                     // greasy fingers
      vec3 c = lampColor * fall * (shine * .7 * min(1., egg0 * 1.6) + through * .13 + smear * .7 * min(1., egg0 * .8 + .2 * step(.99, egg0)) + egg * egg0 * (.02 + rim * .5)) + vec3(.016, .024, .034) * rim + vec3(1., .86, .62) * room * (rim * .5 + smear * .6 + .012);
      gl_FragColor = vec4(min(c, vec3(4.)), clamp(rim * .4 + .04, 0., 1.)) * fade;
    }`,
});

export function createSpill({ pool, glass, size }, scene) {
  const c = config.spill, root = new THREE.Group();
  const x0 = Math.min(...pool.map(([x, , r]) => x - r * 1.7)), x1 = Math.max(...pool.map(([x, , r]) => x + r * 1.7)), z0 = Math.min(...pool.map(([, z, r]) => z - r * 1.7)), z1 = Math.max(...pool.map(([, z, r]) => z + r * 1.7));
  const mid = new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const f = (n) => Number(n).toFixed(4), ripples = Array.from({ length: N }, () => new THREE.Vector4(0, 0, 99, 0)); // x, z, age, strength
  const field = (x, z) => pool.reduce((s, [a, b, r]) => s + r * r / Math.max((x - a) ** 2 + (z - b) ** 2, 1e-3), 0);

  const water = new Reflector(new THREE.PlaneGeometry(x1 - x0, z1 - z0), {
    textureWidth: c.mirror, textureHeight: Math.round(c.mirror * 0.5625), multisample: 0,
    shader: {
      name: "spill",
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, lampAt: { value: null }, lampColor: { value: null }, lampFar: { value: 1 }, ripples: { value: [] }, mirror: { value: 0 }, ghost: { value: 0 }, duckAt: { value: null }, duckLight: { value: null }, grime: { value: null }, t: { value: 0 } },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vM; varying vec3 vP; void main(){ vM = textureMatrix * vec4(position, 1.); vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${LIGHT} uniform sampler2D tDiffuse, grime; uniform vec4 ripples[${N}]; uniform float mirror, t, ghost; uniform vec3 duckAt, duckLight; varying vec4 vM; varying vec3 vP;
        void main(){
          vec2 p = vP.xz, wob = (texture2D(grime, p * .09).rg - .5) * .5, slope = vec2(0.); p += vec2(wob.x, wob.x * -.7);
          float f = 0.;
          ${pool.map(([x, z, r]) => `{ vec2 d = p - vec2(${f(x)}, ${f(z)}); float q = max(dot(d, d), 1e-3); f += ${f(r * r)} / q; slope -= ${f(2 * r * r)} * d / (q * q); }`).join("\n")}
          float skin = smoothstep(1., 1.05, f);
          if (skin <= 0.) discard;
          float deep = smoothstep(1., 1.75, f);
          vec3 n = vec3(-normalize(slope + 1e-5).x, 0., -normalize(slope + 1e-5).y) * pow(1. - deep, 2.) * .75; // the edge of water bulges
          float lift = 0.;
          for (int i = 0; i < ${N}; i ++) {
            vec2 d = vP.xz - ripples[i].xy; float r = length(d), age = ripples[i].z, front = r - age * 2.6;
            float w = exp(-abs(front) * 2.2) * exp(-age * 1.7) * ripples[i].w;
            n.xz += d / max(r, .05) * cos(front * 11.) * w * .5 * deep; lift += sin(front * 11.) * w;
          }
          n.xz += vec2(sin(vP.x * 3.1 + t * .7), cos(vP.z * 2.7 - t * .6)) * .006;
          vec3 N = normalize(vec3(n.x, 1., n.z)), V = normalize(cameraPosition - vP), R = reflect(-V, N);
          float rim = .05 + .95 * pow(1. - max(dot(N, V), 0.), 5.);
          vec3 toLamp = lampAt - vP; float d = length(toLamp); vec3 L = toLamp / d;
          vec3 seen;
          if (mirror > .5) seen = texture2D(tDiffuse, vM.xy / vM.w + n.xz * vec2(.09, -.09)).rgb;
          else { // cheap: only the glowing duck, as a soft egg
            vec3 o = vP - duckAt; float b = dot(o, R), near = length(o - R * b); seen = duckLight * smoothstep(1.12, .8, near) * step(b, 0.);
          }
          seen = min(seen, vec3(3.)) * (1. + ghost * 5.);
          float glint = pow(max(dot(N, normalize(L + V)), 0.), 900.) * 6.;
          vec3 light = seen * (rim + ${f(c.shine)}) + lampColor * reachOf(d) * glint * .35 + vec3(.010, .016, .024) * rim * 3.;
          // Wet wood is darker. Little waves gather the light into bright lines.
          float lines = clamp(1. + lift * 1.3 + (1. - deep) * .5, .55, 2.2);
          gl_FragColor = vec4(light * skin, mix(1., ${f(c.wet)} * lines, skin));
        }`,
    },
  });
  const u = water.material.uniforms;
  Object.assign(u, glassLight, { grime: maps.grime });
  u.ripples.value = ripples;
  u.duckAt.value = new THREE.Vector3();
  u.duckLight.value = new THREE.Color();
  Object.assign(water.material, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  water.rotation.x = -Math.PI / 2;
  water.position.copy(mid).setY(0.035);
  water.renderOrder = 2;
  const mirrorPass = water.onBeforeRender;
  let mirrored = false;
  water.onBeforeRender = function (r, s, cam) {
    if (!mirrored || cam.layers.mask === 2) return;
    this.getReflectionCamera(cam).layers.set(1); // only what is worth mirroring
    mirrorPass.call(this, r, s, cam);
  };

  // Light through the glass. Multiplies the desk under it, so it is dark when the duck is dark.
  const [gx, gz] = glass.at, a = THREE.MathUtils.degToRad(glass.turn), axis = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), R = size[0] / 2;
  const bend = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), new THREE.ShaderMaterial({
    uniforms: glassLight, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
    vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${LIGHT} varying vec3 vP;
      void main(){
        const vec3 A = vec3(${axis.toArray().map(f).join(",")}), C = vec3(${f(gx)}, ${f(R)}, ${f(gz)});
        vec3 D = lampAt - vP; float full = length(D); D /= full;
        vec3 n = cross(D, A); float nl = max(length(n), 1e-3), o = dot(C - vP, n) / nl / ${f(R)};
        vec3 side = cross(A, n / nl); float k = dot(C - vP, side) / dot(D, side), along = dot(vP + D * k - C, A);
        float hit = smoothstep(1.02, .94, abs(o)) * smoothstep(${f(size[1] / 2 + 0.05)}, ${f(size[1] / 2 - 0.1)}, abs(along)) * step(0., k) * step(k, full);
        float far = exp(-max(k - ${f(R)}, 0.) * .22);
        float focus = exp(-pow(o * 3.2 + sin(along * 2.1) * .35, 2.)) * 2.4, walls = smoothstep(.72, .93, abs(o));
        float web = pow(1. - abs(sin(o * 6. + sin(along * 3.7 + o * 4.) * 1.3)), 7.) * 1.5 + pow(1. - abs(sin(along * 2.6 + sin(o * 5.) * 1.1)), 9.) * 1.1;
        float m = mix(1., .5 + (focus + web * (1. - walls)) * ${f(c.caustics)} - walls * .28, hit * far);
        gl_FragColor = vec4(vec3(m) * mix(vec3(1.), vec3(1.03, 1., .92), hit), 1.);
      }`,
  }));
  bend.rotation.x = -Math.PI / 2;
  bend.position.set(gx, 0.02, gz);
  bend.renderOrder = 1;
  root.add(water, bend);
  scene.add(root);

  let next = 0, wait = 0, high = 0;
  const drop = (x, z, k) => { ripples[next].set(x, z, 0, k); next = (next + 1) % N; };
  return {
    root, wet: (x, z) => field(x, z) > 1.05,
    // Everything in here also shows up in the water
    mirror(...things) { for (const g of things) g.traverse((o) => o.layers.enable(1)); },
    ghost(k) { u.ghost.value = k; }, // something that is only in the water, 0 to 1
    apply() { mirrored = !!quality.now.mirror; u.mirror.value = mirrored ? 1 : 0; },
    update(dt, t, lamp, duck, light, room) {
      glassLight.room.value = room;
      glassLight.lampAt.value.copy(lamp.position);
      glassLight.lampColor.value.copy(lamp.color).multiplyScalar(lamp.intensity);
      glassLight.lampFar.value = lamp.distance;
      u.t.value = t;
      u.duckAt.value.set(duck.at.x, duck.at.y + 0.95, duck.at.z);
      u.duckLight.value.set("#ffd08a").multiplyScalar(light);
      for (const r of ripples) r.z += dt;
      wait -= dt;
      const inIt = field(duck.at.x, duck.at.z) > 1.05 && duck.at.y < 0.25;
      if (inIt && (high > 0.5 || (duck.speed > 0.8 && wait < 0))) { drop(duck.at.x, duck.at.z, high > 0.5 ? 1.6 : 0.8); wait = 0.24; }
      high = duck.at.y;
      return inIt;
    },
  };
}
