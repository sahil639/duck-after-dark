import * as THREE from "three";

// Embers, steam and splashes. One mesh, all movement on the graphics card.
const KINDS = { ember: 0, steam: 1, drop: 2, shell: 3 };
export function createSparks(most = 900) {
  const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), now = { value: 0 };
  const from = new Float32Array(most * 3), speed = new Float32Array(most * 3), how = new Float32Array(most * 4).fill(-99);
  for (const [k, list, n] of [["from", from, 3], ["speed", speed, 3], ["how", how, 4]]) geo.setAttribute(k, new THREE.InstancedBufferAttribute(list, n).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({
    uniforms: { now }, transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `attribute vec3 from, speed; attribute vec4 how; uniform float now; varying vec2 q; varying float k, kind, r; // how: birth, life, size, kind
      void main() {
        float age = now - how.x; k = age / how.y; kind = how.w; r = fract(how.x * 91.7 + speed.x * 13.); q = uv * 2. - 1.;
        float drag = kind < .5 ? 1.6 : kind < 1.5 ? 2.2 : .3, g = kind < .5 ? 4. : kind < 1.5 ? -1.6 : 20.;
        vec3 p = from + speed * (1. - exp(-drag * age)) / drag; p.y -= .5 * g * age * age * (kind < .5 ? smoothstep(0., .6, age) : 1.); p.y = max(p.y, .06);
        if (kind < .5) p.xz += vec2(sin(age * 5. + r * 20.), cos(age * 4. + r * 30.)) * .3 * age;
        float s = how.z * (kind < .5 ? 1. - k * .7 : kind < 1.5 ? .6 + k * 2.6 : 1.);
        vec4 v = modelViewMatrix * vec4(p, 1.); v.xy += position.xy * s * step(0., k) * step(k, 1.);
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `varying vec2 q; varying float k, kind, r;
      void main() {
        float d = length(q), a = smoothstep(1., 0., d);
        if (kind < .5) { float h = 1. - k; gl_FragColor = vec4(mix(vec3(1.6, .14, .02), vec3(3., .95, .16), h * h) * a * a * (.4 + h) * (.75 + .25 * sin(k * 60. + r * 40.)), 0.); }
        else if (kind < 1.5) { float w = a * smoothstep(0., .12, k) * (1. - k) * .34; gl_FragColor = vec4(vec3(.36, .33, .31) * w, w); }
        else if (kind > 2.5) { // a spinning piece of shell, hot at the rim
          float s = r * 40. + k * (r - .5) * 30.; vec2 p = mat2(cos(s), sin(s), -sin(s), cos(s)) * q * vec2(1., 1.4 + .6 * sin(s * 1.7)); float o = max(abs(p.x) + p.y * .55, max(-p.y * 1.3, abs(p.x * .5 - p.y))); if (o > .8 || k > 1.) discard;
          gl_FragColor = vec4(mix(vec3(.035, .024, .02), vec3(1.6, .35, .05) * (1. - k), smoothstep(.5, .8, o)), 1.);
        }
        else { float w = smoothstep(1., .6, d) * .7; gl_FragColor = vec4(vec3(.28, .34, .38) * w, w * .6); }
      }`,
  });
  const mesh = new THREE.Mesh(geo, m);
  mesh.frustumCulled = false; mesh.renderOrder = 6;
  let next = 0;
  geo.instanceCount = most;
  return {
    mesh,
    clear() { how.fill(-99); geo.attributes.how.needsUpdate = true; },
    // aim: which way it flies. wide: how much it spreads. over: seconds it keeps coming
    burst(kind, at, n, { aim = [0, 5, 0], wide = 4, size = 0.22, life = 1.2, over = 0.1, area = 0.6 } = {}) {
      for (let i = 0; i < n; i++, next = (next + 1) % most) {
        const R = () => (Math.random() - 0.5) * 2;
        from.set([at.x + R() * area, at.y + R() * area * 0.5, at.z + R() * area], next * 3);
        speed.set([aim[0] + R() * wide, aim[1] + R() * wide * 0.6, aim[2] + R() * wide], next * 3);
        how.set([now.value + Math.random() * over, life * (0.6 + Math.random() * 0.7), size * (0.5 + Math.random()), KINDS[kind]], next * 4);
      }
      for (const k of ["from", "speed", "how"]) geo.attributes[k].needsUpdate = true;
    },
    draw(dt) { now.value += dt; },
  };
}
