import * as THREE from "three";
import { innards, shapeSticker, wide, STICKER, cutAt } from "../world/jug.js";
import { eyeball } from "../world/vessels.js";
import { mat } from "../world/kit.js";
import { whole } from "../core/slots.js";
import { createRig, angle } from "./rig.js";

// The Acid Jug (image 6). One of the real jugs on the bench, a different one every night. Stay beside it in Normal Glow and
// the sticker lifts like an eyelid. Let it finish and the jug breaks open along the crack that all of them have.
// Then it hops after you and bites. Bright light in its eye makes it give up, and you are faster than it is. Every sound or scare can listen to tell(what, place).
const { damp, clamp, smoothstep: ease } = THREE.MathUtils, R = Math.random, UP = new THREE.Vector3(0, 1, 0);
export function createAcidJug(c, { level, world, nav, scene, blood, tell }) {
  const jugs = world.props.filter((p) => p.kind === "jug"), size = level.props.find((p) => p.kind === level.lairs.jug.oneOf).size, [w, h] = size;
  const inside = innards(size), root = new THREE.Group(), pos = new THREE.Vector3(), home = new THREE.Vector3(), way = new THREE.Vector3(), v = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3();
  // What the sticker was covering
  const a0 = STICKER.angle, out = new THREE.Vector3(Math.sin(a0), 0, Math.cos(a0)), wall = wide(STICKER.y) * w / 2, r = 0.5, eye = eyeball(r, "#b8860f"), socket = new THREE.PlaneGeometry(1, 1, 22, 22), under = new THREE.Group();
  { const uv = socket.attributes.uv; for (let i = 0; i < uv.count; i++) { const x = uv.getX(i) * 2 - 1, y = uv.getY(i) * 2 - 1, d = Math.hypot(x, y), m = Math.max(Math.abs(x), Math.abs(y)), k = d ? m / d * (0.93 + 0.05 * Math.sin(Math.atan2(y, x) * 7) * m) : 1; uv.setXY(i, (x * k + 1) / 2, (y * k + 1) / 2); } } // a round, torn edge
  shapeSticker(socket, size, 0); { const p = socket.attributes.position, uv = socket.attributes.uv, col = new Float32Array(p.count * 3), k = new THREE.Color(); for (let i = 0; i < p.count; i++) { const x = uv.getX(i) * 2 - 1, y = uv.getY(i) * 2 - 1, d = Math.hypot(x, y), a = Math.atan2(y, x); k.set(d < 0.62 ? "#5c0d14" : "#8a2a2c").lerp(new THREE.Color("#1c0406"), clamp(Math.abs(Math.sin(a * 9 + d * 5)) * 0.6 + (d > 0.85 ? 0.35 : 0), 0, 1)); col.set([k.r, k.g, k.b], i * 3); const far = Math.hypot(p.getX(i), p.getZ(i)), q = (far - 0.018 + 0.05 * Math.max(0, 1 - ((d - 0.66) / 0.16) ** 2)) / far; p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } socket.setAttribute("color", new THREE.BufferAttribute(col, 3)); socket.setAttribute("edge", new THREE.BufferAttribute(new Float32Array(p.count), 1)); socket.computeVertexNormals(); }
  under.add(new THREE.Mesh(socket, inside.flesh), eye);
  const drool = mat("#7a2a1c", 0.05, { transparent: true, opacity: 0.75, clearcoat: 1, clearcoatRoughness: 0.03 }), strings = [-0.42, -0.15, 0.12, 0.38].map((x) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.012, 1, 6).translate(0, -0.5, 0), drool); m.userData.x = x; under.add(m); return m; });
  const spit = [-0.7, -0.25, 0.2, 0.65, 0.95].map((a) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.022, 1, 6).translate(0, -0.5, 0), drool); m.userData.a = a; return m; }); // hangs between the teeth
  root.add(inside.above, inside.below, under, ...inside.feet, ...spit); scene.add(root);
  const lid = new THREE.PlaneGeometry(1, 1, 16, 22);
  // Your own models: acidJug.glb (bones jaw, sticker1, sticker2) is the monster, jug.glb is what all the ordinary ones look like
  const rig = whole("acidJug") ? createRig("acidJug") : null, plain = !!whole("jug"), q1 = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  const dress = (p, awake) => { if (!rig && !plain) return; const mine = p === jug; p.group.children.forEach((o) => { const built = o === top || o === bottom || ["jugTop", "jugBottom"].includes(o.name) || inside.feet.includes(o); if (rig && o === rig.root) o.visible = true; else if (built) o.visible = !rig && mine && awake || !plain && !(rig && mine); else o.visible = !(mine && (rig || awake)); }); };
  let jug = null, top, bottom, sticker, shared, state = "still", near = 99, peel = 0, shown = -1, open = 0, want = 0, legs = 0, face = 0, bed = 0, wait = 0, field = null, walk = 0, bites = 0, t0 = 0, snap = 0, lift = 0, lean = 0, look = 0, moving = 0, firm = true, glare = 0;
  const HUNTS = ["opening", "walking", "rearing", "lunging", "biting"];
  const say = (what) => { state = what; tell?.("jug", what, pos); };
  const put = () => { jug.group.position.copy(pos); jug.group.rotation.y = face; };
  const solid = (on) => { jug.body.setTranslation(on ? pos : { x: pos.x, y: -40, z: pos.z }, false); };
  function leave() { // an ordinary jug again
    if (!jug) return; sticker.geometry = shared; pos.copy(home); face = bed; put(); solid(true); for (const g of [top, bottom]) { g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); } nav.ignore.delete(jug.body.handle);
  }
  const beast = {
    root, kind: "jug", pos, get state() { return HUNTS.includes(state) ? "chase" : "idle"; }, get active() { return HUNTS.includes(state) || peel > 0.45; }, get doing() { return state; }, get peel() { return peel; }, get who() { return jug; },
    reset(which = Math.floor(R() * jugs.length)) {
      leave(); jug = jugs[which]; top = jug.group.getObjectByName("jugTop"); bottom = jug.group.getObjectByName("jugBottom"); sticker = jug.group.getObjectByName("sticker");
      home.copy(jug.home.pos); pos.copy(home); bed = face = new THREE.Euler().setFromQuaternion(jug.home.rot, "YXZ").y; shared = sticker.geometry; shapeSticker(lid, size, 0); if (!lid.attributes.edge) lid.setAttribute("edge", new THREE.BufferAttribute(new Float32Array(lid.attributes.position.count), 1)); sticker.geometry = lid;
      if (rig) jug.group.add(rig.root); top.add(inside.above, under, ...spit); bottom.add(inside.below); jug.group.add(...inside.feet);
      state = "still"; glare = 0; peel = open = want = legs = snap = lift = lean = moving = 0; shown = -1; beast.draw(0, 0);
    },
    step(dt, x) {
      const duck = x.duck.pos; near = Math.hypot(duck.x - pos.x, duck.z - pos.z); wait -= dt; t0 += dt; moving = 0;
      glare = x.mode === "bright" && near < c.fears ? glare + dt : 0;
      if (glare > 0.35 && ["opening", "walking", "rearing"].includes(state)) { tell?.("jug", "blinded", pos); want = 0; peel = 0.5; say("home"); }
      if (state === "still") {
        const close = near < c.near && x.mode === "normal" && x.awake, busy = (x.duck.speed ?? 0) < 1.2; // busy picking something up: that is when it dares
        const was = peel; peel = clamp(peel + dt * (close ? (busy ? 1 : 0.6) / c.patience : x.mode === "bright" ? -0.8 : -0.15) + (close ? x.noises.filter((n) => n.loud === c.wakesAt).length * c.startle : 0), 0, 1);
        if (was === 0 && peel > 0) tell?.("jug", "peel", pos); if (close && peel > 0.25 && R() < dt * 1.5) blood.drop(eye.getWorldPosition(v).addScaledVector(UP, -0.3));
        if (peel >= 1) { x.heard?.(); say("opening"); wait = 0.75; want = 1; nav.ignore.add(jug.body.handle); }
      } else if (state === "opening") { legs = Math.min(1, legs + dt * 2.2); if (wait < 0) { say("walking"); wait = c.hunts; bites = 0; } }
      else if (state === "walking" || state === "home") {
        const back = state === "home", goal = back ? home : duck; field = nav.field(goal, field); nav.steer(field, pos, goal, way); const left = Math.hypot(goal.x - pos.x, goal.z - pos.z);
        const turn = angle(face, Math.atan2(way.x, way.z)); face += turn * (1 - Math.exp(-6 * dt)); const pace = (back ? c.speed * 0.7 : c.speed) * clamp(1.2 - Math.abs(turn), 0.1, 1) * Math.min(1, left / 1.5 + 0.15);
        const hop = Math.max(0, Math.sin(walk * Math.PI)); if (left > (back ? 0.25 : c.reach - 0.4)) { pos.addScaledVector(way, pace * hop * 1.5 * dt); moving = 1; const was = Math.floor(walk); walk += dt * 3.1; if (Math.floor(walk) > was) { tell?.("jug", "step", pos); if (R() < 0.6) blood.mark(pos.x + (R() - 0.5) * 2, 0, pos.z + (R() - 0.5) * 2, 0.35 + R() * 0.3); } }
        want = back ? 0.12 : 0.55 + 0.3 * Math.sin(t0 * 3.4);
        if (back) { if (left < 0.35) { say("settling"); wait = 1.3; } }
        else if (near < c.reach && Math.abs(turn) < 0.6) { say("rearing"); wait = c.warns; want = 1.25; }
        else if ((wait < 0 && !x.finale) || near > c.gives || duck.y > 2.4) say("home");
      } else if (state === "rearing") { face += angle(face, Math.atan2(duck.x - pos.x, duck.z - pos.z)) * (1 - Math.exp(-5 * dt)); lean = damp(lean, -0.3, 10, dt); if (wait < 0) { say("lunging"); t0 = 0; from.copy(pos); const l = clamp(near - w / 2 - 1.3, 0, 2.4); to.set(pos.x + Math.sin(face) * l, 0, pos.z + Math.cos(face) * l); if (!nav.free(to.x, to.z)) to.copy(pos); } }
      else if (state === "lunging") {
        const k = Math.min(1, t0 / 0.24); pos.lerpVectors(from, to, k); lift = Math.sin(k * Math.PI) * 0.8; lean = 0.32 * k; want = k < 0.75 ? 1.3 : 0;
        if (k >= 1) { if (near < w / 2 + 1.9 && Math.abs(angle(face, Math.atan2(duck.x - pos.x, duck.z - pos.z))) < 0.8 && duck.y < 2.4 && x.hurt("jug", c.bite, pos)) bites = c.bites; snap = 1; open = 0.03; want = 0; lift = 0; bites++; say("biting"); wait = 0.7; for (let i = 0; i < 6; i++) blood.drop(v.set((R() - 0.5) * 2, 2, 1.7).applyAxisAngle(UP, face).add(pos), 3); }
      } else if (state === "biting") { if (wait < 0.4) want = 0.5; if (wait < 0) { if (bites >= c.bites) say("home"); else { say("walking"); wait = c.hunts * 0.6; } } }
      else if (state === "settling") {
        pos.lerp(home, 1 - Math.exp(-5 * dt)); face += angle(face, bed) * (1 - Math.exp(-5 * dt)); want = 0; if (wait < 0.9) { legs = Math.max(0, legs - dt * 2); peel = Math.max(0, peel - dt * 1.4); }
        if (wait < 0 && peel === 0 && open < 0.01) { pos.copy(home); face = bed; nav.ignore.delete(jug.body.handle); say("still"); }
      }
      if (!["rearing", "lunging"].includes(state)) lean = damp(lean, 0, 8, dt);
      firm = state === "still" || near > w / 2 + (firm ? 0.55 : 1.05); solid(firm); // it never crushes you
      look += (clamp(angle(face + a0, Math.atan2(duck.x - pos.x, duck.z - pos.z)), -0.8, 0.8) - look) * (1 - Math.exp(-7 * dt));
    },
    draw(dt, t) {
      open = damp(open, want, want > open ? 9 : 22, dt); if (want === 0 && open < 0.004) open = 0; snap = damp(snap, 0, 7, dt);
      const woken = peel > 0.015 || open > 0 || legs > 0; for (const o of [under]) o.visible = woken; for (const o of [inside.above, inside.below, ...spit]) o.visible = open > 0;
      if (Math.abs(peel - shown) > 0.004 || (peel === 0 && shown !== 0)) { shown = peel; shapeSticker(lid, size, ease(peel, 0, 1) * 0.92); }
      put(); const step = Math.max(0, Math.sin(walk * Math.PI)) * moving, shake = state === "opening" ? Math.sin(t * 70) * 0.03 * (1 - legs) : 0, up = legs * 0.42 + lift + step * 0.28, sway = Math.sin(walk * Math.PI / 1) * Math.cos(Math.floor(walk) * Math.PI) * 0.07 * moving;
      bottom.position.set(shake, up, 0); bottom.rotation.set(lean * 0.5, 0, sway);
      top.position.set(shake, up + open * 0.28, -open * 0.12); top.rotation.set(lean * 0.5 - open * 0.42, 0, sway * 1.4 + Math.sin(t * 2.3) * 0.02 * open); // the back of the crack is the hinge
      if (rig) { rig.clear(); rig.shift.set(shake, up, 0); rig.turn("jaw", q1.setFromAxisAngle(X, -open * 0.42)); rig.turn("sticker1", q1.setFromAxisAngle(X, -peel * 1.1)); rig.turn("sticker2", q1.setFromAxisAngle(X, -peel * 2.4)); rig.apply(); rig.root.rotation.z = sway; }
      const y = cutAt(Math.PI) * h, z = -w / 2, a = top.rotation.x - lean * 0.5; top.position.y += y - (y * Math.cos(a) - z * Math.sin(a)) + z * 0; top.position.z += z - (y * Math.sin(a) + z * Math.cos(a));
      for (const f of inside.feet) { f.visible = legs > 0.02; const k = Math.max(0, Math.sin(walk * Math.PI + f.userData.a * 2)) * moving; f.scale.y = Math.max(0.02, legs); f.position.y = lift + k * 0.25; f.rotation.x = -k * 0.4; }
      if (rig || plain) for (const p of jugs) dress(p, woken);
      if (woken) {
        const flat = 0.965 + 0.035 * ease(peel, 0.45, 0.8); under.scale.set(flat, 1, flat); // stays behind the sticker until it lifts
        const e = ease(peel, 0.55, 0.95), in_ = wall - r * (1.06 - 0.9 * e); eye.position.copy(out).multiplyScalar(in_).setY(STICKER.y * h - 0.1); eye.rotation.set(-0.3 * e + Math.sin(t * 1.9) * 0.05, a0 + look + Math.sin(t * 37) * 0.012, 0, "YXZ");
        const s = STICKER.size * w * 1.15, line = (ease(peel, 0, 1) * 0.92 * 0.97 - 0.5) * s; for (const m of strings) { const x = m.userData.x * s, R1 = wall + 0.12 + 0.2 * peel, a1 = a0 + x / wall; m.position.set(Math.sin(a1) * R1, STICKER.y * h + line, Math.cos(a1) * R1); m.scale.set(1, Math.max(0.01, Math.min(1, line + s / 2) * (0.45 + 0.35 * Math.sin(t * 1.3 + x * 9)) * Math.sin(Math.min(1, peel * 1.3) * Math.PI * 0.8)), 1); }
      }
      if (open > 0) for (const m of spit) { const a1 = m.userData.a, y1 = cutAt(a1) * h, R1 = (wide(cutAt(a1)) - 0.12) * w / 2; m.position.set(Math.sin(a1) * R1, y1 - 0.05, Math.cos(a1) * R1); m.scale.set(1.2 - open * 0.5, Math.max(0.01, open * 1.5 * (0.6 + 0.4 * Math.sin(a1 * 7))), 1); m.rotation.x = open * 0.42; }
    },
  };
  beast.reset(); return beast;
}
