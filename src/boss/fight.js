import * as THREE from "three";
import { RAPIER, GROUP } from "../core/physics.js";
import { createMarks } from "./marks.js";
import { createSparks } from "./sparks.js";
import { createTraps } from "./traps.js";
import { createArena } from "./arena.js";
import { createHazards } from "./fire.js";

// The boss fight. This file knows nothing about any one boss: it runs phases, health, attacks, stuns, traps and checkpoints.
// A boss is one file (see hatchling.js) plus its numbers in config.bosses. It gives:
//   name, make(fight, kit) -> actor { top(vector): the top of its head, show(), hide(), step(dt), draw(dt, t), stun(), hurt(k), down() }
//   attacks: { name: { start, tell, strike, land } }, each gets (fight, a, k, dt). k runs from 0 to 1. a is a notebook for that one attack
//   phases: [{ name?, enter?, canStun?, canHurt? }], in the same order as the phases in the config
//   scenes: { intro, change, outro }: { secs, retry?, silent?(t), start?, step?(fight, t), end? }. retry = seen it in this fight? Then only the last so many seconds play.
//     Seen on an earlier visit? Then it plays in full and can be skipped, so end() must always leave everything as it should be
//   rewards: names of what you win, see core/rewards.js
const UP = new THREE.Vector3(0, 1, 0), clamp = THREE.MathUtils.clamp;
const between = ([a, b]) => a + Math.random() * (b - a), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createFight(boss, c, place, kit) {
  const { scene, physics, audio, me, hud, sense, walker } = kit;
  const marks = createMarks(16), sparks = createSparks(1400), arena = createArena(place, kit), v = new THREE.Vector3();
  const root = new THREE.Group().add(arena.root, marks.root, sparks.mesh), fire = createHazards(c.hazards, { ...kit, marks, sparks, knock: arena.knock, seeker: boss.seeker });
  root.add(fire.root);
  root.visible = false;
  scene.add(root);
  const body = physics.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -60, 0));
  physics.createCollider(RAPIER.ColliderDesc.cylinder(6, c.girth).setTranslation(0, 6, 0).setFriction(0).setCollisionGroups(GROUP.prop), body);
  body.setEnabled(false);

  let left = 0, attack = null, a = null, last = [], wait = 0, sceneNow = null, after = null, dazzle = 0, rest = 0, slowFor = 0, told = {}, seen = new Set(), cues = new Set(), canSkip = false, shake = 0, stunFor = 1, shining = false;
  const f = {
    on: false, state: "off", phase: 0, checkpoint: 0, health: 1, pos: new THREE.Vector3(), heading: 0, turn: 0, assist: false,
    tempo: 1, leftovers: null, // how fast time runs (slow motion), and what is left of it afterwards
    dark: 0, held: false, shot: { k: 0, to: 0, ease: 3, height: 12, distance: 30, fov: 36, lift: 0.5, look: 1, at: null }, // for cutscenes: how dark your light is, whether you may walk, the camera
    row: 0, // deaths in a row
    stats: { total: 0, time: 0, deaths: 0, assisted: false, stuns: 0, hits: 0, struck: 0, batteries: 0 },
    c, marks, sparks, arena, fire, audio, hud, me, kit,
    get full() { return c.phases[f.phase].health; },
    get now() { return c.phases[f.phase]; },
    get rules() { return boss.phases[f.phase]; },
    get eyes() { return { ...c.stun, ...f.now.stun }; }, // how blinding works in this phase
    get drain() { return c.drain * (1 + (c.hazards.smoke.drain - 1) * fire.choke); }, // smoke eats your light
    get stunned() { return f.state === "stunned"; },
    get stunLeft() { return f.stunned ? left / f.eyes.secs : 0; },
    // Can you blind it now? For the signs on the screen. state = open, far, burning (you are doing it), blind, shut, waste (you shine at shut eyes), smoke or hurt. k = how full its bar is, secs = time left
    get gaze() {
      const s = f.eyes;
      if (f.stunned) return { state: "blind", k: clamp(left / stunFor, 0, 1), secs: left / f.pace };
      if (f.state === "hurt") return { state: "hurt", k: 0, secs: 0 };
      if (rest > 0) return { state: shining ? "waste" : "shut", k: 1 - rest / s.rest, secs: rest };
      if (fire.covers(f.pos)) return { state: "smoke", k: 0, secs: 0 };
      return dazzle > 0 && shining ? { state: "burning", k: clamp(dazzle, 0, 1), secs: 0 } : { state: f.far < s.reach ? "open" : "far", k: 1, secs: 0 };
    },
    get shut() { return rest > 0; }, // its eyes are still closed from the last time
    get attack() { return attack; },
    get attackK() { return a?.k ?? 0; },
    get live() { return !["off", "scene", "down", "won"].includes(f.state); },
    get silent() { return f.state === "down" || !!sceneNow?.silent?.(sceneNow.t); },
    get canSkip() { return !!sceneNow && canSkip && left > 0.2; },
    get noHop() { return !!a?.noHop && f.live; },
    get slow() { return slowFor > 0; },
    get pace() { return (slowFor > 0 ? c.slowTo : 1) * (f.assist ? c.assist.pace : 1); },
    get far() { return Math.hypot(me.pos.x - f.pos.x, me.pos.z - f.pos.z); },
    get hint() { return f.live ? traps.hint(f) : null; },
    moves: boss.moves, // short warnings for the sign over its head
    get name() { return f.rules.name ?? boss.name; },
    pickups: null,

    /* ---------- For the boss files ---------- */
    turnTo(p, most) { const d = wrap(Math.atan2(p.x - f.pos.x, p.z - f.pos.z) - f.heading); f.heading = wrap(f.heading + clamp(d, -most, most)); return Math.abs(d); },
    move(dx, dz) { f.pos.x += dx; f.pos.z += dz; arena.keepIn(f.pos); },
    ahead: (dist, to = new THREE.Vector3()) => to.set(f.pos.x + Math.sin(f.heading) * dist, 0, f.pos.z + Math.cos(f.heading) * dist),
    refill: () => kit.power.refill(),
    throwBack(v) { const dx = me.pos.x - f.pos.x, dz = me.pos.z - f.pos.z, l = Math.hypot(dx, dz) || 1, k = v * Math.max(0, 1 - l / 26); if (k) walker.body.setLinvel({ x: (dx / l) * k, y: k * 0.6, z: (dz / l) * k }, true); },
    slowDown(secs) { slowFor = secs; },
    shake(k) { shake = Math.max(shake, k); },
    takeShake() { const s = shake; shake = 0; return s; },
    bite(from = f.pos) { // one attack can only hit you once
      if (!a || a.done) return;
      a.done = true;
      if (sense.hurt(boss.id, c.attacks[attack].damage * (f.assist ? c.assist.damage : 1) * (f.now.hurts ?? 1), from)) f.stats.struck++;
    },
    harm(amount, from) { const ok = f.live && sense.hurt(boss.id, amount * (f.assist ? c.assist.damage : 1) * (f.now.hurts ?? 1), from); if (ok) f.stats.struck++; return ok; }, // hurt by something that is not its attack
    say(key, words, secs = 3) { if (!told[key]) { told[key] = 1; hud.say(words, secs); } }, // each tip only once
    // Something in a cutscene that happens once, at that second. 1 = now, -1 = that moment was skipped, 0 = not yet, or done
    cue(at) { if (!sceneNow || sceneNow.t < at || cues.has(at)) return 0; cues.add(at); return sceneNow.t - at < 0.25 ? 1 : -1; },
    // Plays a cutscene, then goes on
    play(name, next) {
      const s = boss.scenes?.[name];
      stopAttack();
      if (!s) return next?.();
      sceneNow = s; after = next; f.state = "scene";
      left = seen.has(name) && s.retry ? s.retry : s.secs; s.t = s.secs - left;
      canSkip = kit.scenes.has(boss.id + name); kit.scenes.add(boss.id + name); cues.clear();
      seen.add(name);
      s.start?.(f);
    },
    skip() { if (f.canSkip) left = 0; },

    /* ---------- Traps call these ---------- */
    // Something on the desk got it. Only hurts while it can't see.
    trapped(trap) {
      if (!f.live) return false;
      const k = trap.c, ok = f.stunned && (f.rules.canHurt?.(f, trap) ?? true);
      if (k.slow) f.slowDown(k.slow);
      if (k.trips && !f.stunned && !f.shut) { stun(k.trips); return true; }
      if (!ok && k.slow) return false; // it only slows down
      if (!ok) { actor.flinch?.(); f.say("blind", "it shrugged it off. blind it first, with your bright light.", 4); return false; }
      f.stats.hits++;
      f.health = Math.max(0, f.health - k.damage);
      actor.hurt(k.damage, trap);
      hud.boss.hit();
      f.shake(0.5);
      if (f.health > 0.01) { f.state = "hurt"; left = c.hurtFor; return true; }
      f.health = 0;
      body.setEnabled(false); fire.clear();
      if (f.phase + 1 >= c.phases.length && boss.scenes?.outro) { beaten(); return true; } // the very last hit: straight into its end
      f.state = "down"; left = c.downFor;
      actor.down();
      return true;
    },

    /* ---------- The game calls these ---------- */
    start(from = f.checkpoint) {
      f.stop(true);
      f.on = root.visible = true;
      f.phase = Math.min(from, c.phases.length - 1);
      f.health = f.full;
      f.stats.time = f.stats.stuns = f.stats.hits = f.stats.struck = f.stats.batteries = 0;
      f.pos.set(place.boss[0], 0, place.boss[1]);
      f.heading = Math.atan2(place.duck[0] - f.pos.x, place.duck[1] - f.pos.z);
      f.turn = Math.atan2(place.duck[0] - f.pos.x, place.duck[1] - f.pos.z);
      last = []; dazzle = rest = slowFor = shake = 0;
      arena.on(true); traps.reset(); sparks.clear(); fire.clear(); marks.clear(); fresh();
      f.stats.assisted ||= f.assist;
      walker.place(place.duck[0], place.duck[1], f.heading + Math.PI);
      body.setEnabled(true); body.setTranslation(f.pos, true);
      actor.show();
      hud.boss.show(f.name); f.shot.k = 0;
      f.rules.enter?.(f);
      f.play(f.phase ? "change" : "intro", roam);
    },
    stop(again) {
      f.on = root.visible = false;
      f.state = "off"; sceneNow = after = null; stopAttack();
      if (!again) { f.checkpoint = 0; f.stats.total = f.stats.deaths = f.row = 0; f.assist = f.stats.assisted = false; told = {}; seen.clear(); }
      if (f.leftovers) f.leftovers.root.visible = false;
      fire.clear(); fresh();
      body.setEnabled(false); body.setTranslation({ x: 0, y: -60, z: 0 }, true);
      arena.on(false);
      actor.hide();
      hud.boss.hide();
    },
    died() { f.stats.deaths++; f.row++; stopAttack(); fire.clear(); marks.clear(); fresh(); actor.leave(); hud.boss.hide(); },
    quack() { if (f.on && f.live) traps.quack(f); },
    use() { if (f.live) traps.use(f); },
    // Fixed steps, like the rest of the game
    step(dt, mode) {
      if (f.state === "scene") {
        sceneNow.t += dt; left -= dt;
        sceneNow.step?.(f, sceneNow.t, dt);
        if (left <= 0) { const s = sceneNow, go = after; sceneNow = after = null; s.end?.(f); fresh(); go?.(); }
      } else if (f.state === "down") {
        if ((left -= dt) <= 0) beaten();
      } else if (f.live) {
        f.stats.time += dt; f.stats.total += dt;
        slowFor = Math.max(0, slowFor - dt);
        light(dt, mode);
        fire.step(dt * (f.assist ? c.assist.pace : 1), mode, f.harm);
        fight(dt * f.pace);
      }
      actor.step(dt);
      traps.step(dt, f);
      body.setNextKinematicTranslation(f.pos);
      // The camera stays behind you and looks at the boss
      const want = Math.atan2(me.pos.x - f.pos.x, me.pos.z - f.pos.z), d = wrap(want - f.turn), most = c.camera.turnSpeed * dt * Math.min(1, f.far / 7);
      if (Math.abs(d) > c.camera.loose || f.state !== "roam") f.turn = wrap(f.turn + clamp(d * c.camera.ease * dt, -most, most));
    },
    draw(dt, t, camera) {
      marks.draw(dt, t); sparks.draw(dt * f.pace); fire.draw(dt, t); traps.draw(dt, t, f);
      arena.draw(dt, camera.position, me.at, f.pos);
      actor.draw(dt, t);
      f.shot.k = THREE.MathUtils.damp(f.shot.k, f.shot.to, f.shot.ease, dt);
      actor.top(v).project(camera); { const head = { x: v.x * 0.5 + 0.5, y: 0.5 - v.y * 0.5 }; v.copy(me.pos).project(camera); head.duck = { x: v.x * 0.5 + 0.5, y: 0.5 - v.y * 0.5 }; hud.boss.draw(dt, t, f, head); }
    },
  };
  const traps = createTraps(place.traps, c.traps, { ...kit, marks, sparks, root: arena.root, blocks: arena.blocks, solid: arena.solid, fades: arena.fades });
  f.traps = traps;
  const actor = f.actor = boss.make(f, kit);

  const fresh = () => { f.tempo = 1; f.dark = 0; f.held = false; f.shot.to = 0; hud.card(null); };
  const roam = () => { f.state = "roam"; wait = between(f.now.rest); };
  const stopAttack = () => { a?.mark?.off(); a = null; attack = null; };

  // Bright light in its face for a moment blinds it. While its eyes are shut it does nothing, and they stay shut as long as you keep shining.
  function light(dt, mode) {
    const s = f.eyes; shining = mode === "bright" && f.far < s.reach;
    if (!shining) { rest = Math.max(0, rest - dt); dazzle = Math.max(0, dazzle - dt * 2); return; }
    if (f.stunned || f.state === "hurt") return;
    if (rest > 0) { f.say("shut", "its eyes are still recovering. save your light.", 2.6); return; }
    if (f.state === "strike" || !(f.rules.canStun?.(f) ?? true)) return;
    if ((dazzle += dt / s.takes) >= 1) stun(s.secs);
  }
  function stun(secs) {
    stopAttack();
    f.state = "stunned"; left = stunFor = secs; dazzle = 0; rest = f.eyes.rest;
    f.stats.stuns++;
    actor.stun();
    f.say("stun", "it can't see! hurt it with something on the desk", 3.2);
  }
  function choose() {
    const d = f.far, all = Object.keys(f.now.attacks), fits = all.filter((n) => d >= c.attacks[n].from[0] && d <= c.attacks[n].from[1] && (boss.attacks[n].can?.(f) ?? true) && !(last[0] === n && last[1] === n));
    let r = Math.random() * fits.reduce((s, n) => s + f.now.attacks[n], 0);
    return fits.find((n) => (r -= f.now.attacks[n]) < 0);
  }
  function fight(dt) {
    left -= dt;
    if (f.state === "roam") {
      const off = f.turnTo(me.pos, c.turnSpeed * dt), d = f.far, walk = d > c.near && off < 1 ? c.speed * (f.now.speed ?? 1) : 0;
      f.walking = walk > 0;
      if (walk) f.move(Math.sin(f.heading) * walk * dt, Math.cos(f.heading) * walk * dt);
      if ((wait -= dt) > 0 || off > 0.5) return;
      const n = choose();
      if (!n) return;
      attack = n; last = [n, ...last].slice(0, 2);
      a = { k: 0, c: c.attacks[n] };
      f.walking = false;
      f.state = "tell"; left = a.long = a.c.tell / (f.now.tempo ?? 1);
      boss.attacks[n].start(f, a);
    } else if (f.state === "tell") {
      a.k = clamp(1 - left / a.long, 0, 1);
      boss.attacks[attack].tell?.(f, a, a.k, dt);
      if (left <= 0) { f.state = "strike"; left = a.long = a.c.strike; a.k = 0; boss.attacks[attack].go?.(f, a); }
    } else if (f.state === "strike") {
      a.k = clamp(1 - left / a.long, 0, 1);
      boss.attacks[attack].strike?.(f, a, a.k, dt);
      if (left <= 0) { boss.attacks[attack].land?.(f, a); a.mark?.off(); f.state = "recover"; left = a.long = a.c.recover; a.k = 0; }
    } else if (f.state === "recover") {
      a.k = clamp(1 - left / a.long, 0, 1);
      if (a.noHop && a.k > 0.4) a.noHop = false;
      if (left <= 0) { stopAttack(); roam(); }
    } else if (left <= 0) roam(); // stunned, hurt
  }
  function beaten() {
    if (f.phase + 1 < c.phases.length) {
      f.checkpoint = ++f.phase; f.row = 0;
      f.health = f.full;
      body.setEnabled(true);
      f.rules.enter?.(f);
      f.play("change", roam);
    } else f.play("outro", () => { f.state = "won"; f.checkpoint = 0; kit.won(f, boss.rewards ?? []); });
  }
  return f;
}
