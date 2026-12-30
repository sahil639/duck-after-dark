import * as THREE from "three";
import { RAPIER } from "../core/physics.js";
import { eyeball } from "../world/vessels.js";
import { createRig, createBody, angle } from "./rig.js";

// The Stitched Frog (image 7). On its tray it is only a specimen. Off its tray nothing works the way it should: it hops in jerks, and the thread gives a little every time.
// Its eyes are broken, so it hunts by sound: running, landing, quacking. It leaps at where it heard you, so step aside. Every sound or scare can listen to tell(what, place).
const { damp, lerp, clamp, smoothstep: ease } = THREE.MathUtils, R = Math.random, span = ([a, b]) => a + R() * (b - a);
const HAND = [2.35, 0.42, 1.75], FOOT = [2.45, 0.42, -2.55];
export function createStitchedFrog(c, { level, nav, scene, physics, blood, tell, others }) {
  const rig = createRig("stitchedFrog", "frog", { rough: 0.28, coat: 0.8 }); if (!rig) return null;
  const { at: [hx, hz], turn: ht, y: hy = 0 } = level.lairs.frog, home = new THREE.Vector3(hx, hy, hz), bed = ht * Math.PI / 180, S = c.size, solid = createBody(physics, RAPIER.ColliderDesc.cylinder(0.95 * S, 1.75 * S));
  nav.ignore.add(solid.body.handle);
  const eyes = rig.own ? [[-0.86, 2.66, 1.8, 0.4, "#a8841c", 0.5], [0.92, 2.58, 1.7, 0.29, "#6a7a86", -0.7]].map(([x, y, z, r, color, off]) => { const e = eyeball(r, color); rig.attach(e, "body", x, y, z); return { e, off, rest: e.quaternion.clone(), look: new THREE.Vector2(off, 0.5) }; }) : []; // two eyes from two animals
  const pos = home.clone(), from = new THREE.Vector3(), to = new THREE.Vector3(), goal = new THREE.Vector3(), way = new THREE.Vector3(), v = new THREE.Vector3(), pole = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), eu = new THREE.Euler();
  const limbs = [["armL", 1, HAND], ["armR", -1, HAND], ["legL", 1, FOOT], ["legR", -1, FOOT]].map(([name, s, [x, y, z]], i) => ({ name, s, leg: i > 1, foot: name.slice(0, 3) === "arm" ? `hand${name[3]}` : `foot${name[3]}`, end: new THREE.Vector3(x * s, y, z), at: new THREE.Vector3(), late: i === 2 ? 0.16 : 0 }));
  let state = "lying", wait = 0, phase = "sit", t0 = 0, heading = bed, aim = bed, field = null, hops = 0, awake = 0, low = 0, tear = 0, jaw = 0, wantJaw = 0, roll = 0, wantRoll = 0, pitch = 0, twitch = 3, near = 99, air = 0, long = 0.4, noticed = 0, back = false, quiet = 99, fed = 0, strike = false, hit = false;
  const heard = new THREE.Vector3();
  scene.add(rig.root); rig.root.scale.setScalar(S);
  const plant = (l) => l.at.copy(l.end).multiplyScalar(S).applyAxisAngle(up, heading).add(pos), say = (what) => tell?.("frog", what, pos);
  const spill = (n, speed) => { for (let i = 0; i < n; i++) blood.drop(v.set((R() - 0.5) * 2, 1.6, (R() - 0.5) * 2.6).multiplyScalar(S).applyAxisAngle(up, heading).add(pos), speed); };
  const floor = (x, z) => (Math.hypot(x - hx, z - hz) < 1.2 ? hy : nav.heightAt(x, z));
  const next = (duck) => { // where to jump
    strike = false; const far = Math.hypot(heard.x - pos.x, heard.z - pos.z);
    if (!back && !fed && quiet < c.forgets && far < c.leap) for (let k = 1; k > 0.3; k -= 0.15) { const x = pos.x + (heard.x - pos.x) * k, z = pos.z + (heard.z - pos.z) * k; if (nav.free(x, z)) { to.set(x, floor(x, z), z); aim = Math.atan2(heard.x - pos.x, heard.z - pos.z); if (phase !== "crouch") say("aim"); strike = true; return true; } }
    const left = Math.hypot(goal.x - pos.x, goal.z - pos.z); if (back && left < c.hop) { if (Math.hypot(home.x - duck.x, home.z - duck.z) < c.keeps) return false; to.copy(home); aim = left > 0.5 ? Math.atan2(goal.x - pos.x, goal.z - pos.z) : bed; return true; }
    field = nav.field(goal, field); nav.steer(field, pos, goal, way); const a = Math.atan2(way.x, way.z);
    for (const off of [0, 0.35, -0.35, 0.8, -0.8, 1.4, -1.4, 2.4]) for (const l of [c.hop, c.hop * 0.6]) { const h = a + off + (R() - 0.5) * 0.3, x = pos.x + Math.sin(h) * l, z = pos.z + Math.cos(h) * l; if (nav.free(x, z) && Math.hypot(x - duck.x, z - duck.z) > c.keeps && !others(beast).some((o) => Math.hypot(x - o.pos.x, z - o.pos.z) < 4.2)) { to.set(x, floor(x, z), z); aim = h; return true; } }
    return false;
  };
  const beast = {
    root: rig.root, kind: "frog", pos, get state() { return state !== "lying" && !back && !fed && quiet < c.forgets ? "chase" : "idle"; }, get active() { return state !== "lying" && !back && !fed; }, get doing() { return state === "lying" ? state : phase; },
    reset() { state = "lying"; phase = "sit"; wait = span(c.sleeps); pos.copy(home); heading = aim = bed; awake = low = tear = roll = wantRoll = pitch = noticed = air = 0; jaw = wantJaw = -0.3; back = strike = hit = false; quiet = 99; fed = 0; limbs.forEach(plant); },
    wake() { if (state === "lying") { wait = 0; noticed = 9; } },
    step(dt, x) {
      const duck = x.duck.pos; near = Math.hypot(duck.x - pos.x, duck.z - pos.z); wait -= dt; t0 += dt; quiet += dt; fed = Math.max(0, fed - dt);
      if (x.awake && !fed) {
        let loud = x.finale && quiet > 0.8; if (loud) heard.set(duck.x, 0, duck.z);
        for (const n of x.noises) if (Math.hypot(n.x - pos.x, n.z - pos.z) < n.loud * (state === "lying" ? c.sleepy : 1)) { heard.set(n.x, 0, n.z); loud = true; }
        if (state !== "lying" && near < c.close && (x.duck.speed ?? 0) > 1.5) { heard.set(duck.x, 0, duck.z); loud = true; } // this close it even hears you walk
        if (loud) { if (quiet > c.forgets) { say("heard"); x.heard?.(); } quiet = 0; back = false; hops = Math.max(hops, 3); if (state === "lying" && noticed > -3) wait = Math.min(wait, 0.35); }
      }
      if (state === "lying") {
        noticed = near < c.notice ? noticed + dt : Math.max(0, noticed - dt);
        if ((twitch -= dt) < 0) { twitch = 3 + R() * 7; low = 0.12; tear = Math.max(tear, 0.05); say("twitch"); } // one leg kicks, like they do
        if (wait < 0 || noticed > c.stare) { state = "up"; phase = "sit"; wait = 0.9; hops = Math.round(span(c.hops)); back = false; wantJaw = 0.25; say("wake"); }
      } else {
        awake = Math.min(1, awake + dt * 1.8);
        if (phase === "sit") {
          if (wait < 0) {
            if (!back && hops <= 0) { back = true; goal.copy(home); } if (!back) goal.copy(quiet < c.forgets ? heard : duck);
            if (back && pos.distanceTo(home) < 0.4) { heading += angle(heading, bed) * (1 - Math.exp(-6 * dt)); if (Math.abs(angle(heading, bed)) < 0.05) { heading = bed; pos.copy(home); limbs.forEach(plant); state = "lying"; wait = span(c.sleeps); noticed = -6; wantJaw = -0.3; wantRoll = 0; say("lie"); } }
            else if (next(duck)) { phase = "crouch"; t0 = 0; wantJaw = -0.2; say("crouch"); } else { wait = 0.6; wantJaw = 0.3; hops--; }
          } else if (wait > 0.3 && R() < dt * 0.8) { wantJaw = 0.1 + R() * 0.45; say("croak"); }
        } else if (phase === "crouch") {
          const s = Math.floor(t0 * 11) / 11; heading += angle(heading, aim) * (s > 0.08 ? 1 - Math.exp(-16 * dt) : 0); low = damp(low, 0.55, 14, dt); // turns in little jerks
          if (strike && t0 > 0.28 && t0 - dt <= 0.28) { heard.x += x.duck.vel.x * c.leads; heard.z += x.duck.vel.z * c.leads; if (!next(duck)) strike = false; } // one last correction, then it is committed
          if (t0 > (strike ? c.warns : 0.42)) { phase = "air"; t0 = 0; from.copy(pos); long = 0.34 + from.distanceTo(to) * 0.035; say("hop"); wantJaw = 0.35; limbs.forEach((l) => { l.was = l.at.clone(); }); }
        } else if (phase === "air") {
          const k = Math.min(1, t0 / long), dx = to.x - duck.x, dz = to.z - duck.z, d = Math.hypot(dx, dz) || 1; if (d < c.keeps && !strike) { to.x += dx / d * (c.keeps - d); to.z += dz / d * (c.keeps - d); to.y = floor(to.x, to.z); } // you moved: it swerves
          pos.lerpVectors(from, to, k); pos.y += Math.sin(k * Math.PI) * c.high; low = damp(low, -0.15, 20, dt); pitch = lerp(-0.5, 0.32, ease(k, 0.1, 0.95)); air = k; wantRoll = back ? 0 : 0.14;
          if (strike && !hit && k > 0.75 && Math.hypot(pos.x - duck.x, pos.z - duck.z) < c.reach && Math.abs(duck.y - pos.y) < 2 && x.hurt("frog", c.bite, pos)) hit = true;
          if (k >= 1) { if (hit) { hit = false; fed = c.fed; quiet = 99; back = true; goal.copy(home); } phase = "land"; t0 = 0; pos.copy(to); air = 0; limbs.forEach(plant); low = 0.75; tear = 0.16; wantJaw = 0.5; wantRoll = (R() - 0.5) * 0.4; hops--; spill(7, 3.4); blood.mark(pos.x, pos.y, pos.z, 1.6 + R(), 1 + R() * 0.6); say("land"); say("tear"); }
        } else if (phase === "land") { low = damp(low, 0.1, 5, dt); if (t0 > 0.34) { phase = "sit"; wait = quiet < c.forgets ? 0.25 + R() * 0.35 : R() < 0.3 ? 0.08 : span(c.rests); wantRoll *= 0.4; } }
      }
      if (state === "lying") awake = Math.max(0, awake - dt * 1.2);
      if (state !== "lying" && R() < dt * 1.6) blood.drop(v.set((R() - 0.5) * 1.4, 0.7, 0.9).multiplyScalar(S).applyAxisAngle(up, heading).add(pos));
      const touch = 1.75 * S + 0.93; firm = phase !== "air" && near > (firm ? touch - 0.4 : touch + 0.1); // solid, unless it came down on you
      solid.put(pos.x, pos.y + 0.95 * S, pos.z, heading, firm);
    },
    draw(dt, t) {
      const flying = phase === "air" && state !== "lying", jerk = state !== "lying" && phase === "crouch" ? Math.sin(t * 60) * 0.03 : 0;
      if (phase === "sit") low = damp(low, 0, 6, dt); if (!flying) pitch = damp(pitch, 0, 12, dt); roll = damp(roll, wantRoll, 9, dt); jaw = damp(jaw, wantJaw, 12, dt); tear = damp(tear, 0, 2.4, dt); if (wantJaw > 0.2 && phase !== "air") wantJaw = Math.max(0.02, wantJaw - dt * 0.7);
      rig.root.position.copy(pos); rig.root.rotation.y = heading; rig.clear();
      const breath = Math.sin(t * (awake > 0.5 ? 6 : 1.3)) * 0.025, sag = lerp(-0.42, 0.12, awake);
      rig.shift.set(jerk, sag - low * 0.75 + breath, jerk * 0.6);
      rig.turn("body", q.setFromEuler(eu.set(pitch + jerk - awake * 0.06, 0, roll + (1 - awake) * 0.07)));
      rig.turn("jaw", q2.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(pole.set(1, 0, 0), jaw)));
      for (const l of limbs) {
        v.copy(l.at).sub(pos).applyAxisAngle(up, -heading).divideScalar(S); let fly = 0;
        if (flying) { // legs trail behind, arms fold and then reach out. One leg is always late
          const k = clamp(air - l.late, 0, 1); fly = Math.sin(Math.min(1, k * 1.15) * Math.PI);
          pole.set(l.end.x * (l.leg ? 0.75 : 0.8), l.leg ? 0.6 : 0.7, l.leg ? -4.3 : -0.4); v.copy(l.end).lerp(pole, ease(fly, 0, 0.8)); if (k < 0.25 && l.was) v.lerp(pole.copy(l.was).sub(pos).applyAxisAngle(up, -heading).divideScalar(S), 1 - k * 4);
        } else if (state === "lying" && l.name === "legL") v.z -= low * 2;
        rig.reach(`${l.name}1`, `${l.name}2`, l.end, v, l.leg ? pole.set(l.s * 0.7, 0.9, 1) : pole.set(l.s, 0.5, -0.5));
        const n = rig.by[l.foot], low2 = rig.by[`${l.name}2`]; if (n && low2) rig.turn(l.foot, q2.identity().slerp(low2.turn, fly * 0.85)); // feet stay flat on the ground
      }
      rig.gape.value = tear * 1.1 + 0.012 * (1 + Math.sin(t * 2.3));
      rig.apply();
      for (const { e, rest, look, off } of eyes) { // asleep they point anywhere. Awake, or when you come too close, both find you
        const found = awake > 0.4 || noticed > 0.8; if (found && duckAt) { v.copy(duckAt).sub(pos).applyAxisAngle(up, -heading); look.lerp(pole.set(clamp(Math.atan2(v.x, v.z), -1.1, 1.1), 0.1, 0), 1 - Math.exp(-(9 + off * 6) * dt)); } else look.set(damp(look.x, off, 2, dt), damp(look.y, -0.7, 2, dt));
        e.quaternion.copy(rest).multiply(q.setFromEuler(eu.set(look.y, look.x, 0, "YXZ"))); }
    },
  };
  let duckAt = null, firm = true; const step = beast.step; beast.step = (dt, x) => { duckAt = x.duck.pos; step(dt, x); };
  beast.reset(); return beast;
}
