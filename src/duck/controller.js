import * as THREE from "three";
import { RAPIER, GROUP } from "../core/physics.js";

const COYOTE = 0.1, BUFFER = 0.13; // small timing forgiveness so hops never feel ignored
const HALF = 0.8;                  // half the duck's height

export function createController(physics, spawn, c) {
  const body = physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic().lockRotations().setCcdEnabled(true).setCanSleep(false));
  physics.createCollider(
    RAPIER.ColliderDesc.roundCylinder(HALF - 0.25, 0.68, 0.25).setTranslation(0, HALF, 0).setMass(c.weight)
      .setFriction(0).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min).setCollisionGroups(GROUP.duck), body);
  const feeler = new RAPIER.Ball(0.55), down = { x: 0, y: -1, z: 0 }, still = { x: 0, y: 0, z: 0, w: 1 };

  const pos = new THREE.Vector3(), from = new THREE.Vector3(), at = new THREE.Vector3();
  const vel = new THREE.Vector3(), before = new THREE.Vector3();
  const state = { pos, vel, at, heading: 0, grounded: true, speed: 0, push: 0, side: 0, vy: 0 };
  let coyote = 0, buffer = 0, canFlap = true, events = [];

  const api = {
    state, body,
    hop() { buffer = BUFFER; },
    takeEvents() { const e = events; events = []; return e; },
    reset() {
      body.setTranslation({ x: spawn.at[0], y: 0.05, z: spawn.at[1] }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      state.heading = THREE.MathUtils.degToRad(spawn.turn);
      pos.set(spawn.at[0], 0.05, spawn.at[1]);
      from.copy(pos); at.copy(pos); vel.set(0, 0, 0);
      coyote = buffer = 0; canFlap = true; events = [];
    },
    place(x, z, heading) { // somewhere else at once, standing still
      api.reset();
      body.setTranslation({ x, y: 0.05, z }, true);
      state.heading = heading; pos.set(x, 0.05, z); from.copy(pos); at.copy(pos);
    },
    bounce(v) { const l = body.linvel(); body.setLinvel({ x: l.x, y: v, z: l.z }, true); canFlap = true; },
    // want: direction to walk in, length 0 to 1.
    step(dt, want, speed, phase) {
      from.copy(pos);
      vel.copy(body.linvel());
      before.copy(vel);
      const p = body.translation();
      const hit = physics.castShape({ x: p.x, y: p.y + HALF, z: p.z }, still, down, feeler, 0, 0.4, true, undefined, undefined, undefined, body);
      const wasGrounded = state.grounded;
      state.grounded = !!hit && vel.y < 3;
      if (state.grounded && !wasGrounded && state.vy < -4) events.push({ type: "land", force: -state.vy });

      coyote = state.grounded ? COYOTE : coyote - dt;
      if (state.grounded) canFlap = true;
      buffer -= dt;
      if (buffer > 0 && coyote > 0) {
        vel.y = c.hop;
        coyote = buffer = 0;
        state.grounded = false;
        events.push({ type: "hop" });
      } else if (buffer > 0 && canFlap && !state.grounded) {
        vel.y = c.flap;
        buffer = 0;
        canFlap = false;
        events.push({ type: "flap" });
      }

      // Each waddle step gives a little shove, so the walk has a pulse.
      const moving = want.lengthSq() > 0;
      const surge = 1 + (state.grounded ? 0.12 * Math.cos(phase * 2) : 0);
      const grip = (moving ? c.accel : c.brake) * (state.grounded ? 1 : c.airControl);
      const blend = 1 - Math.exp(-grip * dt);
      vel.x += (want.x * speed * surge - vel.x) * blend;
      vel.z += (want.z * speed * surge - vel.z) * blend;
      if (vel.y < 0 && !state.grounded) vel.y -= 9 * dt; // fall a bit faster than you rise
      body.setLinvel(vel, true);

      if (moving) {
        const diff = Math.atan2(want.x, want.z) - state.heading;
        state.heading += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-c.turnSpeed * dt));
      }
      const ax = (vel.x - before.x) / dt, az = (vel.z - before.z) / dt, s = Math.sin(state.heading), k = Math.cos(state.heading);
      state.push = ax * s + az * k;
      state.side = ax * k - az * s;
    },
    afterStep() {
      pos.copy(body.translation());
      vel.copy(body.linvel());
      state.vy = vel.y;
      state.speed = Math.hypot(vel.x, vel.z);
    },
    draw(blend) { at.copy(from).lerp(pos, blend); },
  };
  api.reset();
  return api;
}
