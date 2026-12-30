import * as THREE from "three";
import { RAPIER } from "../core/physics.js";
import { createRig, createBody, angle } from "./rig.js";

// The Glove Hand (image 5). It lies next to the glove box like something you threw away. Then it gets up on its fingertips.
// It has no eyes: it finds you by your light, creeps up in short runs, drums its fingers, leaps and holds on.
// Bright light scares it away, no light makes it lose you, and three hops shake it off. Every sound or scare can listen to tell(what, place).
const { damp, lerp, smoothstep: ease } = THREE.MathUtils, R = Math.random, span = ([a, b]) => a + R() * (b - a);
// Where each finger ends in the model, where it stands when it walks, and where it lies when it sleeps
const TIPS = { thumb: [-2.5, 0.72, 1.15], index: [-1.4, 0.8, 3.38], middle: [-0.42, 0.8, 3.8], ring: [0.65, 0.78, 3.5], little: [1.62, 0.75, 2.75] };
const STAND = { thumb: [-2.15, 0.24, 0.1], index: [-1.55, 0.24, 2.35], middle: [-0.45, 0.24, 2.85], ring: [0.8, 0.24, 2.6], little: [1.85, 0.24, 1.55] }, LIE = { thumb: [-2.25, 0.27, 0.95], index: [-1.35, 0.24, 3.2], middle: [-0.35, 0.24, 3.55], ring: [0.7, 0.24, 3.2], little: [1.55, 0.2, 2.6] };
export function createGloveHand(c, { level, nav, scene, physics, blood, tell, others }) {
  const rig = createRig("gloveHand", "hand", { rough: 0.32, coat: 0.55 }); if (!rig) return null;
  const { at: [hx, hz], turn: ht } = level.lairs.hand, home = new THREE.Vector3(hx, 0, hz), bed = ht * Math.PI / 180, S = c.size, solid = createBody(physics, RAPIER.ColliderDesc.cuboid(1.15 * S, 0.5 * S, 2.2 * S));
  nav.ignore.add(solid.body.handle);
  const pos = home.clone(), vel = new THREE.Vector3(), goal = new THREE.Vector3(), way = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3(), up = new THREE.Vector3(), q = new THREE.Quaternion(), eu = new THREE.Euler();
  const fingers = Object.keys(TIPS).map((name, i) => ({ name, i, end: new THREE.Vector3(...TIPS[name]), stand: new THREE.Vector3(...STAND[name]), lie: new THREE.Vector3(...LIE[name]), foot: new THREE.Vector3(), from: new THREE.Vector3(), step: 1, tap: 0 }));
  let state = "lying", wait = 0, high = 0, heading = bed, field = null, fieldIn = 0, stops = 0, burst = 0, rest = 0, dripIn = 0, twitch = 4, dragged = 0, near = 99, bob = 0, lean = 0, drum = 0, hunt = 0, fed = 0, glare = 0, t0 = 0, hops = 0, wasUp = false, squeeze = 0, nosy = 0;
  const from = new THREE.Vector3(), to = new THREE.Vector3(), HUNTS = ["stalking", "tensing", "leaping", "missed", "holding"];
  scene.add(rig.root); rig.root.scale.setScalar(S);
  const spot = (f, out) => out.copy(f.lie).lerp(f.stand, ease(high, 0, 1)).multiplyScalar(S).applyAxisAngle(up.set(0, 1, 0), heading).add(pos);
  const say = (what) => { state = what; tell?.("hand", what, pos); };
  const travel = (to) => { goal.copy(to); field = nav.field(goal, field); fieldIn = 0.5; };
  const wander = (duck) => { const p = R() < c.curious ? nav.spot(duck, 4, 9) : nav.spot(pos, 7, 22); if (p) travel(p); };
  const beast = {
    root: rig.root, kind: "hand", pos, get doing() { return state; },
    get state() { return HUNTS.includes(state) ? "chase" : "idle"; }, get active() { return HUNTS.includes(state); }, get holding() { return state === "holding"; },
    get slows() { return state === "holding" ? c.slows : 1; }, get hint() { return state === "holding" ? { words: "hop to shake it off", key: "space" } : null; },
    reset() { state = "lying"; wait = span(c.sleeps) * 0.6; high = hunt = fed = glare = nosy = rest = 0; pos.copy(home); vel.set(0, 0, 0); heading = bed; for (const f of fingers) { spot(f, f.foot); f.step = 1; } },
    wake() { if (state === "lying") wait = 0; },
    step(dt, x) {
      const duck = x.duck.pos; near = Math.hypot(duck.x - pos.x, duck.z - pos.z); wait -= dt; t0 += dt; fed = Math.max(0, fed - dt);
      const low = Math.abs(duck.y - nav.heightAt(duck.x, duck.z)) < 2 && duck.y < 2.2, free = !["lying", "rising", "settling", "holding", "leaping", "thrown", "fleeing"].includes(state);
      glare = x.mode === "bright" && near < c.fears ? glare + dt : 0;
      const flee = (secs) => { const p = nav.spot(duck, 14, 28); if (p) travel(p); fed = Math.max(fed, secs); wait = 3.5; rest = 0; burst = 9; say("fleeing"); };
      if (free && glare > 0.25) flee(c.scared);
      else if (["walking", "listening", "home"].includes(state) && x.awake && !fed && low && near < (x.finale ? c.sees * 2 : x.mode === "off" ? c.sees * 0.4 : c.sees)) { hunt = c.hunts; say("stalking"); x.heard?.(); }
      if (state === "lying") {
        nosy = x.awake && !fed && near < c.pounce + 1 && x.mode !== "bright" ? nosy + dt : 0; if (nosy > c.lets) wait = -1; // you stood next to an old glove for too long
        if ((twitch -= dt) < 0) { twitch = 2 + R() * 6; fingers[R() * 5 | 0].tap = 1; tell?.("hand", "twitch", pos); }
        if (wait < 0 && (near > c.shy || nosy > c.lets)) { nosy = 0; say("rising"); wait = 0.9; stops = Math.round(span(c.stops)); }
      } else if (state === "rising") { high = Math.min(1, high + dt * 1.6); if (wait < 0) { say("walking"); wander(duck); burst = 0.6; } }
      else if (state === "walking" || state === "home") {
        if ((fieldIn -= dt) < 0) { fieldIn = 0.5; field = nav.field(goal, field); }
        nav.steer(field, pos, goal, way); const left = Math.hypot(goal.x - pos.x, goal.z - pos.z);
        if ((burst -= dt) < 0 && rest <= 0) { rest = 0.12 + R() * 0.35; burst = rest + 0.35 + R() * 0.9; } // short, sudden runs
        rest -= dt; const pace = rest > 0 ? 0 : c.speed * Math.min(1, left / 1.2 + 0.25);
        vel.lerp(v.copy(way).multiplyScalar(pace), 1 - Math.exp(-11 * dt));
        if (state === "walking" && near < c.shy && rest < 0.5) { say("listening"); wait = 1.1 + R(); drum = 1; }
        else if (left < 0.7) { if (state === "home") { say("settling"); wait = 1.2; } else { say("listening"); wait = 0.5 + R() * 1.6; drum = R() < 0.6 ? 1 : 0; } }
      } else if (state === "listening") { // it stops, turns its knuckles to you and drums its fingers
        vel.multiplyScalar(Math.exp(-14 * dt)); heading += angle(heading, Math.atan2(duck.x - pos.x, duck.z - pos.z)) * (1 - Math.exp(-3 * dt));
        if (drum > 0 && (drum -= dt * 0.9) > 0) { const i = Math.floor(drum * 16) % 5, f = fingers[i]; if (f.tap <= 0) { f.tap = 1; tell?.("hand", "tap", f.foot); } }
        if (wait < 0) {
          if (near < c.shy) { const p = nav.spot(duck, 11, 24); if (p) travel(p); say("walking"); burst = 1.4; rest = 0; }
          else if (--stops <= 0) { travel(home); say("home"); } else { say("walking"); wander(duck); }
        }
      } else if (state === "stalking") {
        if ((fieldIn -= dt) < 0) { fieldIn = 0.2; field = nav.field(duck, field); }
        nav.steer(field, pos, duck, way); hunt -= dt;
        if ((burst -= dt) < 0 && rest <= 0) { rest = 0.15 + R() * 0.3; burst = rest + 0.6 + R() * 0.9; }
        rest -= dt; vel.lerp(v.copy(way).multiplyScalar(rest > 0 ? 0 : c.hunt * (x.finale ? c.finale : 1)), 1 - Math.exp(-10 * dt));
        if (near < c.pounce && low) { say("tensing"); wait = c.warns; }
        else if ((hunt < 0 && !x.finale) || !low || (x.mode === "off" && near > c.sees * 0.4)) { fed = 4; say("walking"); wander(duck); }
      } else if (state === "tensing") { // the warning: it stops, crouches and rattles its nails
        vel.multiplyScalar(Math.exp(-16 * dt)); heading += angle(heading, Math.atan2(duck.x - pos.x, duck.z - pos.z)) * (1 - Math.exp(-9 * dt)); high = damp(high, 0.55, 10, dt);
        const f = fingers[Math.floor(t0 * 22) % 5]; if (f.tap <= 0) f.tap = 1;
        if (wait < 0) { t0 = 0; from.copy(pos); const l = Math.min(near + 0.4, c.leap); for (let k = 1; k > 0; k -= 0.2) { to.set(pos.x + Math.sin(heading) * l * k, 0, pos.z + Math.cos(heading) * l * k); if (nav.free(to.x, to.z)) break; } to.y = nav.heightAt(to.x, to.z); vel.set(0, 0, 0); say("leaping"); }
      } else if (state === "leaping") {
        const k = Math.min(1, t0 / 0.32); high = 1; pos.lerpVectors(from, to, k); pos.y += Math.sin(k * Math.PI) * 1.5;
        if (k > 0.45 && Math.hypot(duck.x - pos.x, duck.z - pos.z) < c.grip && duck.y - to.y < 1.7 && x.hurt("hand", c.bite, pos)) { hops = squeeze = 0; wasUp = true; wait = c.holds; say("holding"); }
        else if (k >= 1) { say("missed"); wait = c.rests; bob = 0.4; }
      } else if (state === "missed") { vel.set(0, 0, 0); if (wait < 0) say("stalking"); }
      else if (state === "holding") { // over you, like a lid, and it squeezes the light out
        vel.set(0, 0, 0); high = 1; heading += angle(heading, x.duck.heading) * (1 - Math.exp(-4 * dt)); x.sip(c.drinks * dt, "hand");
        const wide = 1.05 * S; pos.set(duck.x - Math.sin(heading) * wide, duck.y + 1.5, duck.z - Math.cos(heading) * wide);
        if ((squeeze -= dt) < 0) { squeeze = 0.7; bob = 0.3; tell?.("hand", "squeeze", pos); }
        const rises = x.duck.vy > 6; if (rises && !wasUp) { hops++; bob = -0.3; tell?.("hand", "squeeze", pos); } wasUp = rises;
        if (hops >= c.hops || wait < 0) { fed = c.fed; wait = 0.7; say("thrown"); const a = heading + Math.PI + (R() - 0.5); vel.set(Math.sin(a) * 13, 0, Math.cos(a) * 13); }
      } else if (state === "thrown") { vel.multiplyScalar(Math.exp(-3 * dt)); if (!nav.free(pos.x + vel.x * 0.1, pos.z + vel.z * 0.1)) vel.multiplyScalar(-0.4); if (wait < 0) flee(c.fed); }
      else if (state === "fleeing") {
        if ((fieldIn -= dt) < 0) { fieldIn = 0.4; field = nav.field(goal, field); } nav.steer(field, pos, goal, way); vel.lerp(v.copy(way).multiplyScalar(c.flees), 1 - Math.exp(-9 * dt));
        if (wait < 0 || Math.hypot(goal.x - pos.x, goal.z - pos.z) < 0.8) { say("listening"); wait = 1 + R(); drum = 0; }
      } else if (state === "settling") {
        vel.multiplyScalar(Math.exp(-9 * dt)); pos.lerp(home, 1 - Math.exp(-4 * dt)); heading += angle(heading, bed) * (1 - Math.exp(-5 * dt));
        if (wait < 0.7) high = Math.max(0, high - dt * 2.2); if (wait < 0 && high === 0) { pos.copy(home); heading = bed; say("lying"); wait = span(c.sleeps); }
      }
      if (!["lying", "tensing", "leaping", "missed", "holding"].includes(state) && near < 3.6) vel.add(v.set(pos.x - duck.x, 0, pos.z - duck.z).multiplyScalar((3.6 - near) * 40 * dt / (near + 0.1))); // never on top of you
      for (const o of others(beast)) { const far = Math.hypot(pos.x - o.pos.x, pos.z - o.pos.z); if (!["lying", "leaping", "holding"].includes(state) && far < 4.4) vel.add(v.set(pos.x - o.pos.x, 0, pos.z - o.pos.z).multiplyScalar((4.4 - far) * 14 * dt / (far + 0.1))); } // they keep out of each other's way
      if (vel.lengthSq() > 0.4) heading += angle(heading, Math.atan2(vel.x, vel.z)) * (1 - Math.exp(-7 * dt));
      const flies = state === "leaping", holds = state === "holding", [bw, bd] = level.desk; if (state === "lying") vel.set(0, 0, 0); pos.addScaledVector(vel, dt); if (!holds) { pos.x = THREE.MathUtils.clamp(pos.x, 1.5 - bw / 2, bw / 2 - 1.5); pos.z = THREE.MathUtils.clamp(pos.z, 1.5 - bd / 2, bd / 2 - 1.5); } // never off the bench
      if (!flies && !holds) pos.y = damp(pos.y, nav.heightAt(pos.x, pos.z), 9, dt);
      // Fingers: each stays where it stands until the hand has moved on, then it jumps ahead
      const speed = vel.length(); let busy = fingers.filter((f) => f.step < 1).length;
      const order = [...fingers].sort((a, b) => b.foot.distanceToSquared(spot(b, v)) - a.foot.distanceToSquared(spot(a, w)));
      if (flies || holds) for (const f of fingers) { // in the air it opens wide. On you, the fingers close around you and touch the bench
        spot(f, f.foot); if (holds) { v.copy(f.foot).sub(duck).setY(0).normalize().multiplyScalar(1.45 + 0.12 * Math.sin(squeeze * 9 + f.i)); f.foot.copy(duck).add(v); f.foot.y = duck.y + 0.25; } else f.foot.y += 0.5;
        f.step = 1; f.tap = 0;
      } else for (const f of order) {
        spot(f, v); if (speed > 0.5) v.addScaledVector(vel, 0.075);
        if (f.step >= 1) { if (f.foot.distanceTo(v) > (speed > 0.5 ? 0.62 : 0.14) * S && busy < 3) { f.step = 0; f.from.copy(f.foot); busy++; } }
        else { f.step = Math.min(1, f.step + dt / (speed > 0.5 ? 0.095 : 0.2)); f.foot.lerpVectors(f.from, v, f.step); f.foot.y = v.y + Math.sin(f.step * Math.PI) * 0.6 * S * high; if (f.step === 1) { tell?.("hand", "step", f.foot); bob = 0.12; if (R() < 0.35) blood.mark(f.foot.x, pos.y, f.foot.z, 0.28 + R() * 0.2); } }
        f.tap = Math.max(0, f.tap - dt * 5);
      }
      // The open wrist drips, and leaves a thin line behind
      v.set(0.03, 0, -2.6).multiplyScalar(S).applyAxisAngle(up.set(0, 1, 0), heading).add(pos);
      if ((dragged += speed * dt) > 0.42) { dragged = 0; blood.mark(v.x, pos.y, v.z, 0.8 + R() * 0.3, 0.15 + R() * 0.2, Math.atan2(vel.x, vel.z) - Math.PI / 2); }
      if ((dripIn -= dt) < 0) { dripIn = high > 0.5 ? 0.12 + R() * 0.4 : 1.5 + R() * 3; blood.drop(v.setY(pos.y + (0.5 + high * 1.1) * S)); }
      const lies = high < 0.2, clear = near > 2.6 && !flies && !holds; solid.put(pos.x, pos.y + (lies ? 0.45 : 1.2) * S, pos.z, heading, clear);
    },
    draw(dt, t) {
      bob = damp(bob, 0, 12, dt); lean = damp(lean, THREE.MathUtils.clamp(vel.length() * 0.03, 0, 0.22), 6, dt);
      rig.root.position.copy(pos); rig.root.rotation.y = heading; rig.clear();
      const k = ease(high, 0, 1), sway = vel.length() * 0.012;
      rig.shift.set(Math.sin(t * 17) * sway, lerp(-0.62, 0.62, k) - bob + Math.sin(t * 1.7) * 0.02, 0);
      rig.turn("palm", q.setFromEuler(eu.set(lerp(0.02, -0.1 + lean, k), 0, Math.sin(t * 13) * sway * 2 + 0.05 * k)));
      rig.turn("wrist", q.setFromEuler(eu.set(lerp(-0.12, 0.34 + Math.sin(t * 9) * sway * 3, k), Math.sin(t * 11) * sway * 4, 0))); // the wrist hangs and wags
      for (const f of fingers) {
        v.copy(f.foot).sub(pos).applyAxisAngle(up.set(0, 1, 0), -heading).divideScalar(S); v.y += Math.sin(f.tap * Math.PI) * (0.25 + 0.4 * high);
        w.set(v.x * 0.12, 1, f.name === "thumb" ? -0.1 : 0.1); rig.reach(`${f.name}1`, `${f.name}2`, f.end, v, w);
      }
      rig.gape.value = 0.03 * (0.5 + 0.5 * Math.sin(t * 5.2)) * (0.4 + k); // the muscle in the tear still works
      rig.apply();
    },
  };
  beast.reset(); return beast;
}
