import * as THREE from "three";
import { mat, place, turn, box, cyl, ball, donut, bake } from "../world/kit.js";

// The Gloves. Two empty rubber gloves that walk on their fingers. Light freezes them,
// but a frozen glove starts to drum its fingers, and the Leech hears that.
const rubber = mat("#8a8f5a", 0.45, { kind: "rubber", clearcoat: 0.5, clearcoatRoughness: 0.3 }), inside = mat("#1b1712", 0.95);
const TAU = Math.PI * 2, damp = THREE.MathUtils.damp;
// Five fingers: where each one starts on the palm, which way it points, how long it is
const FINGERS = [[-0.78, 0.95, -0.42, 0.95], [-0.28, 1.15, -0.13, 1.12], [0.26, 1.13, 0.1, 1.08], [0.74, 0.92, 0.38, 0.88], [-1.02, -0.1, -1.35, 0.85]];
function hand(side) {
  const root = new THREE.Group(), palm = new THREE.Group(), fingers = [];
  const back = ball(1, rubber, 28); back.scale.set(1.12, 0.52, 1.28);
  palm.add(bake(new THREE.Group().add(back, place(box(1.7, 0.6, 1.5, rubber, 0.28), 0, -0.05, 0.35), turn(place(cyl(0.72, 0.98, 1.7, rubber), 0, 0.12, -1.7), -Math.PI / 2 + 0.2), turn(place(donut(0.98, 0.12, rubber), 0, 0.3, -2.52), 0.2), turn(place(cyl(0.9, 0.9, 0.02, inside), 0, 0.3, -2.53), Math.PI / 2 + 0.2))));
  for (const [x, z, a, l] of FINGERS) {
    const base = new THREE.Group(), tip = new THREE.Group();
    base.position.set(x, 0, z); base.rotation.y = a;
    base.add(bake(new THREE.Group().add(turn(place(cyl(0.27, 0.31, l * 1.3, rubber, 14), 0, 0, l * 0.65), Math.PI / 2), ball(0.31, rubber, 14))));
    tip.position.z = l * 1.3;
    tip.add(bake(new THREE.Group().add(turn(place(cyl(0.2, 0.27, l * 1.25, rubber, 14), 0, 0, l * 0.62), Math.PI / 2), ball(0.28, rubber, 14), place(ball(0.21, rubber, 14), 0, 0, l * 1.25))));
    base.add(tip); palm.add(base);
    fingers.push({ base, tip, a });
  }
  palm.scale.x = side; // left and right
  root.add(palm);
  root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  root.visible = false;
  return { root, palm, fingers };
}

export function createGloves(c, { nav, audio, scene }) {
  const root = new THREE.Group(), v = new THREE.Vector3(), goal = new THREE.Vector3(), pos = new THREE.Vector3();
  const all = [1, -1].map((side) => {
    const h = hand(side);
    root.add(h.root);
    return { ...h, side, pos: new THREE.Vector3(), vel: new THREE.Vector3(), out: false, size: 0, walk: Math.random() * TAU, heading: 0, frozen: 0, tap: 0, drum: 0, burnt: 0, flee: 0, wait: 0, field: null, fieldIn: 0 };
  });
  scene.add(root);
  const crawl = audio.loop("scuttle", { echo: 0.4 });
  let wanted = 0, state = "idle";

  const come = (n, duck) => {
    const s = nav.spot(duck, 15, 30);
    if (!s) return;
    n.pos.copy(s); n.vel.set(0, 0, 0);
    n.out = true; n.frozen = n.burnt = n.flee = n.drum = 0;
    n.heading = Math.atan2(duck.x - s.x, duck.z - s.z);
  };
  const run = (n) => { if (!n.flee) { n.flee = 0.01; n.frozen = n.drum = 0; n.wait = c.returns; audio.play("scuttle", { at: n.pos, gain: 1.6, rate: 1.3 }); } };

  return {
    root, kind: "gloves", pos, all,
    get state() { return state; },
    get active() { return state === "hunting" || state === "chase"; },
    get out() { return wanted; },
    reset() { wanted = 0; state = "idle"; for (const n of all) { n.out = false; n.size = n.wait = n.flee = 0; n.root.visible = false; } crawl.set(0); },
    call(n, duck) { for (const h of all) { if (n <= 0) break; if (!h.out) { come(h, duck); n--; } } wanted = all.filter((h) => h.out).length; },
    dismiss() { wanted = 0; all.forEach((n) => { if (n.out) run(n); }); },
    step(dt, x) {
      const duck = x.duck.pos;
      let nearest = 99, moving = 0;
      for (const n of all) {
        n.wait = Math.max(0, n.wait - dt);
        if (!n.out) { if (wanted && !n.wait) come(n, duck); continue; }
        const dist = Math.hypot(duck.x - n.pos.x, duck.z - n.pos.z);
        if (dist < nearest) { nearest = dist; pos.copy(n.pos); }

        if (n.flee) { // runs back into the dark
          n.flee += dt;
          v.set(n.pos.x - duck.x, 0, n.pos.z - duck.z).normalize();
          n.vel.lerp(v.multiplyScalar(c.flees), 1 - Math.exp(-8 * dt));
          if (n.flee > 1.3) { n.out = false; continue; }
        } else {
          const lit = x.lit(n.pos);
          if (lit) { // caught: it stands still. For a while
            n.frozen += dt;
            n.vel.set(0, 0, 0);
            n.burnt = x.mode === "bright" && dist < c.fearsBright ? n.burnt + dt : 0;
            if (n.burnt > c.burns) { run(n); continue; }
            if (n.frozen > c.patience) {
              n.drum = Math.max(0, n.drum - dt);
              if ((n.tap -= dt) <= 0) {
                n.tap = c.drumEvery; n.drum = 0.5;
                for (let i = 0; i < 4; i++) audio.play("clack", { at: n.pos, gain: 0.9 - i * 0.1, rate: 0.8 + i * 0.07, delay: i * 0.09 });
                x.noises.push({ x: n.pos.x, z: n.pos.z, loud: c.drumLoud });
              }
            }
            continue;
          }
          n.frozen = Math.max(0, n.frozen - dt * 2); n.burnt = n.drum = 0;
          // One comes straight at you, the other walks around to the far side
          const other = all.find((o) => o !== n), circle = n.side < 0 && other.out && !other.flee && dist > c.closeIn && x.mode !== "off" && !x.finale;
          goal.copy(duck);
          if (circle) { v.set(duck.x - other.pos.x, 0, duck.z - other.pos.z).normalize(); goal.addScaledVector(v, c.circle); if (!nav.free(goal.x, goal.z)) goal.copy(duck); }
          if ((n.fieldIn -= dt) <= 0) { n.field = nav.field(goal, n.field); n.fieldIn = 0.3; }
          nav.steer(n.field, n.pos, goal, v);
          const o = all.find((k) => k !== n && k.out), dx = o ? n.pos.x - o.pos.x : 0, dz = o ? n.pos.z - o.pos.z : 0, d = Math.hypot(dx, dz);
          if (o && d < 3.4 && d > 0.01) { v.x += dx / d; v.z += dz / d; }
          const pace = (x.mode === "off" ? c.rush : c.creep) * (x.finale ? c.finale : 1);
          n.vel.lerp(v.multiplyScalar(pace), 1 - Math.exp(-6 * dt));
          moving++;
          if (dist < c.reach && Math.abs(duck.y - n.pos.y) < 2 && x.hurt("gloves", c.bite, n.pos)) { audio.play("slash", { at: n.pos, gain: 0.7, rate: 0.7 }); run(n); }
        }
        n.pos.addScaledVector(n.vel, dt);
        n.pos.y = damp(n.pos.y, nav.heightAt(n.pos.x, n.pos.z), 7, dt);
        if (n.vel.lengthSq() > 0.3) { const d = Math.atan2(n.vel.x, n.vel.z) - n.heading; n.heading += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-9 * dt)); }
        n.walk += n.vel.length() * dt * 2.1;
      }
      const any = all.some((n) => n.out);
      state = !any ? "idle" : moving ? (x.mode === "off" || nearest < 6 ? "chase" : "hunting") : "suspicious";
      crawl.set(moving && nearest < 26 ? 0.5 + 0.7 * (1 - Math.min(1, nearest / 20)) : 0, x.mode === "off" ? 1.05 : 0.8, pos);
    },
    draw(dt, t) {
      for (const n of all) {
        n.size = damp(n.size, n.out && n.flee < 1 ? 1 : 0, 9, dt);
        n.root.visible = n.size > 0.02;
        if (!n.root.visible) continue;
        const still = n.frozen > 0 && !n.flee, high = 1.5 + (still ? 0 : Math.abs(Math.sin(n.walk * 2)) * 0.12);
        n.root.position.copy(n.pos); n.root.rotation.y = n.heading; n.root.scale.setScalar(n.size * c.size);
        n.palm.position.y = damp(n.palm.position.y, high, 10, dt);
        n.palm.rotation.z = still ? 0 : Math.sin(n.walk) * 0.09;
        n.fingers.forEach((f, i) => { // each fingertip lifts, reaches and comes down
          const beat = n.walk + i * 2.4, lift = still ? Math.max(0, Math.sin((0.5 - n.drum) * 22 - i * 0.9)) * (n.drum > 0 ? 0.55 : 0) : Math.max(0, Math.sin(beat)) * 0.5, swing = still ? 0 : Math.cos(beat) * 0.22;
          f.base.rotation.set(-0.32 - lift, f.a + swing, 0, "YXZ");
          f.tip.rotation.x = 1.52 + lift * 0.5;
        });
      }
    },
  };
}
