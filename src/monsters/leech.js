import * as THREE from "three";
import { mat } from "../world/kit.js";

// The Leech. Blind, lives in the drain, hunts by sound. When it gets you it holds on and drinks your light until you hop it off.
const N = 16, STEP = 0.2, damp = THREE.MathUtils.damp;
const skin = mat("#2c1a1c", 0.3, { kind: "flesh", clearcoat: 1, clearcoatRoughness: 0.08 }), lips = mat("#8f2a26", 0.35, { kind: "flesh", clearcoat: 1, clearcoatRoughness: 0.1 }), tooth = mat("#e6dcc0", 0.35, { kind: "tooth" });
function parts() {
  const root = new THREE.Group(), head = new THREE.Group(), body = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), skin, N), teeth = [];
  body.frustumCulled = false;
  head.add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.26, 12, 30), lips), new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), new THREE.MeshBasicMaterial({ color: "#050102" })));
  for (let i = 0; i < 12; i++) { // a ring of teeth that opens and closes
    const a = (i / 12) * Math.PI * 2, hinge = new THREE.Group(), t = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 7).translate(0, 0.21, 0), tooth);
    hinge.position.set(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.12); hinge.rotation.z = a + Math.PI / 2; // points to the middle
    hinge.add(t); head.add(hinge); teeth.push(t);
  }
  root.add(body, head);
  root.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) o.castShadow = o.receiveShadow = true; });
  return { root, head, body, teeth };
}

export function createLeech(c, { level, nav, audio, scene }) {
  const m = parts(), deep = -(level.sink?.deep ?? 0) - 2.4;
  scene.add(m.root);
  m.root.visible = false;
  const home = new THREE.Vector3(level.leechHole[0], deep, level.leechHole[1]), pos = home.clone(), vel = new THREE.Vector3(), goal = new THREE.Vector3(), dir = new THREE.Vector3(), trail = Array.from({ length: 48 }, () => home.clone());
  const o = new THREE.Object3D(), a = new THREE.Vector3(), b = new THREE.Vector3();
  let state = "idle", since = 0, sure = 0, quiet = 0, fed = 0, walk = 0, field = null, fieldIn = 0, dripIn = 0, held = 0, hops = 0, wasUp = false, sipIn = 0;
  const slither = audio.loop("gurgle", { echo: 0.4 });
  const go = (s) => { state = s; since = 0; };
  const speeds = { suspicious: c.creep, hunting: c.hunt, chase: c.chase, lose: c.creep, home: c.hunt };
  const pump = () => 0.45 + 1.1 * Math.max(0, Math.sin(walk)); // stretches forward, then pulls itself together

  const hear = (n, x) => {
    if (Math.hypot(n.x - pos.x, n.z - pos.z) > n.loud * (x.awake ? 1 : 0.5)) return;
    goal.set(n.x, 0, n.z); fieldIn = quiet = 0;
    sure = Math.min(3, sure + (n.loud > 20 ? 0.9 : n.loud > 12 ? 0.05 : 0.5));
    if (state === "idle" || state === "home") {
      if (state === "idle") { audio.play("splash", { at: home, gain: 1.4, rate: 0.7 }); audio.play("wet", { at: home, gain: 0.9, rate: 0.7, delay: 0.3 }); }
      go("suspicious"); x.heard();
    }
    if ((state === "suspicious" && sure > 1) || state === "lose") go("hunting");
  };
  const letGo = (x) => { // thrown off: it lands a little way away and needs a moment
    held = 0; fed = c.fed; sure = 0;
    const s = nav.spot(pos, 7, 15); if (s) goal.copy(s);
    audio.play("wet", { at: pos, gain: 1.2, rate: 1.4 }); fieldIn = 0; go("lose");
  };

  return {
    root: m.root, kind: "leech", pos,
    get state() { return state === "held" ? "chase" : state; },
    get active() { return state !== "idle" && state !== "home"; },
    get holding() { return state === "held"; },
    get slows() { return state === "held" ? c.slows : 1; },
    get hint() { return state === "held" ? { words: "hop to shake it off", key: "space" } : null; },
    reset() { pos.copy(home); vel.set(0, 0, 0); go("idle"); sure = fed = held = 0; trail.forEach((p) => p.copy(home)); m.root.visible = false; slither.set(0); },
    step(dt, x) {
      since += dt; quiet += dt; sure = Math.max(0, sure - dt * 0.25); fed = Math.max(0, fed - dt);
      const duck = x.duck.pos, dist = Math.hypot(duck.x - pos.x, duck.z - pos.z);

      if (state === "held") { // on your back, drinking
        held += dt;
        x.sip(c.drinks * dt);
        if ((sipIn -= dt) <= 0) { sipIn = 0.8; audio.play("gurgle", { gain: 0.7, rate: 1.2 }); }
        const up = x.duck.vy > 6;
        if (up && !wasUp) { hops++; audio.play("wet", { gain: 0.7, rate: 1.1 }); }
        wasUp = up;
        const h = x.duck.heading;
        pos.set(duck.x - Math.sin(h) * 0.95, duck.y + 1.25, duck.z - Math.cos(h) * 0.95);
        if (hops >= c.hops || held > c.holds) letGo(x);
        return follow();
      }
      if (!fed || x.finale) for (const n of x.noises) hear(n, x);
      if (x.finale && !fed && state !== "chase") { goal.copy(duck); go("chase"); quiet = 0; }
      if (state === "idle") { slither.set(0); return; }
      if (state === "hunting" && dist < 7 && quiet < 1) go("chase");
      if (state === "chase" && ((x.finale && !fed) || quiet < 0.4)) goal.set(duck.x, 0, duck.z);
      const there = Math.hypot(goal.x - pos.x, goal.z - pos.z) < 1.3;
      if (["suspicious", "hunting", "chase"].includes(state) && there && quiet > 0.6) go("lose");
      if (state === "lose") { // swings its head around, then gives up
        if (there || since % 1.6 < dt) { const s = nav.spot(pos, 2, 7); if (s) goal.copy(s); fieldIn = 0; }
        if (since > c.givesUp) { go("home"); goal.set(home.x, 0, home.z); fieldIn = 0; }
      }
      if (state === "home" && there) { vel.set(0, 0, 0); pos.y = damp(pos.y, deep, 3, dt); pos.x = damp(pos.x, home.x, 4, dt); pos.z = damp(pos.z, home.z, 4, dt); follow(); if (pos.y < deep + 0.2) { go("idle"); trail.forEach((p) => p.copy(home)); } return; }

      if ((fieldIn -= dt) <= 0) { field = nav.field(goal, field); fieldIn = 0.3; }
      nav.steer(field, pos, goal, dir);
      walk += dt * (state === "chase" ? 11 : 7);
      vel.lerp(dir.multiplyScalar(speeds[state] * pump() * (x.finale ? c.finale : 1)), 1 - Math.exp(-6 * dt));
      pos.addScaledVector(vel, dt);
      pos.y = damp(pos.y, nav.heightAt(pos.x, pos.z) + 0.6, 6, dt);
      if (!fed && state !== "home" && Math.hypot(duck.x - pos.x, duck.z - pos.z) < c.reach && Math.abs(duck.y + 0.5 - pos.y) < 1.8 && x.hurt("leech", c.bite, pos)) {
        hops = held = sipIn = 0; wasUp = true; // the throw of the bite is not a hop
        go("held"); audio.play("chop", { at: pos, gain: 0.9, rate: 0.8 });
      }
      const rush = vel.length() / c.chase;
      slither.set(Math.min(1.3, 0.3 + rush), 0.55 + rush * 0.4, pos);
      if ((dripIn -= dt * (0.4 + rush)) < 0) { audio.play("wet", { at: pos, gain: 0.5, rate: 0.6 + Math.random() * 0.4 }); dripIn = 0.5 + Math.random() * 0.8; }
      follow();
    },
    draw(dt, t) {
      m.root.visible = state !== "idle";
      if (!m.root.visible) return;
      const tight = state === "held" ? 0.45 : 0.62 + 0.38 * Math.max(0, Math.sin(walk)), sample = (d, out) => { const i = Math.min(d, trail.length - 1.001), k = Math.floor(i); return out.lerpVectors(trail[k], trail[k + 1], i - k); };
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1), d = 1 + i * 2.3 * tight, wave = 1 + 0.16 * Math.sin(walk * 1.4 - i * 0.8 + (state === "held" ? t * 9 : 0)), r = (0.34 + 0.52 * Math.sin(Math.PI * (0.16 + u * 0.8))) * wave * (state === "held" ? 0.8 + 0.09 * Math.min(4, held) : 1) * c.size;
        sample(d, a); sample(Math.max(0, d - 1), b);
        o.position.copy(a); if (a.distanceToSquared(b) > 1e-5) o.lookAt(b);
        o.scale.set(r, r * 0.82, Math.max(0.3, 0.42 * tight + 0.2) * c.size); o.updateMatrix(); m.body.setMatrixAt(i, o.matrix);
      }
      m.body.instanceMatrix.needsUpdate = true;
      sample(0, m.head.position); sample(3, b);
      a.copy(m.head.position).multiplyScalar(2).sub(b);
      if (state === "held") a.copy(m.head.position).add(b.set(0, -0.6, 0).add(dir)); 
      if (a.distanceToSquared(m.head.position) > 1e-3) m.head.lookAt(a);
      if (state === "lose") m.head.rotation.y += Math.sin(t * 3) * 0.6;
      const open = state === "chase" ? 0.9 : state === "held" ? 0.2 + 0.2 * Math.sin(t * 9) : 0.35 + 0.15 * Math.sin(t * 2.2);
      m.head.scale.setScalar(c.size * (0.8 + open * 0.35));
      for (const k of m.teeth) k.rotation.x = 0.2 + open * 0.9;
    },
  };
  function follow() { // the body goes exactly where the head went
    trail[0].copy(pos);
    for (let i = 0; i < 40 && trail[0].distanceTo(trail[1]) > STEP; i++) trail.splice(1, 0, trail.pop().copy(trail[1]).lerp(pos, STEP / trail[1].distanceTo(pos))); // also after a jump, so the body never tears
  }
}
