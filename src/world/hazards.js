import * as THREE from "three";
import { mat } from "./kit.js";

// Things in a level that hurt all by themselves: acid, a gas flame, and thin glass. Where they are is in the level file, numbers in config.hazards.
export function createHazards(c, plan, { scene, audio, hud, power, world }) {
  const root = new THREE.Group(), at = new THREE.Vector3();
  scene.add(root);

  // Acid: green, faintly glowing, so you can always see where it is
  const slime = new THREE.MeshBasicMaterial({ color: "#6fae3a", transparent: true, opacity: 0.55, depthWrite: false });
  for (const [x, z, r] of plan.acid ?? []) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), slime);
    m.position.set(x, 0.03 + r * 0.004, z); // never two at the same height
    root.add(m);
  }
  let burn = 0, told = false;

  // The burner: a small blue flame, a hiss as a warning, then a flare
  const b = plan.burner, fire = new THREE.Group(), glow = new THREE.PointLight("#ffa552", 0, c.burner.light, 1.5);
  const flame = (color, r, h) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18, 1, true).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); fire.add(m); return m; };
  const outer = flame("#ff7a26", 0.75, 3.4), inner = flame("#8fc4ff", 0.34, 1.1);
  let clock = 0, stage = "low", size = 0;
  if (b) { fire.position.set(b.at[0], b.height, b.at[1]); glow.position.set(b.at[0], b.height + 2.4, b.at[1]); root.add(fire, glow); }
  const flat = (p) => Math.hypot(p.x - b.at[0], p.z - b.at[1]);

  // Thin glass breaks when you run into it
  const thin = world.props.filter((p) => p.thin), bits = Array.from({ length: 48 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: Math.random() * 6, live: false }));
  const shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.34), mat("#bcd0cb", 0.15, { transparent: true, opacity: 0.55 }), bits.length), o = new THREE.Object3D();
  shards.frustumCulled = false;
  root.add(shards);
  let rush = 0, next = 0;
  const smash = (p) => {
    at.copy(p.body.translation());
    p.body.setEnabled(false); p.group.visible = false;
    for (let i = 0; i < 16; i++) { const s = bits[next++ % bits.length], a = Math.random() * 6.28; s.live = true; s.p.set(at.x, 0.6 + Math.random() * 2.4, at.z); s.v.set(Math.cos(a) * (2 + Math.random() * 5), 2 + Math.random() * 6, Math.sin(a) * (2 + Math.random() * 5)); }
    audio.play("crack", { at, gain: 1.6, rate: 1.7 }); audio.play("slash", { at, gain: 0.6, rate: 1.5 });
  };

  return {
    root,
    get flaring() { return stage === "flare"; },
    get broken() { return thin.filter((p) => !p.body.isEnabled()).length; },
    // The flare lights up things too, so it can also freeze what fears the light
    lights: (p) => stage === "flare" && flat(p) < c.burner.shows,
    reset() {
      clock = 0; stage = "low"; burn = rush = 0; told = false;
      bits.forEach((s) => { s.live = false; });
      thin.forEach((p) => { p.body.setEnabled(true); p.group.visible = true; });
    },
    step(dt, x) {
      const me = x.duck.pos, low = x.duck.grounded && me.y < 0.9;
      // acid
      if (low && (plan.acid ?? []).some(([ax, az, r]) => Math.hypot(me.x - ax, me.z - az) < r)) {
        power.hit(c.acid.drain * dt);
        if ((burn -= dt) <= 0) { burn = 0.7; audio.play("hiss", { at: me, gain: 0.8, rate: 1.3 }); hud.hurt(); if (!told) { told = true; hud.say("acid. it eats your light.", 2.6); } }
      } else burn = Math.max(0, burn - dt);
      // burner
      if (b) {
        clock += dt;
        const f = c.burner, t = clock % (f.every + f.warns + f.burns), was = stage;
        stage = t < f.every ? "low" : t < f.every + f.warns ? "warn" : "flare";
        if (stage !== was) {
          if (stage === "warn") audio.play("inhale", { at: fire.position, gain: 1.2, rate: 1.4 });
          if (stage === "flare") { audio.play("flare", { at: fire.position, gain: 2.2 }); if (flat(me) < f.shows) x.noises.push({ x: me.x, z: me.z, loud: f.gives }); } // you were seen
        }
        if (stage === "flare" && flat(me) < f.reach) x.hurt("burner", f.bite, fire.position);
      }
      // glass
      rush = Math.max(x.duck.speed, rush - dt * 40);
      if (rush > c.glass.speed) for (const p of thin) {
        if (!p.body.isEnabled()) continue;
        const g = p.body.translation();
        if (Math.hypot(me.x - g.x, me.z - g.z) < p.thin + c.glass.near && me.y < p.tall) { smash(p); x.noises.push({ x: g.x, z: g.z, loud: c.glass.loud }); }
      }
    },
    draw(dt, t, calm) {
      const big = stage === "flare" ? 1 : stage === "warn" ? 0.16 + (calm ? 0 : Math.abs(Math.sin(t * 21)) * 0.16) : 0.08;
      size = THREE.MathUtils.damp(size, big, stage === "flare" ? 14 : 7, dt);
      const lick = calm ? 1 : 0.92 + Math.sin(t * 31) * 0.05 + Math.sin(t * 47) * 0.04;
      outer.scale.set(0.3 + size * 0.9, size * 1.5 * lick, 0.3 + size * 0.9); inner.scale.setScalar(0.8 + size * 0.6);
      glow.intensity = c.burner.power * size * lick;
      slime.opacity = 0.5 + Math.sin(t * 1.3) * 0.07;
      let any = false;
      bits.forEach((s, i) => {
        if (s.live) { any = true; s.v.y -= 26 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < 0.12) { s.p.y = 0.12; s.v.multiplyScalar(0.3); s.v.y = Math.abs(s.v.y) > 0.6 ? Math.abs(s.v.y) * 0.4 : 0; } else s.r += dt * 9; }
        o.position.copy(s.p); o.rotation.set(s.r, s.r * 1.7, i); o.scale.setScalar(s.live ? 0.5 + (i % 5) * 0.16 : 0); o.updateMatrix(); shards.setMatrixAt(i, o.matrix);
      });
      shards.visible = any; shards.instanceMatrix.needsUpdate = true;
    },
  };
}
