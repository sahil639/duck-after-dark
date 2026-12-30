import * as THREE from "three";
import { config } from "../config.js";
import { RAPIER } from "../core/physics.js";
import { quality } from "../render/quality.js";
import { build } from "../world/props.js";
import { bake, mat } from "../world/kit.js";
import { looseCap, CAP } from "../world/keyboard.js";
import { crawlerParts, noteFace } from "../monsters/models.js";
import { createSpray, createPool, createDrips } from "./gore.js";
import { bites } from "../duck/wound.js";

const { lerp, damp, smoothstep, clamp } = THREE.MathUtils;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), STEP = 1 / 120;

// How each monster does it. pierce and eat leave the head on. The others: push + spin: how the head flies. rest: how it ends up lying. fall: which way the body drops. grip: seconds it keeps hold of the head
const WAYS = {
  stapler:   { whole: "pierce", fall: [0, 0], sounds: ["stapler", "crunch"] },
  crawler:   { push: [-1.6, 6.4, 2.6], spin: [3, 9, 3], roll: 1.42, fall: [0.75, 0.66], grip: 0, sounds: ["chop", "crunch"] },
  postits:   { push: [-2.1, 3.6, 3.4], spin: [2, 3, 5], roll: 1.42, fall: [0.8, 0.6], grip: 0, sounds: ["slash", "chop"] },
  hatchling: { whole: "eat", fall: [0, 0], sounds: ["crunch", "chop"] }, // or The Examiner, in the lab: whoever is the big one of this level
};

// The death scene. The light goes out, something breathes in behind the duck, and then it bites.
// Everything happens on a small stage of its own, seen from the front: +z is towards the camera.
export function createDeath({ scene, duck, audio, faces, hide, beast, lend }) {
  const c = config.death, stage = new THREE.Group();
  stage.visible = false;
  scene.add(stage);

  // Actors, all copies, so the real monsters are left alone
  const stapler = new THREE.Group().add(bake(new THREE.Group().add(...build.stapler([1.9, 2, 5.6]))));
  stapler.scale.setScalar(1.3);
  const jaw = stapler.getObjectByName("jaw"), lick = stapler.getObjectByName("tongue");
  for (const n of ["mouth", "tongue"]) stapler.getObjectByName(n).visible = true;
  const crawler = crawlerParts(1.15), cable = createCable();
  const notes = new THREE.Group();
  for (let i = 0; i < 9; i++) notes.add(noteFace(faces[(i * 3 + 1) % faces.length], i));
  const actors = { stapler: [stapler], crawler: [crawler.root, cable.mesh], postits: [notes], hatchling: [] };
  stage.add(stapler, crawler.root, cable.mesh, notes);
  stage.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = o.receiveShadow = true; });

  // The cut: a bright line across the neck, and a red one around it
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff1d0").multiplyScalar(4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  const spray = createSpray(), pool = createPool(1.7), pool2 = createPool(4.1), drips = createDrips();
  const caps = [looseCap("esc", "#d2452c"), looseCap("F", "#d9cfba"), looseCap("K", "#d9cfba")];
  const gore = new THREE.Group().add(spray.mesh, pool.mesh, pool2.mesh, drips.mesh);
  stage.add(streak, gore, ...caps);

  const skin = new THREE.Color(), a = V(), b = V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), base = V(), eye = V(), aim = V(), focus = V(), breathAt = V();
  const body = { p: V(), tilt: 0, lean: 0, q: new THREE.Quaternion() }, act = { speed: 0, vy: 0, grounded: true, push: 0, side: 0, pace: 1, fear: 0 }, loan = { pace: 1 };
  let kind = "stapler", way = WAYS.stapler, k = 0, sim = 0, turn = 0, active = false, struck = false, bloody = true, seen = 0, said = 0, jets = 0, bounces = 0, landed = 99, world = null, head = null, blocks = [], owed = 0, freed = false, thud = false, live = 1, rest = c.rest, black = c.black, chews = 0, dropAt = 0, dropN = 0, gone = false;
  const reach = { w: -1 };

  /* ---------- Physics, only for this scene ---------- */
  const hulls = new Map();
  function headShape() { // the outline of the head, as the physics sees it
    if (hulls.has(duck.crown)) return hulls.get(duck.crown);
    const pts = [], p = duck.crown.geometry.attributes.position, neck = duck.neck;
    for (let i = 0; i < p.count; i += 7) if (p.getY(i) >= duck.cut) pts.push(p.getX(i), p.getY(i) - neck, p.getZ(i));
    for (let i = 0; i < 24; i++) { const an = i / 24 * Math.PI * 2; let r = 0; for (let j = 0; j < p.count; j++) if (Math.abs(p.getY(j) - duck.cut) < 0.05 && Math.abs(Math.atan2(p.getZ(j), p.getX(j)) - (an > Math.PI ? an - Math.PI * 2 : an)) < 0.08) r = Math.max(r, Math.hypot(p.getX(j), p.getZ(j))); if (r) pts.push(Math.cos(an) * r, duck.cut - neck, Math.sin(an) * r); }
    const shape = new Float32Array(pts);
    hulls.set(duck.crown, shape);
    return shape;
  }
  function setPhysics() {
    world?.free();
    world = new RAPIER.World({ x: 0, y: -17, z: 0 });
    world.timestep = STEP;
    world.createCollider(RAPIER.ColliderDesc.cuboid(40, 1, 40).setTranslation(0, -1, 0).setFriction(0.8).setRestitution(0.25));
    head = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, duck.neck, 0).setCcdEnabled(true).setEnabled(false).setCanSleep(false));
    world.createCollider(RAPIER.ColliderDesc.convexHull(headShape()).setDensity(1).setFriction(0.7).setRestitution(0.32), head);
    const spots = [[-1.5, 1.95, 0.5], [2.1, 2.5, -0.4], [-2.9, 0.4, 1.2]]; // the first one lies where the head comes down
    blocks = caps.map((m, i) => { const [x, z, r] = spots[i], d = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, CAP / 2 + 0.01, z).setRotation(q.setFromAxisAngle(UP, r))); world.createCollider(RAPIER.ColliderDesc.roundCuboid(0.17, CAP / 2 - 0.05, 0.18, 0.04).setDensity(0.6).setFriction(0.6).setRestitution(0.3), d); return d; });
    owed = 0;
  }
  const headAt = () => a.copy(head.translation());
  function release() {
    freed = true;
    head.setEnabled(true);
    head.setTranslation(duck.head.position, true); head.setRotation(duck.head.quaternion, true);
    head.setLinvel(b.fromArray(way.push), true); head.setAngvel(b.fromArray(way.spin), true);
  }
  function physics(dt) {
    owed += dt;
    while (owed >= STEP) {
      owed -= STEP;
      const vy = head.linvel().y;
      world.step();
      if (!freed) continue;
      const now = head.linvel(), hit = now.y - vy > 0.9 && headAt().y < 1.5;
      if (hit && sim - reach.w > 0.07) {
        reach.w = sim;
        if (!bounces++) landed = sim;
        const g = clamp((now.y - vy) / 7, 0.15, 1);
        if (bounces < 5) { audio.play(bounces === 1 ? "thud" : "bump", { gain: 1.7 * g, rate: bounces === 1 ? 1.25 : 0.8, echo: 0.7 }); if (bounces === 1) audio.play("wet", { gain: 0.8 * g, rate: 0.7 }); }
        if (bloody && bounces < 4) spray.burst(5 + bounces, a.setY(0.12), sim, Math.round(26 * g * c.blood), { aim: [0, 1.6, 0], wide: 2.4, over: 0.01, size: 0.8 });
      }
      const since = sim - landed;
      if (since > 0.05) { // it rolls on, and ends up on its cheek, looking at you
        const hold = smoothstep(since, 0.05, 0.45), t = headAt(), v = head.linvel(), slow = Math.exp(-(1.2 + 4 * hold) * STEP);
        head.setLinvel({ x: v.x * slow, y: v.y, z: v.z * slow }, true);
        q2.setFromEuler(e.set(0.05, Math.atan2(eye.x - t.x, eye.z - t.z) - 0.26, way.roll, "YXZ"));
        q.copy(head.rotation()).invert().premultiply(q2); // what is left to turn
        if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
        const an = 2 * Math.acos(Math.min(1, q.w)), s = Math.sqrt(1 - q.w * q.w) || 1, w = head.angvel(), pull = Math.min(an * 11, 10) / s;
        head.setAngvel({ x: lerp(w.x, q.x * pull, 0.2 * hold), y: lerp(w.y, q.y * pull, 0.2 * hold), z: lerp(w.z, q.z * pull, 0.2 * hold) }, true);
      }
    }
    if (freed) { duck.head.position.copy(head.translation()); duck.head.quaternion.copy(head.rotation()); }
    blocks.forEach((d, i) => { caps[i].quaternion.copy(d.rotation()); caps[i].position.copy(d.translation()).add(b.set(0, -CAP / 2, 0).applyQuaternion(caps[i].quaternion)); });
  }

  /* ---------- The body ---------- */
  const EGG = [[0, 0.34], [0.06, 0.57], [0.2, 0.78], [0.5, 0.9], [0.8, 0.87], [0.965, 0.85]];
  function moveBody(t) {
    if (way.whole) return moveWhole(t);
    const [fx, fz] = way.fall, walk = struck ? smoothstep(sim, 0.12, 0.3) * (1 - smoothstep(sim, 0.78, 0.92)) : 0;
    act.speed = walk * 4.2; act.fear = struck ? 0 : 1.5 * smoothstep(k, 0.1, c.build * 0.5); // it freezes and shivers, then takes two steps without a head
    const gone = clamp((sim - 0.8) / 0.5, 0, 1), drop = gone < 0.72 ? (gone / 0.72) ** 2.2 : 1 - Math.sin((gone - 0.72) / 0.28 * Math.PI) * 0.07;
    body.tilt = struck ? drop * 1.42 : 0;
    body.lean = Math.sin(sim * 11) * 0.13 * walk;
    body.p.set(fx * smoothstep(sim, 0.15, 0.9) * 0.35 + drop * fx * 0.5, 0, fz * smoothstep(sim, 0.15, 0.9) * 0.3 + drop * fz * 0.3);
    q.setFromAxisAngle(b.set(fz, 0, -fx).normalize(), body.tilt);
    q2.setFromEuler(e.set(body.lean * 0.6, struck ? 0 : Math.sin(k * 1.9) * 0.1, body.lean));
    body.q.copy(q).multiply(q2);
    let low = 0; for (const [y, r] of EGG) low = Math.min(low, y * Math.cos(body.tilt) - r * Math.sin(body.tilt));
    body.p.y = -low;
    duck.root.position.copy(stage.localToWorld(a.copy(body.p)));
    duck.root.quaternion.setFromAxisAngle(UP, turn).multiply(body.q);
    if (gone >= 0.72 && !thud) { thud = true; if (bloody) { audio.play("thud", { gain: 1.1, rate: 0.85 }); audio.play("wet", { gain: 0.6, rate: 0.6 }); } }
  }
  const stump = (out) => out.set(0, duck.cut, 0).applyQuaternion(body.q).add(body.p);

  /* ---------- The monsters ---------- */
  const curve = (h) => new THREE.CatmullRomCurve3([h, V(h.x * 0.3 + 0.3, Math.max(h.y, 2.6), h.z - 1.5), V(-0.8, 1.9, -4.2), V(1.2, 0.6, -5.8), V(4, 0.5, -7), V(-3, 0.5, -10), V(-8, 0.5, -9)]);
  const h = V();
  function moveActor(t) {
    const near = smoothstep(k, 0, c.build - 0.15), hit = clamp((k - c.build + 0.14) / 0.14, 0, 1), after = clamp((sim - 0.08) / 0.8, 0, 1), cut = duck.cut;
    if (kind === "stapler") { // slides its lower half under the duck and bites down on the whole body
      const go = smoothstep(sim, 1.42, 2.25), shut = squeeze();
      stapler.position.set(Math.sin(sim * 30) * 0.1 * shake(), 0, lerp(-7.4, -6.3, near) + hit * 4.1 - go * 5.5);
      stapler.rotation.set(0, Math.sin(sim * 24) * 0.07 * shake(), 0);
      lick.scale.z = lerp(1, 0.25, Math.min(1, hit * 2));
      jaw.rotation.x = struck ? -lerp(shut, 1.05, smoothstep(sim, 1.2, 1.5)) : -0.13 - near * 1.05 - Math.sin(t * 31) * 0.015 * near;
    } else if (kind === "crawler") { // throws a loop around the neck, and pulls
      const wind = smoothstep(k, 0.05, c.build - 0.22), pull = hit, back = after * 1.2;
      h.set(lerp(2.2, 1.5, near) + pull * 1.1 + Math.sin(t * 2) * 0.1, lerp(0.8, 3.4, near) + pull * 0.7 - after * 1.4, lerp(-4.8, -2.3, near) - pull * 1.1 - back * 1.6);
      crawler.pose(curve(h).getSpacedPoints(76), k * 0.8, t, near);
      crawler.head.group.lookAt(stage.localToWorld(aim.set(0, 1.2, 0.4)));
      cable.pose(h, cut, wind, pull, sim, t);
    } else if (kind === "postits") {
      notes.children.forEach((n, i) => {
        const an = (i - 4) * 0.36, far = lerp(8, 3.1 + (i % 3) * 0.7, near) + after * 3;
        n.position.set(Math.sin(an) * far, 0.05 + Math.abs(Math.sin(t * 5 + i * 2)) * 0.12 * (1 - near) + (i % 2) * 0.5 * near, -Math.cos(an) * far);
        n.rotation.set(0.12, -an + Math.sin(t * 9 + i) * 0.05, Math.sin(i * 7) * 0.2, "YXZ");
        if (i === 4) { // one of them flies. a paper cut.
          const rise = smoothstep(k, 0.1, c.build - 0.18);
          n.position.lerp(aim.set(3.9, cut, -0.3), rise);
          n.position.y += Math.sin(rise * Math.PI) * 1.9; // over the others, not through them
          n.rotation.set(-Math.PI / 2 * rise, rise * 3, 0, "YXZ");
          if (hit) { n.position.x = 3.9 - hit * 5.2 - sim * 9; n.position.y = cut + sim * 4; n.position.z = -0.3 + sim * 2; n.rotation.set(-Math.PI / 2, hit * 2 + sim * 26, 0, "YXZ"); }
        }
      });
    } else { // the Hatchling comes out of the dark and takes the duck, all of it
      const come = smoothstep(k, 0.05, c.build - 0.14), up = smoothstep(sim, 0.12, 0.6), away = smoothstep(sim, 1.75, 3.6), chew = chewing();
      const open = struck ? lerp(1, -0.2, smoothstep(sim, 0, 0.055)) + chew * 0.5 + 0.12 * smoothstep(sim, 1.6, 2.1) : 0.25 + 0.85 * come;
      beastPose(lerp(-3.4, -2.6, come) - hit * 0.8 + up * 1.5 - chew * 0.12 + away * 0.9, lerp(-13, -11.2, come) + hit * 5.1 - up * 0.8 - away * 6.5, open, up * 0.06 + Math.sin(sim * 34) * 0.03 * chew, struck ? 0.3 * smoothstep(sim, 0, 0.06) - 0.18 * chew : -0.25 * come);
    }
  }
  function beastPose(y, z, open, roll = 0, nod = 0) { // most of it is below the desk: only the face matters here
    const [, oy, oz] = beast.spots?.from ?? [0, 0, 0];
    beast.root.position.copy(stage.localToWorld(a.set(0, y + oy, z + oz)));
    beast.root.quaternion.setFromAxisAngle(UP, turn).multiply(q.setFromAxisAngle(b.set(0, 0, 1), roll));
    const j = beast.root.getObjectByName("jaw");
    if (j && beast.jawShut) { j.rotation.copy(beast.jawShut); j.rotation.x += open * 0.75; }
    const u = beast.root.getObjectByName("head");
    if (u && beast.headUp) { u.rotation.copy(beast.headUp); u.rotation.x += nod; }
    beast.root.updateMatrixWorld(true);
  }

  /* ---------- Bitten, with the head still on ---------- */
  const shake = () => (struck ? smoothstep(sim, 0.18, 0.3) * (1 - smoothstep(sim, 0.95, 1.2)) : 0);
  const squeeze = () => lerp(0.23, 0.1, smoothstep(sim, 0.5, 0.56)) + 0.015 * Math.sin(sim * 40) * shake(); // how far open its mouth still is: one bite, then a harder one
  const CHEWS = [0.42, 0.82, 1.2]; // when the Hatchling's teeth meet again
  const chewing = () => CHEWS.reduce((s, at) => s + (sim > at - 0.24 && sim < at ? Math.sin((sim - at + 0.24) / 0.24 * Math.PI) : 0), 0);
  const mouth = V(...(beast?.spots?.mouth ?? [0, 5.5, 5.4]));
  function moveWhole(t) {
    const hit = clamp((k - c.build + 0.14) / 0.14, 0, 1);
    act.speed = 0; act.fear = struck ? 0 : 1.5 * smoothstep(k, 0.1, c.build * 0.5);
    let tall = 1, wide = 1, lean = 0, pitch = 0;
    body.p.set(0, 0, 0);
    if (kind === "stapler") {
      const out = smoothstep(sim, 1.42, 1.62), fall = clamp((sim - 1.72) / 0.2, 0, 1);
      body.p.y = 0.5 * hit * (1 - fall * fall);
      body.p.x = Math.sin(sim * 30) * 0.1 * shake();
      if (struck) { tall = lerp((0.81 + 5.2 * Math.tan(squeeze()) - 0.5) / duck.height, 0.66, out); wide = 1 + (1 - tall) * 0.52; pitch = lerp(squeeze() * 0.8, 0.1, out); lean = 0.24 * fall; }
      if (fall >= 1 && !thud) { thud = true; audio.play("thud", { gain: 1.1, rate: 0.95 }); audio.play("wet", { gain: 0.8, rate: 0.6 }); spray.burst(0, a.set(0, 0.15, 0.3), sim, Math.round(70 * live), { aim: [0, 1.4, 0], wide: 3.2, over: 0.02, size: 1 }); }
    } else if (struck) { // carried in the closed mouth, until it is swallowed
      const lift = smoothstep(sim, 0, 0.06), chew = chewing();
      stage.worldToLocal(beast.root.localToWorld(a.copy(mouth)));
      body.p.copy(b.set(0, 0, 0)).lerp(a, lift);
      tall = lerp(1, 0.62, lift) - 0.1 * chew; wide = lerp(1, 0.92, lift); pitch = -lift * 0.5 - sim; lean = Math.sin(sim * 9) * 0.4 * lift;
      if (sim > 0.9) gone = true;
    }
    q2.setFromEuler(e.set(pitch, struck ? 0 : Math.sin(k * 1.9) * 0.1, lean));
    body.q.copy(q2);
    duck.root.position.copy(stage.localToWorld(a.copy(body.p)));
    duck.root.quaternion.setFromAxisAngle(UP, turn).multiply(q2);
    duck.root.scale.set(wide, tall, wide);
    if (bloody) duck.root.visible = !gone;
  }
  // Where the teeth go in, on the squeezed body, seen from above
  const HOLES = [[-0.5, 0.3], [-0.52, 0], [-0.5, -0.3], [0.5, 0.28], [0.52, -0.04], [0.49, -0.34], [-0.3, 0.55], [-0.1, 0.6], [0.12, 0.6], [0.32, 0.54]];
  const wounds = new Map();
  let holes = null;
  const rows = Array.from({ length: 9 }, () => V()); // the tips of the teeth, for the drips
  let tips = null, tipsOf = -1; // which of its two bodies they belong to
  function findTips() { // the longest teeth of the Hatchling, upper and lower
    tips = []; tipsOf = beast.form;
    beast.root.traverse((m) => {
      if (!m.isSkinnedMesh || m.material.userData.skin !== "hatchBone") return;
      const { position: p, skinIndex: si, skinWeight: sw } = m.geometry.attributes, best = {};
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i);
        if (Math.abs(x) > 3 || p.getZ(i) < 5 || y < 5 || y > 8.2) continue;
        let w = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, w)) w = j;
        const upper = m.skeleton.bones[si.getComponent(i, w)].name !== "jaw", key = `${upper}${Math.round(x / (upper ? 0.62 : 1.3))}`, high = upper ? -y : y;
        if (!best[key] || high > best[key][0]) best[key] = [high, m, i, upper];
      }
      tips.push(...Object.values(best));
    });
    tips.sort((p, r) => r[3] - p[3]);
  }
  const tip = (i, out) => { // in the stage's own space
    if (kind === "stapler") { const side = i % 2 ? 1 : -1, n = i >> 1; jaw.localToWorld(out.set(i < 6 ? side * 0.64 : (i - 7) * 0.3, -0.42, 2.3 + (i < 6 ? 2.2 - n * 0.55 : 2.5))); }
    else if (beast.tips) { const [o, p] = beast.tips[i % beast.tips.length]; o.localToWorld(out.fromArray(p)); }
    else if (tips.length) { const [, m, v] = tips[i % tips.length]; m.localToWorld(m.getVertexPosition(v, out)); }
    else beast.root.localToWorld(out.set((i - 4) * 0.6, 6.6, 7.4));
    return stage.worldToLocal(out);
  };
  const crush = (n, force) => { // blood from between the teeth
    for (let j = 0; j < 6; j++) {
      tip((j * 2 + n) % 9, a);
      spray.burst(1 + n * 6 + j, a, sim, Math.round(44 * force * live), { aim: [a.x * 1.7, 0.8 + force * 1.4, kind === "stapler" ? 1.6 + force : 3.2 * force], wide: 1.5, over: 0.14, size: 1.05 });
    }
    if (n) { audio.play("crunch", { gain: 1.1, rate: 0.8 + n * 0.05, echo: 0.3, loud: n === 1 && kind === "stapler" }); audio.play("wet", { gain: 0.9, rate: 0.75 }); }
  };
  function bleed(dt) {
    const at = kind === "stapler" ? [0.02, 0.53, 0.98] : [0.02, ...CHEWS];
    if (chews < at.length && sim >= at[chews]) { crush(chews, [1.15, 1.35, 0.7, 0.6][chews]); chews++; }
    for (let i = 0; i < rows.length; i++) tip(i, rows[i]);
    const wet = kind === "stapler" ? smoothstep(sim, 0.25, 0.7) : smoothstep(sim, 0.35, 0.9);
    drips.update(dt, rows, wet);
    if (sim > dropAt && sim > 0.3 && dropN < 46) { dropAt = sim + 0.075; const i = dropN++ % 9; spray.burst(25 + dropN, rows[i], sim, 3, { aim: [0, 0.2, 0], wide: 0.25, over: 0.05, size: 1.25 }); } // steady drops, that stain the desk
    if (kind === "hatchling") {
      beast.fed = smoothstep(sim, 0.02, 0.5);
      pool.mesh.position.x = 0.1; pool.mesh.position.z = 0.5; pool.mesh.scale.setScalar(2.4); pool.size = smoothstep(sim, 0.35, 2.4) * 0.8 * c.blood;
      if (sim > 1.42 && !thud) { thud = true; audio.play("gurgle", { gain: 1.6, rate: 0.62, echo: 0.4 }); audio.play("growl", { gain: 0.9, rate: 0.7, delay: 0.75, echo: 0.6 }); } // swallowed
    } else {
      holes?.userData.run(sim - 0.08);
      pool.mesh.position.x = 0.1; pool.mesh.position.z = 0.55; pool.mesh.scale.setScalar(3); pool.size = smoothstep(sim, 0.6, 2.7) * 0.85 * c.blood;
    }
  }

  function strike() {
    struck = true;
    seen++;
    voice?.stop();
    voice = null;
    for (const [i, n] of way.sounds.entries()) audio.play(n, { gain: n === "stapler" ? 0.8 : 0.9, loud: true, rate: 0.85, delay: i * 0.03, spread: 0.03, echo: 0.4 });
    audio.play("tear", { gain: 1, rate: 0.6, delay: 0.05 });
    audio.play("gurgle", { gain: 1.4, delay: 0.42, rate: 1.15, echo: 0.3 });
    if (!bloody) { // less gore: black at contact. You only hear it, and see an empty desk where the light dies
      duck.root.visible = false;
      for (const list of Object.values(actors)) for (const m of list) m.visible = false;
      if (kind === "hatchling") beast.root.visible = false;
      audio.play("thud", { gain: 1.2, rate: 1.2, delay: 1 }); audio.play("bump", { gain: 0.6, rate: 0.8, delay: 1.3 });
      return;
    }
    if (way.whole) {
      if (kind === "stapler") {
        holes = wounds.get(duck.crown);
        holes.userData.run(0); duck.trunk.add(holes);
      }
      return;
    }
    duck.split(true);
    stage.add(duck.head); // its own body from now on
    duck.head.position.set(0, duck.neck, 0); duck.head.quaternion.copy(q.setFromAxisAngle(UP, 0));
    if (!way.grip) release();
    spray.burst(0, a.set(0, duck.cut, 0), sim, Math.round(230 * live), { aim: [0, 1, 0], wide: 6.5, over: 0.02, size: 0.75, flat: 0.5 }); // a ring of drops along the cut
  }
  let voice = null;

  function blood() {
    // The heart keeps going for a moment: four beats, each weaker
    const beats = [[0.03, 1], [0.27, 0.95], [0.52, 0.75], [0.78, 0.5]];
    if (jets < beats.length && sim >= beats[jets][0]) {
      const p = beats[jets][1];
      stump(a); b.copy(UP).applyQuaternion(body.q);
      spray.burst(1 + jets, a, sim, Math.round(190 * p * live), { aim: [b.x * 5.5 * p + 0.5, b.y * 6.4 * p, b.z * 5.5 * p + 0.7], wide: 1.25, over: 0.2, size: 1 });
      if (jets) audio.play("wet", { gain: 0.35 * p, rate: 1.3 });
      jets++;
    }
    const [fx, fz] = way.fall, out = smoothstep(sim, 0.95, 2.6);
    pool.mesh.position.x = body.p.x + fx * 1.15; pool.mesh.position.z = body.p.z + fz * 1.15;
    pool.mesh.scale.setScalar(3.2); pool.size = out * 0.95 * c.blood;
    if (freed) { pool2.mesh.position.x = duck.head.position.x + 0.45; pool2.mesh.position.z = duck.head.position.z + 0.1; }
    pool2.mesh.scale.setScalar(1.7); pool2.size = smoothstep(sim, landed + 0.45, landed + 1.9) * 0.9 * c.blood;
  }

  return {
    act, caps,
    get active() { return active; },
    get struck() { return struck; },
    get seen() { return seen; },
    get focus() { return focus; }, // what the lens looks at
    get hit() { return struck && bloody ? Math.exp(-(k - c.build) * 7) : 0; }, // red, split colours
    get dark() { return active && k - c.build > black; },
    get canSkip() { return active && seen > (struck ? 1 : 0) && k > Math.max(0, c.skipAfter - c.gutter) && k - c.build < black; },
    skip() { k = c.build + black; if (!struck) { struck = true; } },
    start(who, at, camTurn, withGore) {
      if (who === "examiner") who = "hatchling"; // the same scene, with a microscope
      kind = who === "hatchling" && !beast?.ready ? "postits" : who; way = WAYS[kind];
      turn = camTurn; bloody = withGore;
      active = true;
      struck = freed = thud = false;
      if (kind === "stapler" && bloody && !wounds.has(duck.crown)) wounds.set(duck.crown, bites(duck.crown.geometry, HOLES)); // slow to make, so it is made in the dark
      gone = false; chews = dropAt = dropN = 0; drips.reset();
      ({ rest, black } = way.whole && bloody ? c[way.whole] : c);
      k = sim = said = jets = bounces = 0; landed = 99; reach.w = -1;
      live = c.blood * (0.45 + 0.55 * quality.now.clutter);
      base.set(clamp(at.x, -17, 17), 0, clamp(at.z, -9, 9)); // it is pitch black, nobody sees it move
      stage.position.copy(base);
      stage.rotation.y = turn;
      stage.visible = true;
      stage.updateMatrixWorld(true);
      streak.position.set(0, duck.cut, 1);
      streak.material.opacity = 0;
      spray.clear(); spray.now = 0; pool.size = pool2.size = 0; gore.visible = bloody;
      eye.set(1.1, 1.9, 8);
      for (const [n, list] of Object.entries(actors)) for (const m of list) m.visible = n === kind;
      caps.forEach((m) => (m.visible = bloody && !way.whole));
      setPhysics();
      hide(true);
      lend(kind === "hatchling" ? loan : null);
      if (kind === "hatchling") { beast.show(stage.localToWorld(a.set(0, -3.4, -13)).clone(), base, { glow: 0.12, now: true, clip: "idle", form: 1 }); if (!tips || tipsOf !== beast.form) findTips(); }
    },
    stop() {
      if (!active) return;
      active = false;
      stage.visible = false;
      voice?.stop(); voice = null;
      duck.root.visible = true;
      duck.root.rotation.set(0, 0, 0);
      duck.root.scale.setScalar(1);
      holes?.removeFromParent(); holes = null;
      duck.split(false);
      if (kind === "hatchling") beast.hide();
      lend(null);
      hide(false);
    },
    // Returns true when the scene is over.
    update(dt, t, { camera, lamp, calm, power = 1, falloff = 1.2 }) {
      k += dt;
      if (k >= c.build && !struck) strike();
      const s = k - c.build, pace = !struck ? 1 : bloody ? (s < c.slow ? c.slowTo : lerp(c.slowTo, 1, smoothstep(s, c.slow, c.slow + 0.12))) : 1;
      act.pace = loan.pace = pace;
      if (struck) sim += dt * pace;
      const cue = (n, at, fn) => { if (said === n && k > at) { said++; fn(); } };
      cue(0, 0.12, () => { audio.play("gasp", { at: stage.localToWorld(breathAt.set(0.4, 1.6, -2)), gain: kind === "hatchling" ? 5 : 3.4, rate: kind === "hatchling" ? 0.62 : 0.95, echo: 0.25 }); });
      cue(1, c.build - 0.16, () => { voice = audio.play("quack-2", { gain: 1.1, rate: 0.95, echo: 0.1 }); duck.quack(); }); // cut off by the strike

      // Black. One last thud.
      if (s >= black) {
        if (said < 9) { said = 9; audio.play("boom", { gain: 0.95, loud: true, spread: 0, echo: 0.8 }); }
        stage.visible = duck.root.visible = false;
        if (kind === "hatchling") beast.root.visible = false;
        lamp.intensity = 0;
        return s > black + c.hold;
      }
      if (kind === "hatchling") { moveActor(t); moveBody(t); } else { moveBody(t); moveActor(t); }

      // Light: an ember, then all of it at once, then it leaves the body, and the head last
      const shaky = calm ? 0 : Math.sin(t * 23) * 0.05 + Math.sin(t * 41) * 0.04, ember = 0.2 * (1 - smoothstep(k, 0.05, c.build) * 0.55) + shaky * 0.5;
      const left = clamp((s - rest) / (black - rest), 0, 1), blink = calm ? 1 - left : [0, 0.34, 0.62].some((x) => left > x + 0.12 && left < x + 0.24) ? 0.06 : 1; // the eyes flicker two or three times
      const trunk = struck ? 0.95 * (1 - smoothstep(s, way.whole ? 1.1 : 0.6, way.whole ? black - 0.5 : 1.9)) * (way.whole ? 0.55 + 0.45 * Math.max(0, Math.sin(s * 17) + Math.sin(s * 7.3)) ** (calm ? 0 : 0.5) : 1) : ember, top = way.whole ? trunk : struck ? lerp(1, 0.45, smoothstep(s, 0.7, rest)) * (1 - smoothstep(left, 0.05, 0.6)) : ember;
      const eyes = struck ? smoothstep(s, 1, rest) * (left > 0.9 ? 0 : 1 - left * 0.45) * blink : 0;
      duck.setGlow(trunk, 0, skin.setRGB(1, lerp(0.8, 1, Math.min(1, trunk + top)), lerp(0.62, 1, Math.min(1, trunk + top))), struck && !way.whole ? Math.max(0.004, top * (0.6 + 0.4 * blink)) : undefined);
      duck.eyeLight(eyes * 0.6);
      const onHead = freed ? smoothstep(s, 0.6, 1.3) : 0, burst = Math.exp(-s * 2.4);
      a.set(0.3, 2, struck ? 0.7 : 1.5);
      if (freed) a.lerp(b.copy(duck.head.position).add(V(0.75, 1.5, 1.3)), onHead);
      lamp.position.copy(stage.localToWorld(a));
      if (way.whole && struck) lamp.position.copy(stage.localToWorld(kind === "stapler" ? a.set(1.6, 3.2, 4.2) : a.set(1.8, lerp(3.4, 5.4, smoothstep(sim, 0.3, 1.6)), lerp(6.4, 5, smoothstep(sim, 1.8, 3.4)))));
      lamp.distance = 15;
      lamp.decay = falloff;
      const pale = bloody ? 1 : s < 0.4 ? 0 : (1 - smoothstep(s, 0.8, c.black - 0.2)) * (calm ? 1 : Math.sin(s * 31) + Math.sin(s * 13) > 1.1 ? 0.15 : 1) * 0.5;
      lamp.intensity = power * (!struck ? 5 * (ember + 0.1) + 26 * smoothstep(k, c.build - 0.13, c.build) : bloody ? way.whole ? (kind === "stapler" ? 24 : 34) * (1 + burst * 0.5) * (1 - smoothstep(left, 0.25, 0.95)) : lerp(13 + 24 * burst, 22 * Math.max(top, 0.1) * (0.35 + 0.65 * blink) * (1 - smoothstep(left, 0.55, 0.92)), onHead) : 20 * pale);

      if (kind === "hatchling" && bloody) beast.dim(struck ? 0.5 * (1 - smoothstep(s, 1.6, black - 0.7) * 0.8) * (1 - smoothstep(left, 0.5, 1)) : lerp(0.08, 0.7, smoothstep(k, c.build - 0.2, c.build)), 14);
      if (struck && bloody && way.whole) { stage.updateMatrixWorld(true); spray.now = sim; bleed(dt * pace); }
      else if (struck && bloody) {
        if (!freed) { // still in its mouth
          duck.head.position.set(0, duck.neck + smoothstep(sim, 0, way.grip) * 0.75, -smoothstep(sim, 0, way.grip) * 0.35);
          duck.head.rotation.set(-0.5 * smoothstep(sim, 0, way.grip), 0, Math.sin(sim * 40) * 0.08);
          if (sim >= way.grip) release();
        }
        spray.now = sim;
        blood();
        streak.material.opacity = Math.max(0, 1 - s * 7) * (calm ? 0.4 : 1);
        streak.scale.x = 0.3 + Math.min(1, s * 16);
      }
      if (!way.whole) physics(struck ? dt * pace : 0);

      // Camera: pushes in, is knocked, then tilts down to the head
      const push = smoothstep(k, 0, c.build + 0.3), down = bloody ? smoothstep(s, 0.55, 1.6) : 0, d = duck.head.position;
      eye.set(lerp(1.7, 1.1, push), lerp(2.5, 1.95, push), lerp(9.6, 7.9, push));
      aim.set(0, 1.35, 0);
      if (freed) { eye.lerp(b.set(d.x * 0.45 + 0.6, 1.75, d.z + 5.7), down); aim.lerp(b.set(d.x + 0.95, 0.62, d.z), down); }
      if (kind === "stapler") { eye.lerp(b.set(4.3, 2.5, 6.4), smoothstep(k, 0.1, c.build)); if (bloody) eye.lerp(b.set(2.4, 1.7, 5.9), smoothstep(sim, 1.3, 2.4)); aim.y = lerp(1.35, 0.9, smoothstep(sim, 0.1, 2)); }
      if (kind === "hatchling" && bloody) { const up = smoothstep(sim, 0.02, 0.5), back = smoothstep(sim, 1.7, 3.4); eye.set(lerp(eye.x, 1.9, up), lerp(eye.y, 2.3, up), lerp(eye.z, 11.5, up) + smoothstep(sim, 0.25, 1.5) * 4.5 - back); aim.set(0, lerp(lerp(1.35, 2, push), 4.6, up) + smoothstep(sim, 0.25, 1.5) * 0.7 + back * 0.7, -back * 2); }
      camera.position.copy(stage.localToWorld(b.copy(eye)));
      const kick = struck && !calm && bloody ? Math.exp(-s * 7) * 0.3 : 0;
      camera.position.x += Math.sin(t * 71) * kick * 0.6; camera.position.y += Math.sin(t * 90) * kick;
      camera.lookAt(stage.localToWorld(b.copy(aim)));
      camera.rotateZ(Math.sin(t * 57) * kick * 0.12);
      stage.localToWorld(focus.copy(aim));
      return false;
    },
  };
}

// The Cord Crawler's own cable: from its mouth, twice around the neck, and back
function createCable() {
  const N = 110, M = 9, geo = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * M * 3), nor = new Float32Array((N + 1) * M * 3), idx = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, a + M, b, b, a + M, b + M); }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
  geo.setAttribute("edge", new THREE.BufferAttribute(new Float32Array((N + 1) * M), 1));
  const mesh = new THREE.Mesh(geo, mat("#e8e2d4", 0.6, { kind: "cord" })), pts = Array.from({ length: N + 1 }, () => new THREE.Vector3()), T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), start = new THREE.Vector3(), end = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  mesh.frustumCulled = false;
  return {
    mesh,
    // wind: how far around it is. pull: 0 loose, 1 = right through
    pose(from, y, wind, pull, sim, t) {
      const r = THREE.MathUtils.lerp(THREE.MathUtils.lerp(1.55, 1.02, wind), 0.94, pull) * Math.max(0.12, 1 - sim * 9), turns = 0.25 + wind * 2, away = THREE.MathUtils.smoothstep(sim, 0.05, 0.4);
      start.copy(from).add(A.set(-0.1, -0.35, 0.35)); end.copy(from).add(A.set(-0.5, -0.8, 0.1));
      const ring = (u, out) => { const a = -0.9 - u * turns * Math.PI * 2; return out.set(Math.cos(a) * r, y + (u - 0.5) * 0.34 * wind * (1 - pull * 0.6) + Math.sin(u * 9 + t * 8) * 0.04 * (1 - pull), Math.sin(a) * r); };
      for (let i = 0; i <= N; i++) {
        const u = i / N, p = pts[i];
        if (u < 0.2) { const k = u / 0.2; p.lerpVectors(start, ring(0, B), k); p.y += Math.sin(k * Math.PI) * 0.35 * (1 - pull); }
        else if (u < 0.8) ring((u - 0.2) / 0.6, p);
        else { const k = (u - 0.8) / 0.2; p.copy(ring(1, B)).lerp(end, k * smooth(wind)); p.y += Math.sin(k * Math.PI) * 0.3 * (1 - pull); }
        if (away) p.lerp(A.copy(start).lerp(end, u).add(B.set(Math.sin(u * 14 + t * 9) * 0.5, -Math.sin(u * Math.PI) * 1.3, Math.cos(u * 11 + t * 7) * 0.4)), away); // whips back with the crawler
      }
      for (let i = 0; i <= N; i++) {
        T.copy(pts[Math.min(N, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
        A.crossVectors(T, Math.abs(T.y) > 0.9 ? B.set(1, 0, 0) : Y).normalize(); B.crossVectors(T, A);
        for (let j = 0; j < M; j++) { const a = j / M * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n = (i * M + j) * 3; for (let x = 0; x < 3; x++) { const v = A.getComponent(x) * c + B.getComponent(x) * s; nor[n + x] = v; pos[n + x] = pts[i].getComponent(x) + v * 0.085; } }
      }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    },
  };
}
const smooth = (x) => THREE.MathUtils.smoothstep(x, 0.7, 1);
