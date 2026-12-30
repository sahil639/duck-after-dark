import * as THREE from "three";
import { examinerBody } from "../boss/examiner-body.js";

// The Examiner: the microscope on the lab bench, awake and grown huge. It has the same buttons as the Hatchling (monsters/hatchling.js),
// so the scares, the death scene and the boss fight can use either of them. Its body: boss/examiner-body.js
const { damp, lerp, clamp, smoothstep } = THREE.MathUtils, AMBER = new THREE.Color("#ffc890");
// pitch = tips over forwards (on its front feet) or backwards (on its heel), lean = only the arm, roll = on one side, rise = off the ground, back = slides back, slide = the head goes up and down, open = its mouth, nod = pushes its head at you
export const STILL = { pitch: 0, lean: 0, roll: 0, rise: 0, back: 0, slide: 0, open: 0.7, shut: 0, wide: 0, turn: 0 };
const CLIPS = { // poses that play by themselves, for the scares. t = seconds
  idle: (t) => ({ pitch: 0.03 * Math.sin(t * 0.9), lean: 0.03 * Math.sin(t * 0.7 + 1), roll: 0.015 * Math.sin(t * 0.6), slide: 0.12 * Math.sin(t * 1.3), open: 0.62 + 0.12 * Math.sin(t * 1.6) }),
  tilt: (t) => ({ pitch: 0.16 * smoothstep(t, 0, 1), lean: 0.14 * smoothstep(t, 0.2, 1.3), roll: 0.16 * smoothstep(t, 0.4, 1.6) + 0.01 * Math.sin(t * 9), slide: -0.4 * smoothstep(t, 0.8, 1.8), open: 0.6 }),
  lunge: (t) => ({ pitch: lerp(-0.12, 0.42, smoothstep(t, 0, 0.35)), lean: 0.12 * smoothstep(t, 0.1, 0.4), slide: 0.3 * Math.sin(t * 34) * Math.exp(-t * 2), roll: 0.05 * Math.sin(t * 27), open: 1.15, wide: 1 }),
  step: (t) => ({ roll: 0.09 * Math.sin(t * 3.4), pitch: 0.04 * Math.sin(t * 6.8), open: 0.5 }),
};

export function createExaminer(c, { scene, audio }) {
  const body = examinerBody(), { root, hop, head, rack, spin } = body, eyesAt = new THREE.Vector3(), headAt = new THREE.Vector3(), front = new THREE.Vector3(), gaze = new THREE.Vector3(); // gaze = between its two big eyes
  root.visible = false; scene.add(root);
  root.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial) { o.castShadow = !o.userData.noShadow; o.receiveShadow = true; } });
  const breath = audio.loop("beast", { echo: 1.2 }), pose = { ...STILL }, want = { ...STILL }, tint = new THREE.Color();
  let ready = false, ember = 0, glow = 0, speed = 3, walk = null, loud = 0, clip = null, age = 0, rate = 1, once = false, ease = 7, mine = false, form = 0, target = null, turnV = 0.25, tick = 0, clock = 0, was = 1;
  const api = {
    root, gaze, head: headAt, body, pose, want, glints: [], clips: {}, face: null, kind: "examiner", height: 16, burnt: 0,
    // Where the camera should look for each full-screen scare, and what the death scene needs to know
    spots: { face: [0, 10.4, 8.6], swallow: [0, 3, 4.8], slam: [[0, 10.2, 8], [0, 7.6, 7.2]], mouth: [0, 2.1, 3.4], from: [0, 3, 2] },
    jawShut: new THREE.Euler(-0.2, 0, 0), headUp: new THREE.Euler(0, 0, 0),
    get ready() { return ready; }, get here() { return root.visible; }, get ember() { return ember; }, get eyes() { return body.eyes; },
    get form() { return form; }, set form(k) { if (k !== form) { form = k; body.form(k); } }, // 0 = as it was made, 1 = what it becomes. Anything in between while it changes
    get fed() { return 0; }, set fed(v) { for (const m of teeth) m.color.setRGB(0.55 - 0.1 * v, 0.46 * (1 - v * 0.75), 0.28 * (1 - v * 0.85)); },
    get tips() { return body.tips; },
    async load() { audio.load("jump-1", "jump-2", "jump-3", "jump-4", "jump-5", "jump-6", "roar"); ready = true; },
    async dress() {},
    // at: where it stands. look: what it faces. glow: how brightly its lamp burns
    show(at, look, { glow: g = 1, sink = 0, clip: n = "idle", now = false, clipFrom = 0, form: k = 0, held = false } = {}) {
      root.position.set(at.x, at.y - sink, at.z); root.rotation.set(0, Math.atan2(look.x - at.x, look.z - at.z), 0); root.visible = true;
      api.form = k; glow = g; ember = now ? g : 0; speed = 1.6; walk = null; mine = held; target = look.isVector3 ? look : null;
      Object.assign(want, STILL); api.play(n, { from: clipFrom }); if (clip) Object.assign(want, CLIPS[clip](age)); Object.assign(pose, want);
      for (const e of body.eyes) { e.shut = 0; e.blink = 0; }
      api.update(0, clock);
    },
    play(n, { speed: v = 1, once: o = false, from = 0 } = {}) { clip = CLIPS[n] ? n : "idle"; age = from; rate = v; once = o; },
    set(o, e = 6) { Object.assign(want, STILL, o); ease = e; mine = true; }, // the boss fight moves it by hand
    look(at) { target = at; }, turning(v) { turnV = v; }, // turning = how fast its ring of eyes goes round
    lit(light, from, k = 1, far = 11, colour = "#ffd29a") { light.position.copy(from); light.color.set(colour); light.distance = far; light.intensity = c.faceLight * k; },
    dim(g, v = 5) { glow = g; speed = v; },
    step(dist, secs) { walk = { left: secs, v: dist / secs }; },
    hide() { root.visible = false; ember = glow = 0; walk = null; target = null; mine = false; api.fed = 0; },
    breathe(g, at) { loud = g; if (at) headAt.copy(at); },
    update(dt, t) {
      clock = t; breath.set(loud * c.breath, 0.8, headAt);
      if (!root.visible) return;
      ember = damp(ember, glow, speed, dt); age += dt * rate; if (once && age > 1.9) { once = false; clip = "idle"; }
      if (!mine) { Object.assign(want, STILL, CLIPS[clip](age)); ease = 14; }
      for (const k in pose) pose[k] = damp(pose[k], want[k], ease, dt);
      if (walk) { const d = Math.min(dt, walk.left); walk.left -= d; root.translateZ(walk.v * d); if (walk.left <= 0) walk = null; }
      // Tips over on its toes, its heel or one side, never through the desk
      const p = pose.pitch, r = pose.roll, z0 = p > 0 ? 3.7 : -3.7, x0 = r < 0 ? 2.9 : -2.9;
      hop.rotation.set(p, 0, r); hop.position.set(x0 - x0 * Math.cos(r), pose.rise - x0 * Math.sin(r) + z0 * Math.sin(p), z0 - z0 * Math.cos(p) - pose.back);
      head.rotation.x = pose.lean; rack.position.y = pose.slide * Math.cos(0); if (body.jaw) body.jaw.rotation.x = api.jawShut.x + pose.open * 0.75 * (0.96 + 0.04 * Math.sin(t * 7));
      spin.rotation.y += turnV * dt * (0.4 + 0.6 * Math.max(0, Math.sin(t * 0.9))) + pose.turn * dt; if ((tick += dt * Math.abs(turnV + pose.turn)) > 0.5) { tick = 0; if (loud > 0.1 || mine) audio.play("click", { at: headAt, gain: 0.7, rate: 0.55, echo: 0.3 }); } // it clicks as it turns
      const flick = 0.9 + 0.07 * Math.sin(t * 5.1) + 0.05 * Math.sin(t * 13.7) - (Math.sin(t * 2.3 + Math.sin(t * 7)) > 0.97 ? 0.4 : 0); was = flick;
      body.lamp.color.copy(AMBER).multiplyScalar(0.015 + ember * flick * c.glow); body.cracks.color.copy(tint.set("#ff8a1c")).multiplyScalar(ember * flick * c.glow * 1.6);
      body.look(dt, t, target, { shut: pose.shut, glow: ember * c.eyes, keen: pose.wide });
      root.updateMatrixWorld(true); headAt.set(0, 11.6, 5).applyMatrix4(hop.matrixWorld); gaze.copy(body.eyes[0].eye.getWorldPosition(front)).add(body.eyes[1].eye.getWorldPosition(front)).multiplyScalar(0.5);
    },
    // Its lamp, for whoever owns the light
    lamp(light) { light.position.copy(front.set(0, 3.4, 5.4).applyMatrix4(root.matrixWorld)); if (light.position.y < 1.4) light.position.y = 1.4; light.color.set("#ff9f45"); light.distance = c.reach; light.intensity = ember * was * c.light; },
  };
  const teeth = new Set(); root.traverse((o) => { if (o.isMesh && o.material.userData.skin === "tooth") { o.material = o.material.clone(); teeth.add(o.material); } });
  return api;
}
