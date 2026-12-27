import * as THREE from "three";
import { RAPIER, GROUP } from "../core/physics.js";
import { bake, mat } from "../world/kit.js";
import { build } from "../world/props.js";
import { shapes } from "../world/shapes.js";

// The place where a boss fight happens: the same desk, cleared for a fight. The big things that stay are the real ones (stays: true in the level).
// Here are only the traps' neighbours: small loose things that jump when the boss stamps, and where it may walk.
export const look = (c, kind = "plastic", rough = 0.55, extra) => mat(c, rough, { kind, ...extra });
export function createArena(plan, { physics }) {
  const root = new THREE.Group(), bodies = [], loose = [], tall = [], eye = new THREE.Vector3();
  root.add(new THREE.HemisphereLight("#9fb4d8", "#403830", plan.light ?? 0.1));
  const solid = (colliders, x, z, turn = 0, y = 0, weight) => {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), desc = weight ? RAPIER.RigidBodyDesc.dynamic().setLinearDamping(0.5).setAngularDamping(0.8) : RAPIER.RigidBodyDesc.fixed();
    const b = physics.createRigidBody(desc.setTranslation(x, y, z).setRotation(q));
    for (const s of colliders) { s.setFriction(0.5).setRestitution(0.1).setCollisionGroups(GROUP.prop); if (weight) s.setMass(weight); physics.createCollider(s, b); }
    b.setEnabled(false);
    bodies.push(b);
    return b;
  };
  // Tall things turn see-through when they hide the duck or the boss. mid = how high their middle is above their own zero
  const fades = (g, size, mid = 0) => { const mats = []; g.traverse((o) => { if (o.isMesh && !o.material.transparent) { o.material = o.material.clone(); o.material.alphaHash = o.material.isMeshStandardMaterial; o.material.transparent = !o.material.alphaHash; mats.push(o.material); } }); tall.push({ mats, g, size, mid, k: 1 }); };
  for (const [kind, x, z, ...size] of plan.loose) {
    const g = bake(new THREE.Group().add(...build[kind](size, {})));
    g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    root.add(g);
    loose.push({ g, home: [x, z], b: solid(shapes[kind](size), x, z, x, 0, size[0] * size[0] * 0.5) });
  }
  const { from, to } = plan.room, blocks = plan.keepOff.map(([x, z, r]) => ({ x, z, r }));
  return {
    root, solid, bodies, blocks, fades,
    get edges() { return plan.desk; },
    on(yes) {
      for (const b of bodies) b.setEnabled(yes);
      if (yes) for (const o of loose) { o.b.setTranslation({ x: o.home[0], y: 0.02, z: o.home[1] }, true); o.b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); o.b.setLinvel({ x: 0, y: 0, z: 0 }, true); o.b.setAngvel({ x: 0, y: 0, z: 0 }, true); }
    },
    // Where the boss may stand: on the desk, and not on top of things
    keepIn(p) {
      for (let n = 0; n < 2; n++) {
        for (const o of blocks) { const dx = p.x - o.x, dz = p.z - o.z, l = Math.hypot(dx, dz) || 1; if (l < o.r) { p.x = o.x + (dx / l) * o.r; p.z = o.z + (dz / l) * o.r; } }
        p.x = THREE.MathUtils.clamp(p.x, from[0], to[0]); p.z = THREE.MathUtils.clamp(p.z, from[1], to[1]);
      }
      return p;
    },
    // Heavy hits make small things jump
    knock(at, reach, k) {
      for (const o of loose) {
        const p = o.b.translation(), dx = p.x - at.x, dz = p.z - at.z, l = Math.hypot(dx, dz) || 1, f = 1 - l / reach;
        if (f <= 0) continue;
        const m = o.b.mass();
        o.b.applyImpulse({ x: (dx / l) * 5 * f * k * m, y: (5 + 5 * f) * k * m, z: (dz / l) * 5 * f * k * m }, true);
        o.b.applyTorqueImpulse({ x: (Math.random() - 0.5) * m * k, y: (Math.random() - 0.5) * m * k, z: (Math.random() - 0.5) * m * k }, true);
      }
    },
    draw(dt, camera, duck, foe) {
      for (const o of loose) { o.g.position.copy(o.b.translation()); o.g.quaternion.copy(o.b.rotation()); }
      const vx = camera.x - foe.x, vz = camera.z - foe.z, l = Math.hypot(vx, vz) || 1, sx = (-vz / l) * 5, sz = (vx / l) * 5; // the boss is wide: look at both its sides too
      for (const o of tall) {
        let hides = false;
        for (const [who, up, x, z] of [[duck, 1, 0, 0], [foe, 6, 0, 0], [foe, 6, sx, sz], [foe, 6, -sx, -sz]]) for (let k = 0.02; k < 1 && !hides; k += 0.04) { eye.copy(who).lerp(camera, k); eye.x += (1 - k) * x; eye.y += (1 - k) * up; eye.z += (1 - k) * z; o.g.worldToLocal(eye); hides = Math.abs(eye.x) < o.size[0] / 2 + 0.6 && Math.abs(eye.y - o.mid) < o.size[1] / 2 + 0.6 && Math.abs(eye.z) < o.size[2] / 2 + 0.6; }
        o.k = THREE.MathUtils.damp(o.k, hides ? 0.08 : 1, 8, dt);
        for (const m of o.mats) m.opacity = o.k > 0.99 ? 1 : o.k;
      }
    },
  };
}
