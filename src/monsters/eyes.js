import * as THREE from "three";

// Two human eyeballs for the Burning Hatchling. They follow you. When it is blinded or hurt they roll up into its head and turn white.
// at: middle of each eye on the model (x, height, forward), r: its size
const AT = [{ at: [-2.85, 9.85, 3.3], r: 1.2, seed: 3 }, { at: [2.72, 9.8, 3.75], r: 1.15, seed: 11 }];
const { damp, clamp } = THREE.MathUtils;

export function createEyes(model, c, ember) {
  const geo = new THREE.SphereGeometry(1, 48, 32), head = model.getObjectByName("head"), shared = { white: { value: 0 }, wide: { value: 0.4 }, time: { value: 0 }, lit: { value: c.glow }, ember };
  const make = ({ at, r, seed }) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.13, metalness: 0 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, shared, { seed: { value: seed } });
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vBall;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBall = position;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
          varying vec3 vBall; uniform float white, wide, time, lit, ember, seed; vec3 eyeGlow;
          float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
          float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }`)
        .replace("#include <color_fragment>", `#include <color_fragment>
          {
            vec3 b = normalize(vBall); float out_ = acos(clamp(b.z, -1., 1.)), turn = atan(b.y, b.x);
            vec2 p = b.xy / (1.35 + b.z) * 3. + seed;
            // branching veins that thin out towards the iris
            float bend = n1(p * 2.2) * 1.6 + n1(p * 5.) * .6, v1 = abs(fract((turn + bend * .42) * 2.2) - .5) * 2., v2 = abs(fract((turn - bend * .5) * 4.3 + .3) - .5) * 2.;
            float reach = smoothstep(.5, 1.25, out_), vein = max(smoothstep(.13, .0, v1) * reach, smoothstep(.12, .0, v2) * smoothstep(.75, 1.5, out_) * .8);
            vec3 ball = mix(vec3(.80, .66, .60), vec3(.50, .12, .10), smoothstep(.65, 1.75, out_) * .85); ball = mix(ball, vec3(.36, .02, .02), vein * .85);
            // the iris: grey-green, with threads and a dark edge. The pupil shrinks when it is about to strike
            float R = .52, k = out_ / R, thread = n1(vec2(turn * 13. + seed, out_ * 7.)) * .6 + n1(vec2(turn * 31., out_ * 12.)) * .4;
            vec3 iris = mix(vec3(.10, .13, .09), vec3(.34, .40, .30), thread) * mix(1.25, .55, smoothstep(.45, 1., k)); iris = mix(iris, vec3(.38, .30, .14), smoothstep(.62, .3, k) * .5); iris *= smoothstep(1.03, .86, k);
            iris *= smoothstep(wide - .05, wide + .05, k);
            vec3 seeing = mix(iris, ball, smoothstep(.97, 1.05, k));
            // blind: milk white, with dark veins crawling in
            float crawl = max(smoothstep(.10, .0, v1) * smoothstep(.75, 1.25, out_), smoothstep(.08, .0, v2) * smoothstep(1.1, 1.6, out_));
            vec3 milk = mix(vec3(.92, .93, .90), vec3(.62, .55, .52), smoothstep(1., 1.8, out_)); milk = mix(milk, vec3(.22, .01, .02), crawl * .75);
            float w = smoothstep(0., 1., white);
            diffuseColor.rgb = mix(seeing, milk, w);
            float beat = .86 + .14 * sin(time * 9. + seed) * sin(time * 23.);
            eyeGlow = mix(seeing * .10 * min(1., ember * 2.), milk * vec3(1., .97, .9) * lit * .42 * beat, w);
          }`)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += eyeGlow;");
    };
    const mesh = new THREE.Mesh(geo, m);
    mesh.name = "eyeball"; mesh.scale.setScalar(r); mesh.position.fromArray(at); // no shadows on them: they are so round and shiny that it only looks dirty
    model.add(mesh); model.updateWorldMatrix(true, true); head.attach(mesh);
    return { mesh, seed, home: mesh.quaternion.clone(), x: 0, y: 0 };
  };
  const eyes = AT.map(make), v = new THREE.Vector3(), q = new THREE.Quaternion(), turn = new THREE.Euler(0, 0, 0, "YXZ");
  let white = 0, dart = 0, dx = 0, dy = 0;
  return {
    meshes: eyes.map((e) => e.mesh),
    get white() { return white; },
    // look: what it looks at. blind: roll them up. keen: 0 to 1, staring before a strike
    update(dt, t, { look = null, blind = false, keen = 0, now = false } = {}) {
      white = now ? +blind : damp(white, blind ? 1 : 0, blind ? c.white : c.back, dt);
      shared.white.value = clamp((white - 0.25) / 0.6, 0, 1); shared.time.value = t;
      shared.wide.value = damp(shared.wide.value, 0.42 - 0.26 * keen, 9, dt);
      if ((dart -= dt) < 0) { dart = 0.25 + Math.random() * 1.1; const k = keen > 0.2 ? 0.02 : 0.09; dx = (Math.random() - 0.5) * k; dy = (Math.random() - 0.5) * k; } // eyes are never still
      for (const e of eyes) {
        let x = 0, y = 0;
        if (look) {
          e.mesh.parent.getWorldQuaternion(q).multiply(e.home).invert();
          v.copy(look).sub(e.mesh.getWorldPosition(new THREE.Vector3())).applyQuaternion(q);
          x = clamp(Math.atan2(v.x, v.z), -0.62, 0.62); y = clamp(Math.atan2(-v.y, Math.hypot(v.x, v.z)), -0.3, 0.5);
        }
        const k = now ? 1 : 1 - Math.exp(-c.follow * dt), shake = white * Math.sin(t * 47 + e.seed) * 0.035;
        e.x += (x + dx - e.x) * k; e.y += (y + dy - e.y) * k;
        turn.set(e.y * (1 - white) - white * 1.75 + shake, e.x * (1 - white) + white * (e.seed > 5 ? -0.12 : 0.12) + shake, white * shake * 3);
        e.mesh.quaternion.copy(e.home).multiply(q.setFromEuler(turn));
      }
    },
  };
}
