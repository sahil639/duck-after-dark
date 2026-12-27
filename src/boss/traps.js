import * as THREE from "three";
import { RAPIER } from "../core/physics.js";
import { bake, box, cyl, donut, place as put, sheet } from "../world/kit.js";
import { build } from "../world/props.js";
import { look } from "./arena.js";

// Things on the desk that hurt a boss. Each kind looks after its own shape and movement. The ring, the waiting time and "did it hit" are the same for all.
// how: push = run into it, jump = land on it, use = press E, quack = quack while the boss stands in it
const { clamp, damp, lerp } = THREE.MathUtils, ease = (k) => 1 - (1 - clamp(k, 0, 1)) ** 3;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const inReach = (t, f) => (t.kind.inside ? t.kind.inside(t, f) : flat(t.at, f.pos) < t.c.reach);

const KINDS = {
  // A glass or mug that falls over and pours onto the desk
  pour: {
    how: "push",
    make(t, d) {
      const [r, h] = d.size, tip = new THREE.Group();
      if (d.clear) { // a full glass of water
        const [glass] = build.tumbler([r * 2, h]), water = put(cyl(r * 0.87, r * 0.76, h * 0.66, new THREE.MeshStandardMaterial({ color: d.liquid, roughness: 0.04, transparent: true, opacity: 0.42, depthWrite: false }), 40), 0, h * 0.45, 0);
        glass.position.set(0, 0, 0); glass.rotation.set(0, 0, 0); water.renderOrder = 2;
        tip.add(water, glass);
      } else tip.add(bake(new THREE.Group().add(...build.mug([r * 2, h], t.kit.extras))));
      const pool = sheet(2, 2, new THREE.MeshStandardMaterial({ color: d.liquid, roughness: 0.06, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      pool.geometry = new THREE.CircleGeometry(1, 48);
      t.root.add(tip, pool);
      Object.assign(t, { tip, pool, r, h, lean: 0, wet: 0, dir: new THREE.Vector3(0, 0, 1), axis: new THREE.Vector3(1, 0, 0) });
      t.body = t.kit.solid([RAPIER.ColliderDesc.cylinder(h / 2, r).setTranslation(0, h / 2, 0)], t.at.x, t.at.z);
    },
    aim(t, f) { // it falls the way you push it
      if (inReach(t, f)) t.dir.set(f.pos.x - t.at.x, 0, f.pos.z - t.at.z).normalize(); // close enough? Then it always goes the boss's way
      else t.dir.set(t.at.x - f.me.pos.x, 0, t.at.z - f.me.pos.z).normalize();
      t.axis.set(t.dir.z, 0, -t.dir.x);
      t.splash.copy(t.at).addScaledVector(t.dir, t.h + t.c.pour * 0.5);
    },
    go(t) { t.kit.audio.play("clack", { at: t.at, gain: 1.6, rate: 0.7 }); t.kit.audio.play("splash", { at: t.at, gain: 2.4, delay: 0.16 }); t.body.setEnabled(false); },
    burst(t) { t.kit.sparks.burst("drop", { x: t.at.x + t.dir.x * t.h, y: 0.7, z: t.at.z + t.dir.z * t.h }, 60, { aim: [t.dir.x * 11, 4, t.dir.z * 11], wide: 4, size: 0.24, life: 0.7 }); },
    back(t) { t.body.setEnabled(true); },
    draw(t, dt) {
      const down = t.wait > 0.6 ? 1 : 0;
      t.lean = damp(t.lean, down, down ? 11 : 6, dt); t.wet = damp(t.wet, down && t.lean > 0.6 ? 1 : 0, down ? 5 : 1.2, dt);
      t.tip.quaternion.setFromAxisAngle(t.axis, t.lean * Math.PI * 0.49);
      t.tip.position.copy(t.dir).multiplyScalar(t.lean * t.r).setY(t.lean * t.r * 0.85);
      t.pool.position.set(t.dir.x * (t.h + t.c.pour * 0.5 * t.wet), 0.05, t.dir.z * (t.h + t.c.pour * 0.5 * t.wet));
      t.pool.rotation.set(-Math.PI / 2, 0, Math.atan2(t.dir.x, t.dir.z));
      t.pool.scale.set(t.c.pour * 0.42 * t.wet + 0.01, t.c.pour * 0.62 * t.wet + 0.01, 1);
      t.pool.material.opacity = Math.min(0.8, t.wet * 1.2); t.pool.visible = t.wet > 0.01;
    },
  },
  // Jump on it and it bites
  snap: {
    how: "jump",
    make(t, d) {
      const [w, h, l] = d.size;
      const parts = build.stapler([w, h, l]), top = parts.find((o) => o.name === "jaw"); // the harmless twin of the one that hunts you
      t.root.add(...parts);
      Object.assign(t, { top, w, h, l, bite: 0 });
      t.body = t.kit.solid([RAPIER.ColliderDesc.cuboid(w / 2, h / 2, l / 2).setTranslation(0, h / 2, 0)], t.at.x, t.at.z, t.root.rotation.y);
    },
    over(t, p) { const v = t.root.worldToLocal(new THREE.Vector3().copy(p)); return Math.abs(v.x) < t.w / 2 + 0.7 && Math.abs(v.z) < t.l / 2 + 0.6 && v.y > t.h * 0.7; },
    go(t, f) {
      t.kit.audio.play("stapler", { at: t.at, gain: 2.6, rate: 0.8 }); t.bite = 1;
      t.kit.sparks.burst("ember", { x: t.at.x, y: t.h, z: t.at.z }, 14, { aim: [(f.pos.x - t.at.x) * 2, 9, (f.pos.z - t.at.z) * 2], wide: 2, size: 0.18, life: 0.5 });
      f.kit.walker.bounce(9);
    },
    draw(t, dt) { t.bite = damp(t.bite, 0, 5, dt); t.top.rotation.x = lerp(t.wait > 0.3 ? -0.03 : -0.2, 0.03, t.bite); },
  },
  // Press E: a wind that slows the boss down and blows smoke away
  wind: {
    how: "use",
    make(t, d) {
      const blades = new THREE.Group(), head = new THREE.Group();
      for (let i = 0; i < 4; i++) { const b = put(box(0.85, 2.1, 0.08, look("#4d5a63", "plastic", 0.4), 0.04), 0, 1.15, 0), g = new THREE.Group().add(b); b.rotation.y = 0.5; g.rotation.z = (i * Math.PI) / 2; blades.add(g); }
      const body = look(d.colour, "painted", 0.45), wire = look("#a9a59c", "metal", 0.35, { metalness: 0.8 }), cage = [donut(2.42, 0.11, body), put(cyl(0.62, 0.5, 1.2, body), 0, 0, -0.85), put(cyl(0.42, 0.42, 0.16, body), 0, 0, 0.34)];
      cage[1].rotation.x = cage[2].rotation.x = Math.PI / 2;
      for (const [r, z] of [[0.95, 0.36], [1.7, 0.28]]) cage.push(put(donut(r, 0.035, wire), 0, 0, z));
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, rod = put(cyl(0.03, 0.03, 2, wire, 6), Math.cos(a) * 1.4, Math.sin(a) * 1.4, 0.3); rod.rotation.z = a - Math.PI / 2; cage.push(rod); }
      head.add(blades, bake(new THREE.Group().add(...cage)));
      head.position.y = 3.6;
      t.root.add(put(cyl(1.75, 1.75, 0.5, body), 0, 0.25, 0), put(cyl(0.3, 0.3, 3, body), 0, 1.8, -0.5), head, put(cyl(0.35, 0.35, 0.2, new THREE.MeshBasicMaterial({ color: "#52ff80" })), 0, 0.6, 1.1));
      Object.assign(t, { blades, head, spin: 0 });
      t.body = t.kit.solid([RAPIER.ColliderDesc.cylinder(0.25, 1.8).setTranslation(0, 0.25, 0), RAPIER.ColliderDesc.cylinder(3, 0.7).setTranslation(0, 3, -0.4)], t.at.x, t.at.z, t.root.rotation.y);
      t.kit.fades(t.root, [5, 6.4, 5], 3.2);
      t.hum = t.kit.audio.loop("wind", { echo: 0.2 });
    },
    burst(t, f) { if (f.fire.blow(t.at)) f.say("clear", "the smoke is gone. blind it!", 2.6); },
    go(t) { t.kit.audio.play("switch", { at: t.at, gain: 1.6 }); t.blow = t.c.slow; },
    draw(t, dt, f) {
      t.blow = Math.max(0, (t.blow ?? 0) - dt);
      const on = t.blow > 0;
      t.spin = damp(t.spin, on ? 26 : 0, on ? 3 : 1.2, dt); t.blades.rotation.z += t.spin * dt;
      t.hum.set(t.spin * 0.035, 0.6 + t.spin * 0.02, t.at);
      const to = Math.atan2(f.pos.x - t.at.x, f.pos.z - t.at.z) - t.root.rotation.y;
      if (on) {
        t.head.rotation.y = damp(t.head.rotation.y, Math.atan2(Math.sin(to), Math.cos(to)), 4, dt);
        const a = t.head.rotation.y + t.root.rotation.y;
        if (Math.random() < dt * 40) t.kit.sparks.burst("steam", { x: t.at.x + Math.sin(a) * 2, y: 3.4, z: t.at.z + Math.cos(a) * 2 }, 2, { aim: [Math.sin(a) * 34, 0, Math.cos(a) * 34], wide: 2.4, size: 0.5, life: 0.8, area: 2 });
      }
    },
  },
  // Charging cables. Quack while the boss stands in them and they snap tight
  trip: {
    how: "quack",
    make(t, d) {
      t.loops = [];
      for (let i = 0; i < 7; i++) {
        const r = d.size[0] * (0.35 + 0.62 * ((i * 0.37) % 1)), o = donut(r, 0.17, look(i % 3 ? "#cfc8ba" : d.colour, "rubber", 0.6)), a = i * 2.4, k = (d.size[0] - r) * 0.8;
        o.scale.setScalar(1); o.rotation.x = -Math.PI / 2; o.position.set(Math.cos(a) * k, 0.18 + i * 0.05, Math.sin(a) * k);
        t.root.add(o); t.loops.push({ o, home: o.position.clone(), r });
      }
      t.tight = 0;
    },
    inside: (t, f) => flat(t.at, f.pos) < t.c.reach,
    go(t) { t.kit.audio.play("slash", { at: t.at, gain: 1.6, rate: 0.55 }); t.kit.audio.play("scrape", { at: t.at, gain: 2, rate: 1.7 }); t.pull = 1; },
    draw(t, dt, f) {
      t.pull = Math.max(0, (t.pull ?? 0) - dt * 0.6);
      t.tight = damp(t.tight, t.pull > 0 ? 1 : 0, t.pull > 0 ? 16 : 3, dt);
      t.loops.forEach(({ o, home, r }, i) => {
        const x = f.pos.x - t.at.x, z = f.pos.z - t.at.z, k = t.tight;
        o.position.set(lerp(home.x, x, k), home.y + k * (0.6 + i * 0.45), lerp(home.z, z, k));
        o.scale.setScalar(lerp(1, 4.9 / r, k));
        o.rotation.y = k * Math.sin(i * 2) * 0.16;
      });
    },
  },
};

export function createTraps(list, c, kit) {
  const ringGeo = new THREE.RingGeometry(0.93, 1, 72).rotateX(-Math.PI / 2), dim = new THREE.Color(), GREEN = "#52ff80", AMBER = "#ffb45a";
  const arrowGeo = new THREE.ConeGeometry(0.55, 1.1, 4).rotateX(Math.PI), arrowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#52ff80").multiplyScalar(1.6) });
  const all = list.map((d) => {
    const kind = KINDS[d.kind], t = { id: d.id, d, kind, kit, c: c[d.id], root: new THREE.Group(), at: new THREE.Vector3(d.at[0], 0, d.at[1]), splash: new THREE.Vector3(d.at[0], 0, d.at[1]), wait: 0, fuse: -1, glow: 0 };
    t.root.position.copy(t.at); t.root.rotation.y = THREE.MathUtils.degToRad(d.turn ?? 0);
    kit.root.add(t.root);
    t.root.updateMatrixWorld(true);
    kind.make(t, d);
    t.root.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial && !o.material.transparent) o.castShadow = o.receiveShadow = true; });
    t.ring = new THREE.Mesh(ringGeo, new THREE.ShaderMaterial({
      uniforms: { tint: { value: new THREE.Color() }, k: { value: 1 } }, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: "varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "uniform vec3 tint; uniform float k; varying vec2 p; void main() { float a = atan(p.x, p.y) / 6.2832 + .5; gl_FragColor = vec4(tint * mix(.12, 1., step(a, k)), 0.); }", // fills up while it gets ready again
    }));
    t.ring.position.set(t.at.x, 0.07, t.at.z); t.ring.scale.setScalar(d.ring); t.ring.renderOrder = 3;
    kit.root.add(t.ring);
    t.arrow = new THREE.Mesh(arrowGeo, arrowMat); t.arrow.visible = false; kit.root.add(t.arrow); // "use this, now"
    if (d.keepOff) kit.blocks.push({ x: t.at.x, z: t.at.z, r: d.keepOff });
    return t;
  });
  const fire = (t, f) => {
    t.kind.aim?.(t, f);
    t.wait = t.long = t.c.wait; t.fuse = t.c.fuse ?? 0.2;
    t.kind.go(t, f);
    t.used = (t.used ?? 0) + 1;
  };
  const beside = (t, f, far) => flat(t.at, f.me.pos) < far && f.me.pos.y < 3;
  const WORDS = { push: ["", "run into the"], jump: ["Space", "jump on the"], use: ["E", "switch on the"], quack: ["Q", "quack to pull the"] };
  const api = {
    all, inReach, fire,
    now: (t, f) => t.wait <= 0 && f.live && ((inReach(t, f) && f.stunned) || (t.kind.how === "use" && f.fire.smoky)), // the time to use this one. The fan is the answer to smoke
    reset() { for (const t of all) { t.wait = 0; t.fuse = -1; t.blow = t.pull = 0; t.kind.back?.(t); t.hum?.set(0); } },
    use(f) { const t = all.find((o) => o.kind.how === "use" && o.wait <= 0 && beside(o, f, o.d.use)); if (t) fire(t, f); },
    quack(f) { for (const t of all) if (t.kind.how === "quack" && t.wait <= 0 && inReach(t, f)) fire(t, f); },
    // What to do now, with its key: the nearest trap that would hurt it, or a switch you stand next to
    hint(f) {
      const ready = all.filter((o) => o.wait <= 0), t = (f.stunned && ready.filter((o) => inReach(o, f)).sort((p, q) => flat(p.at, f.me.pos) - flat(q.at, f.me.pos))[0]) || ready.find((o) => o.kind.how === "use" && beside(o, f, o.d.use));
      return t ? { key: WORDS[t.kind.how][0], words: `${WORDS[t.kind.how][1]} ${t.d.name}` } : null;
    },
    step(dt, f) {
      const me = f.me, live = f.live;
      for (const t of all) {
        if (t.fuse >= 0 && (t.fuse -= dt) < 0) {
          t.kind.burst?.(t, f);
          const got = t.kind.inside ? inReach(t, f) : t.kind.aim ? flat(t.splash, f.pos) < t.c.splash : inReach(t, f);
          if (!(got && f.trapped(t)) ) t.wait = Math.min(t.wait, t.c.miss ?? 5); // it did nothing, so it is ready again sooner
        }
        if (t.wait > 0) { if ((t.wait -= dt) <= 0) { t.wait = 0; if (live) { t.kind.back?.(t); kit.audio.play("click", { at: t.at, gain: 0.5, rate: 0.8 }); } else t.wait = 0.01; } continue; }
        if (!live) continue;
        if (t.kind.how === "push" && flat(t.at, me.pos) < t.r + 1.12 && me.pos.y < t.h) {
          const dx = t.at.x - me.pos.x, dz = t.at.z - me.pos.z, l = Math.hypot(dx, dz) || 1;
          if ((kit.want.x * dx + kit.want.z * dz) / l > 0.6) t.lean0 = (t.lean0 ?? 0) + dt; else t.lean0 = 0;
          if (t.lean0 > 0.08) { t.lean0 = 0; fire(t, f); }
        } else if (t.kind.how === "jump" && me.grounded && t.kind.over(t, me.pos)) fire(t, f);
      }
    },
    draw(dt, t0, f) {
      for (const t of all) {
        t.kind.draw(t, dt, f);
        const ready = t.wait <= 0, near = ready && f.live && inReach(t, f), now = api.now(t, f);
        t.glow = damp(t.glow, now ? 3 + Math.sin(t0 * 14) * 1.2 : near ? 0.8 : ready ? 0.22 : 0.3, 12, dt);
        t.ring.material.uniforms.k.value = ready ? 1 : 1 - t.wait / (t.long || 1);
        t.ring.material.uniforms.tint.value.copy(dim.set(now ? GREEN : ready ? AMBER : "#7a7f88").multiplyScalar(f.state === "scene" ? 0 : t.glow));
        t.arrow.visible = now; t.arrow.position.set(t.at.x, (t.h ?? 1) + 2.6 + Math.sin(t0 * 7) * 0.35, t.at.z); t.arrow.rotation.y = t0 * 2;
        t.ring.scale.setScalar(t.d.ring * (now ? 1 + Math.sin(t0 * 14) * 0.03 : 1));
      }
    },
  };
  return api;
}
