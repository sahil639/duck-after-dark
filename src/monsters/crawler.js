import * as THREE from "three";
import { crawlerParts, N } from "./models.js";

// The Cord Crawler. Blind. Lives under the keyboard. Follows sound, not light.
export function createCrawler(c, { level, nav, audio, scene }) {
  const model = crawlerParts();
  scene.add(model.root);
  const home = new THREE.Vector3(level.crawlerHole[0], -1.6, level.crawlerHole[1]);
  const pos = home.clone(), vel = new THREE.Vector3(), goal = new THREE.Vector3(), dir = new THREE.Vector3(), trail = [];
  let state = "idle", since = 0, sure = 0, field = null, fieldIn = 0, clickIn = 0, bite = 0, quiet = 0, walk = 0, rise = 0, fed = 0;
  const scrape = audio.loop("scrape", { echo: 0.4 });
  const go = (s) => { state = s; since = 0; };
  const speeds = { suspicious: c.creep, hunting: c.hunt, chase: c.chase, lose: c.creep, home: c.hunt };

  const hear = (n, x) => {
    const far = Math.hypot(n.x - pos.x, n.z - pos.z);
    if (far > n.loud * (x.awake ? 1 : 0.5)) return;
    goal.set(n.x, 0, n.z);
    fieldIn = 0;
    quiet = 0;
    sure = Math.min(3, sure + (n.loud > 15 ? 0.9 : n.loud > 9 ? 0.05 : 0.5));
    if (state === "idle" || state === "home") {
      if (state === "idle") { rise = c.wakes; audio.play("clack", { at: home, gain: 0.8, rate: 0.7 }); audio.play("clack", { at: home, gain: 0.6, rate: 0.9, delay: 0.2 }); }
      go("suspicious");
      audio.play("whisper", { at: pos, gain: 0.5, rate: 0.6, reverse: true });
      x.heard();
    }
    if (state === "suspicious" && sure > 1) go("hunting");
    if (state === "lose") go("hunting");
  };

  return {
    root: model.root,
    kind: "crawler", pos,
    get state() { return state; },
    get active() { return state !== "idle" && state !== "home"; },
    reset() { pos.copy(home); vel.set(0, 0, 0); go("idle"); sure = bite = rise = fed = 0; trail.length = 0; },
    step(dt, x) {
      since += dt;
      bite = Math.max(0, bite - dt);
      sure = Math.max(0, sure - dt * 0.25);
      quiet += dt;
      fed = Math.max(0, fed - dt);
      if (!bite && (!fed || x.finale)) for (const n of x.noises) hear(n, x);
      const duck = x.duck.pos, dist = Math.hypot(duck.x - pos.x, duck.z - pos.z);
      if (x.finale && !bite && state !== "chase") { goal.copy(duck); go("chase"); quiet = 0; }

      if (state === "idle") { pos.y = Math.max(home.y, pos.y - dt * 3); scrape.set(0, 1, pos); return trailOn(dt); }
      if (state === "hunting" && dist < 6 && quiet < 1) go("chase");
      if (state === "chase" && (x.finale || quiet < 0.4)) { goal.set(duck.x, 0, duck.z); }
      const there = Math.hypot(goal.x - pos.x, goal.z - pos.z) < 1.2;
      if (["suspicious", "hunting", "chase"].includes(state) && there && quiet > 0.6 && !x.finale) go("lose");
      if (state === "lose") { // feels around, then gives up
        if (there || since % 1.5 < dt) { const s = nav.spot(pos, 1.5, 6); if (s) goal.copy(s); fieldIn = 0; }
        if (since > c.givesUp) { go("home"); goal.copy(home); fieldIn = 0; }
      }
      if (state === "home" && there) { go("idle"); vel.set(0, 0, 0); return; }

      fieldIn -= dt;
      if (fieldIn <= 0) { field = nav.field(goal, field); fieldIn = 0.3; }
      nav.steer(field, pos, goal, dir);
      rise = Math.max(0, rise - dt); // pushes up through the keys first
      const speed = (rise ? 0.4 : speeds[state]) * (x.finale ? c.finale : 1) * (bite ? 0.4 : 1);
      vel.lerp(dir.multiplyScalar(speed), 1 - Math.exp(-5 * dt)); // wide, snaky turns
      pos.addScaledVector(vel, dt);
      pos.y = THREE.MathUtils.damp(pos.y, nav.heightAt(pos.x, pos.z) + 0.55, 7, dt);

      if (!bite && Math.hypot(duck.x - pos.x, duck.z - pos.z) < 1.75 && Math.abs(duck.y + 0.5 - pos.y) < 1.7 && state !== "home") {
        x.hurt("crawler", c.bite, pos);
        bite = 3.5;
        fed = c.fed;
        sure = 0;
        const s = nav.spot(pos, 8, 16);
        if (s) goal.copy(s);
        fieldIn = 0;
        go("lose");
      }
      const rush = vel.length() / c.chase;
      scrape.set(0.5 * Math.min(1.2, rush), 0.7 + rush * 0.6, pos);
      clickIn -= dt * (0.5 + rush * 2);
      if (clickIn < 0) { audio.play("click", { at: pos, gain: 0.8, rate: 0.5 + Math.random() * 0.5 }); clickIn = 0.12 + Math.random() * 0.5; }
      trailOn(dt);
    },
    draw(dt, t) {
      walk += vel.length() * dt;
      model.root.visible = trail.length > 1 && (state !== "idle" || trail.some((p) => p.y > -0.5));
      if (model.root.visible) model.pose(trail, walk, t, state === "chase" ? 1 : state === "hunting" ? 0.5 : 0.15);
    },
  };

  // The body follows the exact path the head took.
  function trailOn() {
    if (!trail.length) for (let i = 0; i < N * 3; i++) trail.push(home.clone());
    trail[0].copy(pos);
    if (trail[0].distanceTo(trail[1]) > 0.2) { trail.pop(); trail.unshift(pos.clone()); }
    else if (state === "idle") for (let i = 1; i < trail.length; i++) { trail[i].lerp(trail[i - 1], 0.25); }
  }
}
