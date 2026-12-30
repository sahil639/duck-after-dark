import * as THREE from "three";
import { quality } from "../render/quality.js";
import { surface } from "../render/surface.js";
import { photo } from "../render/skins.js";
import { rigged } from "../core/slots.js";
import { createEyes } from "./eyes.js";

// The Hatchling. What a duck turns into when its light dies, grown huge. It never hunts you. It only shows up.
// The model is public/models/hatchling.glb. Put your own there (same clip names: idle, tilt, lunge, step) and it is used instead,
// with its own pictures if it has any. How this one was made: art/hatchling.
// It has two bodies: the usual one, and hatchling-burning.glb with human eyes for phase 2 of the boss. Same bones, so they share the animations.
const damp = THREE.MathUtils.damp, FLAME = new THREE.Color("#ff8a30");

export function createHatchling(c, { scene, audio, renderer, camera }) {
  const root = new THREE.Group(), body = new THREE.Group(), glow = { value: 0 }, time = { value: 0 }, fed = { value: 0 }, burnt = { value: 0 }, whole = { value: 0 }, glints = [];
  root.add(body);
  root.visible = false;
  scene.add(root);
  const forms = []; // { model, mixer, clips, mats, maps, size, most, name, bed (where its flames sit), eyes }
  let cur = null, playing = null, ready = false, own = false, height = 14, face = null;
  let want = 0, ember = 0, speed = 3, walk = null, loud = 0;
  const breath = audio.loop("beast", { echo: 1.2 }), head = new THREE.Vector3();

  // Skin that burns from the inside. One picture holds bumps (R, G), roughness (B) and dark corners (A).
  const skin = (kind, form) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, emissive: "#ffffff" });
    m.userData.skin = kind;
    m.onBeforeCompile = function (s, r) {
      surface.call(this, s, r);
      Object.assign(s.uniforms, { ember: glow, emberTime: time, fed, burnt: form.eyes === false ? burnt : whole, fill: { value: form.eyes === false ? 0 : c.burning.fill } });
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>
uniform float ember, emberTime, fed, burnt, fill;
          vec3 h3_(vec3 p) { return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5); }
          float n3_(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3_(i).x, h3_(i + vec3(1, 0, 0)).x, f.x), mix(h3_(i + vec3(0, 1, 0)).x, h3_(i + vec3(1, 1, 0)).x, f.x), f.y), mix(mix(h3_(i + vec3(0, 0, 1)).x, h3_(i + vec3(1, 0, 1)).x, f.x), mix(h3_(i + vec3(0, 1, 1)).x, h3_(i + 1.).x, f.x), f.y), f.z); }
          // Splits the skin into plates of shell. x: distance to the nearest gap, y: a number for each plate
          vec2 plates_(vec3 p) { vec3 i = floor(p - .5), id = vec3(0.); float a = 9., b = 9.; for (int k = 0; k < 8; k++) { vec3 c = i + vec3(k & 1, (k >> 1) & 1, k >> 2), q = c + .5 + (h3_(c) - .5) * .7; float d = distance(p, q); if (d < a) { b = a; a = d; id = c; } else b = min(b, d); } return vec2(b - a, h3_(id + 3.1).y); }`)
        .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
          float gore_ = 0., open_ = 0., fire_ = 0.;
          if (burnt > 0.) { // phase 2: the shell is broken, and raw, burning flesh shows
            vec3 w_ = vSkin + (n3_(vSkin * 1.3) - .5) * .9; vec2 p_ = plates_(w_ * .42);
            float wide_ = .015 + burnt * .06, face_ = smoothstep(2.2, 4.2, vSkin.z) * smoothstep(3.5, 5.5, vSkin.y), gone_ = step(p_.y, burnt * burnt * mix(.4, .1, face_));
            open_ = max(1. - smoothstep(wide_ * .4, wide_, p_.x), gone_) * smoothstep(0., .08, burnt);
            float lick_ = n3_(vSkin * vec3(1.1, .7, 1.1) - vec3(0., emberTime * 2.6, 0.)) * .65 + n3_(vSkin * 2.6 - vec3(0., emberTime * 4.2, 0.)) * .35;
            fire_ = open_ * mix(.75, .06 + 1.1 * pow(smoothstep(.42, .82, lick_), 1.6), gone_ * step(wide_, p_.x)) * mix(1., .55, face_);
            float meat_ = n3_(vSkin * vec3(5., 1.6, 5.)); // strands of flesh
            diffuseColor.rgb = mix(diffuseColor.rgb * mix(1., .32, burnt), mix(vec3(.09, .006, .004), vec3(.46, .045, .025), meat_), open_);
            roughnessFactor = mix(roughnessFactor, .24, open_);
          }
          if (fed > 0.) { // somebody else's blood, on its teeth and down its chin
            float line_ = sin(vSkin.x * 7. + sin(vSkin.x * 2.3) * 3.) * .5 + .5, run_ = sin(vSkin.x * 3.1 + 1.) * .5 + .5;
            vec3 m_ = vec3(vSkin.x / 4.1, (vSkin.y - 7.) / 2.5, 0.);
            gore_ = smoothstep(1.15, .55, length(m_.xy) + line_ * .35) * smoothstep(3.6, 5.2, vSkin.z); // the mouth
            gore_ = max(gore_, smoothstep(.45, .8, line_ * run_ * 1.5) * smoothstep(2.6 + run_ * 1.6, 5.4, vSkin.y) * smoothstep(6.6, 5.6, vSkin.y) * smoothstep(3.4, 2.2, abs(vSkin.x)) * smoothstep(3., 4.6, vSkin.z)); // the chin
            gore_ *= fed;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.21, .003, .002), gore_ * .94); roughnessFactor = mix(roughnessFactor, .16, gore_);
          }`)
        .replace("#include <normal_fragment_maps>", `
          vec4 packed4 = texture2D( normalMap, vNormalMapUv );
          vec3 mapN = vec3( packed4.rg * 2. - 1., 0. ); mapN.z = sqrt( max( 1. - dot( mapN.xy, mapN.xy ), .05 ) );
          normal = normalize( tbn * mapN );
          roughnessFactor *= packed4.b;`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          {
            // the light inside wanders like a coal, and is weaker where you look along the skin
            float wander = sin( vSkin.x * .55 + emberTime * 1.1 ) * sin( vSkin.y * .7 - emberTime * .8 ) * sin( vSkin.z * .6 + emberTime * .6 );
            float straight = clamp( dot( normalize( normal ), normalize( vViewPosition ) ), 0., 1. );
            totalEmissiveRadiance *= (1. - gore_ * .9) * ember * ( .8 + .45 * wander ) * mix( .45, 1.1, straight ) * (1. - .55 * burnt);
            totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .62, .42) * fill * min(ember, 1.2) * mix(.5, 1., straight); // its fire lights its own face
            totalEmissiveRadiance += (1. - gore_) * ember * burnt * fire_ * mix( vec3(.62, .03, .004), vec3(1.5, .42, .06), clamp( fire_ * 1.3 - .25, 0., 1. ) );
          }`)
        .replace("#include <aomap_fragment>", "reflectedLight.directDiffuse *= mix( .55, 1., packed4.a ); reflectedLight.indirectDiffuse *= packed4.a; reflectedLight.directSpecular *= packed4.a;");
    };
    form.mats.push(m);
    return m;
  };

  // Smoke: soft puffs that curl up from its back and spread out over the desk. All the movement is in the shader.
  const smoke = (() => {
    const n = 72, geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), seed = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) seed.set([Math.random(), Math.random(), Math.random(), i % 5 < 3 ? 1 : 0], i * 4);
    geo.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 4));
    geo.instanceCount = n;
    const m = new THREE.ShaderMaterial({
      uniforms: { ember: glow, t: time, thick: { value: c.smoke } }, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `attribute vec4 seed; uniform float t; varying vec2 q; varying float a, k, h, r;
        void main() {
          float life = mix(7., 5., seed.w), age = fract(t / life + seed.x), an = seed.y * 6.283 + t * .05; k = age; r = seed.z * 9.; q = uv;
          vec3 p; float s;
          if (seed.w > .5) { // rolls off its feet, over the desk
            float d = 5. + age * 7.5 + seed.z * 2.; p = vec3(cos(an) * d, .5 + age * .9, sin(an) * d * .95); s = 3.4 + age * 4.5;
          } else { // curls up from its shoulders and the split in its head
            float d = 4.6 - seed.z * 3.6; p = vec3(cos(an) * d + sin(t * .7 + seed.x * 20. + age * 5.) * age * 1.6, 8.5 + seed.z * 4.4 + age * 7., sin(an) * d - 1.); s = 1.7 + age * 4.2;
          }
          h = p.y;
          a = smoothstep(0., .22, age) * smoothstep(1., .45, age);
          vec4 v = modelViewMatrix * vec4(p, 1.); float c0 = cos(r + age * 1.3), s0 = sin(r + age * 1.3);
          v.xy += mat2(c0, s0, -s0, c0) * position.xy * s * vec2(1., seed.w > .5 ? .62 : 1.); gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `uniform float ember, thick, t; varying vec2 q; varying float a, k, h, r;
        float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 v = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5); return mix(mix(v.x, v.y, f.x), mix(v.z, v.w, f.x), f.y); }
        void main() {
          vec2 p = q * 2. - 1.; float w = n2(q * 2.6 + r + vec2(0., -t * .12)), d = n2(q * 5.5 + r * 2. + w * 2.2);
          float puff = smoothstep(1., .15, length(p) + (w - .5) * .8) * (.35 + .65 * d);
          vec3 lit = mix(vec3(.030, .016, .015), vec3(.34, .075, .025), exp(-h * .16) * .8 * smoothstep(1., .1, k)) * (.25 + ember);
          gl_FragColor = vec4(lit, puff * a * thick * min(1., ember * 1.6 + .15));
        }`,
    });
    const mesh = new THREE.Mesh(geo, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    root.add(mesh);
    return mesh;
  })();

  // Flames and broken shell that stick to spots on its body and move with it. Only when burnt
  const blaze = (() => {
    const N = 64, M = 26, geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), at = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage), seed = new Float32Array(N * 3).map(() => Math.random());
    geo.setAttribute("at", at); geo.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 3));
    const u = { t: time, k: { value: 0 } };
    const fire = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `attribute vec3 at, seed; uniform float t, k; varying vec2 q; varying float r, a;
        void main() {
          float beat = .75 + .25 * sin(t * (5. + seed.x * 5.) + seed.y * 40.), h = (2. + seed.y * seed.y * 3.6) * k * beat, w = (1.1 + seed.z * 1.1) * (.4 + .6 * k);
          q = uv; r = seed.x * 50.; a = k; vec4 v = modelViewMatrix * vec4(at, 1.);
          v.xy += vec2(position.x * w + uv.y * uv.y * sin(t * 3. + r) * .5, (uv.y - .16) * h); v.z += .5; gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `uniform float t; varying vec2 q; varying float r, a;
        float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 v = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5); return mix(mix(v.x, v.y, f.x), mix(v.z, v.w, f.x), f.y); }
        void main() {
          float x = (q.x - .5) * 2., n = n2(vec2(q.x * 3. + r, q.y * 2.4 - t * 2.4 + r)) * .7 + n2(vec2(q.x * 7. - r, q.y * 5. - t * 4.6)) * .3;
          float wide = mix(.85, .06, pow(q.y, .8)) * smoothstep(0., .16, q.y), body = smoothstep(wide, wide * .15, abs(x + (n - .5) * q.y * 1.1)) * smoothstep(1., .35, q.y + (n - .5) * .9);
          float hot = body * (1.25 - q.y);
          vec3 c = mix(vec3(1.1, .09, .01), vec3(2.6, .95, .14), smoothstep(.25, .8, hot)); c = mix(c, vec3(3., 2.1, .9), smoothstep(.8, 1.15, hot));
          gl_FragColor = vec4(c * body * a * .75, body * a * .22);
        }`,
    }));
    fire.frustumCulled = false; fire.renderOrder = 4;
    // One bent, jagged piece of shell
    const piece = new THREE.CircleGeometry(1, 7), p = piece.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = i ? 0.7 + 0.45 * ((i * 0.618) % 1) : 0; p.setXYZ(i, x * r, y * r, i ? -0.28 * r : 0.1); }
    piece.computeVertexNormals();
    const shell = new THREE.InstancedMesh(piece, new THREE.MeshStandardMaterial({ color: "#1d1512", roughness: 0.75, side: THREE.DoubleSide, emissive: "#ff3c08", emissiveIntensity: 0 }), M);
    shell.frustumCulled = false; shell.castShadow = true;
    root.add(fire, shell);
    let mesh = null, spots = [];
    const biggest = (model) => { let big = null; model.traverse((o) => { if (o.isSkinnedMesh && (!big || o.geometry.attributes.position.count > big.geometry.attributes.position.count)) big = o; }); return big; };
    const v = new THREE.Vector3(), out = new THREE.Vector3(), m4 = new THREE.Matrix4(), inv = new THREE.Matrix4(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), size = new THREE.Vector3(), spin = new THREE.Quaternion();
    return {
      fire, shell,
      // Picks its spots: spread out, not on the face
      find(model, few) { // few = only so many, and only on its back
        const mesh = biggest(model), N1 = few ?? N;
        if (!mesh) return null;
        const g = mesh.geometry.attributes.position, chosen = [];
        for (let gap = 2.6; gap > 0.5 && chosen.length < N1; gap *= 0.8) for (let n = 0; n < 1200 && chosen.length < N1; n++) {
          const i = Math.floor(Math.random() * g.count); v.fromBufferAttribute(g, i);
          if (v.y < (few ? 6.5 : 2.4) || (few && (v.z > 1.5 || Math.abs(v.x) > 4.6)) || (v.z > 3.4 && v.y > 5 && Math.abs(v.x) < 4.4) || chosen.some((c) => c.v.distanceTo(v) < gap)) continue;
          chosen.push({ i, v: v.clone() });
        }
        return { mesh, spots: chosen, bare: !!few };
      },
      on(bed) { mesh = bed?.mesh ?? null; spots = bed?.spots ?? []; shell.count = bed?.bare ? 0 : M; },
      update() {
        const b = burnt.value, on = b > 0.02 && spots.length > 0;
        fire.visible = shell.visible = on;
        if (!on) return;
        u.k.value = Math.min(1, b * 1.1) * Math.min(1, ember * 1.35 + 0.05) * THREE.MathUtils.smoothstep(b, 0.35, 0.9);
        geo.instanceCount = Math.min(spots.length, Math.round(quality.now.smoke * 0.9) + 8);
        shell.material.emissiveIntensity = ember * 0.12;
        inv.copy(root.matrixWorld).invert().multiply(mesh.matrixWorld);
        for (let n = 0; n < geo.instanceCount; n++) {
          mesh.getVertexPosition(spots[n].i, v); v.applyMatrix4(inv); at.setXYZ(n, v.x, v.y, v.z);
          if (n >= M) continue;
          out.set(v.x, (v.y - 6) * 0.8, v.z).normalize(); q.setFromUnitVectors(Z, out).multiply(spin.setFromAxisAngle(Z, n * 2.4)); // every plate stands off a little, at an angle
          const lift = 0.25 + 0.5 * ((n * 0.37) % 1) * b, s = (0.75 + 0.8 * ((n * 0.71) % 1)) * THREE.MathUtils.smoothstep(b, 0.1, 0.5);
          q.multiply(spin.setFromAxisAngle(size.set(1, 0, 0), 0.5 * ((n * 0.53) % 1) * b));
          shell.setMatrixAt(n, m4.compose(v.addScaledVector(out, lift), q, size.setScalar(s)));
        }
        at.needsUpdate = shell.instanceMatrix.needsUpdate = true;
      },
    };
  })();

  const play = (name, { fade = 0.25, speed: v = 1, once = false, from = 0 } = {}) => {
    const next = cur?.clips[name];
    if (!next) return;
    next.reset().setEffectiveTimeScale(v).setEffectiveWeight(1);
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    next.clampWhenFinished = once;
    next.time = from;
    next.play();
    if (playing && playing !== next) { if (fade) next.crossFadeFrom(playing, fade, false); else playing.stop(); }
    playing = next;
  };

  const api = {
    root, head, glints, get clips() { return cur?.clips ?? {}; }, get jawShut() { return cur?.jawShut; }, get headUp() { return cur?.headUp; },
    get ready() { return ready; }, get ember() { return ember; }, get here() { return root.visible; }, get face() { return face; }, get height() { return height; },
    // Fetched while you read the title screen, so the game itself starts just as fast as before.
    async load({ burns = true } = {}) { // the burning body is only needed where it is the boss
      const [usual, burning] = await Promise.all([rigged("hatchling"), burns && rigged("hatchling-burning").catch((e) => { console.warn("The burning body did not load, so the usual one burns", e); return null; })]);
      const add = ({ scene: model }, name, most) => {
        const box = new THREE.Box3().setFromObject(model), form = { name, model, most, mats: [], maps: {}, size: 0, own: false, eyes: name === "hatchling" ? false : null, playing: null };
        height = c.scale * 2;
        const k = forms.length ? forms[0].k : height / (box.max.y - box.min.y);
        Object.assign(form, { k, y: -box.min.y * k });
        model.traverse((o) => {
          if (!o.isMesh) return;
          o.frustumCulled = false; o.castShadow = o.receiveShadow = true;
          if (o.material.map || o.material.emissiveMap) { form.own = true; form.mats.push(o.material); return; }
          o.material = /eye/i.test(o.material.name) ? new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff2408").multiplyScalar(2.6) }) : skin(/bone/i.test(o.material.name) ? "hatchBone" : "hatchSkin", form);
          if (o.material.isMeshBasicMaterial) { o.castShadow = false; glints.push(o.material); }
        });
        form.jawShut = model.getObjectByName("jaw")?.rotation.clone();
        form.headUp = model.getObjectByName("head")?.rotation.clone();
        form.mixer = new THREE.AnimationMixer(model); form.clips = {};
        for (const a of usual.animations) form.clips[a.name.toLowerCase()] = form.mixer.clipAction(a);
        form.bed = form.eyes === false ? blaze.find(model) : c.burning.flames ? blaze.find(model, c.burning.flames) : null;
        if (form.eyes !== false) form.eyes = createEyes(model, c.burning.eyes, glow);
        forms.push(form);
        return form;
      };
      add(usual, "hatchling", 9999);
      if (burning) add(burning, "hatchling-burning", 2048);
      audio.load("jump-1", "jump-2", "jump-3", "jump-4", "jump-5", "jump-6", "roar");
      face = await new THREE.TextureLoader().loadAsync("/textures/hatchling-face.webp").catch(() => null);
      if (face) face.colorSpace = THREE.SRGBColorSpace;
      await api.dress();
      // Get the graphics card ready now, so its first appearance does not stutter
      for (let i = forms.length - 1; i >= 0; i--) {
        api.form = i;
        root.visible = true; burnt.value = 1; blaze.update();
        const wet = camera.clone(false); // the water sees it through its own camera
        wet.layers.set(1);
        root.traverse((o) => o.layers.enable(1));
        await Promise.all([camera, wet].map((cam) => renderer.compileAsync(scene, cam).catch(() => {})));
        for (const t of Object.values(forms[i].maps)) renderer.initTexture(t);
        root.visible = false; burnt.value = 0;
      }
      ready = true;
    },
    // Which body: 0 = the usual one, 1 = the burning one. It goes on moving where it was
    get form() { return Math.max(0, forms.indexOf(cur)); },
    set form(i) {
      const next = forms[Math.min(i, forms.length - 1)];
      if (next === cur) return;
      const clip = cur && playing ? { name: Object.keys(cur.clips).find((n) => cur.clips[n] === playing), at: playing.time, speed: playing.getEffectiveTimeScale() } : null, mask = cur?.model.layers.mask;
      if (cur) { cur.mixer.stopAllAction(); body.remove(cur.model); }
      cur = next; playing = null;
      body.add(cur.model); body.scale.setScalar(cur.k); body.position.y = cur.y;
      if (mask !== undefined) cur.model.traverse((o) => { o.layers.mask = mask; });
      blaze.on(cur.bed);
      if (clip) play(clip.name, { fade: 0, from: clip.at, speed: clip.speed });
    },
    get eyes() { return cur?.eyes || null; }, // the human ones. Null for the usual body
    // Pictures as sharp as the quality level wants them
    async dress() {
      smoke.geometry.instanceCount = quality.now.smoke;
      await Promise.all(forms.map(async (form) => {
        const to = Math.min(quality.now.hatch, form.most);
        if (form.own || !form.mats.length || to === form.size) return;
        form.size = to;
        const [map, emissiveMap, normalMap] = await Promise.all([photo(`${form.name}-color-${to}`, true), photo(`${form.name}-glowcolor-${to}`, true), photo(`${form.name}-relief-${Math.min(to, 2048)}`)]);
        if (to !== form.size) return;
        for (const t of [map, emissiveMap, normalMap]) t.anisotropy = 8;
        const old = Object.values(form.maps);
        Object.assign(form.maps, { map, emissiveMap, normalMap });
        for (const m of form.mats) { Object.assign(m, form.maps); m.needsUpdate = true; }
        old.forEach((t) => t.dispose());
      }));
    },
    // at: where it stands. look: what it faces. glow: how brightly it burns. ghost: only seen in the water.
    show(at, look, { glow: g = 1, sink = 0, clip = "idle", ghost = false, now = false, clipFrom = 0 } = {}) {
      root.position.set(at.x, at.y - sink, at.z);
      root.rotation.y = Math.atan2(look.x - at.x, look.z - at.z);
      root.visible = true;
      root.traverse((o) => o.layers.set(ghost ? 1 : 0));
      if (!ghost) body.traverse((o) => o.layers.enable(1));
      want = g; ember = now ? g : 0; speed = 1.6; walk = null;
      cur.mixer.stopAllAction(); playing = null; cur.eyes && cur.eyes.update(0, time.value, { now: true });
      play(clip, { fade: 0, from: clipFrom });
      api.update(0, time.value);
    },
    play,
    get fed() { return fed.value; }, set fed(v) { fed.value = v; }, // blood on its teeth, 0 to 1
    // A cold look up close: its face lit by the duck, not by its own fire
    lit(light, from, k = 1, far = 11, colour = "#ffd29a") {
      light.position.copy(from);
      light.color.set(colour);
      light.distance = far;
      light.intensity = c.faceLight * k;
    },
    get burnt() { return burnt.value; }, set burnt(v) { burnt.value = v; }, // 0 = whole, 1 = half hatched and on fire
    dim(g, v = 5) { want = g; speed = v; },
    step(dist, secs) { walk = { left: secs, v: dist / secs }; },
    hide() { root.visible = false; ember = want = 0; walk = null; fed.value = burnt.value = 0; },
    breathe(g, at) { loud = g; if (at) head.copy(at); },
    update(dt, t) {
      time.value = t;
      breath.set(loud * c.breath, 1, head);
      if (!root.visible) return;
      ember = damp(ember, want, speed, dt);
      const flick = 0.86 + 0.09 * Math.sin(t * 5.1) + 0.05 * Math.sin(t * 13.7) + 0.06 * Math.sin(t * 2.3 + Math.sin(t * 7));
      glow.value = ember * flick * c.glow * (cur.eyes ? c.burning.glow : 1);
      smoke.material.uniforms.thick.value = c.smoke;
      if (walk) { const d = Math.min(dt, walk.left); walk.left -= d; root.translateZ(walk.v * d); if (walk.left <= 0) walk = null; }
      cur.mixer.update(dt);
      blaze.update();
      head.set(0, 9.4, 4).applyMatrix4(root.matrixWorld);
    },
    // Its own light, for whoever owns the lamp
    lamp(light) {
      light.position.set(0, cur.eyes ? 7.6 : 3.2, cur.eyes ? 12.5 : 8.6).applyMatrix4(root.matrixWorld);
      if (light.position.y < 1.2) light.position.y = 1.2;
      light.color.set("#ff6420").lerp(FLAME, burnt.value);
      light.distance = c.reach;
      light.intensity = glow.value * c.light * (1 + burnt.value * 0.7) * (cur.eyes ? 0.2 : 1);
    },
  };
  return api;
}
