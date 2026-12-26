import * as THREE from "three";
import { build } from "../world/props.js";
import { bake } from "../world/kit.js";
import { crawlerParts, noteFace } from "../monsters/models.js";

const { lerp, damp, smoothstep, clamp } = THREE.MathUtils;
const DROPS = 190, STRIKE = 2.3, SLOW = 1.7, END = 4.9;

// The death scene. Its light comes back for a moment. Something is behind it.
export function createDeath({ scene, duck, world, audio, faces, hide }) {
  const stage = new THREE.Group();
  stage.visible = false;
  scene.add(stage);

  // Actors, all copies, so the real monsters are left alone
  const stapler = new THREE.Group().add(bake(new THREE.Group().add(...build.stapler([1.9, 2, 5.6]))));
  stapler.scale.setScalar(1.3);
  const jaw = stapler.getObjectByName("jaw"), lick = stapler.getObjectByName("tongue");
  for (const n of ["mouth", "tongue"]) stapler.getObjectByName(n).visible = true;
  const crawler = crawlerParts(1.15);
  const notes = new THREE.Group();
  for (let i = 0; i < 9; i++) notes.add(noteFace(faces[(i * 3 + 1) % faces.length], i));
  const actors = { stapler, crawler: crawler.root, postits: notes };
  stage.add(stapler, crawler.root, notes);
  stage.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = o.receiveShadow = true; });

  const streak = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.07), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff1d0").multiplyScalar(4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  streak.position.set(0, 1.05, 1);
  stage.add(streak);

  // Molten light, instead of blood
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.12, emissive: "#7a1000" }), DROPS);
  drops.frustumCulled = false;
  const tints = ["#e0300a", "#ff5a14", "#b81a04", "#ff8a2a"].map((c) => new THREE.Color(c).multiplyScalar(0.5));
  for (let i = 0; i < DROPS; i++) drops.setColorAt(i, tints[i % 4]);
  stage.add(drops);
  const bits = Array.from({ length: DROPS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0, born: 0, down: false }));

  const o = new THREE.Object3D(), eye = new THREE.Vector3(), aim = new THREE.Vector3(), base = new THREE.Vector3();
  const hv = new THREE.Vector3(), hs = new THREE.Vector3();
  let kind = "stapler", k = 0, sim = 0, turn = 0, active = false, struck = false, gore = true, said = 0, bounced = 0, landed = 99;

  const curve = (h) => new THREE.CatmullRomCurve3([h, new THREE.Vector3(h.x * 0.3 + 0.3, Math.max(h.y, 2.6), h.z - 1.5), new THREE.Vector3(-0.8, 1.9, -4.2), new THREE.Vector3(1.2, 0.6, -5.8), new THREE.Vector3(4, 0.5, -7), new THREE.Vector3(-3, 0.5, -10), new THREE.Vector3(-8, 0.5, -9)]);
  const h = new THREE.Vector3();

  function moveActor(t) {
    const near = smoothstep(k, 0.2, STRIKE - 0.3), hit = clamp((k - STRIKE + 0.13) / 0.13, 0, 1), after = clamp(sim / 0.9, 0, 1);
    if (kind === "stapler") {
      stapler.position.set(0, lerp(0, 0.45, hit) - after * 0.45, lerp(-6.4, -5, near) + hit * 1.55 - after * 1.1);
      lick.scale.z = lerp(1, lerp(0.3, 0.6, after), Math.min(1, hit * 2)); // pulls its tongue in to bite, so it never pokes through the duck
      const open = near * 0.95 * (1 - hit) + 0.12 * hit + after * 0.35;
      jaw.rotation.x = -0.13 - open - Math.sin(t * 31) * 0.015 * near;
    } else if (kind === "crawler") {
      h.set(lerp(1.6, 0.5, near) + Math.sin(t * 2) * 0.15, lerp(0.8, 3.7, near), lerp(-4.5, -1.5, near));
      if (hit) h.lerp(o.position.set(-3, 1.15, 0.7), Math.min(1, hit * 0.75 + after * 0.25)); // whips through the neck
      const wind = smoothstep(k, STRIKE - 0.5, STRIKE - 0.13) * (1 - hit);
      h.x += wind * 2.6; h.y -= wind * 1.4;
      crawler.pose(curve(h).getSpacedPoints(76), k * 0.8, t, near);
      crawler.head.group.lookAt(stage.localToWorld(aim.set(0, 1.2, 0.4)));
    } else {
      notes.children.forEach((n, i) => {
        const a = (i - 4) * 0.36, far = lerp(8, 3.1 + (i % 3) * 0.7, near);
        n.position.set(Math.sin(a) * far, 0.05 + Math.abs(Math.sin(t * 5 + i * 2)) * 0.12 * (1 - near) + (i % 2) * 0.5 * near, -Math.cos(a) * far);
        n.rotation.set(0.12, -a + Math.sin(t * 9 + i) * 0.05, Math.sin(i * 7) * 0.2, "YXZ");
        if (i === 4) { // one of them flies. a paper cut.
          const rise = smoothstep(k, STRIKE - 0.7, STRIKE - 0.15);
          n.position.lerp(aim.set(4.5, 1.05, 0), rise);
          n.rotation.set(-Math.PI / 2 * rise, rise * 3, 0, "YXZ");
          if (hit) { n.position.x = 4.5 - hit * 6 - sim * 7; n.position.z = sim * 1.5; n.rotation.set(-Math.PI / 2, sim * 30, 0, "YXZ"); }
        }
      });
    }
  }
  function strike() {
    struck = true;
    audio.play("slash", { gain: 1.3 });
    if (!gore) { stage.visible = duck.root.visible = false; return; }
    duck.split(true);
    audio.play("tear", { gain: 0.9, rate: 0.55 });
    audio.play("wet", { gain: 0.9, rate: 0.45, delay: 0.05 });
    hv.set(-1.35, 5.2, 0.7);
    hs.set(-2.4, 1.2, 3.6);
    bits.forEach((b, i) => {
      const a = Math.random() * 6.28, up = i < 80 ? 2 + Math.random() * 5 : 3.5 + Math.random() * 3.5, out = (i < 80 ? 3.2 : 1.1) * Math.random();
      b.born = i < 80 ? 0 : ((i - 80) / (DROPS - 80)) * 1.1;
      b.p.set(Math.cos(a) * 0.4 * Math.random(), 1, Math.sin(a) * 0.4 * Math.random());
      b.v.set(Math.cos(a) * out - 0.8, up, Math.sin(a) * out);
      b.r = 0.03 + Math.random() ** 3 * 0.1;
      b.down = false;
    });
  }

  return {
    get active() { return active; },
    get struck() { return struck; },
    start(who, at, camTurn, withGore) {
      kind = who; turn = camTurn; gore = withGore;
      active = true;
      struck = false;
      k = sim = said = bounced = 0;
      landed = 99;
      base.set(clamp(at.x, -17, 17), 0, clamp(at.z, -9, 9)); // it is pitch black, nobody sees it move
      stage.position.copy(base);
      stage.rotation.y = turn;
      stage.visible = true;
      streak.material.opacity = 0;
      drops.visible = false;
      for (const [n, a] of Object.entries(actors)) a.visible = n === kind;
      hide(true);
    },
    stop() {
      if (!active) return;
      active = false;
      stage.visible = false;
      duck.root.visible = true;
      duck.split(false);
      hide(false);
    },
    // Returns true when the scene is over.
    update(dt, t, { camera, lamp, calm }) {
      k += dt;
      if (k >= STRIKE && !struck) strike();
      const s = k - STRIKE, pace = struck ? (s < SLOW ? 0.17 : lerp(0.17, 1, smoothstep(s, SLOW, SLOW + 0.35))) : 1;
      if (struck) sim += dt * pace;
      const cue = (n, at, fn) => { if (said === n && k > at) { said++; fn(); } };
      cue(0, 0.15, () => audio.play("whisper", { gain: 0.6, rate: 0.55, reverse: true, echo: 1 }));
      cue(1, 1.3, () => audio.play(kind === "postits" ? "giggle-1" : kind === "crawler" ? "scrape" : "stapler-click", { gain: 0.9, rate: 0.6, echo: 1 }));
      cue(2, STRIKE - 0.5, () => { audio.play("quack-2", { gain: 0.6, rate: 0.7 }); duck.quack(); });
      moveActor(t);

      // The duck: a last ember, then all of its light at once, then nothing.
      const wobble = calm ? 0 : Math.sin(t * 23) * 0.06 + Math.sin(t * 41) * 0.05, wake = smoothstep(k, 0.1, 1.3), fade = 1 - smoothstep(s, 2.2, END - 0.5);
      duck.root.position.copy(base);
      duck.root.rotation.y = turn + Math.sin(k * 1.9) * 0.25 * (struck ? 0 : 1);
      duck.setGlow(struck ? fade * 0.95 : wake * (0.62 + wobble), 0);
      lamp.position.copy(stage.localToWorld(aim.set(0.3, struck ? 1.9 : 2.1, struck ? 0.5 : 1.7)));
      lamp.distance = 15;
      lamp.intensity = struck ? (gore ? (15 + 26 * Math.exp(-s * 1.6)) * fade : 0) : wake * (12 + wobble * 30);

      if (struck && gore) {
        const step = dt * pace, d = duck.head;
        hv.y -= 11 * step;
        d.position.addScaledVector(hv, step);
        const floor = lerp(0.94, 0.37, smoothstep(sim - landed, 0.1, 0.7));
        if (!bounced) { d.rotation.x += hs.z * step; d.rotation.z += hs.x * step; d.rotation.y += hs.y * step; }
        else [["x", 0.04], ["y", 0.45], ["z", 0.1]].forEach(([axis, to]) => { // settles on the flat side, still looking at you
          const r = d.rotation[axis], near = to + Math.round((r - to) / 6.2832) * 6.2832;
          d.rotation[axis] = damp(r, near, 4.5, step);
        });
        if (d.position.y < floor && hv.y < 0) {
          d.position.y = floor;
          if (!bounced) landed = sim;
          if (bounced++ < 3) audio.play(bounced === 1 ? "thud" : "bump", { gain: 0.9 / bounced, rate: 0.9 });
          hv.y *= -0.36; hv.x *= 0.6; hv.z *= 0.6;
          if (bounced > 3) hv.set(0, hv.y, 0);
        }
        if (bounced) { const drag = Math.exp(-3.5 * step); hv.x *= drag; hv.z *= drag; } // skids, then stops in view
        duck.slump(smoothstep(sim, 0.9, 1.7));
        streak.material.opacity = Math.max(0, 1 - s * 3.2) * (calm ? 0.4 : 1);
        streak.scale.x = 0.3 + Math.min(1, s * 14);
        drops.visible = true;
        bits.forEach((b, i) => {
          const on = sim > b.born;
          if (on && !b.down) {
            b.v.y -= 12 * step;
            b.p.addScaledVector(b.v, step);
            if (b.p.y < 0.03) { b.p.y = 0.025; b.down = true; }
          }
          o.position.copy(b.p);
          o.rotation.set(0, 0, 0);
          if (b.down) o.scale.set(b.r * 2.1, 0.012, b.r * 2.1);
          else o.scale.set(b.r, b.r * (1 + Math.min(1.2, Math.abs(b.v.y) * 0.12)), b.r);
          if (!on || fade < 0.02) o.scale.setScalar(0);
          o.updateMatrix();
          drops.setMatrixAt(i, o.matrix);
        });
        drops.instanceMatrix.needsUpdate = true;
        drops.material.emissiveIntensity = fade;
      }

      // Camera: low, slow, much too close.
      const push = smoothstep(k, 0, STRIKE), drift = struck ? s * 0.12 : 0;
      eye.set(lerp(2.6, 1.1, push) - drift, lerp(3.4, 2.1, push) - drift * 0.6, lerp(12.5, 9.2, push) + drift);
      camera.position.copy(stage.localToWorld(eye));
      const kick = struck && !calm ? Math.exp(-s * 6) * 0.25 : 0;
      camera.position.y += Math.sin(t * 90) * kick;
      camera.lookAt(stage.localToWorld(aim.set(0, struck ? 1.6 : 1.7, 0)));
      return struck && s > (gore ? END : 1.6);
    },
  };
}
