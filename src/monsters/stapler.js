import * as THREE from "three";

// The Stapler Mouth. Sits still. Waits. Bright Mode makes it snap shut and run.
export function createStapler(c, { world, nav, audio, items }) {
  const prop = world.find("stapler"), { body, group } = prop;
  const jaw = group.getObjectByName("jaw") ?? new THREE.Group(), inside = ["mouth", "tongue"].map((n) => group.getObjectByName(n)).filter(Boolean);
  const pos = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), aim = new THREE.Vector3();
  let state = "idle", since = 0, open = 0, wantOpen = 0, bitten = false, moveIn = 0, clickIn = 2, dazzled = 0, gap = 99;
  const lick = group.getObjectByName("tongue"), reach = lick ? new THREE.Box3().setFromBufferAttribute(lick.geometry.attributes.position).max.z : 1;
  const go = (s) => { state = s; since = 0; };
  const facing = () => v.set(0, 0, 1).applyQuaternion(q.copy(body.rotation()));

  return {
    kind: "stapler", pos,
    get state() { return state; },
    get active() { return ["suspicious", "chase"].includes(state); },
    reset() { go("idle"); open = wantOpen = dazzled = 0; moveIn = c.moveEvery; body.setEnabledRotations(false, true, false, true); },
    sleep() { go("idle"); wantOpen = 0; body.setEnabledRotations(true, true, true, true); },
    step(dt, x) {
      if (!body.isEnabled()) return;
      since += dt;
      pos.copy(body.translation());
      const duck = x.duck.pos, dist = Math.hypot(duck.x - pos.x, duck.z - pos.z), level = Math.abs(duck.y - pos.y) < 2.4;
      gap = dist;

      if (x.mode === "bright" && dist < c.fearsBright && state !== "retreat") {
        dazzled += dt;
        if (dazzled > 0.25) {
          if (open > 0.2) audio.play("stapler", { at: pos, gain: 0.9, rate: 1.25 });
          audio.play("wet", { at: pos, rate: 1.7, gain: 0.7 });
          wantOpen = 0;
          go("retreat");
        }
      } else dazzled = 0;

      if (state === "idle") {
        wantOpen = 0;
        clickIn -= dt;
        if (dist < 11 && clickIn < 0) { audio.play("stapler-click", { at: pos, gain: 0.35, rate: 0.75, spread: 0.2 }); clickIn = 3 + Math.random() * 5; }
        if (dist < c.notices * (x.finale ? 1.3 : 1) && level && x.awake) {
          go("suspicious");
          audio.play("stapler-click", { at: pos, gain: 1, rate: 0.6 });
          audio.play("wet", { at: pos, gain: 0.5, rate: 0.6, reverse: true });
        }
        // Nobody looking? It moves next to something you still need.
        moveIn -= dt;
        if (moveIn < 0 && dist > 15 && x.awake && x.mode !== "bright") {
          const goal = x.finale ? x.exit : items.list.filter((i) => !i.taken).map((i) => i.outer.position).find((p) => Math.hypot(p.x - duck.x, p.z - duck.z) > 14);
          const s = goal && nav.spot(goal, x.finale ? 5 : 2.4, x.finale ? 8 : 5);
          if (s) {
            body.setTranslation({ x: s.x, y: 0.05, z: s.z }, true);
            body.setRotation(q.setFromAxisAngle(v.set(0, 1, 0), Math.atan2(duck.x - s.x, duck.z - s.z) + (Math.random() - 0.5)), true);
            moveIn = c.moveEvery;
          } else moveIn = 3;
        }
      } else if (state === "suspicious") { // the warning: it turns and creaks open
        world.lookAt(prop, duck, 4.5 * dt);
        wantOpen = 0.3 + Math.sin(since * 40) * 0.06;
        if (dist > c.notices * 1.7) go("idle");
        else if (since > c.warning) {
          aim.set(duck.x + x.duck.vel.x * 0.25 - pos.x, 0, duck.z + x.duck.vel.z * 0.25 - pos.z);
          const far = Math.min(aim.length(), c.lunge);
          aim.normalize().multiplyScalar(far / 0.42);
          body.setLinvel({ x: aim.x, y: 6.4, z: aim.z }, true);
          bitten = false;
          wantOpen = 1;
          audio.play("wet", { at: pos, gain: 1, rate: 0.7 });
          audio.play("whoosh", { at: pos, gain: 0.8, rate: 0.7 });
          go("chase");
        }
      } else if (state === "chase") {
        if (since < 0.42) body.setLinvel({ x: aim.x, y: body.linvel().y, z: aim.z }, true);
        const mouth = facing().multiplyScalar(1.8).add(pos);
        if (!bitten && since > 0.12 && Math.hypot(duck.x - mouth.x, duck.z - mouth.z) < 1.9 && level) { bitten = true; x.hurt("stapler", c.bite, pos); since = Math.max(since, 0.42); }
        if (since > 0.46) { wantOpen = 0; audio.play("stapler", { at: pos, gain: 1.1 }); go("lose"); }
      } else if (state === "lose") {
        if (since > c.rest) go("idle"); // plays dead where it landed
      } else if (state === "retreat") {
        v.set(pos.x - duck.x, 0, pos.z - duck.z).normalize();
        const hop = Math.abs(Math.sin(since * 13));
        if (since < 1.6) {
          body.setLinvel({ x: v.x * c.runs * hop, y: body.linvel().y, z: v.z * c.runs * hop }, true);
          if (hop > 0.97) audio.play("stapler-click", { at: pos, gain: 0.5, rate: 1.4 });
        } else if (since > c.rest * 1.4 && x.mode !== "bright") go("idle");
      }
    },
    draw(dt) {
      open = THREE.MathUtils.damp(open, wantOpen, wantOpen > open ? 16 : 38, dt);
      jaw.rotation.x = -0.13 - open * 1.05;
      if (lick) lick.scale.z = THREE.MathUtils.clamp((gap - 1.1) / reach, 0.25, 1); // the tongue stops at the duck, never through it
      inside.forEach((o) => (o.visible = open > 0.06));
    },
  };
}
