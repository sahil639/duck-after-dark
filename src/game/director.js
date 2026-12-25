import * as THREE from "three";
import { settings } from "../core/settings.js";

const TEXTS = ["i can see your light", "why are you still up", "behind the mug", "nice quack", "it is under the keys", "turn it off"];
const between = ([a, b]) => a + Math.random() * (b - a);

// Decides when to scare you and when to leave you alone. quiet, then tension, then peak, then quiet again.
export function createDirector(c, { world, audio, hud, postits, scene }) {
  const glare = new THREE.PointLight("#a9c8ff", 0, 26, 1.3);
  scene.add(glare);
  const screen = world.find("monitor").group.getObjectByName("screen"), notice = world.find("phone").group.getObjectByName("notice");
  const mug = world.find("mug"), phone = world.find("phone"), v = new THREE.Vector3();
  let stage = "quiet", left = 0, scareIn = 0, called = false, age = 0, screenFor = 0, phoneFor = 0, last = null, texts = [], farIn = 6;

  const enter = (s) => { stage = s; left = between(c[s]); called = false; if (s === "quiet") { postits.dismiss(); scareIn = 4 + Math.random() * 8; } };
  const scares = {
    mug: (duck) => {
      const p = mug.body.translation();
      if (!mug.body.isEnabled() || Math.hypot(p.x - duck.x, p.z - duck.z) < 5) return false;
      const a = Math.random() * 6.28, m = mug.body.mass();
      mug.body.applyImpulseAtPoint({ x: Math.cos(a) * 9 * m, y: 2 * m, z: Math.sin(a) * 9 * m }, { x: p.x, y: p.y + 3.4, z: p.z }, true);
      audio.play("thud", { at: p, gain: 1.2, echo: 1, delay: 0.3 });
      audio.play("bump", { at: p, gain: 1, rate: 1.6, echo: 1, delay: 0.42 });
      return true;
    },
    monitor: () => {
      screenFor = 1.5;
      audio.play("static", { at: v.set(0, 8, -9), gain: 0.7 });
      return true;
    },
    phone: () => {
      if (!phone.body.isEnabled()) return false;
      if (!texts.length) texts = [...TEXTS, ...(settings.name.trim() ? [`hello ${settings.name.trim().toLowerCase()}`] : [])].sort(() => Math.random() - 0.5);
      phoneFor = 4;
      const p = phone.body.translation();
      for (const d of [0, 0.75]) audio.play("buzz", { at: p, gain: 0.9, delay: d });
      hud.say(`Unknown: ${texts.pop()}`, 3.6);
      return true;
    },
  };
  const api = {
    get stage() { return stage; },
    get awake() { return age > c.grace; },
    get heat() { return stage === "peak" ? 1 : stage === "tension" ? 0.5 : 0; },
    reset() { age = 0; screenFor = phoneFor = 0; last = null; enter("quiet"); left = c.grace + 4; },
    scare(name, duck) { return scares[name](duck); },
    // Every object you take wakes the desk a little more.
    found(n) {
      age = Math.max(age, c.grace);
      if (stage === "quiet") enter(n >= 3 ? "peak" : "tension");
      else if (stage === "tension") { if (n >= 3) enter("peak"); else called = false; }
    },
    hurt() { if (stage === "peak") left = Math.min(left, 3); }, // you paid for it, so it lets go sooner
    step(dt, x, run) {
      age += dt;
      left -= dt;
      if (run.finale) { if (stage !== "peak") enter("peak"); left = 9; }
      if (left <= 0) enter({ quiet: "tension", tension: "peak", peak: "quiet" }[stage]);
      if (stage !== "quiet" && !called) {
        called = true;
        const n = stage === "tension" ? 2 + Math.floor(run.found.size / 2) : 4 + run.found.size;
        postits.call(run.finale ? 8 : n - postits.out, x.duck.pos);
      }
      if (stage === "peak" && !run.finale && left % 5 < dt) x.noises.push({ x: x.duck.pos.x + (Math.random() - 0.5) * 9, z: x.duck.pos.z + (Math.random() - 0.5) * 9, loud: 40 }); // a hint for the crawler
      if (stage === "quiet" && api.awake) {
        scareIn -= dt;
        if (scareIn < 0) {
          const name = Object.keys(scares).filter((k) => k !== last)[Math.floor(Math.random() * 2)];
          if (scares[name](x.duck.pos)) last = name;
          scareIn = 11 + Math.random() * 10;
        }
      }
      farIn -= dt;
      if (farIn < 0) {
        const a = Math.random() * 6.28;
        audio.play("whisper-far", { at: v.set(x.duck.pos.x + Math.cos(a) * 9, 2, x.duck.pos.z + Math.sin(a) * 9), gain: 0.35, rate: 0.75, reverse: Math.random() < 0.6, echo: 1 });
        farIn = 24 + Math.random() * 22;
      }
    },
    draw(dt, t, calm) {
      screenFor = Math.max(0, screenFor - dt);
      phoneFor = Math.max(0, phoneFor - dt);
      const on = screenFor > 0 && (calm || Math.sin(t * 53) + Math.sin(t * 31) > -0.7), ring = phoneFor > 0;
      if (screen) screen.visible = on;
      if (notice) notice.visible = ring;
      if (on) { glare.position.set(0, 7, -7); glare.intensity = 40; }
      else if (ring) { glare.position.copy(phone.body.translation()).setY(phone.body.translation().y + 1.6); glare.intensity = 5; }
      else glare.intensity = 0;
    },
  };
  return api;
}
