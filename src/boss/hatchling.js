import * as THREE from "three";
import { createRemains } from "./remains.js";

// Boss 1: the Hatchling. Its body, its three attacks and how it takes a hit. All its numbers are in config.bosses.hatchling.
const { clamp, damp, lerp, smoothstep } = THREE.MathUtils, X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), shutEye = new THREE.Color();
const REST = { lean: 0, sink: 0, back: 0, head: 0, jaw: 0, right: 0, left: 0, cover: 0, roll: 0, clawX: 0, clawY: 0, clawZ: 0 }; // claw = how far the big front claw is from where it stands

function make(f, { audio, scares }) {
  const { beast } = f.kit, pose = { ...REST }, want = { ...REST }, q = new THREE.Quaternion(), at = new THREE.Vector3(), loan = { pace: 1 };
  let bones = {}, bonesOf = -1, glints = null, ease = 6, walking = false, shake = 0, stepIn = 0, breathIn = 0, held = false, burn = 0;
  const flames = audio.loop("fire", { echo: 0.3 }), remains = createRemains();
  f.leftovers = remains; f.kit.scene.add(remains.root);
  const glow = () => glints?.forEach(([m, c]) => m.color.copy(c));
  const whole = () => { actor.size = 1; actor.asleep = actor.agony = false; beast.root.scale.setScalar(1); };
  const set = (o, e = 6) => { Object.assign(want, REST, o); ease = e; };
  const bone = (n) => (bonesOf !== beast.form && (bones = {}, bonesOf = beast.form), bones[n] ??= Object.assign(beast.root.getObjectByName(n), { base: { q: new THREE.Quaternion(), p: new THREE.Vector3(), myQ: new THREE.Quaternion(0, 0, 0, 0), myP: new THREE.Vector3(NaN) } }));
  // A clip only writes to a bone when something changes, so take off what was added last time before adding again
  const POSED = ["body", "head", "jaw", "armR", "armL", "footR", "footL"];
  const clean = () => { for (const n of POSED) { const b = bone(n), o = b.base; if (b.quaternion.equals(o.myQ)) b.quaternion.copy(o.q); else o.q.copy(b.quaternion); if (b.position.equals(o.myP)) b.position.copy(o.p); else o.p.copy(b.position); } };
  const keep = () => { for (const n of POSED) { const b = bone(n); b.base.myQ.copy(b.quaternion); b.base.myP.copy(b.position); } };
  const undo = () => { clean(); for (const n of POSED) { bone(n).base.myQ.set(0, 0, 0, 0); bone(n).base.myP.setScalar(NaN); } };
  const spin = (n, axis, a) => { if (Math.abs(a) > 1e-4) bone(n).quaternion.premultiply(q.setFromAxisAngle(axis, a)); }; // on top of its clip
  const actor = {
    set, pose, want, side: "R", body: beast, remains,
    size: 1, asleep: false, // for cutscenes: how big it is (0 = gone), and eyes closed
    // How far a claw has to go to land on a spot on the desk, while the body leans 2.4 after it
    reachFor(p) { const s = Math.sin(f.heading), c = Math.cos(f.heading), x = p.x - f.pos.x, z = p.z - f.pos.z; return { clawX: x * c - z * s - (actor.side === "R" ? -4.3 : 4.3), clawZ: x * s + z * c - 5.2 - 2.4 }; },
    top: (to) => to.set(f.pos.x - Math.sin(f.heading) * pose.back, 15.4 * actor.size - pose.sink, f.pos.z - Math.cos(f.heading) * pose.back),
    mouth: (to = new THREE.Vector3()) => to.copy(beast.head),
    show() {
      held = true; scares.lent = loan; whole();
      beast.show(f.pos, f.me.pos, { glow: 0, now: true, clip: "idle" });
      Object.assign(pose, REST); set({ sink: 0 }); walking = false;
    },
    leave() { whole(); flames.set(0); if (held) undo(); glow(); beast.dim(0, 9); beast.breathe(0); held = false; }, // the death scene takes over from here
    hide() { if (held) whole(); flames.set(0); if (held) undo(); glow(); if (held) { beast.hide(); beast.breathe(0); } held = false; if (beast.ready) beast.form = 0; if (scares.lent === loan) scares.lent = null; },
    // How broken its shell is, 0 to 1
    get burn() { return burn; }, set burn(v) { burn = v; beast.burnt = v; },
    jerk(k = 1) { shake = Math.max(shake, k); pose.lean -= 0.12 * k; pose.head += 0.2 * k; },
    flinch() { audio.play("beast", { at: beast.head, gain: 2, rate: 1.7 }); pose.head += 0.25; },
    stun() {
      set({ cover: 1, head: 0.35, lean: -0.12, back: 0.6 }, 13);
      beast.dim(f.c.glow.stunned, 9);
      audio.play("shriek-short", { at: beast.head, gain: 2.6 });
      f.sparks.burst("ember", actor.mouth(at), 26, { aim: [0, 5, 0], wide: 5 });
      f.shake(0.35);
    },
    // Part of its fire goes out
    hurt(k, trap) {
      const wet = trap.kind.how === "push", p = f.pos;
      set({ lean: -0.34, back: 1.8, head: -0.2, jaw: 0.95, right: 0.9, left: 0.9, roll: Math.random() < 0.5 ? 0.2 : -0.2 }, 15);
      shake = 1;
      audio.play("shriek-short", { at: beast.head, gain: 3, rate: 0.8 });
      audio.play("hiss", { at: p, gain: wet ? 3.4 : 1.8 });
      audio.play("stomp", { at: p, gain: 4, echo: 0.3 });
      for (const y of [2, 5, 8]) f.sparks.burst("ember", { x: p.x, y, z: p.z }, 34, { aim: [0, 7, 0], wide: 13, size: 0.3, life: 1.5, area: 3 });
      f.sparks.burst("steam", { x: p.x, y: 2.5, z: p.z }, wet ? 70 : 26, { aim: [0, 8, 0], wide: 6, size: 2.1, life: 2.2, over: 0.7, area: 4 });
      actor.fire(1);
    },
    // Its glow is its health
    fire(k, v = 3) { beast.dim(k * lerp(f.c.glow.empty, f.c.glow.full, f.health / f.full), v); },
    down() {
      set({ lean: 0.16, sink: 5.6, head: 0.3, jaw: 0.5, roll: 0.34, right: -0.4, left: -0.4 }, 1.7);
      beast.dim(0, 1.1);
      if (burn) f.sparks.burst("steam", { x: f.pos.x, y: 4, z: f.pos.z }, 60, { aim: [0, 7, 0], wide: 6, size: 2.4, life: 3, over: 1.2, area: 5 });
      audio.play("shriek-short", { at: beast.head, gain: 3, rate: 0.55 });
      audio.play("stomp", { at: f.pos, gain: 7, delay: 0.9 });
      beast.play("idle", { speed: 0.35 });
    },
    step(dt) {
      if (!held) return;
      beast.root.position.set(f.pos.x, 0, f.pos.z);
      beast.root.rotation.y = f.heading;
      if (f.state === "roam" && f.walking !== walking) { walking = f.walking; beast.play(walking ? "step" : "idle", { fade: 0.35, speed: walking ? f.c.stepSpeed : 1 }); }
      if (f.state !== "roam" && walking) { walking = false; beast.play("idle", { fade: 0.2 }); }
      if (f.state === "roam") { set({}, 5); actor.fire(1); }
      if (f.state === "recover") want.jaw = 0.12;
      if (walking && (stepIn -= dt * f.pace) < 0) { stepIn = 0.95; audio.play("stomp", { at: f.pos, gain: 2.2, echo: 0.3, rate: 1.15 }); f.shake(0.07); }
      if ((breathIn -= dt * (1 + burn * 3)) < 0 && f.state !== "down" && !actor.asleep && actor.size === 1) { breathIn = 0.35 + Math.random() * 0.4; f.sparks.burst("ember", { x: f.pos.x, y: 7, z: f.pos.z }, 2, { aim: [0, 3, 0], wide: 3, size: 0.2, life: 2, area: 4 }); }
    },
    draw(dt) {
      if (!held) return;
      flames.set(burn * beast.ember * 2.2, 0.9, beast.head);
      loan.pace = f.stunned ? 0.45 : f.pace;
      const e = dt * f.pace;
      for (const k in pose) pose[k] = damp(pose[k], want[k], ease, e);
      shake *= Math.exp(-2.6 * e);
      glints ??= beast.glints.map((m) => [m, m.color.clone()]);
      if (actor.size <= 0) { const L = scares.glare; L.position.set(f.pos.x + 2.5, 5, f.pos.z + 3.5); L.color.set("#ff9a55"); L.distance = 18; L.intensity = 42 * (actor.after ?? 0); } // the last embers light the ash
      const open = f.stunned || f.shut || actor.asleep || f.state === "down" ? 0 : 1; // shut eyes don't glow
      for (const [m, c] of glints) m.color.lerp(shutEye.copy(c).multiplyScalar(open ? 1 : 0.015), 1 - Math.exp(-14 * dt));
      const shiver = shake * Math.sin(performance.now() * 0.045) * 0.09 + (f.stunned ? Math.sin(performance.now() * 0.05) * 0.02 : 0);
      beast.root.position.set(f.pos.x - Math.sin(f.heading) * pose.back, -pose.sink, f.pos.z - Math.cos(f.heading) * pose.back);
      clean();
      spin("body", X, pose.lean + shiver); spin("body", Z, pose.roll);
      spin("head", X, pose.head); spin("jaw", X, pose.jaw);
      spin("armR", X, -pose.right * 2.3 - pose.cover * 1.55); spin("armL", X, -pose.left * 2.3 - pose.cover * 1.55);
      spin("armR", Z, pose.cover * 0.95); spin("armL", Z, -pose.cover * 0.95);
      const claw = bone(`foot${actor.side}`);
      claw.position.x += pose.clawX; claw.position.y += pose.clawY; claw.position.z += pose.clawZ;
      spin(`foot${actor.side}`, X, -clamp(pose.clawY / 7, -0.1, 1) * 0.9);
      keep();
      beast.root.scale.setScalar(Math.max(0.01, actor.size)); beast.root.visible = actor.size > 0;
      beast.root.updateMatrixWorld(true);
      // Its human eyes: on you, or rolled up and white
      beast.eyes?.update(dt, performance.now() / 1000, { look: f.me.at, blind: !open || f.state === "hurt" || !!actor.agony, keen: f.state === "tell" ? smoothstep(f.attackK, 0.2, 0.7) : 0 });
      beast.breathe(actor.size <= 0 ? 0 : f.state === "down" ? 0.9 : actor.asleep ? 1.5 : 0.55);
    },
  };
  return actor;
}

const attacks = {
  // One claw goes up. A shadow shows where it comes down
  slam: {
    start(f, a) {
      const s = Math.sin(f.heading), c = Math.cos(f.heading);
      a.right = (f.me.pos.x - f.pos.x) * c - (f.me.pos.z - f.pos.z) * s < 0; // the claw on your side
      a.at = new THREE.Vector3();
      a.mark = f.marks.put("circle", f.me.pos, a.c.size);
      f.audio.play("growl", { at: f.actor.mouth(), gain: 3 });
      f.actor.side = a.right ? "R" : "L";
      f.actor.set({ [a.right ? "right" : "left"]: 0.8, lean: -0.16, roll: a.right ? 0.13 : -0.13, jaw: 0.3, clawX: a.right ? -0.9 : 0.9, clawY: 4.4, clawZ: 2.6 }, 4.5);
    },
    tell(f, a, k, dt) {
      if (k < a.c.locks) {
        f.turnTo(f.me.pos, f.c.turnSpeed * 1.6 * dt);
        const d = clamp(f.far, 6.4, a.c.reach), dx = f.me.pos.x - f.pos.x, dz = f.me.pos.z - f.pos.z, l = Math.hypot(dx, dz) || 1;
        a.at.set(f.pos.x + (dx / l) * d, 0, f.pos.z + (dz / l) * d);
        a.mark.at(a.at);
      }
      a.mark.fill(k);
    },
    go(f, a) { f.actor.set({ [a.right ? "right" : "left"]: 0.16, lean: 0.2, roll: a.right ? -0.1 : 0.1, sink: 0.5, back: -2.4, head: -0.1, jaw: 0.6, clawY: -0.4, ...f.actor.reachFor(a.at) }, 26); f.audio.play("whoosh", { at: a.at, gain: 2.6, rate: 0.6 }); },
    land(f, a) {
      if (Math.hypot(f.me.pos.x - a.at.x, f.me.pos.z - a.at.z) < a.c.size + 0.4 && f.me.pos.y < 3) f.bite(a.at);
      f.audio.play("stomp", { at: a.at, gain: 6, echo: 0.35 }); f.audio.play("crunch", { at: a.at, gain: 1.2 });
      f.sparks.burst("ember", { x: a.at.x, y: 0.4, z: a.at.z }, 40, { aim: [0, 7, 0], wide: 8, life: 0.9, area: 1.6 });
      f.arena.knock(a.at, 8, 0.7); f.shake(0.55);
    },
  },
  // It rears back, then throws itself forward in a straight line
  bite: {
    start(f, a) {
      a.mark = f.marks.put("strip", f.pos, [a.c.size, a.c.reach / 2]);
      f.audio.play("inhale", { at: f.actor.mouth(), gain: 3.6 });
      f.actor.set({ lean: -0.3, back: 2.2, head: -0.25, jaw: 0.75, right: 0.25, left: 0.25 }, 4);
    },
    tell(f, a, k, dt) {
      if (k < a.c.locks) f.turnTo(f.me.pos, f.c.turnSpeed * 1.8 * dt);
      a.mark.at(f.ahead(a.c.reach / 2 + 2), f.heading).fill(k);
    },
    go(f, a) {
      a.from = f.pos.clone();
      f.actor.set({ lean: 0.42, back: -1.5, sink: 1.4, head: -0.3, jaw: 0.9 }, 18);
      f.audio.play("shriek-short", { at: f.actor.mouth(), gain: 2.8, rate: 0.7 });
    },
    strike(f, a, k, dt) {
      const v = (a.c.goes / a.c.strike) * dt;
      f.move(Math.sin(f.heading) * v, Math.cos(f.heading) * v);
      const dx = f.me.pos.x - f.pos.x, dz = f.me.pos.z - f.pos.z, on = dx * Math.sin(f.heading) + dz * Math.cos(f.heading), off = Math.abs(dx * Math.cos(f.heading) - dz * Math.sin(f.heading));
      if (off < a.c.size + 0.3 && on > -1 && on < 9.4 && f.me.pos.y < 5) f.bite();
    },
    land(f) { f.audio.play("chop", { at: f.actor.mouth(), gain: 1.6, rate: 0.7 }); f.audio.play("stomp", { at: f.pos, gain: 3.5 }); f.arena.knock(f.ahead(7), 7, 0.5); f.shake(0.4); f.actor.set({ lean: 0.3, sink: 0.9, head: 0.15, jaw: 0.1 }, 7); },
  },
  // It lifts itself up and drops. Everything near it jumps, except you: your feet stick to the shaking desk
  stomp: {
    start(f, a) {
      a.noHop = true;
      a.mark = f.marks.put("ring", f.pos, a.c.size, { colour: "#ff8a1c" });
      f.audio.play("rumble", { at: f.pos, gain: 4 });
      f.actor.set({ sink: -2.4, lean: -0.16, right: 0.5, left: 0.5, jaw: 0.4 }, 4);
      f.say("stomp", "get out of the ring. hopping won't help.", 3);
    },
    tell(f, a, k) { a.mark.at(f.pos).fill(k); f.shake(0.03 + 0.07 * k); if (Math.random() < 0.06) f.arena.knock(f.pos, 30, 0.12); },
    go(f) { f.actor.set({ sink: 1.3, lean: 0.12, right: -0.2, left: -0.2 }, 26); },
    land(f, a) {
      if (f.far < a.c.size + 0.3) f.bite();
      f.audio.play("stomp", { at: f.pos, gain: 9, echo: 0.6, rate: 0.85 }); f.audio.play("rattle", { at: f.me.pos, gain: 1.4 });
      f.arena.knock(f.pos, 34, 1); f.shake(1);
      for (let i = 0; i < 12; i++) { const s = (i / 12) * Math.PI * 2; f.sparks.burst("steam", { x: f.pos.x + Math.sin(s) * 6, y: 0.4, z: f.pos.z + Math.cos(s) * 6 }, 4, { aim: [Math.sin(s) * 13, 1.5, Math.cos(s) * 13], wide: 2, size: 1.2, life: 1 }); }
    },
  },
};

// Phase 2 only
Object.assign(attacks, {
  // It lunges, stops, and then really lunges
  feint: {
    ...attacks.bite,
    tell(f, a, k, dt) {
      const F = a.c.fake;
      if (k < F) { f.turnTo(f.me.pos, f.c.turnSpeed * 1.8 * dt); a.mark.at(f.ahead(a.c.reach / 2 + 2), f.heading).fill((k / F) * 0.92); return; }
      if (!a.faked) {
        a.faked = true;
        f.actor.set({ lean: 0.3, back: -2.2, sink: 0.8, head: -0.2, jaw: 0.3 }, 20); f.shake(0.3);
        f.audio.play("chop", { at: f.actor.mouth(), gain: 1.4, rate: 0.9 }); f.audio.play("stomp", { at: f.pos, gain: 2.5, rate: 1.3 });
        f.say("feint", "it was faking! wait for the second one.", 2.4);
      }
      const j = (k - F) / (1 - F);
      if (j > 0.16 && !a.again) { a.again = true; f.actor.set({ lean: -0.34, back: 2.4, head: -0.25, jaw: 0.85, right: 0.3, left: 0.3 }, 7); f.audio.play("inhale", { at: f.actor.mouth(), gain: 3.4, rate: 1.5 }); }
      if (j < a.c.locks) f.turnTo(f.me.pos, f.c.turnSpeed * 2.4 * dt);
      a.mark.at(f.ahead(a.c.reach / 2 + 2), f.heading).fill(j < 0.16 ? 0 : (j - 0.16) / 0.84);
    },
  },
  // It hides in its own smoke. Your light can't get through, and the smoke drinks your battery. The fan clears it
  smoke: {
    can: (f) => !f.fire.smoky,
    start(f) { f.audio.play("inhale", { at: f.actor.mouth(), gain: 3, rate: 0.75 }); f.actor.set({ lean: -0.26, back: 0.8, head: -0.4, jaw: 0.5, sink: -0.5 }, 4); },
    go(f) { f.actor.set({ lean: 0.3, sink: 1.2, head: 0.35, jaw: 0.95 }, 12); f.fire.smoke(f.pos, f.pos); f.sparks.burst("steam", f.actor.mouth(), 40, { aim: [Math.sin(f.heading) * 9, -3, Math.cos(f.heading) * 9], wide: 6, size: 1.8, life: 1.6, over: 0.6 }); },
  },
  // It coughs burning coals into the air. Every glowing spot is where one lands
  rain: {
    can: (f) => !f.fire.raining,
    start(f) { f.audio.play("growl", { at: f.actor.mouth(), gain: 3, rate: 0.7 }); f.actor.set({ lean: -0.4, back: 1.2, head: -0.6, jaw: 0.95, right: 0.5, left: 0.5 }, 4.5); f.say("rain", "keep moving. stay off the glowing spots.", 3); },
    tell(f, a, k) { if (Math.random() < k) f.sparks.burst("ember", f.actor.mouth(), 2, { aim: [0, 14, 0], wide: 4, size: 0.3 }); },
    go(f) { f.audio.play("flare", { at: f.actor.mouth(), gain: 3.4 }); f.sparks.burst("ember", f.actor.mouth(), 110, { aim: [0, 26, 0], wide: 9, size: 0.42, life: 1.4, over: 0.8 }); f.shake(0.4); f.fire.rain(f.arena.edges); },
  },
  // Burning paper faces crawl out of it. Bright light burns them up
  summon: {
    can: (f) => !f.fire.faces,
    start(f) { f.audio.play("whisper", { at: f.pos, gain: 1.6, rate: 0.8 }); f.actor.set({ sink: 1.6, lean: 0.12, right: 0.7, left: 0.7, jaw: 0.2 }, 4); },
    go(f, a) { const [lo, hi] = a.c.count; f.actor.set({ sink: -0.4, right: 1, left: 1, jaw: 0.6, lean: -0.1 }, 12); f.fire.summon(lo + Math.floor(Math.random() * (hi - lo + 1)), f.pos); f.say("faces", "burning faces! bright light burns them up.", 3); },
  },
});

export default {
  id: "hatchling", name: "THE HATCHLING", make, attacks, rewards: ["ember", "skull"],
  lost: ["blind it with 3, then use a trap.", ["it hides in smoke. the fan blows it away.", "the first lunge is a lie. dodge the second.", "keep moving when coals fall.", "cables trip it, even in the smoke."]], // hints after you lose, for each phase
  phases: [
    { enter: (f) => { f.actor.burn = 0; f.kit.beast.form = 0; } },
    {
      name: "THE BURNING HATCHLING",
      canStun(f) { if (!f.fire.covers(f.pos)) return true; f.say("smoke", "the smoke eats your light. switch on the fan!", 4); return false; },
    },
  ],
  scenes: {
    // It lies there. Three seconds of nothing but breathing. Then the shell cracks, and what is inside gets up. On a retry only the end plays
    change: {
      secs: 9.4, retry: 2.4,
      silent: (t) => t < 6.9,
      start(f) {
        const A = f.actor;
        f.health = 0; f.held = true; f.dark = 1; A.burn = 0; A.cracks = 0; A.agony = false; f.kit.beast.form = 0;
        A.set({ lean: 0.16, sink: 5.6, head: 0.3, jaw: 0.3, roll: 0.34, right: -0.4, left: -0.4 }, 6);
        Object.assign(A.pose, A.want);
        A.body.dim(0, 9);
        f.hud.boss.rename("");
        Object.assign(f.shot, { at: new THREE.Vector3(f.pos.x, 3, f.pos.z), to: 1, ease: 1.1 });
      },
      step(f, t, dt) {
        const A = f.actor, CRACKS = [3.6, 4.7, 5.5, 6.1, 6.5, 6.75], BURST = 6.95;
        f.shot.at.set(f.pos.x, lerp(3, 6, smoothstep(t, BURST, BURST + 1)), f.pos.z);
        while (A.cracks < CRACKS.length && t >= CRACKS[A.cracks]) {
          const n = ++A.cracks, late = t - CRACKS[n - 1] > 0.3; // a retry starts in the middle
          A.burn = n * 0.075; A.body.dim(0.25 + n * 0.12, 8);
          if (late) continue;
          A.jerk(0.5 + n * 0.12); f.shake(0.12 + n * 0.05);
          f.audio.play("crack", { at: f.pos, gain: 2.4 + n * 0.4, rate: 1.15 - n * 0.06 });
          f.sparks.burst("ember", { x: f.pos.x, y: 4.5, z: f.pos.z }, 14 + n * 5, { aim: [0, 7, 0], wide: 9, area: 3 });
        }
        if (t < BURST) return;
        if (A.cracks < 99) {
          A.cracks = 99; f.kit.beast.form = 1; // out of the shell comes something else
          f.dark = 0; f.health = f.full;
          A.set({ sink: -0.6, lean: -0.3, back: 0.8, head: -0.3, jaw: 0.95, right: 0.95, left: 0.95 }, 5.5);
          A.jerk(1); A.body.dim(1, 7);
          f.audio.hit({ gain: 0.55, roar: 1, at: A.mouth() });
          f.audio.play("flare", { at: f.pos, gain: 5 }); f.audio.play("crack", { at: f.pos, gain: 4, rate: 0.7 }); f.audio.play("stomp", { at: f.pos, gain: 6 });
          for (const y of [2, 5, 8, 11]) { f.sparks.burst("shell", { x: f.pos.x, y, z: f.pos.z }, 22, { aim: [0, 9, 0], wide: 22, size: 0.62, life: 1.8, area: 3, over: 0.03 }); f.sparks.burst("ember", { x: f.pos.x, y, z: f.pos.z }, 70, { aim: [0, 9, 0], wide: 22, size: 0.34, life: 1.7, area: 3 }); }
          f.arena.knock(f.pos, 40, 1.4); f.shake(1.3);
          f.throwBack(12);
          f.hud.boss.rename(f.name); f.hud.card("The Burning Hatchling.");
          f.refill();
        }
        A.burn = damp(A.burn, 1, 5, dt);
        f.held = t < BURST + 1; if (t > BURST + 1.5) f.shot.to = 0;
      },
      end(f) { f.kit.beast.form = 1; f.actor.burn = 1; f.health = f.full; f.actor.set({}, 4); f.say("phase2", "it's faster now. and batteries are running out.", 3.5); },
    },
    // Black. Two eyes open. It gets up in front of the lamp, taller and taller, and its own fire lights the desk for the first time
    intro: {
      secs: 9.7, retry: 1.7,
      silent: (t) => t < 6.4,
      start(f) {
        const A = f.actor;
        A.asleep = true; f.dark = 1; f.held = true; f.health = 0;
        A.set({ sink: 8.5, lean: 0.62, head: 0.5 }, 99); Object.assign(A.pose, A.want);
        A.body.dim(0, 99);
        f.hud.boss.hide();
        Object.assign(f.shot, { at: new THREE.Vector3(f.pos.x, 2.6, f.pos.z), to: 1, ease: 1.6, height: 11, distance: 33, fov: 34, look: 0.8, lift: -3.4 });
      },
      step(f, t) {
        const A = f.actor, P = f.pos, say = (n, o) => f.audio.play(n, { at: P, ...o });
        let c;
        f.shot.at.y = lerp(2.6, 6.4, smoothstep(t, 1.8, 4.8));
        if ((c = f.cue(1))) { A.asleep = false; if (c > 0) { say("inhale", { gain: 3, rate: 0.55 }); f.audio.play("thump", { gain: 0.9 }); } }
        if ((c = f.cue(1.9))) { A.set({ sink: 3.6, lean: 0.28, head: 0.25 }, 1.5); A.body.dim(0.4, 0.9); if (c > 0) { say("stomp", { gain: 6, echo: 0.5 }); say("rumble", { gain: 3 }); say("creak", { gain: 4, rate: 0.35 }); f.shake(0.5); f.arena.knock(P, 26, 0.35); } }
        if ((c = f.cue(3.2))) { A.set({ sink: -0.2, lean: -0.05, head: 0.12 }, 1.3); A.body.dim(0.95, 0.8); if (c > 0) { say("stomp", { gain: 8, echo: 0.6, rate: 0.9 }); say("creak", { gain: 4, rate: 0.28 }); f.shake(0.7); f.arena.knock(P, 34, 0.5); f.sparks.burst("ember", { x: P.x, y: 5, z: P.z }, 50, { aim: [0, 5, 0], wide: 6, size: 0.26, life: 2, over: 1.4, area: 4 }); } }
        if ((c = f.cue(4.7))) { A.set({ sink: -0.5, lean: -0.13, head: -0.12, jaw: 0.92, right: 0.2, left: 0.2 }, 1.15); if (c > 0) { say("growl", { gain: 3, rate: 0.5 }); say("inhale", { gain: 4.6, rate: 0.62, delay: 0.5 }); } }
        if ((c = f.cue(6.4))) { // the shriek
          A.set({ sink: 0.3, lean: 0.24, head: -0.3, jaw: 1, right: 0.85, left: 0.85, back: -1.6 }, 13); A.body.dim(1, 6);
          f.hud.boss.show(f.name); f.health = f.full;
          f.arena.knock(P, 40, c > 0 ? 1.1 : 0.5); f.throwBack(c > 0 ? 8 : 0);
          f.sparks.burst("ember", A.mouth(new THREE.Vector3()), 90, { aim: [Math.sin(f.heading) * 16, 3, Math.cos(f.heading) * 16], wide: 9, size: 0.34, life: 1.2, over: 0.7 });
          if (c > 0) { f.audio.hit({ gain: 0.8, roar: 1.25, at: A.mouth(new THREE.Vector3()) }); f.audio.play("rattle", { at: f.me.pos, gain: 1.6 }); f.hud.card(f.name, "What You Become in the Dark."); f.shake(1.5); } else { say("shriek-short", { gain: 3, rate: 0.7 }); f.shake(0.5); }
        }
        if (t > 6.4 && t < 7.9) f.shake(0.75 * (1 - (t - 6.4) / 1.5) * (f.shot.k > 0.5 ? 1 : 0.4));
        f.dark = 1 - smoothstep(t, 6.4, 6.9);
        f.held = t < 8.3;
        if (t > 8.5) f.shot.to = 0;
        if (f.cue(8.1)) A.set({ lean: 0.08, jaw: 0.15 }, 3);
      },
      end(f) { const A = f.actor; A.asleep = false; A.pose.sink = Math.min(A.pose.sink, 2); A.set({}, 5); f.health = f.full; f.hud.boss.show(f.name); f.say("start", "it's afraid of your bright light", 3.5); },
    },
    // The last ember goes out in slow motion. It screams, shrinks, and nothing is left but ash and a cracked skull
    outro: {
      secs: 7.6,
      silent: () => true,
      start(f) {
        const A = f.actor, p = f.pos;
        f.held = true; f.tempo = 0.16; A.agony = true; A.jolt = A.after = 0; f.leftovers.root.position.set(p.x, 0, p.z); f.leftovers.root.rotation.y = f.heading; f.leftovers.set(0, 0, 0);
        A.set({ lean: -0.42, back: 1.6, head: -0.45, jaw: 1, right: 1, left: 1, roll: 0.16 }, 9);
        f.audio.play("boom", { gain: 1.1, rate: 0.6 }); f.audio.play("flare", { at: p, gain: 5, rate: 0.5 }); f.audio.play("crack", { at: p, gain: 4, rate: 0.45 });
        for (const y of [2, 5, 8, 11]) { f.sparks.burst("ember", { x: p.x, y, z: p.z }, 80, { aim: [0, 6, 0], wide: 24, size: 0.4, life: 1.5, area: 3, over: 0.02 }); f.sparks.burst("shell", { x: p.x, y, z: p.z }, 12, { aim: [0, 8, 0], wide: 18, size: 0.55, life: 1.6, area: 3, over: 0.02 }); }
        Object.assign(f.shot, { at: new THREE.Vector3(p.x, 6, p.z), to: 1, ease: 14, height: 12, distance: 27, fov: 36, look: 0.92, lift: -4 });
        f.shake(1);
      },
      step(f, t, dt) {
        const A = f.actor, p = f.pos, small = smoothstep(t, 0.9, 3.3), gone = t > 3.4, fade = 1 - smoothstep(t, 0.4, 3.2);
        f.tempo = t < 0.38 ? 0.16 : damp(f.tempo, 1, 12, dt); // about two seconds of slow motion
        f.shot.at.y = lerp(6, 0.9, smoothstep(t, 1, 3.8)); f.shot.distance = lerp(27, 13.5, smoothstep(t, 0.8, 4.8)); f.shot.height = lerp(12, 44, smoothstep(t, 2.4, 4.8)); f.shot.lift = lerp(-4, -4.8, smoothstep(t, 2.4, 4.8)); f.shot.ease = 6;
        f.dark = 0.55 * smoothstep(t, 2.5, 5);
        if (f.cue(0.5) > 0) { f.audio.play("death-scream", { at: A.mouth(new THREE.Vector3()), gain: 4.5, echo: 0.8, loud: true }); A.set({ lean: -0.3, head: -0.6, jaw: 1, right: 1, left: 1 }, 6); }
        if (f.cue(1.2)) f.hud.boss.hide();
        if (!gone) {
          A.size = lerp(1, 0.2, small); A.burn = Math.min(A.burn, 0.15 + 0.85 * fade);
          if ((A.jolt -= dt) < 0) { A.jolt = 0.16; A.jerk(0.35 + 0.4 * small); A.body.dim(fade * (0.25 + Math.random() * 0.85), 16); f.shake(0.16);
            f.sparks.burst("steam", { x: p.x, y: 4 * A.size + 1, z: p.z }, 4, { aim: [0, 8, 0], wide: 6, size: 0.9, life: 1.2, area: 4 * A.size }); f.sparks.burst("ember", { x: p.x, y: 6 * A.size, z: p.z }, Math.round(12 * fade), { aim: [0, 6, 0], wide: 9, size: 0.26, life: 1.1, area: 3 * A.size }); }
          return;
        }
        if (f.cue(3.4)) { A.size = 0; f.sparks.burst("steam", { x: p.x, y: 1.2, z: p.z }, 60, { aim: [0, 3, 0], wide: 10, size: 0.9, life: 1.8, area: 1.8 }); f.sparks.burst("shell", { x: p.x, y: 1.4, z: p.z }, 22, { aim: [0, 7, 0], wide: 8, size: 0.4, life: 1.2 }); f.audio.play("ash", { at: p, gain: 3.4 }); f.audio.play("stomp", { at: p, gain: 3 }); }
        if (f.cue(3.98) > 0) f.audio.play("clack", { at: p, gain: 2.4, rate: 0.6 });
        if (f.cue(4.2) > 0) f.audio.play("clack", { at: p, gain: 1.1, rate: 0.7 });
        A.after = (1 - 0.8 * smoothstep(t, 4.6, 7.4)) * (0.8 + 0.2 * Math.sin(t * 8));
        f.leftovers.set(smoothstep(t, 3.35, 3.8), clamp((t - 3.5) / 0.8, 0, 1), A.after);
      },
      end(f) { f.actor.size = 0; f.hud.boss.hide(); f.leftovers.set(1, 1, 0); f.leftovers.root.visible = true; },
    },
  },
};
