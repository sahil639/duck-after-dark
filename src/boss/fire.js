import * as THREE from "three";
import { quality } from "../render/quality.js";
import { noteFace } from "../monsters/models.js";

// Dangers that live on the desk by themselves, for any boss: a cloud of smoke, raining coals and burning paper faces.
// An attack starts one, and it goes on while the boss does something else. Numbers: `hazards` in the boss's config.
const { damp, clamp } = THREE.MathUtils, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function createCloud() {
  const n = 46, geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), seed = new Float32Array(n * 4).map(() => Math.random());
  geo.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 4));
  const u = { t: { value: 0 }, k: { value: 0 }, size: { value: 9 }, blow: { value: new THREE.Vector3() } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `attribute vec4 seed; uniform float t, k, size; uniform vec3 blow; varying vec2 q; varying float r, low, a;
      void main() {
        float an = seed.x * 6.283 + t * (.1 + seed.w * .12), d = mix(.45, 1.05, sqrt(seed.y)) * size * mix(.25, 1., k), h = .8 + seed.z * seed.z * 11. + sin(t * .6 + seed.w * 9.) * .4;
        vec3 p = vec3(cos(an) * d, h, sin(an) * d) + blow * (.5 + seed.w); float s = (5.4 + seed.w * 4.2) * (.5 + .5 * k);
        q = uv; r = seed.x * 40.; low = exp(-h * .35); a = k * smoothstep(0., .25, k);
        vec4 v = modelViewMatrix * vec4(p, 1.); float c = cos(r + t * .12), e = sin(r + t * .12);
        v.xy += mat2(c, e, -e, c) * position.xy * s; v.xyz *= 1. - 7. * step(.35, seed.w) / max(8., -v.z); /* most of it hangs in front of the body */ gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `uniform float t; varying vec2 q; varying float r, low, a;
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 v = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5); return mix(mix(v.x, v.y, f.x), mix(v.z, v.w, f.x), f.y); }
      void main() {
        vec2 p = q * 2. - 1.; float w = n2(q * 2.4 + r + t * .1), d = n2(q * 5. + r * 2. + w * 2. - t * .16);
        float puff = smoothstep(1., .25, length(p) + (w - .5) * .7) * (.45 + .55 * d) * smoothstep(1., .6, length(p)) * a * .9;
        gl_FragColor = vec4(mix(vec3(.12, .095, .085) * (.5 + d), vec3(.75, .2, .05), low * d) * puff, puff);
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.visible = false;
  return { mesh, u, n };
}

export function createHazards(c, kit) {
  const { audio, me, sense, marks, sparks, faces } = kit, root = new THREE.Group(), cloud = createCloud(), at = new THREE.Vector3(), wind = new THREE.Vector3();
  root.add(cloud.mesh);
  let left = 0, thick = 0, gone = 0, drops = [], follow = null, rustle = 0;
  const HOT = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 0.36, 0.05) }), rock = new THREE.DodecahedronGeometry(0.5, 0);
  const coals = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(rock, HOT); m.visible = false; root.add(m); return m; });
  const papers = Array.from({ length: 3 }, (_, i) => { const mesh = kit.seeker?.(i) ?? noteFace(faces[(i * 3 + 1) % faces.length], i); mesh.visible = false; root.add(mesh); return { mesh, pos: new THREE.Vector3(), out: false, size: 0, burn: 0, age: 0, flap: i * 2, heading: 0 }; });
  const rolls = !!kit.seeker, HIT = rolls ? "wet" : "paper-2", GONE = rolls ? "wet" : "paper-1";
  const whisper = audio.loop("whisper", { echo: 0.8 });
  const h = {
    root,
    get smoky() { return left > 0; },
    get raining() { return drops.length > 0; },
    get faces() { return papers.some((p) => p.out); },
    get papers() { return papers.filter((p) => p.out); },
    get drops() { return drops.filter((d) => d.t >= 0); },
    get middle() { return at; }, get radius() { return c.smoke.size; },
    covers: (p) => thick > 0.35 && !gone && flat(p, at) < c.smoke.size, // is this spot hidden in smoke?
    get choke() { return h.covers(me.pos) ? thick : 0; }, // how much smoke the duck is in, 0 to 1
    clear() { left = thick = gone = 0; drops.forEach((d) => d.mark?.off()); drops = []; coals.forEach((m) => (m.visible = false)); papers.forEach((p) => { p.out = false; p.size = 0; p.mesh.visible = false; }); cloud.mesh.visible = false; whisper.set(0); },
    smoke(pos, who) { at.copy(pos).setY(0); follow = who; left = c.smoke.secs; gone = 0; wind.set(0, 0, 0); audio.play("hiss", { at: pos, gain: 2.4, rate: 0.55 }); audio.play("inhale", { at: pos, gain: 2, reverse: true }); },
    // The fan
    blow(from) { if (!h.smoky) return false; gone = 0.01; left = 0; wind.set(at.x - from.x, 0, at.z - from.z).normalize(); audio.play("whoosh", { at, gain: 2.4, rate: 0.5 }); return true; },
    rain(desk) {
      const R = c.rain;
      for (let i = 0; i < R.count; i++) drops.push({ t: -i * R.every, near: i % 3 === 0 ? 0 : R.around, desk });
    },
    summon(n, from) {
      papers.slice(0, n).forEach((p, i) => {
        const a = Math.atan2(me.pos.x - from.x, me.pos.z - from.z) + (i - (n - 1) / 2) * 1.5;
        p.pos.set(from.x + Math.sin(a) * 6, 0, from.z + Math.cos(a) * 6); p.out = true; p.burn = p.age = 0; p.size = 0.05;
        sparks.burst("ember", { x: p.pos.x, y: 1, z: p.pos.z }, 20, { aim: [0, 6, 0], wide: 4 });
      });
      audio.play("giggle-1", { at: from, gain: 1.3, rate: 0.6, echo: 1 }); audio.play(GONE, { at: from, gain: 1.4, rate: 0.8 });
    },
    step(dt, mode, hurt) {
      left = Math.max(0, left - dt);
      if (gone) { gone += dt; thick = damp(thick, 0, 3.4, dt); if (thick < 0.02) gone = thick = 0; }
      else thick = damp(thick, left > 0 ? 1 : 0, left > 0 ? 1.7 : 0.9, dt);
      if (follow && left > 0) { at.x = damp(at.x, follow.x, 0.9, dt); at.z = damp(at.z, follow.z, 0.9, dt); }
      for (const d of drops) {
        const was = d.t; d.t += dt;
        if (d.t < 0) continue;
        if (was < 0 || !d.at) {
          const a = Math.random() * 6.283, r = d.near ? 2.5 + Math.random() * d.near : 0, [w, l] = d.desk;
          d.at = new THREE.Vector3(clamp(me.pos.x + me.vel.x * 0.35 + Math.sin(a) * r, -w / 2 + 2, w / 2 - 2), 0, clamp(me.pos.z + me.vel.z * 0.35 + Math.cos(a) * r, -l / 2 + 2, l / 2 - 1.5));
          d.mark = marks.put("circle", d.at, c.rain.size, { colour: "#ff7a18" });
        }
        d.mark.fill(d.t / c.rain.tell);
        if (d.t < c.rain.tell) continue;
        d.mark.off(); d.done = true;
        if (flat(me.pos, d.at) < c.rain.size + 0.3 && me.pos.y < 3) hurt(c.rain.damage, d.at);
        sparks.burst("ember", { x: d.at.x, y: 0.4, z: d.at.z }, 22, { aim: [0, 6, 0], wide: 7, life: 0.9 });
        sparks.burst("steam", { x: d.at.x, y: 0.4, z: d.at.z }, 3, { aim: [0, 3, 0], wide: 2, size: 1.2, life: 1.2 });
        audio.play("thud", { at: d.at, gain: 2, rate: 1.1 }); audio.play("crackle", { at: d.at, gain: 1.4 });
        kit.knock?.(d.at, 5, 0.4);
      }
      drops = drops.filter((d) => !d.done);
      let near = 99, loud = null;
      for (const p of papers) {
        if (!p.out) continue;
        p.age += dt;
        const F = c.faces, dx = me.pos.x - p.pos.x, dz = me.pos.z - p.pos.z, l = Math.hypot(dx, dz) || 1;
        const bright = mode === "bright" && l < F.fears && !h.covers(p.pos);
        if (bright) p.burn += dt; else p.burn = Math.max(0, p.burn - dt * 0.5);
        if (p.burn > F.burns || p.age > F.secs) { p.out = false; audio.play(GONE, { at: p.pos, rate: 1.7, gain: 1 }); sparks.burst("ember", { x: p.pos.x, y: 1, z: p.pos.z }, 26, { aim: [0, 7, 0], wide: 4 }); continue; }
        let x = dx / l, z = dz / l;
        for (const o of papers) if (o !== p && o.out) { const ox = p.pos.x - o.pos.x, oz = p.pos.z - o.pos.z, d2 = ox * ox + oz * oz; if (d2 < 9 && d2 > 0.01) { x += (ox / d2) * 1.4; z += (oz / d2) * 1.4; } }
        const v = (bright ? 0 : F.speed) * (rolls ? 0.8 : 0.35 + 0.65 * Math.abs(Math.sin(p.flap))); p.gone = (p.gone ?? 0) + v * dt;
        p.pos.x += x * v * dt; p.pos.z += z * v * dt; p.flap += dt * F.speed * 1.5; p.heading = Math.atan2(dx, dz);
        if (Math.random() < dt * 9) sparks.burst("ember", { x: p.pos.x, y: 1.5, z: p.pos.z }, 1, { aim: [0, 3, 0], wide: 1, size: 0.16 });
        if (l < near) { near = l; loud = p.pos; }
        if (l < 1.5 && me.pos.y < 1.8 && hurt(F.damage, p.pos)) { p.out = false; audio.play(HIT, { at: p.pos, gain: 1, rate: 1.3 }); }
      }
      if (loud && (rustle -= dt) < 0) { rustle = 0.7; audio.play(rolls ? "clack" : "paper-2", { at: loud, gain: 0.5, rate: rolls ? 0.7 : 1.3 }); }
      whisper.set(loud ? 0.5 : 0, 0.95, loud ?? at);
    },
    draw(dt, t) {
      const show = thick > 0.01;
      cloud.mesh.visible = show;
      if (show) { cloud.mesh.position.set(at.x, 0, at.z); cloud.u.t.value = t; cloud.u.k.value = thick; cloud.u.size.value = c.smoke.size; cloud.u.blow.value.copy(wind).multiplyScalar(gone ? gone * gone * 26 + gone * 8 : 0); cloud.mesh.geometry.instanceCount = Math.min(cloud.n, Math.round(quality.now.smoke * 0.85)); }
      const falling = h.drops;
      coals.forEach((m, i) => {
        const d = falling[i], k = d ? (c.rain.tell - d.t) / 0.55 : 9;
        m.visible = k < 1;
        if (m.visible) { m.position.set(d.at.x + k * 3, 0.5 + k * 19, d.at.z - k * 3); m.rotation.set(t * 9, t * 7, 0); if (Math.random() < dt * 60) sparks.burst("ember", m.position, 2, { aim: [0, 2, 0], wide: 1.2, size: 0.36, life: 0.5, area: 0.25 }); }
      });
      for (const p of papers) {
        p.size = damp(p.size, p.out ? 1 : 0, 10, dt);
        p.mesh.visible = p.size > 0.02;
        if (!p.mesh.visible) continue;
        if (rolls) { const { roll, look, r } = p.mesh.userData; look.emissiveIntensity = 0.1 + p.burn * 5; roll.rotation.x = (p.gone ?? 0) / r; p.mesh.position.set(p.pos.x, 0.02, p.pos.z); p.mesh.rotation.y = p.heading; p.mesh.scale.setScalar(p.size); continue; }
        p.mesh.material.emissiveIntensity = 0.12 + p.burn * 1.2 + 0.05 * Math.sin(t * 17 + p.flap);
        p.mesh.position.set(p.pos.x, 0.02 + Math.abs(Math.sin(p.flap)) * 0.5, p.pos.z);
        p.mesh.rotation.set(-0.3 + Math.sin(p.flap * 2) * 0.14, p.heading, Math.sin(p.flap) * 0.22, "YXZ");
        p.mesh.scale.setScalar(p.size * 1.35);
      }
    },
  };
  return h;
}
