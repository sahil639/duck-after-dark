import * as THREE from "three";
import { stumps } from "./wound.js";
import { nightDuck } from "./night.js";
import { bunny, panda, capybara } from "./critters.js";

const LOOKS = { night: nightDuck, bunny, panda, capybara };

// How every duck moves. What it looks like comes from LOOKS, and can be swapped at any time with wear().
export function createDuck() {
  const root = new THREE.Group(), made = {};
  let look = null;
  const { damp } = THREE.MathUtils;
  let phase = 0, stride = 0, air = 0, pitch = 0, roll = 0, squash = 0, squashV = 0, flapT = 0, beakOpen = 0, sad = 0, bored = 0, blink = 2, slumped = 0;
  const api = {
    root,
    get head() { return look.head; },
    get cut() { return look.cut; },
    get neck() { return look.neck; },
    get hat() { return look.hat; }, // an empty spot on top of the head
    wear(name) {
      if (!LOOKS[name]) name = "night";
      look = made[name] ??= LOOKS[name]();
      if (!look.dressed) { look.dressed = true; look.caps.forEach((c, i) => { const g = stumps(i ? -1 : 1); g.position.y = look.cut; c.add(g); }); }
      if (!look.hat) { look.hat = new THREE.Group(); look.hat.position.y = look.top - look.neck; look.head.add(look.hat); } // hats go in here, and follow the head
      look.root.traverse((o) => o.layers.enable(1)); // the water shows it too
      root.clear(); root.add(look.root);
      api.split(false);
    },
    get phase() { return phase; },
    get blinking() { return blink < 0; },
    // top: how bright the head is, once it has its own light
    setGlow(level, isOff, colour, top) { look.setGlow(level, isOff, colour, top); },
    eyeLight(v) { look.eyeLight(v); }, // the last glow behind its eyes
    get crown() { return look.crown; },
    get trunk() { return look.body; },
    get height() { return look.tall ?? look.top; },
    // Positive stretches tall (hop), negative squashes flat (landing).
    bounce(v) { squashV += v; },
    flap() { flapT = 1; },
    quack() { beakOpen = 1; squashV += 3; },
    hurt() { sad = 1; beakOpen = 1; squashV -= 7; },
    split(on) {
      const { head, body, low, crown, caps, neck } = look;
      (on ? look.root : body).add(head); // once cut, it no longer follows the body
      low.value = on ? -1 : 0;
      crown.visible = on;
      caps.forEach((c) => (c.visible = on));
      head.position.set(0, neck, 0);
      head.rotation.set(0, 0, 0);
      head.scale.setScalar(1);
      look.eyeLight(0);
      slumped = 0;
    },
    slump(k) { slumped = k; },
    // fear: 0 calm to 1 terrified
    animate(dt, t, m, c, fear = 0) {
      const k = Math.min(m.speed / c.speed, 1.5);
      stride = damp(stride, m.grounded ? Math.min(k, 1.2) : 0, 10, dt);
      air = damp(air, m.grounded ? 0 : 1, 14, dt);
      phase += (m.grounded ? m.speed : 3) * c.stepRate * dt;
      flapT = Math.max(0, flapT - dt * 2.5);
      // Lean into speed changes and turns, so weight shows.
      pitch = damp(pitch, THREE.MathUtils.clamp(m.push * 0.013, -0.3, 0.3) + 0.06 * k * (1 - air) - m.vy * 0.018 * air, 9, dt);
      roll = damp(roll, THREE.MathUtils.clamp(-m.side * 0.012, -0.28, 0.28), 9, dt);
      squashV += (-squash * 260 - squashV * 15) * dt;
      squash = THREE.MathUtils.clamp(squash + squashV * dt, -0.35, 0.3);

      const s = Math.sin(phase), breathe = Math.sin(t * (2.2 + fear * 7)) * (0.012 + fear * 0.01);
      const shiver = Math.sin(t * 62) * 0.035 * fear * (1 - stride * 0.6);
      sad = Math.max(0, sad - dt * 0.9);
      // Left alone, it looks around. Then it looks around again.
      bored = m.speed > 0.4 || !m.grounded ? 0 : bored + dt;
      const peek = Math.max(0, Math.sin((bored - 3) * 0.8)) * (bored > 3 ? 1 : 0), turnTo = Math.sign(Math.sin((bored - 3) * 0.4));
      const { body } = look;
      body.rotation.set(pitch + sad * 0.28 + slumped * 0.5, Math.cos(phase) * 0.09 * stride + peek * turnTo * 0.5 + shiver, s * c.waddle * stride + roll + shiver + peek * 0.07 + slumped * 0.22);
      beakOpen = damp(beakOpen, 0, 7, dt);
      blink -= dt;
      if (blink < -0.12) blink = (fear > 0.5 ? 0.6 : 2) + Math.random() * 3;
      const shut = blink < 0 ? 0.1 : 1 + fear * 0.25;
      const beat = Math.sin(t * 42) * 0.55 * Math.max(flapT, air * 0.45);
      const { lift } = look.pose({ dt, beakOpen, shut, stride, phase, air, beat, step: s });
      body.position.y = lift + Math.abs(s) * 0.09 * stride + slumped * 0.19; // tips over without sinking into the desk
      const tall = 1 + breathe * 1.6 + squash, wide = 1 / Math.sqrt(tall);
      body.scale.set(wide, tall, wide);
    },
  };
  api.wear("night");
  return api;
}
