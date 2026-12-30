import * as THREE from "three";
import { STILL } from "../monsters/examiner.js";
import { examinerBody, looseEye, TALL, ASLEEP } from "./examiner-body.js";

// Boss 2: The Examiner, the microscope of the lab bench. Halfway it tears itself open and becomes The Dissector.
// Its body is in examiner-body.js, how it moves in monsters/examiner.js, all its numbers in config.bosses.examiner. fight.js explains the parts of this file
const { clamp, damp, lerp, smoothstep } = THREE.MathUtils, BENCH = ASLEEP / TALL; // BENCH = how big it is when it is only a microscope

// What is left: a small broken microscope on its side, in a puddle of oil
function createRemains() {
  const root = new THREE.Group(), b = examinerBody({ changes: false }), oil = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: "#160a02", roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const p = oil.geometry.attributes.position; for (let i = 1; i < p.count; i++) { const a = i / 40 * Math.PI * 2, k = 1 + 0.16 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  b.look(9, 0, null, { shut: 1, glow: 0 }); b.root.scale.setScalar(BENCH); b.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); oil.position.set(2.95 * BENCH, 0.03, 0.84 * BENCH);
  root.add(b.root, oil); root.visible = false;
  return { root, set(grown, fall, glow) { root.visible = grown > 0; b.root.rotation.set(0, 0, -1.42 * Math.min(1, fall)); b.root.position.set(-2.53 * BENCH, 2.63 * BENCH * Math.min(1, fall), 0); oil.scale.set(0.01 + 9.26 * BENCH * fall, 1, 0.01 + 6.74 * BENCH * fall); b.lamp.color.setRGB(1, 0.6, 0.25).multiplyScalar(0.02 + glow * 0.8); } };
}

// The light it burns you with: a soft beam from its lamp, flat along the bench
function createBeam() {
  const u = { k: { value: 0 }, t: { value: 0 } }, g = new THREE.CylinderGeometry(1, 1, 1, 26, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0.5) { p.setX(i, p.getX(i) * 0.42); p.setY(i, p.getY(i) * 0.42); }
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: "varying vec3 n, e; varying float d; void main() { vec4 v = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; e = v.xyz; d = position.z; gl_Position = projectionMatrix * v; }",
    fragmentShader: "uniform float k, t; varying vec3 n, e; varying float d; void main() { float s = pow(abs(dot(normalize(n), normalize(e))), 1.6), f = .85 + .15 * sin(d * 40. - t * 60.); gl_FragColor = vec4(mix(vec3(3., 1.9, .8), vec3(2., .7, .12), d) * s * k * f * (1. - d * .55), 0.); }" }));
  m.frustumCulled = false; m.renderOrder = 6; m.visible = false; return { m, u };
}

function make(f, { audio, scares }) {
  const { beast } = f.kit, loan = { pace: 1 }, at = new THREE.Vector3(), remains = createRemains(), beam = createBeam(), hum = audio.loop("fire", { echo: 0.2 });
  let held = false, walking = false, beat = 0, side = 1, shake = 0, drip = 0, lit = 0;
  f.leftovers = remains; f.kit.scene.add(remains.root, beam.m);
  const actor = {
    body: beast, size: 1, asleep: false, high: 0, beam: 0, reach: 26, stay: null, // asleep = eyes shut, high = metres off the ground, beam = its burning light, 0 to 1
    top: (to) => to.set(f.pos.x, (15.6 + beast.pose.rise) * actor.size, f.pos.z),
    lampAt: (to = new THREE.Vector3()) => to.set(0, 3, 3.4).applyMatrix4(beast.root.matrixWorld),
    mouth: (to = new THREE.Vector3()) => to.copy(beast.head),
    set: (o, e = 6) => beast.set(o, e),
    whole() { actor.size = 1; actor.asleep = false; actor.beam = 0; beast.root.scale.setScalar(1); beast.root.visible = true; for (const e of beast.eyes) e.hold = 0; beast.turning(0.25); },
    show() { held = true; scares.lent = loan; beast.show(f.pos, f.me.pos, { glow: 0, now: true, held: true, form: f.phase ? 1 : 0 }); actor.whole(); beast.look(f.me.at); walking = false; },
    leave() { actor.whole(); beam.m.visible = false; hum.set(0); beast.breathe(0); held = false; },
    hide() { if (!held) return; actor.whole(); beam.m.visible = false; hum.set(0); beast.hide(); beast.breathe(0); held = false; beast.form = 0; if (scares.lent === loan) scares.lent = null; },
    jerk(k = 1) { shake = Math.max(shake, k); },
    flinch() { audio.play("clack", { at: beast.head, gain: 2, rate: 0.5 }); shake = 0.5; },
    fire(k, v = 3) { beast.dim(k * lerp(f.c.glow.empty, f.c.glow.full, f.health / f.full), v); },
    // Every eye squeezes shut. It staggers
    stun() { actor.beam = 0; beast.turning(5); beast.set({ pitch: -0.13, lean: -0.1, slide: 0.5, shut: 1, open: 1 }, 13); beast.dim(f.c.glow.stunned, 9); audio.play("shriek-short", { at: beast.head, gain: 2.4, rate: 0.8 }); audio.play("wet", { at: beast.head, gain: 2, rate: 1.4 }); shake = 0.8; f.shake(0.35); },
    hurt(k, trap) {
      const p = f.pos, wet = trap.kind.how === "push"; beast.turning(9);
      beast.set({ pitch: -0.3, roll: Math.random() < 0.5 ? 0.24 : -0.24, slide: 0.9, open: 1.2, shut: 1, back: 1 }, 14); shake = 1.4;
      audio.play("shriek-short", { at: beast.head, gain: 3, rate: 0.66 }); audio.play("clack", { at: p, gain: 4, rate: 0.4 }); audio.play("stomp", { at: p, gain: 4, echo: 0.3 }); if (wet) audio.play("hiss", { at: p, gain: 3.4 });
      for (const y of [3, 7, 11]) f.sparks.burst("ember", { x: p.x, y, z: p.z }, 26, { aim: [0, 7, 0], wide: 13, size: 0.28, life: 1.3, area: 2.4 });
      f.sparks.burst("steam", { x: p.x, y: 3, z: p.z }, wet ? 70 : 24, { aim: [0, 8, 0], wide: 6, size: 2, life: 2.2, over: 0.7, area: 3 }); actor.fire(1);
    },
    down() { actor.beam = 0; beast.turning(0); beast.set({ roll: 1.36, slide: -0.6, open: 0.2, shut: 1 }, 1.9); beast.dim(0, 1.3); audio.play("creak", { at: f.pos, gain: 5, rate: 0.3 }); audio.play("shriek-short", { at: beast.head, gain: 2.6, rate: 0.45 }); audio.play("stomp", { at: f.pos, gain: 8, delay: 1.15 }); audio.play("clack", { at: f.pos, gain: 4, rate: 0.5, delay: 1.2 }); },
    step(dt) {
      if (!held) return;
      beast.root.position.set(f.pos.x, 0, f.pos.z); beast.root.rotation.set(0, f.heading, 0);
      const roams = f.state === "roam"; walking = roams && f.walking;
      if (roams) { // it walks by rocking from one iron foot to the other
        beat += walking ? dt * f.pace * f.c.stepSpeed : 0; const s = Math.sin(beat); beast.set({ roll: walking ? s * 0.085 : 0, pitch: walking ? 0.035 * Math.cos(beat * 2) : 0, open: 0.6 + 0.15 * Math.sin(beat), slide: walking ? 0 : 0.1 * Math.sin(performance.now() * 0.002) }, 9); beast.turning(0.6); actor.fire(1);
        if (walking && Math.sign(Math.cos(beat)) !== side) { side = -side; audio.play("stomp", { at: f.pos, gain: 2.4, echo: 0.3, rate: 1.05 }); audio.play("clack", { at: f.pos, gain: 0.8, rate: 0.5 }); f.shake(0.08); }
      }
      if ((drip -= dt) < 0 && !actor.asleep && actor.size === 1) { drip = f.phase ? 0.12 : 0.5; const a = Math.random() * 6.3; f.sparks.burst("drop", { x: f.pos.x + Math.sin(f.heading) * 3 + Math.sin(a) * 2, y: 5 + Math.random() * 3, z: f.pos.z + Math.cos(f.heading) * 3 + Math.cos(a) * 2 }, 1, { aim: [0, -1, 0], wide: 0.4, size: 0.13, life: 0.8 }); }
    },
    draw(dt, t) {
      if (!held) return;
      loan.pace = f.stunned ? 0.7 : f.pace; shake *= Math.exp(-3 * dt);
      const shut = f.stunned || f.shut || actor.asleep || f.state === "down" || f.state === "hurt" ? 1 : 0; beast.want.shut = shut; if (shut) beast.pose.shut = damp(beast.pose.shut, 1, 24, dt);
      beast.root.position.set(f.pos.x, 0, f.pos.z); beast.root.rotation.set(0, f.heading, 0);
      if (shake > 0.01) { beast.root.rotation.z = Math.sin(t * 47) * 0.03 * shake; beast.root.position.x += Math.sin(t * 61) * 0.12 * shake; }
      beast.root.scale.setScalar(Math.max(0.01, actor.size)); beast.root.visible = actor.size > 0; beast.breathe(f.state === "down" || actor.asleep ? 0.8 : 0.5);
      lit = damp(lit, actor.beam, 16, dt); beam.m.visible = lit > 0.01; hum.set(lit * 1.8, 0.7, f.pos);
      if (beam.m.visible) { beam.u.k.value = lit; beam.u.t.value = t; actor.lampAt(beam.m.position); beam.m.rotation.set(0, f.heading, 0, "YXZ"); const low = beam.m.position.y; beam.m.position.y = low * 0.42; beam.m.scale.set(1.75, low * 0.4, actor.reach); /* low and flat: it lies on the bench, inside its strip */ beast.root.updateMatrixWorld(true); }
    },
  };
  return actor;
}

// Is the duck in its light? wide = half of how wide it is
const inBeam = (f, wide, reach) => { const dx = f.me.pos.x - f.pos.x, dz = f.me.pos.z - f.pos.z, s = Math.sin(f.heading), c = Math.cos(f.heading), on = dx * s + dz * c; return on > 2 && on < reach && Math.abs(dx * c - dz * s) < wide + 0.25; };
const scorch = (f, dt, reach) => { if (Math.random() < dt * 60) { const p = f.ahead(4 + Math.random() * (reach - 4)); f.sparks.burst("ember", { x: p.x, y: 0.3, z: p.z }, 2, { aim: [0, 4, 0], wide: 2, size: 0.22, life: 0.6, area: 0.8 }); f.sparks.burst("steam", { x: p.x, y: 0.3, z: p.z }, 1, { aim: [0, 2, 0], wide: 1, size: 0.8, life: 0.9 }); } };
const attacks = {
  // It leaps, all of its iron, and comes down on the circle
  drop: {
    start(f, a) { a.at = f.pos.clone(); a.mark = f.marks.put("circle", f.me.pos, a.c.size); f.audio.play("growl", { at: f.pos, gain: 3, rate: 0.7 }); f.audio.play("creak", { at: f.pos, gain: 3, rate: 0.5 }); f.actor.set({ pitch: -0.2, slide: -0.9, lean: 0.06 }, 5); f.say("drop", "it jumps! get out of the circle.", 2.6); },
    tell(f, a, k, dt) {
      if (k < a.c.locks) { f.turnTo(f.me.pos, f.c.turnSpeed * 2 * dt); const dx = f.me.pos.x - f.pos.x, dz = f.me.pos.z - f.pos.z, l = Math.hypot(dx, dz) || 1, d = clamp(l, 3, a.c.reach); a.at.set(f.pos.x + (dx / l) * d, 0, f.pos.z + (dz / l) * d); f.arena.keepIn(a.at); a.mark.at(a.at); }
      a.mark.fill(k * 0.75);
    },
    go(f, a) { a.from = f.pos.clone(); f.audio.play("whoosh", { at: f.pos, gain: 3, rate: 0.5 }); },
    strike(f, a, k) { f.pos.lerpVectors(a.from, a.at, k); f.actor.set({ rise: Math.sin(k * Math.PI) * 6.5, pitch: lerp(-0.2, 0.12, k), slide: 0.6 }, 40); a.mark.fill(0.75 + 0.25 * k); },
    land(f, a) {
      f.actor.set({ slide: -1, pitch: 0.05 }, 30); if (Math.hypot(f.me.pos.x - a.at.x, f.me.pos.z - a.at.z) < a.c.size + 0.4 && f.me.pos.y < 5) f.bite(a.at);
      f.audio.play("stomp", { at: a.at, gain: 8, echo: 0.4 }); f.audio.play("clack", { at: a.at, gain: 3, rate: 0.4 }); f.audio.play("rattle", { at: f.me.pos, gain: 1.2 });
      f.arena.knock(a.at, 16, 0.9); f.shake(0.8); for (let i = 0; i < 12; i++) { const s = (i / 12) * 6.283; f.sparks.burst("steam", { x: a.at.x + Math.sin(s) * 3, y: 0.3, z: a.at.z + Math.cos(s) * 3 }, 2, { aim: [Math.sin(s) * 10, 1, Math.cos(s) * 10], wide: 2, size: 1, life: 0.8 }); }
    },
  },
  // It puts you in focus, and turns its lamp up
  beam: {
    start(f, a) { a.mark = f.marks.put("strip", f.pos, [a.c.size, a.c.reach / 2], { colour: "#ffb030" }); f.audio.play("inhale", { at: f.pos, gain: 3.4, rate: 0.8 }); f.actor.set({ pitch: 0.07, slide: -0.5, wide: 1 }, 5); f.actor.body.turning(6); f.say("beam", "it puts you in focus. step out of the light!", 2.8); },
    tell(f, a, k, dt) { if (k < a.c.locks) f.turnTo(f.me.pos, f.c.turnSpeed * 2 * dt); a.mark.at(f.ahead(a.c.reach / 2 + 2), f.heading).fill(k); f.actor.body.dim(lerp(0.8, 1.6, k), 9); if (Math.random() < k * dt * 20) f.audio.play("click", { at: f.pos, gain: 1.4, rate: 0.5 + k }); },
    go(f, a) { f.actor.reach = a.c.reach; f.actor.beam = 1; f.actor.body.turning(0); f.actor.body.dim(2.4, 20); f.audio.play("flare", { at: f.pos, gain: 4, rate: 1.4 }); f.shake(0.35); },
    strike(f, a, k, dt) { scorch(f, dt, a.c.reach); if (k > 0.04 && inBeam(f, a.c.size, a.c.reach + 2)) f.bite(); },
    land(f) { f.actor.beam = 0; f.actor.fire(1); f.actor.set({ slide: 0.3 }, 5); f.actor.body.turning(0.6); },
  },
  // It rocks harder and harder. Everything near it jumps, except you
  stomp: {
    start(f, a) { a.noHop = true; a.mark = f.marks.put("ring", f.pos, a.c.size, { colour: "#ff8a1c" }); f.audio.play("rumble", { at: f.pos, gain: 4 }); f.say("stomp", "get out of the ring. hopping won't help.", 3); },
    tell(f, a, k) { a.mark.at(f.pos).fill(k); a.w = Math.sin(k * k * 26); f.actor.set({ roll: a.w * lerp(0.05, 0.24, k), slide: 0.4 * k }, 24); if (Math.sign(a.w) !== a.was) { a.was = Math.sign(a.w); f.audio.play("stomp", { at: f.pos, gain: 2 + 3 * k, rate: 1.2 }); f.arena.knock(f.pos, 20, 0.2); } f.shake(0.03 + 0.07 * k); },
    go(f) { f.actor.set({ slide: -1, rise: 0.4 }, 26); },
    land(f, a) { if (f.far < a.c.size + 0.3) f.bite(); f.audio.play("stomp", { at: f.pos, gain: 9, echo: 0.6, rate: 0.8 }); f.audio.play("rattle", { at: f.me.pos, gain: 1.4 }); f.arena.knock(f.pos, 34, 1); f.shake(1); f.actor.set({}, 20); for (let i = 0; i < 12; i++) { const s = (i / 12) * 6.283; f.sparks.burst("steam", { x: f.pos.x + Math.sin(s) * 5, y: 0.4, z: f.pos.z + Math.cos(s) * 5 }, 4, { aim: [Math.sin(s) * 13, 1.5, Math.cos(s) * 13], wide: 2, size: 1.2, life: 1 }); } },
  },
  /* ---------- Only when it is open ---------- */
  // The mouth under its table, in a straight line
  bite: {
    start(f, a) { a.mark = f.marks.put("strip", f.pos, [a.c.size, a.c.reach / 2]); f.audio.play("growl", { at: f.pos, gain: 4, rate: 1.1 }); f.actor.set({ pitch: -0.24, back: 1.6, open: 1.25, wide: 1 }, 5); },
    tell(f, a, k, dt) { if (k < a.c.locks) f.turnTo(f.me.pos, f.c.turnSpeed * 1.8 * dt); a.mark.at(f.ahead(a.c.reach / 2 + 2), f.heading).fill(k); },
    go(f) { f.actor.set({ pitch: 0.2, back: -1.2, open: 1.3 }, 18); f.audio.play("shriek-short", { at: f.actor.mouth(), gain: 2.8, rate: 0.6 }); },
    strike(f, a, k, dt) { const v = (a.c.goes / a.c.strike) * dt, s = Math.sin(f.heading), c = Math.cos(f.heading); f.move(s * v, c * v); const dx = f.me.pos.x - f.pos.x, dz = f.me.pos.z - f.pos.z, on = dx * s + dz * c; if (Math.abs(dx * c - dz * s) < a.c.size + 0.3 && on > -1 && on < 7.6 && f.me.pos.y < 5) f.bite(); },
    land(f) { f.actor.set({ pitch: 0.12, open: -0.1 }, 30); f.audio.play("chop", { at: f.actor.mouth(), gain: 2, rate: 0.55 }); f.audio.play("clack", { at: f.pos, gain: 3, rate: 0.6 }); f.arena.knock(f.ahead(6), 7, 0.5); f.shake(0.45); },
  },
  // The light goes round like a knife. Hop over it
  sweep: {
    start(f, a) { a.side = Math.random() < 0.5 ? 1 : -1; a.mark = f.marks.put("strip", f.pos, [a.c.size, a.c.reach / 2], { colour: "#ffb030" }); f.audio.play("inhale", { at: f.pos, gain: 3.4, rate: 0.6 }); f.actor.set({ pitch: 0.1, slide: -0.6, wide: 1 }, 5); f.actor.body.turning(8); f.say("sweep", "the light sweeps over the bench. hop over it!", 3); },
    tell(f, a, k, dt) { const w = Math.atan2(f.me.pos.x - f.pos.x, f.me.pos.z - f.pos.z) - a.side * a.c.turns / 2; if (k < a.c.locks) f.turnTo({ x: f.pos.x + Math.sin(w), z: f.pos.z + Math.cos(w) }, 4 * dt); a.mark.at(f.ahead(a.c.reach / 2 + 2), f.heading).fill(k); f.actor.body.dim(lerp(0.8, 1.6, k), 9); },
    go(f, a) { f.actor.reach = a.c.reach; f.actor.beam = 1; f.actor.body.dim(2.4, 20); f.audio.play("flare", { at: f.pos, gain: 4, rate: 1.2 }); },
    strike(f, a, k, dt) { f.heading += (a.side * a.c.turns / a.c.strike) * dt; a.mark.at(f.ahead(a.c.reach / 2 + 2), f.heading).fill(1); scorch(f, dt, a.c.reach); if (inBeam(f, a.c.size * 0.7, a.c.reach + 2) && f.me.pos.y < a.c.over) f.bite(); },
    land(f) { f.actor.beam = 0; f.actor.fire(1); f.actor.set({}, 5); f.actor.body.turning(0.6); },
  },
  // It shakes the hot oil out of all its barrels
  rain: {
    can: (f) => !f.fire.raining,
    start(f) { f.audio.play("growl", { at: f.actor.mouth(), gain: 3, rate: 0.6 }); f.actor.set({ pitch: -0.2, slide: 1, open: 1.2 }, 4.5); f.say("rain", "hot oil! keep moving, stay off the glowing spots.", 3); },
    tell(f, a, k) { f.actor.body.turning(4 + 14 * k); f.actor.jerk(0.4 * k); if (Math.random() < k) f.sparks.burst("ember", { x: f.pos.x, y: 9, z: f.pos.z }, 2, { aim: [0, 9, 0], wide: 12, size: 0.28 }); },
    go(f) { f.audio.play("splash", { at: f.pos, gain: 3.4 }); f.sparks.burst("ember", { x: f.pos.x, y: 9, z: f.pos.z }, 110, { aim: [0, 20, 0], wide: 18, size: 0.4, life: 1.4, over: 0.8 }); f.shake(0.4); f.fire.rain(f.arena.edges); },
    land(f) { f.actor.body.turning(0.6); },
  },
  // Some of its eyes come loose
  summon: {
    can: (f) => !f.fire.faces,
    start(f) { f.audio.play("whisper", { at: f.pos, gain: 1.6, rate: 0.6 }); f.audio.play("wet", { at: f.pos, gain: 2.4, rate: 0.6 }); f.actor.set({ pitch: 0.12, slide: -0.8, open: 1.2 }, 4); f.actor.body.turning(10); },
    go(f, a) { const [lo, hi] = a.c.count; f.actor.set({ pitch: -0.1, slide: 0.8, open: 1.2 }, 14); f.audio.play("tear", { at: f.pos, gain: 2.4, rate: 0.8 }); f.fire.summon(lo + Math.floor(Math.random() * (hi - lo + 1)), f.pos); f.say("eyes", "loose eyes! bright light burns them up.", 3); },
    land(f) { f.actor.body.turning(0.6); },
  },
};

export default {
  id: "examiner", name: "THE EXAMINER", make, attacks, rewards: ["syringe"], seeker: looseEye,
  moves: { drop: "it jumps! leave the circle", beam: "burning light! step aside", stomp: "leave the ring", bite: "jaws! run sideways", sweep: "hop over the light", rain: "hot oil! keep moving", summon: "loose eyes" },
  lost: [["blind it with 3, then use a trap.", "its light goes in a straight line. step aside.", "it can't jump and look at the same time."], ["when the light sweeps, hop over it.", "the jaws only go straight ahead.", "bright light burns the loose eyes.", "keep moving when oil falls."]],
  phases: [{ enter: (f) => { f.kit.beast.form = 0; } }, { name: "THE DISSECTOR" }],
  scenes: {
    // Black. A lamp goes on, low over the bench. Then its eyes open, one after another, and all of them find you
    intro: {
      secs: 10, retry: 1.7,
      silent: (t) => t < 6.8,
      start(f) {
        const A = f.actor, B = f.kit.beast; A.asleep = false; f.dark = 1; f.held = true; f.health = 0; B.dim(0, 99); B.turning(0); for (const e of B.eyes) { e.hold = 1; e.shut = 1; }
        A.set({ slide: -1.1, lean: 0.12, pitch: 0.05, open: 0 }, 99); Object.assign(B.pose, B.want); f.hud.boss.hide();
        Object.assign(f.shot, { at: new THREE.Vector3(f.pos.x, 5, f.pos.z), to: 1, ease: 1.6, height: 9, distance: 31, fov: 34, look: 0.82, lift: -2.6 });
      },
      step(f, t) {
        const A = f.actor, B = f.kit.beast, P = f.pos, say = (n, o) => f.audio.play(n, { at: P, ...o }), on = B.eyes.filter((e) => e.on); let c;
        f.shot.at.y = lerp(4.4, 8, smoothstep(t, 1.6, 5));
        if ((c = f.cue(0.9))) { B.dim(0.16, 14); if (c > 0) { say("switch", { gain: 3, rate: 0.6 }); say("static", { gain: 1, rate: 0.6 }); } }
        if ((c = f.cue(1.25))) B.dim(0.02, 30); if ((c = f.cue(1.5))) { B.dim(0.3, 8); if (c > 0) say("switch", { gain: 2, rate: 0.5 }); }
        [2.3, 2.75, 3.3, 3.5, 3.65].forEach((s, i) => { if ((c = f.cue(s)) && on[i]) { on[i].hold = 0; if (c > 0) { say("wet", { gain: 2.4, rate: 1.5 - i * 0.1 }); say("click", { gain: 2, rate: 0.5 }); f.audio.play("thump", { gain: 0.5 + i * 0.1 }); } } });
        if ((c = f.cue(4.3))) { B.turning(3); A.set({ slide: 0.2, lean: 0, pitch: -0.05, open: 0.4 }, 1.6); B.dim(0.6, 1); if (c > 0) { say("creak", { gain: 5, rate: 0.28 }); say("stomp", { gain: 6, echo: 0.6, delay: 0.5 }); f.shake(0.5); f.arena.knock(P, 26, 0.35); } }
        if ((c = f.cue(5.4))) { B.turning(0); A.set({ slide: -0.4, pitch: 0.17, lean: 0.1, wide: 1 }, 1.5); if (c > 0) say("inhale", { gain: 4.6, rate: 0.6 }); }
        if ((c = f.cue(6.8))) {
          for (const e of B.eyes) e.hold = 0; A.set({ pitch: 0.28, lean: 0.1, slide: 0.5, open: 1, wide: 1 }, 14); B.dim(1.5, 9); B.turning(12); A.jerk(1.4); f.hud.boss.show(f.name); f.health = f.full;
          f.arena.knock(P, 40, c > 0 ? 1.1 : 0.5); f.throwBack(c > 0 ? 8 : 0); f.sparks.burst("ember", A.lampAt(), 60, { aim: [Math.sin(f.heading) * 14, 5, Math.cos(f.heading) * 14], wide: 9, size: 0.3, life: 1.2, over: 0.5 });
          if (c > 0) { f.audio.hit({ gain: 0.8, roar: 1.1, at: A.mouth() }); f.audio.play("rattle", { at: f.me.pos, gain: 1.6 }); f.hud.card(f.name, "It Has Been Watching You."); f.shake(1.5); } else { say("shriek-short", { gain: 3, rate: 0.6 }); f.shake(0.5); }
        }
        if (t > 6.8 && t < 8.2) f.shake(0.7 * (1 - (t - 6.8) / 1.4) * (f.shot.k > 0.5 ? 1 : 0.4));
        f.dark = 1 - smoothstep(t, 6.8, 7.3); f.held = t < 8.6; if (t > 8.8) f.shot.to = 0; if (f.cue(8.4)) { A.set({}, 3); B.turning(0.6); B.dim(1, 3); }
      },
      end(f) { const B = f.kit.beast; for (const e of B.eyes) e.hold = 0; f.actor.set({}, 5); B.dim(1, 5); B.turning(0.6); f.health = f.full; f.hud.boss.show(f.name); f.say("start", "it has too many eyes. your bright light hurts them all.", 3.8); },
    },
    // It lies on its side, broken. Then something inside pushes: skin swells out of the brass, new eyes break through, and its table grows teeth
    change: {
      secs: 9.4, retry: 2.4,
      silent: (t) => t < 6.9,
      start(f) { const A = f.actor, B = f.kit.beast; f.health = 0; f.held = true; f.dark = 1; A.cracks = 0; A.asleep = true; B.form = 0; A.set({ roll: 1.36, slide: -0.6, open: 0.1 }, 99); Object.assign(B.pose, B.want); B.dim(0, 9); B.turning(0); f.hud.boss.rename(""); Object.assign(f.shot, { at: new THREE.Vector3(f.pos.x, 3, f.pos.z), to: 1, ease: 1.1, height: 14, distance: 30, fov: 36, look: 1, lift: 0.5 }); },
      step(f, t, dt) {
        const A = f.actor, B = f.kit.beast, P = f.pos, TEARS = [3.4, 4.6, 5.4, 6, 6.4, 6.7], BURST = 6.95; const up = smoothstep(t, BURST, BURST + 0.7); f.shot.at.set(lerp((P.x + B.head.x) / 2, P.x, up), lerp(3, 7.4, up), lerp((P.z + B.head.z) / 2, P.z, up)); // it lies on its side, so look at the middle of it
        while (A.cracks < TEARS.length && t >= TEARS[A.cracks]) { const n = ++A.cracks, late = t - TEARS[n - 1] > 0.3; B.form = n * 0.075; B.dim(0.1 + n * 0.09, 8); if (late) continue; A.jerk(0.5 + n * 0.16); f.shake(0.12 + n * 0.05); f.audio.play(n % 2 ? "tear" : "crack", { at: P, gain: 2.4 + n * 0.4, rate: 0.9 - n * 0.05 }); f.audio.play("wet", { at: P, gain: 2, rate: 0.6 }); f.sparks.burst("ember", { x: P.x, y: 3, z: P.z }, 10 + n * 5, { aim: [0, 7, 0], wide: 9, area: 3 }); }
        if (t < BURST) return;
        if (A.cracks < 99) {
          A.cracks = 99; A.grow = 0.5; A.asleep = false; f.dark = 0; f.health = f.full; A.set({ pitch: -0.24, slide: 1, open: 1.35, wide: 1, rise: 0.6 }, 7); A.jerk(1.6); B.dim(1.6, 9); B.turning(14);
          f.audio.hit({ gain: 0.55, roar: 1, at: A.mouth() }); f.audio.play("tear", { at: P, gain: 5, rate: 0.6 }); f.audio.play("stomp", { at: P, gain: 6 }); f.audio.play("clack", { at: P, gain: 5, rate: 0.35 });
          for (const y of [2, 5, 8, 11]) { f.sparks.burst("shell", { x: P.x, y, z: P.z }, 14, { aim: [0, 9, 0], wide: 20, size: 0.5, life: 1.6, area: 2.4, over: 0.03 }); f.sparks.burst("ember", { x: P.x, y, z: P.z }, 60, { aim: [0, 9, 0], wide: 20, size: 0.32, life: 1.6, area: 3 }); f.sparks.burst("drop", { x: P.x, y, z: P.z }, 24, { aim: [0, 8, 0], wide: 16, size: 0.24, life: 1.2, area: 2 }); }
          f.arena.knock(P, 40, 1.4); f.shake(1.3); f.throwBack(12); f.hud.boss.rename(f.name); f.hud.card("The Dissector.", "It Wants to See Inside."); f.refill();
        }
        A.grow = Math.min(1, A.grow + dt * 1.8); B.form = A.grow; f.held = t < BURST + 1; if (t > BURST + 1.5) { f.shot.to = 0; B.turning(1); B.dim(1, 3); }
      },
      end(f) { const B = f.kit.beast; B.form = 1; f.actor.asleep = false; f.health = f.full; B.turning(1); f.actor.set({}, 4); f.say("phase2", "it opened itself. more eyes, and now it has teeth.", 3.5); },
    },
    // Its eyes close one by one. The lamp dies. It falls, and it is only a small old microscope
    outro: {
      secs: 7.4,
      silent: () => true,
      start(f) {
        const A = f.actor, B = f.kit.beast, p = f.pos; f.held = true; f.tempo = 0.16; A.shutEyes = 0; f.leftovers.root.position.set(p.x, 0, p.z); f.leftovers.root.rotation.y = f.heading; f.leftovers.set(0, 0, 0);
        A.set({ pitch: -0.3, slide: 1.2, open: 1.35, wide: 1 }, 9); B.turning(18); B.dim(2.6, 20); f.audio.play("boom", { gain: 1.1, rate: 0.6 }); f.audio.play("tear", { at: p, gain: 5, rate: 0.4 }); f.audio.play("clack", { at: p, gain: 4, rate: 0.3 });
        for (const y of [3, 6, 10]) { f.sparks.burst("ember", { x: p.x, y, z: p.z }, 80, { aim: [0, 6, 0], wide: 24, size: 0.38, life: 1.5, area: 3, over: 0.02 }); f.sparks.burst("drop", { x: p.x, y, z: p.z }, 40, { aim: [0, 8, 0], wide: 18, size: 0.3, life: 1.6, area: 2 }); }
        Object.assign(f.shot, { at: new THREE.Vector3(p.x, 8, p.z), to: 1, ease: 14, height: 11, distance: 28, fov: 36, look: 0.94, lift: -3 }); f.shake(1);
      },
      step(f, t, dt) {
        const A = f.actor, B = f.kit.beast, p = f.pos, small = smoothstep(t, 2.2, 4), on = B.eyes.filter((e) => e.on);
        f.tempo = t < 0.38 ? 0.16 : damp(f.tempo, 1, 12, dt); f.shot.at.y = lerp(8, 1.6, smoothstep(t, 2, 4.2)); f.shot.distance = lerp(28, 14, smoothstep(t, 1.4, 5)); f.shot.height = lerp(11, 24, smoothstep(t, 2.8, 5.2)); f.shot.ease = 6; f.dark = 0.12 * smoothstep(t, 2.5, 5);
        if (f.cue(0.5) > 0) f.audio.play("death-scream", { at: A.mouth(), gain: 4.5, rate: 0.8, echo: 0.8, loud: true }); if (f.cue(1.2)) { f.hud.boss.hide(); B.turning(1); A.set({ pitch: -0.05, slide: -0.4, open: 0.3 }, 2); }
        while (A.shutEyes < on.length && t > 1.1 + A.shutEyes * 0.17) { on[A.shutEyes++].hold = 1; f.audio.play("click", { at: p, gain: 2, rate: 0.6 }); f.audio.play("wet", { at: p, gain: 1.2, rate: 1.4 }); }
        B.dim(2 * (1 - smoothstep(t, 0.6, 2.6)) * (0.5 + Math.random() * 0.7), 16); if (t < 2.4) A.jerk(0.5);
        if (f.cue(2.3) > 0) { f.audio.play("creak", { at: p, gain: 5, rate: 0.3 }); f.audio.play("hiss", { at: p, gain: 3, rate: 0.6 }); }
        if (t < 4) { A.size = lerp(1, BENCH, small); if (Math.random() < 0.3) f.sparks.burst("steam", { x: p.x, y: 6 * A.size, z: p.z }, 2, { aim: [0, 6, 0], wide: 5, size: 1.1, life: 1.2, area: 3 * A.size }); return; }
        if (f.cue(4)) { A.size = 0.012; } B.dim(0.75 * (1 - smoothstep(t, 5.6, 7.2)) * (0.8 + 0.2 * Math.sin(t * 19)), 12); /* too small to see, but its lamp still lights what is left */ if (f.cue(4.62) > 0) { f.audio.play("stomp", { at: p, gain: 4 }); f.audio.play("clack", { at: p, gain: 3, rate: 0.6 }); f.shake(0.3); } if (f.cue(4.95) > 0) f.audio.play("clack", { at: p, gain: 1.4, rate: 0.8 });
        const k = clamp((t - 4) / 0.62, 0, 1) ** 2.4, bounce = t > 4.62 && t < 4.95 ? Math.sin((t - 4.62) / 0.33 * Math.PI) * 0.07 : 0; f.leftovers.set(1, k - bounce, 1.1 * (1 - smoothstep(t, 5.4, 7)) * (0.7 + 0.3 * Math.sin(t * 19)));
      },
      end(f) { f.actor.size = 0; f.hud.boss.hide(); f.leftovers.set(1, 1, 0); },
    },
  },
};
