import * as THREE from "three";
import { RAPIER } from "../core/physics.js";
import { cyl, donut, tube } from "../world/kit.js";
import { G, at, group } from "../world/garage-looks.js";
import { plug } from "../world/garage-power.js";
import { angle } from "./rig.js";

// The Live Wire. An orange extension cord. It wants your light, and near you it can take it through the air. It does not give up.
// But it is plugged in: run around something, the cord winds up, and it pulls itself out of the wall. Then it is only a cord for a while.
const { damp, clamp } = THREE.MathUtils, N = 120, SIDES = 8, NECK = 5.4;
export function createLiveWire(c, { level, nav, scene, physics, audio, tell }) {
  const { at: [hx, hz], socket: [sx, sz] } = level.lairs.wire, home = new THREE.Vector3(hx, 0, hz), wall = new THREE.Vector3(sx, 0.35, sz), root = new THREE.Group();
  // The cord: one long soft tube, made again every frame
  const pos3 = new Float32Array(N * SIDES * 3), nor = new Float32Array(N * SIDES * 3), index = [], geo = new THREE.BufferGeometry(); for (let i = 0; i < N - 1; i++) for (let j = 0; j < SIDES; j++) { const a = i * SIDES + j, b = i * SIDES + (j + 1) % SIDES; index.push(a, a + SIDES, b, b, a + SIDES, b + SIDES); }
  geo.setAttribute("position", new THREE.BufferAttribute(pos3, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(N * SIDES * 2), 2)); geo.setIndex(index);
  const skin = G.orange.clone(), cord = new THREE.Mesh(geo, skin); cord.frustumCulled = false;
  // Its head: a plug with bent pins for teeth. The rubber is torn behind it, and the copper stands up like hair
  const jaw = plug(), hair = group(...Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.28, l = 0.5 + (i * 7 % 5) * 0.12; return tube([[Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0], [Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0.2 + l * 0.3], [Math.cos(a + 0.3) * (0.4 + l * 0.3), Math.sin(a + 0.3) * (0.4 + l * 0.3), 0.25 + l]], 0.022, G.copper, 7); }), at(donut(0.2, 0.05, G.copper), 0, 0, 0.05)), head = group(jaw, at(hair, 0, 0, 0.95)); head.scale.setScalar(1.35);
  const end = group(plug()); end.scale.setScalar(1.1); // the other end, in the wall
  root.add(cord, head, end); scene.add(root); root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 0.22), new THREE.MeshBasicMaterial({ color: "#bfe6ff" }), 26), bits = Array.from({ length: 26 }, () => ({ on: 0, p: new THREE.Vector3(), v: new THREE.Vector3() })), o3 = new THREE.Object3D(), none = new THREE.Matrix4().makeScale(0, 0, 0); sparks.frustumCulled = false; scene.add(sparks); let nextBit = 0;
  const spark = (p, n) => { for (let i = 0; i < n; i++) { const b = bits[nextBit++ % bits.length]; b.on = 0.25 + Math.random() * 0.3; b.p.copy(p); b.v.set((Math.random() - 0.5) * 9, 2 + Math.random() * 6, (Math.random() - 0.5) * 9); } };
  const pos = home.clone(), vel = new THREE.Vector3(), way = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), tail = wall.clone();
  let state = "lying", wait = 0, high = 0, heading = 0.6, field = null, fieldIn = 0, corners = [], used = 0, tight = 0, zap = 0, near = 99, t0 = 0, flick = 0, bite = false, wound = 0;
  const say = (what) => { state = what; tell?.("wire", what, pos); };
  // Is there something tall between two places? Loose things and the duck do not count
  const ray = new RAPIER.Ray({ x: 0, y: 0.7, z: 0 }, { x: 0, y: 0, z: 0 }), clear = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z); if (l < 0.3) return true; ray.origin.x = a.x; ray.origin.z = a.z; ray.dir.x = (b.x - a.x) / l; ray.dir.z = (b.z - a.z) / l; return !physics.castRay(ray, l - 0.1, true, undefined, undefined, undefined, undefined, (k) => !!k.parent()?.isFixed() && !nav.ignore.has(k.parent().handle)); };
  const last = new THREE.Vector3(); // the last place from where the newest corner could see the head
  function wind(dt) { // the cord bends round whatever is in the way, like a string
    const top = () => corners.at(-1) ?? tail;
    if (!clear(top(), pos)) { if (corners.length < 12) corners.push(last.clone().setY(0.17)); } else last.copy(pos);
    if (corners.length && clear(corners.at(-2) ?? tail, pos)) corners.pop();
    for (let i = 0; i < corners.length; i++) { const a = corners[i - 1] ?? tail, b = corners[i + 1] ?? pos, p = corners[i]; v.copy(a).lerp(b, 0.5).sub(p).multiplyScalar(Math.min(0.5, 6 * dt)).add(p).setY(0.17); if (clear(a, v) && clear(v, b)) p.copy(v); }
    used = 0; wound = 0; let p = tail, turn = null; for (const q of [...corners, pos]) { used += Math.hypot(q.x - p.x, q.z - p.z); const a = Math.atan2(q.x - p.x, q.z - p.z); if (turn !== null) wound += Math.abs(angle(turn, a)); turn = a; p = q; }
  }
  const beast = {
    root, kind: "wire", pos, get doing() { return state; }, get cord() { return { used, wound, tight, corners: corners.length }; },
    get state() { return ["hunting", "warning", "striking", "resting"].includes(state) ? "chase" : "idle"; }, get active() { return beast.state === "chase"; }, get holding() { return false; }, get slows() { return zap > 0 ? c.slows : 1; }, get hint() { return zap > 0.2 && near < c.drains ? { words: "it drinks your light. run around something!", key: "" } : null; },
    get alarm() { return { state: { lying: "closed", stirring: "opening", hunting: "watching", resting: "watching", warning: "locked", striking: "attack" }[state], y: 1.4 + high * 2.6 }; },
    reset() { state = "lying"; wait = 0; high = zap = tight = 0; pos.copy(home); last.copy(home); vel.set(0, 0, 0); corners = []; tail.copy(wall); heading = 0.6; },
    step(dt, x) {
      const duck = x.duck.pos; near = Math.hypot(duck.x - pos.x, duck.z - pos.z); wait -= dt; t0 += dt; flick -= dt; zap = Math.max(0, zap - dt);
      const low = duck.y < c.climbs;
      if (state === "lying") { vel.set(0, 0, 0); high = damp(high, 0, 4, dt); if (wait < 0 && x.awake && near < (x.finale ? c.sees * 2 : x.mode === "off" ? c.sees * 0.45 : c.sees)) { say("stirring"); wait = c.wakes; x.heard?.(); } }
      else if (state === "stirring") { high = damp(high, 0.8, 3, dt); heading += angle(heading, Math.atan2(duck.x - pos.x, duck.z - pos.z)) * (1 - Math.exp(-3 * dt)); if (wait < 0) say("hunting"); }
      else if (state === "hunting") {
        if ((fieldIn -= dt) < 0) { fieldIn = 0.2; field = nav.field(duck, field); } nav.steer(field, pos, duck, way);
        const held = used > c.cord - 0.5 && way.dot(v.copy(corners.at(-1) ?? tail).sub(pos).setY(0).normalize()) < 0.1, pace = (x.finale ? c.finale : 1) * (x.mode === "off" ? 0.55 : 1) * (near < 3 ? 0.4 : 1);
        vel.lerp(w.copy(way).multiplyScalar(held ? 0 : c.speed * pace), 1 - Math.exp(-6 * dt)); high = damp(high, low ? 0.85 : 1, 4, dt);
        if (held && wound > c.winds) { if ((tight += dt) > c.pulls) return beast.unplug(); if (flick < 0) { flick = 0.12; spark(tail, 3); audio.play("rattle", { at: pos, gain: 0.5, rate: 1.5 }); } } else tight = Math.max(0, tight - dt);
        if (near < c.drains && low) { zap = 0.3; x.sip(c.steals * dt, "wire"); if (flick < 0) { flick = 0.1 + Math.random() * 0.14; v.copy(duck).setY(duck.y + 1.2); spark(v, 1); audio.play("click", { at: duck, gain: 0.4, rate: 2 }); } }
        if (near < c.reach && low && wait < 0) { say("warning"); wait = c.warns; }
        if (x.mode === "off" && near > c.sees * 0.6 && !x.finale) { say("lying"); wait = 3; }
      } else if (state === "warning") { // it stops, rears up and shows its teeth
        vel.multiplyScalar(Math.exp(-12 * dt)); high = damp(high, 1.25, 7, dt); if (wait > c.locks) heading += angle(heading, Math.atan2(duck.x - pos.x, duck.z - pos.z)) * (1 - Math.exp(-8 * dt)); if (flick < 0) { flick = 0.09; spark(head.position, 2); }
        if (wait < 0) { from.copy(pos); const l = Math.min(c.leap, near + 1.2); to.set(pos.x + Math.sin(heading) * l, 0, pos.z + Math.cos(heading) * l); for (let k = 1; k > 0 && !nav.free(to.x, to.z); k -= 0.2) to.lerpVectors(from, to, 0.8); t0 = 0; bite = false; vel.set(0, 0, 0); say("striking"); }
      } else if (state === "striking") {
        const k = Math.min(1, t0 / 0.24); pos.lerpVectors(from, to, k * k * (3 - 2 * k)); high = damp(high, 0.25, 16, dt);
        if (!bite && k > 0.3 && Math.hypot(duck.x - pos.x, duck.z - pos.z) < c.grip && duck.y < 1.6) { bite = true; if (x.hurt("wire", c.bite, pos)) { spark(v.copy(duck).setY(1.4), 14); audio.play("sting", { gain: 0.4, rate: 1.7 }); } }
        if (k >= 1) { say("resting"); wait = c.rests; spark(pos, 5); }
      } else if (state === "resting") { vel.multiplyScalar(Math.exp(-10 * dt)); high = damp(high, 0.5, 3, dt); if (wait < 0) { say("hunting"); wait = c.again; } }
      else if (state === "dead") { // nothing but a cord. Later the wall pulls it back in
        vel.set(0, 0, 0); high = damp(high, 0, 7, dt); if (wait < 2.4) { tail.lerp(wall, 1 - Math.exp(-3 * dt)); if (wait < 1.2) corners = []; } if (wait < 0) { tail.copy(wall); corners = []; last.copy(pos); if (!clear(tail, pos)) { pos.copy(home); last.copy(home); } spark(wall, 10); say("stirring"); wait = c.wakes; }
      }
      const [bw, bd] = level.desk; if (state !== "striking") { pos.addScaledVector(vel, dt); if (vel.lengthSq() > 0.6) heading += angle(heading, Math.atan2(vel.x, vel.z)) * (1 - Math.exp(-7 * dt)); }
      pos.x = clamp(pos.x, 1.4 - bw / 2, bw / 2 - 1.4); pos.z = clamp(pos.z, 1.4 - bd / 2, bd / 2 - 1.4);
      if (state !== "dead") { wind(dt); const over = used - c.cord; if (over > 0) { v.copy(corners.at(-1) ?? tail).sub(pos).setY(0).normalize(); pos.addScaledVector(v, over); } }
      pos.y = damp(pos.y, nav.heightAt(pos.x, pos.z), 10, dt);
    },
    unplug() { say("dead"); wait = c.dead; tight = zap = 0; spark(tail, 16); audio.play("crack", { at: tail, gain: 1, rate: 1.4 }); v.copy(corners[0] ?? pos).sub(tail).setY(0).normalize(); tail.addScaledVector(v, 3.4).setY(0.3); },
    draw(dt, t) {
      // Through the corners, in slow snakes when there is slack, straight when it is pulled
      const slack = clamp((c.cord - used) / c.cord, 0, 1), dead = state === "dead", path = [tail, ...corners, pos]; let i = 0, done = 0, seg = path[0].distanceTo(path[1]) || 0.01, px = 0, py = 0, pz = 0; const all = path.slice(1).reduce((s, p, k) => s + Math.hypot(p.x - path[k].x, p.z - path[k].z), 0) || 0.01;
      const P = (k, out) => { const l = k * all; while (i < path.length - 2 && l > done + seg) { done += seg; i++; seg = Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z) || 0.01; } const q = clamp((l - done) / seg, 0, 1), a = path[i], b = path[i + 1], nx = (b.z - a.z) / seg, nz = -(b.x - a.x) / seg, room = Math.sin(q * Math.PI), left = all - l, wave = Math.sin(l * 0.62 - (dead ? 0 : t * (1.2 + vel.length() * 0.7))) * Math.min(1.25, slack * 2.4) * room * Math.min(1, seg / 7), up = left < NECK && !dead ? Math.sin((1 - left / NECK) * Math.PI / 2) ** 2.2 : 0; return out.set(a.x + (b.x - a.x) * q + nx * wave, Math.max(0.17, nav.heightAt(a.x + (b.x - a.x) * q, a.z + (b.z - a.z) * q) * (corners.length ? 0.3 : 1) + 0.17) + up * high * 1.9 + (k < 0.02 ? (1 - k / 0.02) * (tail.y - 0.17) : 0), a.z + (b.z - a.z) * q + nz * wave); };
      const a = new THREE.Vector3(), b = new THREE.Vector3(); P(0, a);
      for (let n = 0; n < N; n++) { P(Math.min(1, (n + 1) / (N - 1)), b); w.copy(b).sub(a); if (w.lengthSq() < 1e-6) w.set(px, py, pz); w.normalize(); px = w.x; py = w.y; pz = w.z; const sl = Math.hypot(w.x, w.z) || 1, ax = w.z / sl, az = -w.x / sl, ux = -w.y * az * 1, uy = sl, uz = w.y * ax * 1, fat = 0.17 + (n > N - 6 ? 0.03 : 0); for (let j = 0; j < SIDES; j++) { const q = j / SIDES * 6.283, cs = Math.cos(q), sn = Math.sin(q), k = (n * SIDES + j) * 3, X = ax * cs + ux * sn, Y = uy * sn, Z = az * cs + uz * sn; pos3[k] = a.x + X * fat; pos3[k + 1] = Math.max(0.01, a.y + Y * fat); pos3[k + 2] = a.z + Z * fat; nor[k] = X; nor[k + 1] = Y; nor[k + 2] = Z; } if (n < N - 1) a.copy(b); }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
      const shake = state === "warning" ? 0.09 : zap > 0 ? 0.04 : 0; head.position.set(a.x + Math.sin(heading) * 1.1 + (Math.random() - 0.5) * shake, a.y + 0.16 + (dead ? 0.05 : 0), a.z + Math.cos(heading) * 1.1 + (Math.random() - 0.5) * shake); head.rotation.set(state === "warning" ? 0.35 : (high * 0.18 - 0.05 + Math.sin(t * 2.1) * 0.05 * high), heading + Math.PI + Math.sin(t * 1.4) * 0.12 * high, dead ? 1.2 : Math.sin(t * 1.1) * 0.12 * high, "YXZ");
      end.position.set(tail.x, tail.y + (state === "dead" ? 0 : 0.45), tail.z); end.rotation.set(state === "dead" ? 0 : -Math.PI / 2, 0.4, 0);
      bits.forEach((s, k) => { if (s.on <= 0) return sparks.setMatrixAt(k, none); s.on -= dt; s.v.y -= 26 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < 0.05) { s.p.y = 0.05; s.v.y *= -0.4; } o3.position.copy(s.p); o3.lookAt(v.copy(s.p).add(s.v)); o3.scale.setScalar(Math.min(1, s.on * 4)); o3.updateMatrix(); sparks.setMatrixAt(k, o3.matrix); }); sparks.instanceMatrix.needsUpdate = true;
    },
  };
  beast.reset(); return beast;
}
