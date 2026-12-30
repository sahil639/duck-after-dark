import * as THREE from "three";
import { RAPIER } from "../core/physics.js";
import { box, cyl, donut, ball } from "../world/kit.js";
import { G, at, group, hexNut, plate, ringOf } from "../world/garage-looks.js";
import { createBody, angle } from "./rig.js";

// The Magnet. A red horseshoe magnet on six legs made of screws. Slow, and always coming.
// It pulls loose steel off the bench, lets it circle, and shoots it at you. Lead it past the vise, the grinder or the toolbox, and it sticks to them.
const { damp, clamp } = THREE.MathUtils, PI = Math.PI, SHOTS = 5;
export function createMagnet(c, { level, nav, scene, physics, audio, tell, world, others }) {
  const { at: [hx, hz], turn } = level.lairs.magnet, home = new THREE.Vector3(hx, 0, hz), bed = turn * PI / 180, root = new THREE.Group(), body = new THREE.Group();
  const arc = [...ringOf(1.75, 30, 0, 0, PI, PI * 2), ...ringOf(0.85, 24, 0, 0, PI * 2, PI)], shoe = plate(arc, 0.95, G.red, { bevel: 0.12 }), arm = (s) => [at(box(0.9, 0.95, 0.9, G.red, 0.1), s * 1.3, 0.475, 0.42), at(box(0.9, 0.96, 0.75, G.chrome, 0.08), s * 1.3, 0.475, 1.2)];
  body.add(group(at(shoe, 0, 0, 0), ...arm(1), ...arm(-1), at(plate([[-0.5, -1.62], [0.5, -1.62], [0.3, -0.95], [-0.3, -0.95]], 0.02, G.white, { bevel: 0 }), 0, 0.95, 0), ...Array.from({ length: 13 }, (_, i) => at(i % 3 ? hexNut(0.16 + i % 4 * 0.03, 0.14, i % 2 ? G.steel : G.rust) : cyl(0.05, 0.05, 0.7, G.steel, 8), (i % 2 ? 1 : -1) * (0.92 + (i * 5 % 7) * 0.12), 0.3 + (i * 3 % 5) * 0.16, 1.62 + (i % 3) * 0.07, i, i * 1.3, i * 0.7)), at(ball(0.05, G.black, 8), 0, -9, 0))); // steel it already ate, stuck to its poles
  root.add(body); scene.add(root);
  const bone = (l, r, tip) => group(at(cyl(r, r * (tip ? 0.25 : 0.9), l, tip ? G.steel : G.dark, 14), 0, -l / 2, 0), at(hexNut(r * 1.9, r * 1.2, G.steel, 0), 0, -r * 0.6, 0), ...(tip ? Array.from({ length: 9 }, (_, i) => at(donut(r * (1 - i * 0.07), 0.022, G.steel), 0, -0.25 - i * l * 0.08, 0, 0, PI / 2 + 0.1)) : []));
  const L1 = 1.35, L2 = 2.1, legs = Array.from({ length: 6 }, (_, i) => { const s = i < 3 ? 1 : -1, k = i % 3, up = bone(L1, 0.13), low = bone(L2, 0.15, true); root.add(up, low); return { i, s, up, low, hip: new THREE.Vector3(s * 1.15, 0.35, (k - 1) * 0.8), out: new THREE.Vector3(s * (2.5 + (k === 1 ? 0.35 : 0)), 0, (k - 1) * 2), foot: new THREE.Vector3(), from: new THREE.Vector3(), step: 1 }; });
  root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const shots = Array.from({ length: SHOTS }, (_, i) => { const m = i % 2 ? group(hexNut(0.42, 0.34, G.steel)) : group(at(cyl(0.12, 0.12, 1.5, G.steel, 10), 0, 0, 0, 0, PI / 2), at(hexNut(0.26, 0.2, G.dark, 0), 0, 0, -0.75, 0, PI / 2)); m.visible = false; scene.add(m); m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return { m, on: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), start: new THREE.Vector3(), i }; });
  const solid = createBody(physics, RAPIER.ColliderDesc.cylinder(0.6, 1.7)), metal = level.props.filter((p) => c.iron.includes(p.kind)), loose = world.props.filter((p) => p.moves), pos = home.clone(), vel = new THREE.Vector3(), way = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3(), e = new THREE.Vector3(), q = new THREE.Quaternion(), down = new THREE.Vector3(0, -1, 0), stuckAt = new THREE.Vector3(), target = new THREE.Vector3(); nav.ignore.add(solid.body.handle);
  let state = "lying", wait = 0, high = 0, heading = bed, field = null, fieldIn = 0, near = 99, free = 0, tilt = 0, hum = 0, next = 3, slam = 0, lying = 1, struck = false, volleys = 0;
  const say = (what) => { state = what; tell?.("magnet", what, pos); }, turnTo = (x, dt, k) => { heading += angle(heading, Math.atan2(x.x - pos.x, x.z - pos.z)) * (1 - Math.exp(-k * dt)); };
  // How far the nearest big iron thing is, and which place on it
  const pull = (out) => { let best = 99; for (const p of metal) { const r = -(p.turn ?? 0) * PI / 180, dx = pos.x - p.at[0], dz = pos.z - p.at[1], u = dx * Math.cos(r) + dz * Math.sin(r), k = -dx * Math.sin(r) + dz * Math.cos(r), a = clamp(u, -p.size[0] / 2, p.size[0] / 2), b = clamp(k, -(p.size[2] ?? p.size[0]) / 2, (p.size[2] ?? p.size[0]) / 2), d = Math.hypot(u - a, k - b); if (d < best) { best = d; out.set(p.at[0] + a * Math.cos(-r) + b * Math.sin(-r), Math.min(1.6, p.size[1] * 0.4), p.at[1] - a * Math.sin(-r) + b * Math.cos(-r)); } } return best; };
  const beast = {
    root, kind: "magnet", pos, get doing() { return state; }, get shots() { return shots.filter((s) => s.on); },
    get state() { return ["hunting", "gathering", "firing"].includes(state) ? "chase" : "idle"; }, get active() { return beast.state === "chase"; }, get holding() { return false; }, slows: 1, get hint() { return null; },
    get alarm() { return { state: { lying: "closed", rising: "opening", hunting: "watching", gathering: "locked", firing: "attack", stuck: null }[state], y: 1.7 + high * 1.9 }; },
    reset() { state = "lying"; wait = next = 0; high = free = tilt = 0; lying = 1; volleys = 0; pos.copy(home); vel.set(0, 0, 0); heading = bed; for (const s of shots) { s.on = 0; s.m.visible = false; } for (const l of legs) { v.copy(l.out).applyAxisAngle(w.set(0, 1, 0), heading).add(pos); l.foot.copy(v); l.step = 1; } },
    step(dt, x) {
      const duck = x.duck.pos; near = Math.hypot(duck.x - pos.x, duck.z - pos.z); wait -= dt; next -= dt; free = Math.max(0, free - dt); const low = duck.y < c.climbs;
      if (state === "lying") { vel.set(0, 0, 0); high = damp(high, 0, 5, dt); if (wait < 0 && x.awake && near < (x.finale ? c.sees * 2 : x.mode === "off" ? c.sees * 0.45 : c.sees)) { say("rising"); wait = c.wakes; x.heard?.(); } }
      else if (state === "rising") { high = damp(high, 1, 4, dt); if (wait < 0) { say("hunting"); next = 1.6; } }
      else if (state === "hunting") {
        high = damp(high, 1, 6, dt); if ((fieldIn -= dt) < 0) { fieldIn = 0.25; field = nav.field(duck, field); } nav.steer(field, pos, duck, way);
        vel.lerp(w.copy(way).multiplyScalar(near < c.keeps ? 0 : c.speed * (x.finale ? c.finale : 1) * (x.mode === "off" ? 0.6 : 1)), 1 - Math.exp(-5 * dt));
        if (next < 0 && near < c.reach && low) { say("gathering"); wait = c.warns; shots.forEach((s, i) => { s.on = 1; const a = heading + (i - 2) * 1.1, r = 5 + i; s.start.set(pos.x + Math.sin(a) * r, 0.2, pos.z + Math.cos(a) * r); s.p.copy(s.start); s.v.set(0, 0, 0); s.m.visible = true; }); }
        if (x.mode === "off" && near > c.sees * 0.7 && !x.finale) { say("lying"); wait = 3; }
      } else if (state === "gathering") { // everything loose begins to slide towards it, and its own bits circle between the poles
        vel.multiplyScalar(Math.exp(-10 * dt)); if (wait > c.locks) { turnTo(duck, dt, 6); target.copy(duck); } tilt = damp(tilt, 1, 6, dt);
        for (const p of loose) { const b = p.body.translation(), d = Math.hypot(pos.x - b.x, pos.z - b.z); if (p.kind === "socket" || p.kind === "bigNut" || p.kind === "bigBolt") if (d < c.pulls && d > 2.6) { const m = p.body.mass() * c.drag * dt / d; p.body.applyImpulse({ x: (pos.x - b.x) * m, y: m * 0.4, z: (pos.z - b.z) * m }, true); } }
        if (wait < 0) { say("firing"); wait = c.fires; slam = 0; struck = false; } // one volley hurts once
      } else if (state === "firing") { // one after the other
        vel.multiplyScalar(Math.exp(-10 * dt)); tilt = 1; const due = Math.floor((1 - wait / c.fires) * SHOTS); for (; slam < Math.min(SHOTS, due + 1); slam++) { const s = shots[slam]; s.on = 2; const a = Math.atan2(target.x - s.p.x, target.z - s.p.z) + (slam - 2) * c.spread; const far = Math.max(0.2, Math.hypot(target.x - s.p.x, target.z - s.p.z) / c.shot); s.v.set(Math.sin(a) * c.shot, (target.y + 0.9 - s.p.y) / far + 2.5 * far, Math.cos(a) * c.shot); s.hit = struck; tell?.("magnet", "shot", pos); } if (wait < 0) { if (++volleys >= c.volleys) { volleys = 0; say("lying"); wait = c.naps; } else { say("hunting"); next = c.again; } }
      } else if (state === "yanked") { // too near something big: its feet leave the bench
        v.copy(stuckAt).sub(pos).setY(0); const d = v.length(); vel.lerp(v.normalize().multiplyScalar(16), 1 - Math.exp(-9 * dt)); tilt = damp(tilt, 1.4, 10, dt); if (d < 1.9 || wait < 0) { vel.set(0, 0, 0); say("stuck"); wait = c.stuck; } }
      else if (state === "stuck") { vel.set(0, 0, 0); tilt = damp(tilt, 1.5, 8, dt); heading += angle(heading, Math.atan2(stuckAt.x - pos.x, stuckAt.z - pos.z)) * (1 - Math.exp(-10 * dt)); if (wait < 0) { free = c.free; v.copy(pos).sub(stuckAt).setY(0).normalize(); vel.copy(v).multiplyScalar(9); say("hunting"); next = 2; tell?.("magnet", "loose", pos); } }
      if (["hunting", "gathering"].includes(state)) { if (state === "hunting") tilt = damp(tilt, 0, 4, dt); if (!free && pull(v) < c.sticks) { stuckAt.copy(v); for (const s of shots) { s.on = 0; s.m.visible = false; } wait = 1.2; say("yanked"); } }
      for (const s of shots) { if (s.on !== 2) { if (s.on === 1) { const k = clamp(1 - wait / c.warns, 0, 1), a = k * 7 + s.i * 1.257; v.set(Math.sin(a) * 1.5, 2.2 + Math.sin(a * 2) * 0.3, 1.7 + Math.cos(a) * 0.8).applyAxisAngle(w.set(0, 1, 0), heading).add(pos); s.p.lerpVectors(s.start, v, k * k * (3 - 2 * k)); s.p.y += Math.sin(k * PI) * 1.2; } continue; }
        s.p.addScaledVector(s.v, dt); s.v.y -= 5 * dt; if (!s.hit && Math.hypot(duck.x - s.p.x, duck.z - s.p.z) < c.grip && Math.abs(duck.y + 0.9 - s.p.y) < 1.5) { for (const o of shots) o.hit = true; struck = true; if (x.hurt("magnet", c.bite, s.p)) audio.play("click", { at: s.p, gain: 1, rate: 0.6 }); }
        const wallHit = !nav.free(s.p.x, s.p.z) && s.p.y < 2.6; if (wallHit || s.p.y < 0.2) { audio.play("click", { at: s.p, gain: 0.5, rate: 0.8 + Math.random() * 0.4 }); s.on = 0; s.m.visible = false; } }
      if (state !== "lying" && state !== "stuck" && state !== "yanked" && near < 3.4) vel.add(v.set(pos.x - duck.x, 0, pos.z - duck.z).multiplyScalar((3.4 - near) * 30 * dt / (near + 0.1))); for (const o of others(beast)) { const d = Math.hypot(pos.x - o.pos.x, pos.z - o.pos.z); if (state === "hunting" && d < 4) vel.add(v.set(pos.x - o.pos.x, 0, pos.z - o.pos.z).multiplyScalar((4 - d) * 10 * dt / (d + 0.1))); }
      const [bw, bd] = level.desk; pos.addScaledVector(vel, dt); pos.x = clamp(pos.x, 2.4 - bw / 2, bw / 2 - 2.4); pos.z = clamp(pos.z, 2.4 - bd / 2, bd / 2 - 2.4); if (state === "hunting" && vel.lengthSq() > 0.5) heading += angle(heading, Math.atan2(vel.x, vel.z)) * (1 - Math.exp(-5 * dt)); pos.y = damp(pos.y, nav.heightAt(pos.x, pos.z), 8, dt); lying = 1 - high;
      let busy = legs.filter((l) => l.step < 1).length; const flail = state === "stuck" || state === "yanked"; for (const l of legs) { v.copy(l.out).multiplyScalar(0.72 + high * 0.28).applyAxisAngle(w.set(0, 1, 0), heading).add(pos).addScaledVector(vel, 0.12); v.y = pos.y; if (flail) { l.foot.copy(v); l.foot.y = pos.y + 1.2 + Math.sin(hum * 19 + l.i * 2.1) * 0.9; l.step = 1; continue; } if (l.step >= 1) { if (l.foot.distanceTo(v) > 1.05 && busy < 3) { l.step = 0; l.from.copy(l.foot); busy++; } } else { l.step = Math.min(1, l.step + dt / 0.15); l.foot.lerpVectors(l.from, v, l.step); l.foot.y = v.y + Math.sin(l.step * PI) * 0.8; if (l.step === 1) tell?.("magnet", "step", l.foot); } } hum += dt;
      solid.put(pos.x, 0.9, pos.z, heading, near > 2.4 && state !== "yanked");
    },
    draw(dt, t) {
      const up = 0.02 + high * 1.45, shake = state === "gathering" ? Math.sin(t * 60) * 0.04 : 0; body.position.set(pos.x + shake, pos.y + up + Math.sin(t * 2) * 0.05 * high, pos.z); body.rotation.set(-0.12 * high - tilt * 0.5, heading, Math.sin(t * 9) * vel.length() * 0.008, "YXZ");
      if (state === "stuck") body.position.y = Math.max(body.position.y, stuckAt.y);
      body.updateMatrixWorld(); for (const l of legs) { // two bones that reach from the hip to the foot, knee up
        const A = v.copy(l.hip).applyMatrix4(body.matrixWorld), F = w.copy(l.foot); if (lying > 0.6) F.y = Math.max(F.y, 0.1); e.copy(F).sub(A); const far = clamp(e.length(), 0.8, L1 + L2 - 0.05), cos = clamp((L1 * L1 + far * far - L2 * L2) / (2 * L1 * far), -1, 1); e.normalize(); const pole = new THREE.Vector3(0, 1, 0); pole.addScaledVector(e, -pole.dot(e)).normalize(); const knee = A.clone().addScaledVector(e, L1 * cos).addScaledVector(pole, L1 * Math.sqrt(1 - cos * cos));
        l.up.position.copy(A); l.up.quaternion.copy(q.setFromUnitVectors(down, e.copy(knee).sub(A).normalize())); l.low.position.copy(knee); l.low.quaternion.copy(q.setFromUnitVectors(down, e.copy(F).sub(knee).normalize())); }
      for (const s of shots) if (s.on) { s.m.position.copy(s.p); s.m.rotation.set(t * 9 + s.i, s.on === 2 ? Math.atan2(s.v.x, s.v.z) : t * 5, 0, "YXZ"); if (s.on === 2) s.m.rotation.x = 0; }
    },
  };
  beast.reset(); return beast;
}
