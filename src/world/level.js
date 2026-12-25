import * as THREE from "three";
import { RAPIER, GROUP } from "../core/physics.js";
import { model } from "../core/slots.js";
import { bake, box, mat, place, sheet } from "./kit.js";
import { shapes } from "./shapes.js";
import { build } from "./props.js";
import * as art from "./art.js";

const TALL = 3; // props taller than this turn see-through when they hide the duck

export function buildLevel(level, physics, extras) {
  const root = new THREE.Group(), props = [], tallByCollider = new Map();
  const [w, d] = level.desk;
  const grain = art.wood();
  const top = place(sheet(w - 0.5, d - 0.5, mat("#ffffff", 0.52, { map: grain, bumpMap: grain, bumpScale: 1.2 })), 0, 0.004, 0);
  const secret = new THREE.MeshStandardMaterial({ color: "#ffe9c9", map: art.clues(), transparent: true, opacity: 0, depthWrite: false, roughness: 1 });
  const clue = place(sheet(w, d, secret), 0, 0.012, 0);
  root.add(place(box(w, 1.5, d, mat("#5b371f", 0.6), 0.4), 0, -0.75, 0), top, clue);

  const ground = physics.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  physics.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, 0.75, d / 2).setTranslation(0, -0.75, 0).setFriction(0.5).setCollisionGroups(GROUP.prop), ground);
  for (const [x, z, hw, hd] of [[w / 2 + 1, 0, 1, d], [-w / 2 - 1, 0, 1, d], [0, d / 2 + 1, w, 1], [0, -d / 2 - 1, w, 1]])
    physics.createCollider(RAPIER.ColliderDesc.cuboid(hw, 30, hd).setTranslation(x, 25, z).setFriction(0).setCollisionGroups(GROUP.wall), ground);

  let pressable = null;
  for (const p of level.props) {
    const g = new THREE.Group(), yours = model(p.kind, p.size);
    if (yours) g.add(yours, ...build[p.kind](p.size, { ...p, ...extras }).filter((o) => o.userData.keep));
    else bake(g.add(...build[p.kind](p.size, { ...p, ...extras })));
    if (p.at) g.position.set(p.at[0], p.y ?? 0, p.at[1]);
    g.rotation.y = THREE.MathUtils.degToRad(p.turn ?? 0);
    root.add(g);
    const keys = g.children.find((c) => c.userData.pressable);
    if (keys) pressable = { group: g, keys, sink: new Float32Array(keys.count) };

    const colliders = shapes[p.kind]?.(p.size);
    if (!colliders) continue;
    const desc = p.weight ? RAPIER.RigidBodyDesc.dynamic().setLinearDamping(0.6).setAngularDamping(1.2) : RAPIER.RigidBodyDesc.fixed();
    const body = physics.createRigidBody(desc.setTranslation(...g.position).setRotation(g.quaternion));
    const prop = { kind: p.kind, group: g, body, home: { pos: g.position.clone(), rot: g.quaternion.clone() }, from: { pos: g.position.clone(), rot: g.quaternion.clone() }, moves: !!p.weight, fade: 1, mats: null };
    for (const c of colliders) {
      c.setFriction(0.5).setRestitution(0.12).setCollisionGroups(GROUP.prop);
      if (p.weight) c.setMass(p.weight / colliders.length);
      const made = physics.createCollider(c, body);
      if (p.size[1] > TALL || p.kind === "lamp") tallByCollider.set(made.handle, prop);
    }
    if (p.size[1] > TALL || p.kind === "lamp") {
      prop.mats = new Map();
      g.traverse((o) => {
        if (!o.isMesh || o.material.isMeshBasicMaterial) return;
        if (!prop.mats.has(o.material)) {
          const m = o.material.clone();
          m.alphaHash = true;
          prop.mats.set(o.material, m);
        }
        o.material = prop.mats.get(o.material);
      });
    }
    props.push(prop);
  }
  root.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = o.receiveShadow = true; });
  props.filter((p) => p.kind === "scrap").forEach((p) => p.group.traverse((o) => { o.receiveShadow = false; }));
  top.castShadow = clue.castShadow = false;

  const local = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3();

  return {
    root, props,
    find: (kind) => props.find((p) => p.kind === kind),
    showClues(k) { secret.opacity = k * 0.6; clue.visible = k > 0.01; },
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
    // Keys sink under the duck's feet.
    pressKeys(duckPos, dt) {
      if (!pressable) return;
      const { group, keys, sink } = pressable;
      group.worldToLocal(local.copy(duckPos));
      const onTop = local.y > 0.9 && local.y < 1.5;
      let changed = false;
      for (let i = 0; i < keys.count; i++) {
        keys.getMatrixAt(i, m4);
        const near = onTop && Math.hypot(m4.elements[12] - local.x, m4.elements[14] - local.z) < 0.85;
        const next = THREE.MathUtils.damp(sink[i], near ? 0.24 : 0, near ? 30 : 12, dt);
        if (Math.abs(next - sink[i]) < 1e-4) continue;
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
      physics.intersectionsWithRay(new RAPIER.Ray(target, dir), len, true, (hit) => {
        const p = tallByCollider.get(hit.collider.handle);
        if (p) blocking.add(p);
        return true;
      });
      for (const p of props) {
        if (!p.mats) continue;
        p.fade = THREE.MathUtils.damp(p.fade, blocking.has(p) ? 0 : 1, 9, dt);
        for (const m of p.mats.values()) m.opacity = p.fade > 0.995 ? 1 : p.fade;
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
      }
    },
  };
}
