import * as THREE from "three";
import { noteFace } from "./models.js";

// The Post-it Faces. They only move when your light is not on them.
export function createPostits(c, { nav, audio, scene, faces }) {
  const root = new THREE.Group(), v = new THREE.Vector3(), centre = new THREE.Vector3(), pos = new THREE.Vector3();
  const all = Array.from({ length: c.count }, (_, i) => {
    const mesh = noteFace(faces[i % faces.length], i);
    mesh.visible = false;
    root.add(mesh);
    return { mesh, pos: new THREE.Vector3(), vel: new THREE.Vector3(), out: false, gone: 0, flap: Math.random() * 9, singed: 0, heading: 0, size: 0 };
  });
  scene.add(root);
  const whisper = audio.loop("whisper", { echo: 0.8 });
  let field = null, fieldIn = 0, rustleIn = 0, giggleIn = 3, moving = 0, out = 0, state = "idle";

  const place = (n, duck, min, max) => {
    const s = nav.spot(duck, min, max);
    if (!s) return false;
    n.pos.copy(s);
    n.vel.set(0, 0, 0);
    n.out = true;
    n.gone = n.singed = 0;
    return true;
  };

  return {
    root,
    kind: "postits", pos,
    get state() { return state; },
    get active() { return state === "hunting" || state === "chase"; },
    get out() { return out; },
    reset() { all.forEach((n) => { n.out = false; n.size = 0; n.mesh.visible = false; }); out = 0; state = "idle"; },
    call(n, duck) { for (const p of all) { if (n <= 0) break; if (!p.out && place(p, duck, 12, 26)) n--; } },
    dismiss() { all.forEach((n) => { if (n.out) n.gone = 0.01; }); },
    step(dt, x) {
      const duck = x.duck.pos;
      fieldIn -= dt;
      if (fieldIn <= 0) { field = nav.field(duck, field); fieldIn = 0.3; }
      moving = out = 0;
      centre.set(0, 0, 0);
      let closest = 99;
      for (const n of all) {
        if (!n.out) continue;
        out++;
        const dist = Math.hypot(duck.x - n.pos.x, duck.z - n.pos.z), seen = x.lit(n.pos);
        if (dist < closest) { closest = dist; pos.copy(n.pos); }
        centre.add(n.pos);
        // Bright Mode burns them away.
        if (seen && x.mode === "bright" && dist < c.fearsBright) { n.singed += dt; if (n.singed > 0.8 && !n.gone) { n.gone = 0.01; audio.play("paper-1", { at: n.pos, rate: 1.7, gain: 0.7 }); } }
        if (n.gone) { n.gone += dt; if (n.gone > 0.6) { n.out = false; if (x.finale) place(n, duck, 12, 24); } continue; }
        n.frozen = seen;
        if (seen) { // caught: it stops, and turns to look out of the screen at you
          n.vel.set(0, 0, 0);
          const d = x.view - n.heading;
          n.heading += Math.atan2(Math.sin(d), Math.cos(d)) * 0.7 * Math.min(1, dt * 14) * (n.turned ? 0 : 1);
          if (Math.abs(Math.sin(d / 2)) < 0.25) n.turned = true;
          continue;
        }
        n.turned = false;
        nav.steer(field, n.pos, duck, v);
        for (const o of all) if (o !== n && o.out) { const dx = n.pos.x - o.pos.x, dz = n.pos.z - o.pos.z, d2 = dx * dx + dz * dz; if (d2 < 4 && d2 > 0.001) { v.x += (dx / d2) * 0.9; v.z += (dz / d2) * 0.9; } }
        const pace = (x.mode === "off" ? c.rush : c.creep) * (x.finale ? 1.3 : 1);
        n.vel.lerp(v.multiplyScalar(pace * (0.35 + 0.65 * Math.abs(Math.sin(n.flap)))), 1 - Math.exp(-9 * dt)); // moves in little hops
        n.flap += dt * pace * 1.5;
        n.pos.addScaledVector(n.vel, dt);
        const floor = dist < 3.2 ? duck.y : Math.max(nav.heightAt(n.pos.x, n.pos.z), nav.heightAt(n.pos.x + n.vel.x * 0.25, n.pos.z + n.vel.z * 0.25)); // they can climb up to you
        n.pos.y = THREE.MathUtils.damp(n.pos.y, floor, 5, dt);
        n.heading = Math.atan2(duck.x - n.pos.x, duck.z - n.pos.z);
        moving++;
        if (dist < 1.5 && Math.abs(duck.y - n.pos.y) < 1.8 && x.hurt("postits", c.bite, n.pos)) { audio.play("paper-2", { at: n.pos, gain: 1, rate: 1.3 }); n.gone = 0.01; }
      }
      state = !out ? "idle" : moving ? (x.mode === "off" ? "chase" : "hunting") : "suspicious";
      if (out) centre.divideScalar(out);
      whisper.set(out && moving ? (x.mode === "off" ? 0.55 : 0.28) : 0, x.mode === "off" ? 0.95 : 0.72, centre);
      rustleIn -= dt * moving;
      if (moving && rustleIn < 0) { audio.play(Math.random() < 0.5 ? "paper-1" : "paper-2", { at: pos, gain: 0.45, rate: 1.1 + Math.random() * 0.5 }); rustleIn = 4; }
      giggleIn -= dt * (x.mode === "off" ? 2 : 1);
      if (moving && giggleIn < 0) { audio.play(Math.random() < 0.6 ? "giggle-1" : "giggle-2", { at: pos, gain: 0.7, rate: Math.random() < 0.5 ? 0.62 : 1.5, reverse: Math.random() < 0.35, echo: 1 }); giggleIn = 4 + Math.random() * 6; }
    },
    draw(dt, t) {
      for (const n of all) {
        n.size = THREE.MathUtils.damp(n.size, n.out && !n.gone ? 1 : 0, 10, dt);
        n.mesh.visible = n.size > 0.02;
        if (!n.mesh.visible) continue;
        const glow = n.mesh.material; // light shines through thin paper
        glow.emissiveIntensity = THREE.MathUtils.damp(glow.emissiveIntensity, n.frozen && !n.gone ? 0.13 : 0, 10, dt);
        const hop = Math.abs(Math.sin(n.flap)), go = n.frozen || n.gone ? 0 : 1;
        n.mesh.position.set(n.pos.x, n.pos.y + 0.02 + hop * 0.5 + (n.gone ? n.gone * 5 : 0), n.pos.z);
        n.mesh.rotation.set(-0.3 + go * Math.sin(n.flap * 2) * 0.14, n.heading, Math.sin(n.flap) * 0.22 + (n.gone ? n.gone * 9 : 0), "YXZ");
        n.mesh.scale.setScalar(n.size * 1.25);
      }
    },
  };
}
