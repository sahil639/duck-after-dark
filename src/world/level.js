import * as THREE from "three";
import { RAPIER, GROUP } from "../core/physics.js";
import { model } from "../core/slots.js";
import { bake, box, mat, place, sheet } from "./kit.js";
import { shapes as deskShapes } from "./shapes.js";
import { build as deskBuild } from "./props.js";
import { labBuild } from "./lab.js";
import { labShapes } from "./lab-shapes.js";
import { garageBuild } from "./garage.js";
import { garageShapes } from "./garage-shapes.js";
import { benchMarks } from "./garage-looks.js";
import { STEP } from "./keyboard.js";
import * as art from "./art.js";
import { stainable } from "./stains.js";
import { benchTop } from "./bench.js";
import { marks, deskSize } from "../render/surface.js";

const build = { ...deskBuild, ...labBuild, ...garageBuild }, shapes = { ...deskShapes, ...labShapes, ...garageShapes };
const TALL = 3; // props taller than this turn see-through when they hide the duck
// Parts high up that have no body: how wide, from and to which height, and how far from the middle
const CROWNS = { plant: { r: 3.2, from: 2.5, to: 9 }, ringStand: { r: 1.9, from: 4.4, to: 10.4, x: 1, z: 2.4 }, gloveBox: { r: 2, from: 2.4, to: 5 }, magnifier: { r: 2.4, from: 6, to: 12.4, x: 1.5, z: 0.4 } };
const LYING = ["tumbler", "stylus"]; // these are long, not tall

export function buildLevel(level, physics, extras) {
  const root = new THREE.Group(), props = [], cables = [], tallByCollider = new Map();
  const [w, d] = level.desk;
  const stone = level.marble, bench = stone || level.wood; // dark marble instead of the wooden desk. bench = a big one, with many things as high as the duck
  deskSize.value.set(w, d);
  if (!stone) marks.value = level.wood ? benchMarks(w, d, level.marks) : art.deskMarks();
  const top = stone ? new THREE.Group() : place(sheet(w - 0.5, d - 0.5, mat(level.wood ? "#99a68c" : "#ffffff", level.wood ? 0.62 : 0.52, { kind: "desk" })), 0, 0.004, 0);
  const secret = new THREE.MeshStandardMaterial({ color: "#ffe9c9", map: bench ? null : art.clues(), transparent: true, opacity: 0, depthWrite: false, roughness: 1 });
  const clue = place(sheet(w, d, secret), 0, 0.012, 0);
  const slab = stone ? benchTop(level) : level.wood ? place(box(w, 3, d, mat("#7f8872", 0.7, { kind: "desk" }), 0.22), 0, -1.5, 0) : place(box(w, 1.5, d, mat("#b0a8a0", 0.6, { kind: "desk" }), 0.4), 0, -0.75, 0);
  const still = [slab, top]; // still = things that never move, so their moonlight can be baked
  root.add(slab, top); if (!bench) root.add(clue);
  stainable(slab); stainable(top);

  const ground = physics.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const floor = (x, y, z, hw, hh, hd) => physics.createCollider(RAPIER.ColliderDesc.cuboid(hw, hh, hd).setTranslation(x, y, z).setFriction(0.5).setCollisionGroups(GROUP.prop), ground);
  floor(0, -0.75, 0, w / 2, 0.75, d / 2);
  for (const [x, z, hw, hd] of [[w / 2 + 1, 0, 1, d], [-w / 2 - 1, 0, 1, d], [0, d / 2 + 1, w, 1], [0, -d / 2 - 1, w, 1]])
    physics.createCollider(RAPIER.ColliderDesc.cuboid(hw, 30, hd).setTranslation(x, 25, z).setFriction(0).setCollisionGroups(GROUP.wall), ground);

  let pressable = null;
  for (const p of level.props) {
    const tall = !p.low && (p.size?.[1] > (bench ? 1.9 : TALL) && !LYING.includes(p.kind)) || p.kind === "lamp" || p.high;
    const g = new THREE.Group(), yours = model(p.kind, p.size);
    if (yours) g.add(yours, ...build[p.kind](p.size, { ...p, ...extras }).filter((o) => o.userData.keep));
    else bake(g.add(...build[p.kind](p.size, { ...p, ...extras })));
    if (p.at) g.position.set(p.at[0], p.y ?? 0, p.at[1]);
    g.rotation.y = THREE.MathUtils.degToRad(p.turn ?? 0);
    g.userData.stays = !!p.stays;
    root.add(g);
    if ((!tall || p.bloody || (bench && p.size?.[1] <= TALL)) && p.kind !== "plant") stainable(g);
    if (p.kind === "cable" || !shapes[p.kind]) cables.push(g); // things without a body are hidden by hand in the last scene
    if (!p.weight) still.push(g);
    const keys = g.children.find((c) => c.userData.pressable);
    if (keys) pressable = { group: g, keys, list: keys.userData.pressable, sink: new Float32Array(keys.count), down: new Uint8Array(keys.count) };

    const colliders = shapes[p.kind]?.(p.size, p);
    if (!colliders) continue;
    const desc = p.weight ? RAPIER.RigidBodyDesc.dynamic().setLinearDamping(0.6).setAngularDamping(1.2) : RAPIER.RigidBodyDesc.fixed();
    const body = physics.createRigidBody(desc.setTranslation(...g.position).setRotation(g.quaternion));
    const prop = { kind: p.kind, stays: !!p.stays, group: g, body, home: { pos: g.position.clone(), rot: g.quaternion.clone() }, from: { pos: g.position.clone(), rot: g.quaternion.clone() }, moves: !!p.weight, thin: p.thin && p.size[0] / 2, tall: p.size?.[1], fade: 1, mats: null, clears: [] };
    for (const c of colliders) {
      c.setFriction(0.5).setRestitution(0.12).setCollisionGroups(GROUP.prop);
      if (p.weight) c.setMass(p.weight / colliders.length);
      const made = physics.createCollider(c, body);
      if (tall) tallByCollider.set(made.handle, prop);
    }
    if (tall || p.kind === "plant") {
      const top = CROWNS[p.kind]; // leaves have no body, so check them by hand
      if (top) { const at = new THREE.Vector3(top.x ?? 0, 0, top.z ?? 0).applyQuaternion(g.quaternion); prop.crown = { ...top, at }; }
      prop.mats = new Map();
      g.traverse((o) => {
        if (o.isMesh && o.material.uniforms?.fade) prop.clears.push(o.material.uniforms.fade); // glass and what is in it
        if (!o.isMesh || !o.material.isMeshStandardMaterial || o.material.colorWrite === false) return;
        if (!prop.mats.has(o.material)) {
          const m = o.material.clone();
          if (m.transparent) m.userData.clear = m.opacity; else m.alphaHash = true; // glass stays glass
          prop.mats.set(o.material, m);
        }
        o.material = prop.mats.get(o.material);
      });
    }
    props.push(prop);
  }
  root.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.castShadow = !o.userData.noShadow; o.receiveShadow = true; } });
  props.filter((p) => p.kind === "scrap").forEach((p) => p.group.traverse((o) => { o.receiveShadow = false; }));
  top.castShadow = clue.castShadow = false;

  const local = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3();

  return {
    root, props, cables, still,
    find: (kind) => props.find((p) => p.kind === kind),
    showClues(k) { secret.opacity = k * 0.6; clue.visible = !bench && k > 0.01; },
    // Finds what is under a spot, so a battery rides along if that thing gets pushed.
    perch([x, y, z]) {
      const hit = physics.castRay(new RAPIER.Ray({ x, y: y + 1.5, z }, { x: 0, y: -1, z: 0 }), 20, true);
      const top = new THREE.Vector3(x, hit ? y + 1.5 - hit.timeOfImpact : 0, z);
      const prop = hit && props.find((p) => p.moves && p.body.handle === hit.collider.parent()?.handle);
      if (prop) { prop.group.updateMatrixWorld(); prop.group.worldToLocal(top); }
      return { group: prop?.group ?? null, point: top };
    },
    beforeStep() {
      for (const p of props) if (p.moves) { p.from.pos.copy(p.body.translation()); p.from.rot.copy(p.body.rotation()); }
    },
    // Blend between the last two physics steps so motion is smooth on any screen.
    draw(blend) {
      for (const p of props) {
        if (!p.moves) continue;
        p.group.position.copy(p.from.pos).lerp(v.copy(p.body.translation()), blend);
        p.group.quaternion.copy(p.from.rot).slerp(q.copy(p.body.rotation()), blend);
        if (p.group.position.y < -40 && p.body.isEnabled()) { p.body.setEnabled(false); p.group.visible = false; }
      }
    },
    // Keys sink under each foot. feet: places in the world, or none while it is in the air. onKey(place, pressed) is for the click.
    pressKeys(feet, dt, onKey) {
      if (!pressable) return;
      const { group, keys, list, sink, down } = pressable, spots = [];
      for (const f of feet) { group.worldToLocal(local.copy(f)); if (local.y > 0.35 && local.y < 0.85) spots.push([local.x, local.z]); }
      let changed = false;
      for (let i = 0; i < keys.count; i++) {
        const { at: [x, z], w, d } = list[i], near = spots.some(([a, b]) => Math.abs(a - x) < w * STEP / 2 + 0.04 && Math.abs(b - z) < d * STEP / 2 + 0.06);
        if (near !== !!down[i]) { down[i] = near ? 1 : 0; onKey?.(group.localToWorld(local.set(x, 0.5, z)), near); }
        const next = THREE.MathUtils.damp(sink[i], near ? 0.085 : 0, near ? 38 : 16, dt);
        if (Math.abs(next - sink[i]) < 1e-5) continue;
        keys.getMatrixAt(i, m4);
        m4.elements[13] += sink[i] - next;
        sink[i] = next;
        keys.setMatrixAt(i, m4);
        changed = true;
      }
      if (changed) keys.instanceMatrix.needsUpdate = true;
    },
    fadeBlockers(eye, target, dt) {
      const dir = v.copy(eye).sub(target), len = dir.length(), blocking = new Set();
      dir.normalize();
      for (const low of bench ? [0, 0.6] : [0]) physics.intersectionsWithRay(new RAPIER.Ray({ x: target.x, y: target.y - low, z: target.z }, dir), len, true, (hit) => { // on the bench many things are only as high as the duck
        const p = tallByCollider.get(hit.collider.handle);
        if (p) blocking.add(p);
        return true;
      });
      for (const p of props) {
        if (!p.mats) continue;
        if (p.crown) for (let k = 0; k <= 1; k += 0.05) {
          const y = target.y + (eye.y - target.y) * k;
          if (y > p.crown.from && y < p.crown.to && Math.hypot(target.x + (eye.x - target.x) * k - p.group.position.x - p.crown.at.x, target.z + (eye.z - target.z) * k - p.group.position.z - p.crown.at.z) < p.crown.r) blocking.add(p);
        }
        p.fade = THREE.MathUtils.damp(p.fade, blocking.has(p) ? 0 : 1, 9, dt);
        for (const u of p.clears) u.value = Math.max(0.12, p.fade);
        for (const m of p.mats.values()) m.opacity = (m.userData.clear ?? 1) * (p.fade > 0.995 ? 1 : p.fade);
      }
    },
    // Slowly turns a prop to face a point.
    lookAt(p, target, amount) {
      const at = p.body.translation(), e = new THREE.Euler().setFromQuaternion(q.copy(p.body.rotation()), "YXZ");
      const diff = Math.atan2(target.x - at.x, target.z - at.z) - e.y, near = Math.atan2(Math.sin(diff), Math.cos(diff));
      e.y += THREE.MathUtils.clamp(near, -amount, amount);
      p.body.setRotation(q.setFromEuler(e), true);
    },
    reset() {
      for (const p of props) {
        if (!p.moves) continue;
        p.body.setEnabled(true);
        p.group.visible = true;
        p.body.setTranslation(p.home.pos, true);
        p.body.setRotation(p.home.rot, true);
        p.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        p.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        // The picture has to move back too, or things to find get attached to where it was last time.
        for (const o of [p.group, null]) { (o?.position ?? p.from.pos).copy(p.home.pos); (o?.quaternion ?? p.from.rot).copy(p.home.rot); }
      }
    },
  };
}
