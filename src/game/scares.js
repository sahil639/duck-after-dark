import * as THREE from "three";
import { settings } from "../core/settings.js";
import { noteFace } from "../monsters/models.js";
import { mat, ball, tube } from "../world/kit.js";
import { createEyepiece } from "../ui/eyepiece.js";

const TEXTS = ["i can see your light", "why are you still up", "behind the mug", "nice quack", "it is under the keys", "turn it off"];
const between = ([a, b]) => a + Math.random() * (b - a), pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp;

// The Scare Director. It feels how tense things are, waits for a good moment, makes everything go quiet, and then it scares you.
// Scares are only for show: they never touch the battery, and while the light is out for a scare the monsters still treat it as on.
export function createScares(c, { world, audio, hud, nav, scene, faces, clutter, beast, level, cameraAt }) {
  const spots = beast.spots, root = new THREE.Group(), v = new THREE.Vector3(), w = new THREE.Vector3(), [halfW, halfD] = level.desk.map((n) => n / 2);
  const glare = new THREE.PointLight("#a9c8ff", 0, 26, 1.3);
  glare.layers.enable(1); // so it also lights what the water shows
  scene.add(root, glare);
  const screen = world.find("monitor")?.group.getObjectByName("screen"), notice = world.find("phone")?.group.getObjectByName("notice"); // not every level has them
  const picture = screen?.material.map, mug = world.find("mug"), phone = world.find("phone");
  const loose = (level.loose ?? ["mug", "pencil", "eraser", "mouse", "scrap"]).flatMap((k) => world.props.filter((p) => p.kind === k && p.moves));

  let bold = 0, tension = 0, since = 0, dark = 0, gap = 0, bigIn = 0, age = 0, whisperIn = 0, creakIn = 0;
  let stage = "wait", left = 0, next = null, last = [], forced = 0, log = [], texts = [];
  let hides = 0, wasOff = false, bigs = 0, close = 0, heard = null, buildFor = 0, armedFor = 0, offFor = 0;
  let held = 0, rolled = false, bigAge = 99;
  let screenFor = 0, phoneFor = 0, darkFor = 0, dip = 0, shake = 0, rattling = 0, steps = [];

  /* ---------- Things that only exist for a scare ---------- */
  const bug = (() => { // nobody ever gets a good look at it
    const g = new THREE.Group(), skin = mat("#3a2a22", 0.35, { kind: "cord" }), legs = [];
    const back = ball(0.34, skin, 18), head = ball(0.2, skin, 14);
    back.scale.set(0.85, 0.62, 1.35); back.position.set(0, 0.42, -0.18);
    head.position.set(0, 0.38, 0.38);
    g.add(back, head);
    const shape = tube([[0, 0, 0], [0.42, 0.42, 0], [0.72, 0.3, 0], [1.02, -0.38, 0]], 0.035, skin, 14).geometry;
    for (const s of [0, 1]) for (let i = 0; i < 4; i++) {
      const hip = new THREE.Group(), leg = new THREE.Mesh(shape, skin);
      hip.position.set(0, 0.4, 0.3 - i * 0.18);
      hip.userData = { rest: (s ? Math.PI : 0) + (s ? 1 : -1) * (0.55 - i * 0.36), side: s ? -1 : 1, beat: (i + s) % 2 * Math.PI };
      hip.add(leg);
      g.add(hip);
      legs.push(hip);
    }
    g.traverse((o) => { o.castShadow = true; });
    g.visible = false;
    root.add(g);
    return { g, legs, t: -1, from: new THREE.Vector3(), to: new THREE.Vector3(), sound: null };
  })();
  const notes = faces.map((f, i) => { const m = noteFace(f, i); m.visible = false; m.scale.setScalar(1.25); root.add(m); return m; });
  let note = null; // the sticky note that is about to turn round

  /* ---------- The scares. can = is this a good moment. go = do it. ---------- */
  const onDesk = (p, edge = 1) => Math.abs(p.x) < halfW - edge && Math.abs(p.z) < halfD - edge;
  const around = (duck, far) => { const a = Math.random() * 6.28; return new THREE.Vector3(clamp(duck.x + Math.cos(a) * far, 1 - halfW, halfW - 1), 0.5, clamp(duck.z + Math.sin(a) * far, 1 - halfD, halfD - 1)); };
  const farOff = (duck) => loose.filter((p) => { const at = p.body.translation(); return p.body.isEnabled() && at.y > -1 && Math.hypot(at.x - duck.x, at.z - duck.z) > 7; });
  const KINDS = {
    scuttle: { // something runs along the edge of the light
      can: (x) => x.mode !== "off" && !!path(x),
      go(x) {
        path(x);
        bug.t = 0;
        bug.sound = audio.play("scuttle", { at: bug.from, gain: 2.6, echo: 0.4 });
      },
    },
    stare: { // a sticky note that was there all along turns to look at you
      can: (x) => x.mode !== "off",
      prepare(x) {
        const spot = Array.from({ length: 14 }, () => nav.spot(x.duck.pos, 4, 6.5)).find((s) => s && x.lit(s));
        if (!spot) return false;
        const m = pick(notes);
        note = { m, t: -1, from: 0, to: 0 };
        m.position.copy(spot).setY(0.02);
        note.from = Math.atan2(x.duck.pos.x - spot.x, x.duck.pos.z - spot.z) + Math.PI * (Math.random() < 0.5 ? 0.85 : -0.85);
        m.rotation.set(-0.12, note.from, 0, "YXZ");
        m.material.emissiveIntensity = 0;
        m.visible = true;
        return true;
      },
      go() { if (!note) return; note.t = 0; audio.play("paper-2", { at: note.m.position, gain: 0.9, rate: 0.5, echo: 0.8 }); audio.play("creak", { at: note.m.position, gain: 0.5, rate: 1.5 }); },
    },
    fall: { // something gets knocked over where you can't see it
      can: () => true,
      go(x) {
        const p = pick(farOff(x.duck.pos)), at = p ? v.copy(p.body.translation()).clone() : around(x.duck.pos, 13);
        if (p) {
          const m = p.body.mass(), a = Math.random() * 6.28, hop = p === mug ? 2 : 5;
          p.body.applyImpulseAtPoint({ x: Math.cos(a) * hop * 1.6 * m, y: hop * m, z: Math.sin(a) * hop * 1.6 * m }, { x: at.x, y: at.y + (p === mug ? 3.4 : 0.3), z: at.z }, true);
        }
        audio.play("thud", { at, gain: 3.4, echo: 0.6, delay: 0.25 });
        for (let i = 0, d = 0.36, g = 2.6; i < 4; i++, d += 0.13 - i * 0.025, g *= 0.62) audio.play("bump", { at, gain: g, rate: 1.5 + i * 0.12, echo: 0.6, delay: d });
      },
    },
    phone: { // it knows you are here
      can: () => !!phone?.body.isEnabled(),
      go() {
        if (!texts.length) texts = [...TEXTS, `hello ${called()}`].sort(() => Math.random() - 0.5);
        phoneFor = 4;
        for (const d of [0, 0.75]) audio.play("buzz", { at: phone.body.translation(), gain: 0.9, delay: d });
        hud.say(`Unknown: ${texts.pop()}`, 3.6);
      },
    },
    name: { // a whisper with your name in it
      can: () => true,
      go(x) {
        const at = around(x.duck.pos, 2.5);
        audio.play("whisper", { at, gain: 0.55, rate: 0.7, echo: 0.6 });
        audio.speak(called(), at);
      },
    },
    blackout: { // your light goes out by itself
      can: (x) => x.mode !== "off",
      go(x) {
        darkFor = c.blackout;
        audio.play("crackle", { gain: 0.8 });
        audio.play("breath", { at: around(x.duck.pos, 2), gain: 0.8, rate: 0.62, delay: 0.25 });
      },
    },
    rattle: { // something very heavy took a step
      can: () => true,
      go(x) { const at = around(x.duck.pos, 18); steps = [0, 1.25, 2.6].map((d, i) => ({ in: d, k: [0.6, 1, 0.45][i], at })); },
    },
    // ---- The Hatchling. big = shares the long wait. It never touches you.
    face: { // you turn your light back on, and it is already there
      big: true, armed: true, jump: 1,
      can: () => beast.ready && hides > 0, // only for players who do hide in the dark
      go(x) {
        const d = ahead(x, 0), at = spot(x.duck.pos, d, 12.4);
        beast.show(at, x.duck.pos, { sink: 5.6, glow: 0.8, now: true, clip: "lunge", clipFrom: 0.42 }); beast.look?.(cameraAt); makeRoom(at, d, 13);
        big = { kind: "face", t: 0, secs: longer(c.faceHold), snap: true };
        beast.root.updateMatrixWorld(); frame({ height: 2, distance: 12, fov: 44, lift: 0.8, look: 1, at: beast.root.localToWorld(new THREE.Vector3(...(spots?.face ?? [1.4, 7.4, 5.5]))) }, true); // one eye and the teeth, nothing else
        darkFor = 0; shake = c.slamShake;
      },
    },
    looming: { // your light goes red: it is standing over you
      big: true, jump: 0.8,
      can: (x) => beast.ready && !!stand(x, closer(c.loomFar), 25),
      go(x) {
        beast.show(stand(x, closer(c.loomFar), 25), x.duck.pos, { glow: 0.95, now: true, clip: "tilt" }); makeRoom(beast.root.position, ahead(x, 0), 5);
        big = { kind: "looming", t: 0, secs: longer(c.loomTime) };
        frame({ height: 3, distance: 10.5, fov: 56, lift: 4.6, look: 0 }, true);
        audio.play("stomp", { at: beast.root.position, gain: 6, echo: 0.6 }); audio.play("creak", { at: beast.head, gain: 4, rate: 0.32, delay: 0.5 });
        shake = 0.7;
      },
    },
    behind: { // the camera drifts back. There is a claw next to you
      big: true,
      can: (x) => beast.ready && !!stand(x, 10, 12),
      go(x) {
        const at = stand(x, 10, 12), d = Math.atan2(x.duck.pos.x - at.x, x.duck.pos.z - at.z), side = Math.random() < 0.5 ? 1 : -1;
        // slide it sideways until one of its feet is right beside the duck, and turn it to look
        at.x += Math.cos(d) * 6.4 * side; at.z -= Math.sin(d) * 6.4 * side;
        w.copy(at).add(v.set(Math.sin(d), 0, Math.cos(d)));
        beast.show(at, w, { glow: 0.4, clip: "idle" });
        beast.dim(0.4, 1.1); makeRoom(at, ahead(x, 0), 0);
        big = { kind: "behind", t: 0, secs: longer(c.behindTime), from: x.duck.pos.clone(), turn: x.duck.heading };
        frame({ height: 21, distance: 31, fov: 36, lift: 3.4, look: 0, slow: 0.9 });
        audio.play("creak", { at, gain: 3.4, rate: 0.4 });
      },
    },
    monitor: { // the dead screen shows its face
      big: true, jump: 0.9,
      can: () => !!screen && beast.ready && !!beast.face,
      go() {
        screen.material.map = beast.face; screen.material.needsUpdate = true;
        screenFor = longer(c.screenTime);
        shake = 0.6;
        big = { kind: "monitor", t: 0, secs: screenFor + 0.35 };
        frame({ height: 17, distance: 24, fov: 40, lift: 5, look: 0.75, at: SCREEN }, true);
        audio.play("static", { at: SCREEN, gain: 2.4 });
      },
    },
    reflection: { // only the water can see it
      big: true,
      can: (x) => beast.ready && x.mirror && Math.hypot(x.duck.pos.x - pool.x, x.duck.pos.z - pool.z) < 6.5,
      go(x) {
        const d = ahead(x, 0);
        beast.show(spot(pool, d, 19).setY(0), pool, { glow: 0.9, clip: "tilt", ghost: true });
        beast.dim(0.9, 2);
        big = { kind: "reflection", t: 0, secs: longer(c.reflectTime) };
        frame({ height: 33, distance: 14, fov: 30, lift: 0, look: 0.85, at: pool, slow: 1.4 });
      },
    },
    watcher: { // far away, standing very still
      big: true,
      can: (x) => beast.ready && !!stand(x, closer(c.watchFar), 30),
      go(x) {
        beast.show(stand(x, closer(c.watchFar), 30), x.duck.pos, { glow: 0.75, clip: "idle" });
        beast.dim(0.75, 0.9); makeRoom(beast.root.position, ahead(x, 0), 0);
        big = { kind: "watcher", t: 0, secs: longer(c.watchTime), far: Math.hypot(beast.root.position.x - x.duck.pos.x, beast.root.position.z - x.duck.pos.z) };
        frame({ height: 19, distance: 27, fov: 38, lift: 4.4, look: 0, slow: 1 });
      },
    },
  };
  KINDS.swallow = { // the whole screen is its mouth. Only when your battery is nearly gone, once per run
    big: true, rare: true, jump: 1.15,
    can: (x) => beast.ready && !!stand(x, 13, 25),
    go(x) {
      const at = stand(x, 13, 25);
      beast.show(at, w.copy(at).sub(ahead(x, 0)), { glow: 1, now: true, clip: "lunge", clipFrom: 0.34, form: 1 }); beast.look?.(cameraAt); makeRoom(at, ahead(x, 0), 13);
      beast.root.updateMatrixWorld();
      big = { kind: "swallow", t: 0, secs: c.swallowTime };
      frame({ height: 2, distance: 11.5, fov: 62, lift: 0.8, look: 1, at: beast.root.localToWorld(new THREE.Vector3(...(spots?.swallow ?? [0, 6, 3]))) }, true);
      shake = c.swallowShake;
    },
  };
  KINDS.slam = { // no warning at all: its face hits the screen, and it is gone
    big: true, jump: 1.1,
    can: (x) => beast.ready && !!stand(x, 13, 25),
    go(x) {
      const at = stand(x, 13, 25), mouth = Math.random() < 0.6;
      beast.show(at, w.copy(at).sub(ahead(x, 0)), { glow: 1, now: true, clip: "lunge", clipFrom: mouth ? 0.42 : 0.36 }); beast.look?.(cameraAt); makeRoom(at, ahead(x, 0), 13);
      beast.root.updateMatrixWorld();
      big = { kind: "slam", t: 0, secs: c.slamTime, snap: true, from: beast.gaze ? 3 : mouth ? 10 : 9.6 };
      frame({ height: mouth ? 2 : 3, distance: big.from, fov: 58, lift: 0.8, look: 1, at: beast.root.localToWorld(new THREE.Vector3(...(spots?.slam[mouth ? 0 : 1] ?? [mouth ? 0 : 0.8, mouth ? 6.4 : 7.6, 3.4]))) }, true);
      darkFor = 0; shake = c.slamShake;
    },
  };
  /* ---------- Only in the lab: the microscope on the bench is The Examiner, asleep ---------- */
  const scope = (() => {
    const p = world.find("microscope"); let body = null; p?.group.traverse((o) => { body ??= o.userData.body ?? null; });
    return body && { p, body, at: p.group.localToWorld(new THREE.Vector3()), awake: 0, shut: 1, away: 0, drawn: false, tall: p.tall };
  })();
  const eyepiece = beast.kind === "examiner" ? createEyepiece() : null, KIND = { night: "black duck", bunny: "bunny", panda: "panda", capybara: "capybara" };
  let mode = "off";
  KINDS.wake = { // you walk past it, and all of its eyes are open
    can: (x) => !!scope && x.mode !== "off" && scope.p.group.visible && Math.hypot(x.duck.pos.x - scope.at.x, x.duck.pos.z - scope.at.z) < c.wakeNear,
    go() {
      scope.awake = c.wakeTime; scope.pop = true; shake = 0.35; scope.look = c.wakeLook; frame({ height: 24, distance: 24, fov: 37, lift: 0.6, look: 0.72, slow: 4, at: v.copy(scope.at).setY(scope.tall * 0.47).clone() });
      const at = v.copy(scope.at).setY(scope.tall * 0.66).clone();
      audio.play("clack", { at, gain: 3, rate: 0.6 }); audio.play("shriek-short", { at, gain: 1.6, rate: 0.7 }); scope.body.eyes.forEach((_, i) => audio.play("wet", { at, gain: 2, rate: 1.6 - i * 0.12, delay: i * 0.05 })); audio.play("inhale", { at, gain: 2.4, rate: 0.7, delay: 0.5 });
    },
  };
  KINDS.lens = { // you are the thing under the glass. Then it puts its eye to it
    big: true,
    can: (x) => !!eyepiece && beast.ready && x.mode !== "off" && !!stand(x, 13, 25),
    go(x) {
      big = { kind: "lens", t: 0, secs: c.lensTime, eye: false, at: stand(x, 13, 25), dir: ahead(x, 0) };
      eyepiece.show(KIND[settings.duck] ?? "duck", 1 + Math.floor(Math.random() * 40));
      frame({ height: 86, distance: 30, fov: 19, lift: 0, look: 0 }, true);
      audio.play("click", { gain: 1.6, rate: 0.5 }); audio.play("creak", { at: x.duck.pos, gain: 1.2, rate: 1.7, delay: 0.7 }); for (const d of [0.4, 1.2, 1.8, 2.2]) if (d < c.lensTime) audio.play("thump", { gain: 0.8, delay: d });
    },
  };
  // On a full bench it would stand inside a jar or a crate. Those things step aside while it is there, in the dark
  let aside = [];
  const makeRoom = (at, dir, line) => {
    if (level.number === 1 || !scope) return;
    for (const p of world.props) {
      const g = p.group.position, dx = g.x - at.x, dz = g.z - at.z, on = -(dx * dir.x + dz * dir.z), off = Math.abs(dx * dir.z - dz * dir.x), r = p.radius ?? 2;
      if (p.group.visible && (Math.hypot(dx, dz) < 4.6 + r || (line && on > 0 && on < line && off < 5 + r))) { p.group.visible = false; aside.push(p); }
    }
  };
  const putBack = () => { for (const p of aside) p.group.visible = true; aside = []; };
  const peep = () => { // it puts its eye to the glass
    big.eye = true; big.t = 0; big.secs = c.lensEye; big.snap = true;
    beast.show(big.at, w.copy(big.at).sub(big.dir), { glow: 0.5, now: true, clip: "idle" }); makeRoom(big.at, big.dir, 14); beast.look(cameraAt); const e = beast.eyes[0]; e.shut = 1; beast.root.updateMatrixWorld(true);
    frame({ height: 0, distance: 2.7, fov: 42, lift: -0.8, look: 1, at: e.eye.getWorldPosition(new THREE.Vector3()) }, true);
    eyepiece.eye(); audio.hit({ gain: 1.1, roar: 1 }); hud.bite(); shake = c.slamShake; darkFor = 0;
  };
  const watch = (dt, t, duck) => { // it only looks at you when you do not look at it
    if (scope?.look > 0 && (scope.look -= dt) <= 0 && !big) { shot.to = 0; shot.ease = 2.4; }
    if (!scope || !scope.p.group.visible) return;
    const dx = scope.at.x - duck.at.x, dz = scope.at.z - duck.at.z, far = Math.hypot(dx, dz) || 1, facing = (Math.sin(duck.heading) * dx + Math.cos(duck.heading) * dz) / far, bright = mode === "bright" && far < 15;
    scope.awake = bright ? 0 : Math.max(0, scope.awake - dt);
    scope.away = facing < -0.1 && far < 30 && !bright ? scope.away + dt : 0;
    const to = scope.awake > 0 ? 0 : scope.away > 1.2 ? 0.18 : 1; // 1 = shut
    if (to === 1 && scope.shut > 0.995 && scope.drawn) return;
    scope.shut = scope.pop ? 0.1 : damp(scope.shut, to, to < scope.shut ? 2.2 : bright ? 14 : 7, dt); scope.pop = false; scope.drawn = true;
    scope.body.look(dt, t, duck.at, { shut: scope.shut, glow: scope.awake > 0 ? 0.9 : 0.2, keen: scope.awake > 0 ? 1 : 0 });
    scope.body.lamp.color.setRGB(1, 0.62, 0.3).multiplyScalar(0.015 + (scope.awake > 0 ? 1.1 : 0) * (1 - scope.shut));
  };
  // The more you have found, the closer it stands and the longer it stays
  const closer = ([a, b]) => a + (b - a) * bold, longer = (secs) => secs * (1 + (c.bolder - 1) * bold);
  const names = Object.keys(KINDS), called = () => settings.name.trim().toLowerCase() || "little duck";

  /* ---------- Where the Hatchling can stand ---------- */
  const SCREEN = new THREE.Vector3(0, 7, -9), pool = new THREE.Vector3(...(level.spill ? [level.spill.pool[1][0], 0, level.spill.pool[1][1]] : [0, 0, 0]));
  const faceLamp = new THREE.Vector3(4.2, 5.5, 11); // your light, from the Hatchling's side
  let big = null; // the Hatchling scare that is going on
  const shot = { k: 0, height: 43, distance: 25, fov: 28, lift: 0, look: 0, at: null, to: 0, ease: 4 };
  const frame = (s, cut) => { Object.assign(shot, { at: null }, s, { cut: !!cut, to: 1, ease: s.slow ?? 5 }); if (cut) shot.k = 1; };
  const ahead = (x, off) => { const a = x.view + off; return v.set(-Math.sin(a), 0, -Math.cos(a)).clone(); }; // away from the camera
  const spot = (from, dir, far) => { const p = new THREE.Vector3().copy(from).addScaledVector(dir, far); p.y = Math.abs(p.x) > halfW - 3 || Math.abs(p.z) > halfD - 2.5 ? -3.5 : 0; return p; }; // past the edge it stands behind the desk
  const tall = world.props.filter((p) => (level.tall ?? ["monitor", "lamp", "plant"]).includes(p.kind)).map((p) => ({ p: p.group.position, half: level.wide?.[p.kind] ?? (p.kind === "monitor" ? 9 : 0) }));
  const stand = (x, far, wide) => { // straight ahead if there is room, or a little to the side
    for (let i = 0; i < 9; i++) {
      const p = spot(x.duck.pos, ahead(x, THREE.MathUtils.degToRad(wide * (i % 2 ? 1 : -1) * Math.ceil(i / 2) / 4)), far);
      if (tall.every((o) => Math.hypot(Math.max(0, Math.abs(p.x - o.p.x) - o.half), p.z - o.p.z) > 6.2)) return p;
    }
    return null;
  };
  const vanish = () => { // always in the blink of the light, except the watcher, whose own glow dies
    if (screen && screen.material.map !== picture) { screen.material.map = picture; screen.material.needsUpdate = true; }
    putBack(); eyepiece?.hide(); beast.hide(); beast.breathe(0); shot.to = 0; shot.ease = 2.4; big = null;
  };

  // A straight run across the screen, just inside the edge of the light.
  function path(x) {
    const a = x.view, off = clamp(x.reach * 0.4, 3.6, 8), way = Math.random() < 0.5 ? 1 : -1;
    for (const s of [1, -0.8]) { // above you on screen, or below
      w.set(x.duck.pos.x - Math.sin(a) * off * s, 0, x.duck.pos.z - Math.cos(a) * off * s);
      if (!onDesk(w, 2)) continue;
      bug.from.set(w.x - Math.cos(a) * 9 * way, 0, w.z + Math.sin(a) * 9 * way);
      bug.to.set(w.x + Math.cos(a) * 9 * way, 0, w.z - Math.sin(a) * 9 * way);
      return true;
    }
    return false;
  }

  const wait = () => { stage = "wait"; next = null; gap = between(c.gap) * (settings.fewerScares ? c.fewer : 1); };
  const clear = () => {
    if (big || beast.here) vanish();
    beast.breathe(0); shot.to = 0; heard = null;
    held = 0; if (scope) scope.look = 0;
    screenFor = phoneFor = darkFor = shake = rattling = 0; dip = 0; steps = [];
    bug.t = -1; bug.g.visible = false;
    if (note) note.m.visible = false;
    note = null;
    audio.unspeak();
    clutter.rattle(0);
  };
  const most = () => (settings.fewerScares ? c.fewerMost : c.bigMost);
  const choose = (x) => {
    const list0 = names.filter((n) => c.weights[n] > 0 && !KINDS[n].rare && !last.includes(n) && KINDS[n].can(x)), due = !bigs && age > c.bigBy, its = bigIn <= 0 && bigs < most() && close < 0.3 && (due || (tension >= c.bigFrom && Math.random() < c.bigChance));
    const could = its ? list0.filter((n) => KINDS[n].big) : [], fresh = could.filter((n) => n === "slam" || !log.some((l) => l[0] === n)), only = fresh.length ? fresh : could, list = only.length ? only : list0.filter((n) => !KINDS[n].big);
    let r = Math.random() * list.reduce((s, n) => s + c.weights[n], 0);
    return list.find((n) => (r -= c.weights[n]) < 0) ?? list[0];
  };
  const start = (name, x, secs = between(KINDS[name]?.jump ? c.ambush : KINDS[name]?.big ? c.bigBuild : c.build)) => {
    if (name !== "nothing" && KINDS[name].prepare?.(x) === false) return false;
    next = name; stage = KINDS[name]?.armed ? "armed" : "build"; left = buildFor = secs; armedFor = 0; offFor = x.mode === "off" ? dark : 0;
    if (KINDS[name]?.big && !KINDS[name].jump) heard = around(x.duck.pos, 12);
    return true;
  };

  const hit = (x) => {
    heard = null;
    if (next !== "nothing") {
      const k = KINDS[next];
      if (k.armed || k.can(x)) { k.go(x); if (k.jump) { audio.hit({ gain: k.jump, roar: 1, at: next === "monitor" ? SCREEN : null }); hud.bite(); } log.push([next, Math.round(age)]); if (k.big) { bigIn = between(c.bigGap); bigAge = 0; bigs++; } }
      else { beast.breathe(0); darkFor = 0; }
      since = 0;
    }
    last = [next, ...last].slice(0, c.noRepeat);
    stage = "hit";
    left = c.hold;
  };

  // One frame of a Hatchling scare
  const bigDraw = (dt, duck) => {
    if (beast.here) beast.breathe(["face", "swallow", "slam", "lens"].includes(big?.kind) ? 0 : 1);
    if (!big) return;
    big.t += dt;
    const { kind, t, secs } = big, at = beast.root.position;
    if (kind === "lens") {
      if (!big.eye) { shot.distance = 30 - 7 * clamp(t / secs, 0, 1); if (t > secs) peep(); } // turning the wheel until you are sharp
      else { shake = c.slamShake * 0.5 * (1 - clamp(t / secs, 0, 1)); if (t > secs) { darkFor = 0.4; held = c.slamRest; vanish(); shot.k = 0; } }
    } else if (kind === "slam") { // it keeps coming until the light dies
      const k = clamp(t / secs, 0, 1);
      shot.distance = big.from + 1.8 * Math.min(1, k * 1.6); // it lunges as fast as the camera backs away, so you never go through the teeth
      if (beast.gaze) shot.at.copy(beast.gaze); shake = c.slamShake * (1 - 0.6 * k);
      if (t > secs) { darkFor = 0.35; held = c.slamRest; vanish(); shot.k = 0; }
    } else if (kind === "swallow") { // the camera goes in
      const k = clamp(t / secs, 0, 1);
      shot.distance = 11.5 - (spots ? 7.4 : 5.2) * k * k; shot.height = 2 - 3 * k; shot.at.y += dt * 0.7;
      shake = c.swallowShake * (1 - 0.5 * k);
      if (t > secs) { darkFor = 0.45; held = c.swallowRest; vanish(); shot.k = 0; }
    } else if (kind === "face" && t > secs) { // a moment of it, then black, then it walks away
      const from = at.clone().setY(0);
      darkFor = c.blackout; vanish(); shot.k = 0;
      steps = [[0.9, 0.55], [2.1, 0.4], [3.5, 0.25]].map(([d, k], i) => ({ in: d, k, at: from.clone().addScaledVector(v.copy(from).sub(duck.at).setY(0).normalize(), 4 + i * 6), far: true }));
    } else if (kind === "looming" && t > secs) { darkFor = 0.22; vanish(); shot.k = 0; }
    else if (kind === "behind") {
      const turned = Math.abs(Math.atan2(Math.sin(duck.heading - big.turn), Math.cos(duck.heading - big.turn))) > 0.6, moved = Math.hypot(duck.at.x - big.from.x, duck.at.z - big.from.z) > 2;
      if (t < 1.4) { big.turn = duck.heading; big.from.copy(duck.at); } // give the camera time to show it
      else if (turned || moved || t > secs) { darkFor = 0.2; vanish(); }
    } else if (kind === "monitor" && t > secs) { darkFor = 0.15; vanish(); shot.k = 0; }
    else if (kind === "reflection") {
      if (!big.out && (t > secs || Math.hypot(duck.at.x - pool.x, duck.at.z - pool.z) > 7.5)) { big.out = t; beast.dim(0, 7); shot.to = 0; }
      if (big.out && t - big.out > 0.8) vanish();
    } else if (kind === "watcher") {
      if (!big.walked && t > secs * 0.55 && !big.out) { big.walked = true; beast.play("step", { once: true }); beast.step(2.4, 0.95); steps.push({ in: 0.9, k: 0.85, at: at.clone() }); }
      if (!big.out && (t > secs || big.far - Math.hypot(at.x - duck.at.x, at.z - duck.at.z) > (big.walked ? 5 : 2.6))) { big.out = t; beast.dim(0, 6); }
      if (big.out && t - big.out > 1) vanish();
    }
  };

  const api = {
    names, log, glare, // glare: the one spare light, also used by the boss
    get tension() { return tension; },
    get stage() { return stage; },
    get ambush() { return (stage === "build" || stage === "armed") && !!KINDS[next]?.jump; }, // something is about to scream, and nothing may give it away
    get silent() { return stage !== "wait" && !api.ambush; }, // the music waits for this
    shot, faceLamp,
    get big() { return big?.kind; },
    get spared() { return held > 0 || big?.kind === "swallow" || big?.kind === "slam" || big?.kind === "lens"; }, // a full-screen scare never costs you battery
    get holding() { return held > 0 || scope?.look > 0 || (!!big && big.kind !== "reflection"); }, // the monsters wait while the camera is not yours
    get near() { return beast.here ? 1 : heard ? 0.5 : 0; }, // for the music
    get red() { return big?.kind === "looming" ? beast.ember : 0; }, // how much its glow drowns yours
    get snap() { return !!big?.snap; },
    get focus() { return big?.kind === "face" ? beast.head : big?.kind === "monitor" ? SCREEN : big?.kind === "swallow" || big?.kind === "slam" || big?.eye ? (big.kind === "slam" && beast.gaze) || shot.at : null; },
    get light() { return dip; }, // how much light a scare takes away, 0 to 1
    takeShake() { const s = shake; shake = 0; return s; },
    reset() { clear(); wait(); gap += c.first; bold = tension = since = dark = age = 0; bigIn = between(c.bigFirst); bigs = hides = 0; rolled = false; bigAge = 99; last = []; log.length = 0; whisperIn = 14; creakIn = 8; },
    force(name, x) { if (stage !== "wait") { clear(); wait(); } return (KINDS[name].armed || KINDS[name].can(x)) && start(name, x); }, // for tests
    // F9: the next scare in the list, right now
    test(x) {
      if (stage !== "wait") { clear(); wait(); }
      for (let i = 0; i < names.length; i++) {
        const n = names[forced++ % names.length];
        const k = KINDS[n];
        if (k.armed && beast.ready) { start(n, x, 0.1); return `${n}: turn your light off, wait, turn it on`; }
        if (k.can(x) && start(n, x, c.testBuild)) return n;
      }
      return null;
    },
    step(dt, x, { found = 0, danger, charge, low, awake, finale, chased }) {
      bold = found; mode = x.mode;
      age += dt;
      since += dt;
      bigAge += dt;
      held = Math.max(0, held - dt);
      dark = x.mode === "off" ? dark + dt : Math.max(0, dark - dt * 3);
      if (x.mode === "off" && !wasOff) hides++;
      wasOff = x.mode === "off";
      bigIn -= dt * (1 + (c.oftener - 1) * bold) / (settings.fewerScares ? c.fewer : 1);
      close = danger;
      const t = c.tension, feel = danger * t.monster + (low ? t.battery : 0) + Math.min(1, since / t.calmFor) * t.calm + Math.min(1, dark / t.darkFor) * t.dark;
      tension = damp(tension, Math.min(1, finale ? 1 : feel), feel > tension ? 1.2 : 0.4, dt);

      // Never pile a scare on top of a chase: that would only be unfair.
      const busy = !awake || finale || chased || danger > c.holdAt;
      if (stage === "wait") {
        if (awake && !finale) gap -= dt * (c.pace[0] + (c.pace[1] - c.pace[0]) * tension) * (busy ? 0.5 : 1);
        if (!rolled && awake && !busy && close < 0.35 && charge >= c.swallowAt[0] && charge <= c.swallowAt[1] && bigAge > c.bigGap[0] && bigs < most() && KINDS.swallow.can(x)) {
          rolled = true; // one roll of the dice per run
          if (Math.random() < c.swallowChance * (settings.fewerScares ? c.fewerFull : 1)) start("swallow", x);
        }
        if (stage === "wait" && gap <= 0 && !busy) {
          const n = Math.random() < c.falseAlarm && last.length && last[0] !== "nothing" ? "nothing" : choose(x);
          if (!n || !start(n, x)) gap = 1.5;
        }
      } else if (chased || finale) {
        if (stage === "build" || stage === "armed") { clear(); wait(); gap = Math.max(gap * 0.5, 8); }
        else if (!big) wait();
      } else if (stage === "build") {
        left -= dt;
        if (heard) beast.breathe(Math.min(1, (buildFor - left) / 1.5) * (1 + 0.5 * bold), heard);
        if (left <= 0) hit(x);
      } else if (stage === "armed") { // it waits in the dark until you turn your light back on
        armedFor += dt;
        if (heard) beast.breathe(Math.min(1, armedFor / 3), heard);
        if (x.mode === "off") offFor += dt;
        else if (offFor > 2.4) hit(x); // the same moment the light comes on
        else offFor = 0;
        if (armedFor > c.faceWait) { last = [next, ...last].slice(0, c.noRepeat); clear(); wait(); gap *= 0.3; }
      } else if ((left -= dt) <= 0 && !big) { // over. Or is it
        const quiet = !KINDS[next]?.big && next !== "nothing", more = quiet && !busy && !settings.fewerScares && bigs < most() && bigAge > c.bigGap[0] && age > c.bigFirst[0] && Math.random() < c.oneTwo && KINDS.slam.can(x);
        wait();
        if (more) start("slam", x, 0.1);
      }
      if (big && !["swallow", "lens"].includes(big.kind) && (chased || finale || danger > 0.75)) { darkFor = 0.12; vanish(); } // the full-screen ones freeze the monsters, so it may finish

      steps = steps.filter((s) => {
        if ((s.in -= dt) > 0) return true;
        audio.play("stomp", { at: s.at, gain: 6 * s.k, echo: 0.35 });
        if (!s.far) audio.play("rattle", { at: x.duck.pos, gain: 0.8 * s.k, delay: 0.08 });
        rattling = shake = s.k;
        if (s.k > 0.5) for (const p of loose) if (p !== mug && p.kind !== "mouse" && p.body.isEnabled()) p.body.applyImpulse({ x: 0, y: 1.6 * s.k * p.body.mass(), z: 0 }, true);
        shake *= c.stepShake;
        return false;
      });

      // Small sounds from the dark, all the time. Not while it is meant to be silent.
      if (!api.silent) {
        if ((whisperIn -= dt) < 0) { audio.play("whisper-far", { at: around(x.duck.pos, 9), gain: 0.35, rate: 0.75, reverse: Math.random() < 0.6, echo: 1, bus: "ambience" }); whisperIn = 24 + Math.random() * 22; }
        if ((creakIn -= dt * (0.5 + tension)) < 0) { audio.play("creak", { at: around(x.duck.pos, 16), gain: 0.3 + tension * 0.3, rate: 0.5 + Math.random() * 0.4, echo: 1.4, bus: "ambience" }); creakIn = 9 + Math.random() * 14; }
      }
    },
    draw(dt, t, calm, live, me) {
      const duck = me.at;
      if (!live && !api.lent) { if (big || beast.here || bug.t >= 0 || note || darkFor || rattling || steps.length || stage !== "wait") { clear(); wait(); } }
      screenFor = Math.max(0, screenFor - dt);
      phoneFor = Math.max(0, phoneFor - dt);
      darkFor = Math.max(0, darkFor - dt);
      const on = screenFor > 0 && (calm || Math.sin(t * 53) + Math.sin(t * 31) > -0.7), ring = phoneFor > 0;
      if (screen) screen.visible = on;
      if (notice) notice.visible = ring;
      bigDraw(dt, me); if (live) watch(dt, t, me);
      beast.update(dt * (api.lent?.pace ?? 1), t);
      shot.k = damp(shot.k, shot.to, shot.ease, dt);
      glare.distance = 26;
      glare.color.set(big ? "#ff5a30" : "#a9c8ff");
      if (big?.kind === "swallow") beast.lit(glare, v.copy(cameraAt).add(w.set(0, -1.6, 0)), 1.5 * (1 - 0.96 * THREE.MathUtils.smoothstep(big.t / big.secs, 0.6, 1)), 16, "#ff6a48"); // your own light, going out as it closes around you
      else if (big?.kind === "slam") beast.lit(glare, v.copy(cameraAt).add(w.set(0, 1.2, 0)), 1.7, 18, "#ffb489"); // hard and bright from the first frame
      else if (big?.eye) beast.lit(glare, v.copy(cameraAt).add(w.set(0.5, 0.9, 0)), 0.42, 14, "#ffd8a8");
      else if (big?.kind === "face") beast.lit(glare, v.copy(faceLamp).applyMatrix4(beast.root.matrixWorld), 1, 11);
      else if (big?.kind === "reflection") beast.lit(glare, v.set(0, 8, 11).applyMatrix4(beast.root.matrixWorld), 0.9 * beast.ember, 7, "#ff7a3c"); // close to its face, so none of it lands on the desk
      else if (beast.here) beast.lamp(glare);
      else if (on) { glare.position.set(0, 7, -7); glare.intensity = 40; }
      else if (ring) { glare.position.copy(phone.body.translation()); glare.position.y += 1.6; glare.intensity = 5; }
      else glare.intensity = 0;

      // The light: nervous while something is coming, gone in a blackout.
      const nervous = (stage === "build" && !api.ambush) || (big && !["watcher", "face", "swallow", "slam", "lens"].includes(big.kind)) ? (calm ? 0.25 : Math.sin(t * 23) + Math.sin(t * 9.1) + Math.sin(t * 5.3) > 1.1 ? c.flicker : 0.12) : 0;
      const want = darkFor > 0 ? 1 : nervous;
      dip = calm || !live ? damp(dip, live ? want : 0, 6, dt) : want;

      if (bug.t >= 0) {
        bug.t += dt;
        const k = bug.t / c.scuttleTime, g = bug.g, side = Math.sin(bug.t * 9) * 0.35;
        g.position.lerpVectors(bug.from, bug.to, k);
        const dx = bug.to.x - bug.from.x, dz = bug.to.z - bug.from.z, len = Math.hypot(dx, dz);
        g.position.x += (dz / len) * side; g.position.z -= (dx / len) * side;
        const floor = nav.heightAt(g.position.x, g.position.z);
        g.userData.y = bug.t === dt ? floor : damp(g.userData.y ?? floor, floor, 18, dt);
        g.position.y = g.userData.y;
        g.rotation.y = Math.atan2(dx, dz) + Math.cos(bug.t * 9) * 0.2;
        g.visible = k < 1 && onDesk(g.position, 0.6);
        for (const l of bug.legs) { const s = Math.sin(bug.t * 46 + l.userData.beat); l.rotation.set(0, l.userData.rest + s * 0.34, Math.max(0, Math.cos(bug.t * 46 + l.userData.beat)) * 0.22, "YXZ"); }
        bug.sound?.set(2.6, 1, g.position);
        if (k >= 1) { bug.t = -1; g.visible = false; }
      }
      if (note) {
        const m = note.m, far = Math.hypot(duck.x - m.position.x, duck.z - m.position.z);
        if (note.t >= 0) {
          note.t += dt;
          const to = Math.atan2(duck.x - m.position.x, duck.z - m.position.z), k = clamp(note.t / 0.9, 0, 1), jerk = (Math.floor(k * 4) + THREE.MathUtils.smoothstep((k * 4) % 1, 0.55, 1)) / 4; // turns in little clicks
          const d = to - note.from;
          m.rotation.y = note.from + Math.atan2(Math.sin(d), Math.cos(d)) * (k >= 1 ? 1 : jerk);
          m.rotation.z = k >= 1 ? Math.sin(t * 31) * 0.012 : 0;
          m.material.emissiveIntensity = k >= 1 ? 0.16 : 0;
        }
        if (note.t > c.stareTime - 0.14 || far < 2.2) dip = calm ? dip : 1; // gone in the blink of the light
        if (note.t > c.stareTime || far < 1.8) { m.visible = false; note = null; }
      }
      rattling *= Math.exp(-3.2 * dt);
      if (rattling > 0.01) clutter.rattle(calm ? rattling * 0.5 : rattling, t); else if (rattling) { rattling = 0; clutter.rattle(0); }
    },
  };
  return api;
}
