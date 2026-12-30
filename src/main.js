import * as THREE from "three";
import { config } from "./config.js";
import { axis, onPress, sprinting } from "./core/input.js";
import { createPhysics, STEP } from "./core/physics.js";
import { createDuck } from "./duck/duck.js";
import { createController } from "./duck/controller.js";
import { createBattery } from "./game/battery.js";
import { createPickups } from "./world/pickups.js";
import { createHud } from "./ui/hud.js";
import { buildLevel } from "./world/level.js";
import { createClutter } from "./world/clutter.js";
import { createSpill } from "./world/spill.js";
import { createStains } from "./world/stains.js";
import { createItems } from "./world/items.js";
import { createDust } from "./world/dust.js";
import { drawNote, polaroid } from "./world/art.js";
import { BOOKS } from "./world/covers.js";
import { createRun } from "./game/run.js";
import { image, loadModels } from "./core/slots.js";
import "@fontsource/reenie-beanie/400.css";
import { createWarmUp } from "./render/warm.js";
import { createPost } from "./render/post.js";
import { createGrade } from "./render/grade.js";
import { createLightmap } from "./render/lightmap.js";
import { loadAir, loadRoom } from "./render/surface.js";
import { loadSkins, loadDesk } from "./render/skins.js";
import { quality } from "./render/quality.js";
import { createAudio } from "./core/audio.js";
import { settings, onChange, choose } from "./core/settings.js";
import { api } from "./core/api.js";
import { rewards, seenScenes, levelReward, owned, perks } from "./core/rewards.js";
import { createPrize } from "./game/prize.js";
import { createTriumph } from "./game/triumph.js";
import { createRescue } from "./game/rescue.js";
import { createTale } from "./game/tale.js";
import { createFieldbook } from "./world/fieldbook.js";
import { skull } from "./boss/remains.js";
import { createMenus } from "./ui/menus.js";
import { createCaptions } from "./ui/captions.js";
import { createNav } from "./monsters/nav.js";
import { createStapler } from "./monsters/stapler.js";
import { createCrawler } from "./monsters/crawler.js";
import { createPostits } from "./monsters/postits.js";
import { faceMaps } from "./monsters/models.js";
import { createDirector } from "./game/director.js";
import { createHatchling } from "./monsters/hatchling.js";
import { createExaminer } from "./monsters/examiner.js";
import { createScares } from "./game/scares.js";
import { createMusic } from "./core/music.js";
import { createDeath } from "./game/death.js";
import { RAPIER } from "./core/physics.js";
import { createFight } from "./boss/fight.js";
import hatchlingBoss from "./boss/hatchling.js";
import examinerBoss from "./boss/examiner.js";
import { createGloves } from "./monsters/gloves.js";
import { createLeech } from "./monsters/leech.js";
import { listen } from "./monsters/voices.js";
import { createGloveHand } from "./monsters/glove-hand.js";
import { createAcidJug } from "./monsters/acid-jug.js";
import { createStitchedFrog } from "./monsters/stitched-frog.js";
import { createBlood } from "./monsters/rig.js";
import { createLiveWire } from "./monsters/live-wire.js";
import { createMagnet } from "./monsters/magnet.js";
import { createTin } from "./monsters/tin.js";
import { createPixelEyes } from "./monsters/pixel-eyes.js";
import { createGreybox } from "./world/greybox.js";
import { createHazards } from "./world/hazards.js";
import { createFlame } from "./world/flame.js";
import { createGrowth } from "./world/growth.js";
import { createBenchLife } from "./world/bench-life.js";
import { createPuddles } from "./world/puddles.js";
import { loadBench, createGloss } from "./world/bench.js";
import { levels, current } from "./levels/index.js";

if (import.meta.env.DEV && location.search.includes("measure")) await import("./measure.dev.js"); // counts picture memory

const level = current();

const { camera: cam, duck: feel, glow, look, room, battery, pickup, finale, death } = config;
let calm = settings.lessFlash;
const { degToRad, damp } = THREE.MathUtils;

const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector("#game"), antialias: false, powerPreference: "high-performance" });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap; // the soft edges come from render/surface.js

const scene = new THREE.Scene();
scene.background = new THREE.Color("#000");
const camera = new THREE.PerspectiveCamera(cam.fov, 1, 1, level.far ?? 120);
const post = createPost(renderer, scene, camera, look, await createGrade(config.grade), config);

const labArt = async (names = []) => Object.fromEntries((await Promise.all(names.map(async (n) => [n, await image(`lab/${n}`)]))).filter(([, i]) => i)); // pictures for this level: public/textures/lab/<name>
const [physics, notePaper, photo, mugPhoto, faceArt, covers, art] = await Promise.all([
  createPhysics(config.world.gravity), image("note"), image("polaroid"), image("mug"),
  Promise.all(Array.from({ length: 8 }, (_, i) => image(`faces/face-0${i + 1}`))),
  Promise.all(Object.keys(BOOKS).map(async (id) => [id, { yours: await image(`books/${id}`), full: await image(`books/${id}-full`) }])), labArt(level.art), loadModels(level.parts),
  document.fonts.load('40px "Reenie Beanie"'), document.fonts.load('700 40px "Geist Mono"'),
]);

// One sticky note, shown both on screen and on the desk.
const noteCanvas = Object.assign(document.createElement("canvas"), { width: 1024, height: 1024 });
const noteMap = new THREE.CanvasTexture(noteCanvas);
noteMap.colorSpace = THREE.SRGBColorSpace;
noteMap.anisotropy = 8;
const run = createRun();
const paintNote = () => { drawNote(noteCanvas.getContext("2d"), 1024, run.list, run.found, notePaper); noteMap.needsUpdate = true; };

const extras = { noteMap, photo: polaroid(photo), mugPhoto, covers: Object.fromEntries(covers), art };
const skinsReady = loadSkins(renderer, level.number === 3).catch((e) => console.warn("Some textures did not load", e)); // the desk works without them, just plainer
const world = buildLevel(level, physics, extras);
const moonlight = level.light === false ? { load: async () => {}, tune() {} } : await createLightmap(world, room), [setAir] = await Promise.all([loadAir(moonlight.ambient), loadRoom(renderer, scene).catch(() => {})]);
const duck = createDuck();
const walker = createController(physics, level.spawn, feel);
const power = createBattery(battery, pickup);
physics.step(); // lets batteries and objects see what is on the desk
const pickups = createPickups(level, { ...pickup, onDesk: level.batteries.onDesk ?? pickup.onDesk }, world);
const items = createItems(level, config.items, world, extras);
const dust = createDust(config.world.dust);
const audio = createAudio(config.sound);
const hud = createHud({ onStart: () => wake(), onRetry: () => restart() });
const clutter = createClutter(level), glassAt = level.props.find((p) => p.kind === "tumbler");
const spill = level.spill && createSpill({ ...level.spill, glass: glassAt, size: glassAt.size }, scene);
const stains = createStains(level.stains, level.desk);
scene.add(clutter.root, world.root, duck.root, pickups.root, items.root, dust.points);

// The light you came for: dark until its switch is pressed.
const deskLamp = world.find(level.exit.kind).group;
const [bulb, rocker, switchLed] = ["bulb", "switch", "led"].map((n) => deskLamp.getObjectByName(n));
const beam = new THREE.SpotLight("#ffe2b0", 0, 0, 1.15, 0.7, 1);
beam.position.set(...(level.exit.beam?.from ?? [12.8, 11.2, -8]));
beam.target.position.set(...(level.exit.beam?.to ?? [2, 0, 1]));
beam.castShadow = true;
beam.shadow.mapSize.set(2048, 2048);
beam.shadow.bias = -0.0005;
beam.shadow.normalBias = 0.05;
beam.shadow.radius = 5;
beam.shadow.autoUpdate = false;
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: "#52ff80", blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0 }));
halo.scale.setScalar(5);
scene.add(beam, beam.target, halo);

// The monsters
const nav = createNav(level, physics, walker.body);
const faces = faceMaps(faceArt), kit = { level, world, nav, audio, items, scene, faces, physics, blood: level.lairs && createBlood(scene) };
// Everything the lab monsters do is told here: kit.heard.push((who, what, place) => ...). Sounds and scares can listen later
kit.others = (me) => beasts.filter((b) => b !== me); kit.heard = []; kit.tell = (...a) => kit.heard.forEach((f) => f(...a));
if (level.lairs) listen(kit);
config.acidJug.wakesAt = config.noise.land;
const MONSTERS = { stapler: createStapler, crawler: createCrawler, postits: createPostits, gloves: createGloves, leech: createLeech, gloveHand: createGloveHand, acidJug: createAcidJug, stitchedFrog: createStitchedFrog, liveWire: createLiveWire, magnet: createMagnet, tin: createTin };
const monsters = Object.fromEntries(level.monsters.map((k) => [k, MONSTERS[k](config[k], kit)])); // which ones live here is in the level file
if (monsters.stapler) nav.ignore.add(world.find("stapler").body.handle);
const beasts = Object.values(monsters), pack = monsters.postits ?? monsters.gloves ?? { out: 0, call() {}, dismiss() {} }; // pack = the ones that come in waves
const warning = beasts.some((b) => b.alarm) ? createPixelEyes(config.eyes, { camera, on: () => config.eyes.on && settings.pixelEyes }) : null; // the 8-bit eyes
if (warning) { const draw = post.composer.render.bind(post.composer); post.composer.render = (dt) => { draw(dt); warning.render(renderer); }; }
const greybox = import.meta.env.DEV && level.arena ? createGreybox(level.arena, { scene, physics, world, nav, beasts }) : null; // where the last boss will be. F10
const calmDown = () => beasts.forEach((b) => (b.sleep ? b.sleep() : b.reset()));
const director = createDirector(config.pace, { pack });
const beast = level.beast === "examiner" ? createExaminer(config.examiner, { scene, audio }) : createHatchling(config.hatchling, { scene, audio, renderer, camera }); // the big one that is behind the scares, and the boss
const scares = createScares({ ...config.scares, ...level.scares, weights: { ...config.scares.weights, ...level.scares?.weights } }, { world, audio, hud, nav, scene, faces, clutter, beast, level, cameraAt: camera.position }), music = createMusic(config.music, audio);
const ringMark = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ringArt(), color: "#ffd9a0", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
scene.add(ringMark);
const BOSSES = { hatchling: hatchlingBoss, examiner: examinerBoss }; // boss 3 goes here, and their numbers in config.bosses
let staged = false; // while the death scene plays, the desk is cleared
const stageDesk = (on) => { staged = on; showDesk(); };
const forFight = (p) => { // does this thing stay on the desk while you fight the boss?
  const { clears: C, gone } = level.boss, { x, z } = p.home.pos;
  return p.stays && !gone?.includes(p.kind) && !(C && x > C[0] && z > C[1] && x < C[2] && z < C[3]);
};
const showDesk = () => { // the real desk is away in the last scene and in the boss arena
  const show = !staged && !fight?.on, stays = !staged; // some things stay for the fight
  clutter.root.visible = stays; if (spill) spill.root.visible = show;
  world.cables.forEach((c) => (c.visible = show || (stays && c.userData.stays)));
  world.props.forEach((p) => { p.group.visible = (show || (stays && level.boss && forFight(p))) && p.body.isEnabled(); });
  if (level.number > 1) for (const o of [...beasts.map((b) => b.root), growth?.root, benchLife?.root]) { if (!o) continue; if (!show) o.userData.was ??= o.visible; else if (o.userData.was !== undefined) { o.visible = o.userData.was; delete o.userData.was; } if (!show) o.visible = false; } // the small monsters and what grows here wait too
  if (flame) flame.root.position.y = show ? flame.home : -60; // a lamp that goes away would make every surface start over
  if (fight) { fight.arena.root.visible = fight.marks.root.visible = !staged; if (staged) fight.leftovers.root.visible = false; }
};
const tale = createTale({ scene, audio, extras }), book = createFieldbook(config.notebook, { level, world }); // book.onCue = (what, where) => ... for its sounds, later
const prize = createPrize(config.prize, { scene, audio, duck }), rescue = createRescue(config.rewards.syringe, { scene, audio }); // the reward screen, and the syringe
const triumph = createTriumph(config.triumph, { scene, audio, duck }); // a new top 3 time
const deathScene = createDeath({ scene, duck, audio, faces, hide: stageDesk, beast, lend: (to) => { scares.lent = to; } });

function ringArt() {
  const c = Object.assign(document.createElement("canvas"), { width: 256, height: 256 }), x = c.getContext("2d"), g = x.createRadialGradient(128, 128, 70, 128, 128, 127);
  g.addColorStop(0, "transparent"); g.addColorStop(0.85, "rgba(255,255,255,.7)"); g.addColorStop(1, "transparent");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
function glowDot() {
  const c = Object.assign(document.createElement("canvas"), { width: 128, height: 128 }), x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(0.25, "rgba(255,255,255,.25)"); g.addColorStop(1, "transparent");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const lamp = new THREE.PointLight(glow.color, 0, 1, glow.falloff);
lamp.castShadow = true;
lamp.shadow.camera.near = 0.3;
lamp.shadow.bias = 0;
lamp.shadow.normalBias = 0;
const roomLight = new THREE.HemisphereLight("#fff", "#998", 0);
scene.add(lamp, roomLight);
if (spill) {
  spill.mirror(duck.root, ...["notepad", "scrap", "keyboard", "sketchbook"].map((k) => world.find(k).group), ...beasts.filter((b) => b.root).map((b) => b.root), world.find("stapler").group);
  for (const l of [lamp, beam, roomLight]) l.layers.enable(1);
}

const hazards = level.hazards ? createHazards(config.hazards, level.hazards, { scene, audio, hud, power, world }) : null; // acid, flames, thin glass
const flame = level.flame && config.bench.flame.on ? createFlame(config.bench.flame, level.flame, scene) : null;
const gloss = level.marble ? createGloss(renderer, scene, camera, config.bench) : null; // what the marble mirrors
const puddles = level.puddles && createPuddles(level.puddles, scene), growth = level.marble && createGrowth(config.bench.growth, level, scene, level.puddles); // what was spilled, and what grew
growth?.adopt(world.props);
const benchLife = growth && createBenchLife(config.bench, world.props, scene);
const peeking = world.props.flatMap((p) => p.group.children.filter((o) => o.name === "peek")), beating = world.props.map((p) => p.group.getObjectByName("heart")).filter(Boolean);
if (gloss) {
  gloss.show(duck.root, pickups.root, ...world.props.filter((p) => p.tall > 0.4).map((p) => p.group), ...beasts.map((b) => b.root), ...(flame ? [flame.root] : []), ...(growth ? growth.tall : []));
  for (const l of [lamp, beam, roomLight]) l.layers.enable(1);
}
const me = walker.state;
const want = new THREE.Vector3(), focus = me.pos.clone(), aim = new THREE.Vector3(), eyeOn = new THREE.Vector3(), chest = new THREE.Vector3();
let looked = 0, paused = false; // how far the mouse has turned the view
// The boss at the end of the level
let fight = null, arenaCells = null, cellsFor = 0;
let falling = -1, dusk = 0, walkOn = null, perk = perks(0), spent = 0; // seconds since the lights began to die, how dark that is, the walk to the switch, what your rewards do here, and how often one has saved you tonight
const viewTurn = () => (fight?.on ? fight.turn : degToRad(cam.turn)) + looked;
let mode = "off", scareKick = 0, lampOn = 0, clueGlow = 0, near = null, atSwitch = false;
let bossView = 0, scare = 0, isOff = 0, shake = 0, punch = 0, shot = 0.72, pullBack = 0, outFor = 0, clock = 0, focusOff = 0;
let lastFlicker = 1, ping = 0, quackIn = 0, safe = 0, lastBite = null, bittenAt = 0, danger = 0, fear = 0, chased = 0, stepIn = 0, noises = [];
const breath = audio.loop("breath", { echo: 0, bus: "music" }), sight = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
const now = { ...glow.off };
const wears = config.ducks.night; // the light of whoever you picked. All four are the same lamp inside
const wearPower = () => { const p = wears.power; return p ? THREE.MathUtils.lerp(p.normal, p.bright, THREE.MathUtils.smoothstep(now.power, config.glow.normal.power, config.glow.bright.power)) : 1; };
const warm = new THREE.Color(), cold = new THREE.Color(), skinTint = new THREE.Color(), coldSkin = new THREE.Color(0.72, 0.92, 0.82);
const exit = new THREE.Vector3(level.exit.at[0], 0, level.exit.at[1]), deskMiddle = new THREE.Vector3(0, 1, -0.5);

const setMode = (m) => { if (run.phase === "play" && !paused && !book?.on) { if (m !== mode) audio.play("click", { gain: 0.25, rate: m === "bright" ? 1.5 : 1, echo: 0.2 }); mode = m; } };
// Everything a monster knows about you
const sense = {
  duck: me, exit,
  get view() { return viewTurn(); },
  get mode() { return mode; }, get reach() { return now.radius; }, get mirror() { return !!spill && !!quality.now.mirror; }, get noises() { return noises; }, get finale() { return run.finale; }, get awake() { return director.awake; },
  // Is this spot in the duck's light, with nothing in the way?
  lit(p) {
    // A dying battery shrinks your safe circle, and every flicker is a chance for them to move.
    const reach = Math.max(mode === "off" || (power.low && lastFlicker < 0.3) ? 0 : glow[mode].radius * 0.64 * power.strength * perk.radius, ping > 0.35 ? config.quack.reach : 0);
    const from = sight.origin, to = sight.dir;
    from.x = me.pos.x; from.y = me.pos.y + glow.height; from.z = me.pos.z;
    to.x = p.x - from.x; to.y = p.y + 1.2 - from.y; to.z = p.z - from.z;
    const far = Math.hypot(to.x, to.y, to.z);
    if (far > reach) return !!hazards?.lights(p);
    return !physics.castRay(sight, 0.93, true, undefined, undefined, undefined, walker.body);
  },
  heard() { scareKick = Math.max(scareKick, 0.3); },
  sip(n, kind = "leech") { power.hit(n); lastBite = kind; bittenAt = run.time; }, // the Leech drinks your light
  hurt(kind, amount, from) {
    if (safe > 0 || run.phase !== "play") return false;
    safe = config.hurt.safe;
    lastBite = kind; bittenAt = run.time;
    power.hit(amount);
    director.hurt();
    const dx = me.pos.x - from.x, dz = me.pos.z - from.z, d = Math.hypot(dx, dz) || 1, push = config.hurt.push;
    walker.body.setLinvel({ x: (dx / d) * push, y: 7, z: (dz / d) * push }, true);
    duck.hurt();
    hud.hurt();
    audio.play("sting", { gain: 0.6, echo: 0.8 });
    audio.play("quack-1", { gain: 0.8, rate: 0.72, delay: 0.12 });
    scareKick = 0.9; shake = 0.9;
    return true;
  },
};
if (level.boss) {
  const plan = level.boss, numbers = config.bosses[plan.id];
  fight = createFight(BOSSES[plan.id], numbers, plan, { scene, physics, audio, me, hud, sense, walker, beast, scares, faces, power, want, won: beaten, scenes: seenScenes, extras });
  arenaCells = createPickups(plan, { ...pickup, ...numbers.batteries, most: numbers.batteries.onDesk }, { perch: ([x, y, z]) => ({ group: null, point: new THREE.Vector3(x, y, z) }) });
  arenaCells.root.visible = false;
  scene.add(arenaCells.root);
}
// Into the arena. from = which phase to start at
function toBoss(from) {
  if (!fight || run.phase === "title" || menus.busy) return;
  if (!beast.ready) return hud.say("it is still waking up. try again in a moment.", 2.5);
  pause(false);
  hud.note(null); hud.end(null); hud.quiet();
  audio.unlock();
  if (!fight.on) fight.stats.deaths = 0;
  if (from !== undefined) { fight.checkpoint = from; fight.row = fight.stats.deaths = 0; fight.assist = fight.stats.assisted = false; }
  fight.on = true;
  run.ticket = null; // came here with a test key, so there is no time to save
  deal();
  setMode("normal");
  document.activeElement?.blur();
}
// You took the last object. Everything goes out
function nightfall() {
  falling = 0;
  hud.quiet(); hud.prompt(null);
  scares.reset(); calmDown();
  audio.play("powerdown", { gain: 1.3, echo: 1 }); audio.play("crackle", { gain: 0.8 });
  scareKick = 0.8; shake = 0.4;
}
function meetBoss() { // the same run goes on: time, batteries and quacks keep counting
  fight.stop(); fight.on = true;
  deal(true);
  mode = "normal";
}
const fewer = () => Object.assign(arenaCells.c, { most: config.bosses[level.boss.id].batteries.onDesk }, config.bosses[level.boss.id].batteries, fight.now.batteries); // later phases have fewer batteries
// The end screen of a lost fight
const LOST = level.boss && BOSSES[level.boss.id].lost; // hints after you lose, for each phase
const assistBox = document.querySelector(".assist input");
assistBox.addEventListener("change", () => { fight.assist = assistBox.checked; if (fight.assist) fight.stats.assisted = true; });
function lost() {
  const line = LOST[fight.phase] ?? LOST[0], help = fight.row >= config.bosses[level.boss.id].assist.after;
  assistBox.checked = fight.assist;
  hud.end(run, { title: "LIGHTS OUT", line: Array.isArray(line) ? line[fight.stats.deaths % line.length] : line, rows: tally(fight.stats), assist: help || fight.assist });
}
function leaveBoss() { // back to the normal night
  fight.on = false; run.to("dead"); // so it may start again at once
  restart();
}
const tally = (s) => [["time", minutes(s.time)], ["blinded it", `${s.stuns}`], ["trap hits", `${s.hits}`], ["it hit you", `${s.struck}`], ["batteries", `${s.batteries}`], ["deaths", `${s.deaths}`], ...(s.assisted ? [["assist", "on"]] : [])];
// It is over. Back on the real desk, in the dark, next to what is left of it
function beaten(f, won) {
  const { deaths, total, assisted } = f.stats, { ash, duck: at, path } = level.boss.after;
  Object.assign(run, { boss: total, deaths, assist: assisted, won, gifts: rewards.give(...won), told: false });
  hud.prompt(null); hud.quiet();
  f.stop(); f.on = false;
  document.body.removeAttribute("data-boss");
  world.reset(); physics.step();
  for (const p of world.props) p.body.setEnabled(!level.boss.gone?.includes(p.kind)); // what you fought is not back in its place
  arenaCells.root.visible = false;
  beasts.forEach((b) => b.reset()); calmDown();
  showDesk();
  f.leftovers.root.position.set(ash[0], 0, ash[1]); f.leftovers.root.rotation.y = 0.75; f.leftovers.set(1, 1, 0.35);
  const [to] = path;
  walker.place(at[0], at[1], Math.atan2(to[0] - at[0], to[1] - at[1]));
  looked = 0; focus.set(at[0], 0, at[1]); bossView = 0; shot = 0.62;
  power.reset(); power.charge = 24; mode = "normal";
  walkOn = path.map(([x, z]) => new THREE.Vector3(x, 0, z));
  run.to("home");
}
// The steps of that walk. Returns the way to go
function homeward() {
  const to = walkOn[0], slow = run.since < 1.1;
  if (slow) return want.set(0, 0, 0);
  if (!to || run.since > 9) { if ((run.since > 9 || (walkOn.waited = (walkOn.waited ?? 0) + STEP) > 0.7)) win(); return want.set(0, 0, 0); }
  want.set(to.x - me.pos.x, 0, to.z - me.pos.z);
  if (want.length() < (walkOn.length > 1 ? 1.1 : 0.45)) walkOn.shift();
  return want.normalize();
}
const minutes = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
const GIFTS = { skull: "Hatchling Skull: a hat. put it on in the start menu" };
function survived() { // the end screen after a boss
  const E = level.ending ?? { title: "YOU MADE IT", line: "the lamp is on. it is only a desk. for now." };
  hud.end(run, { title: E.title, line: E.line, rows: [["total time", minutes(run.time)], ["boss fight", minutes(run.boss)], ["deaths", `${run.deaths}`], ["batteries used", `${run.batteries}`], ...(run.assist ? [["assist", "on"]] : [])], gifts: run.gifts.map((g) => GIFTS[g]).filter(Boolean), reward: !!levelReward(level.number) });
}
// After the win screen: what this level gives you
const claim = document.querySelector(".claim"), onward = document.querySelector(".onward"), nextLevel = levels.find((l) => l.number === level.number + 1 && (l.ready || import.meta.env.DEV));
function showPrize() {
  const [id, r] = levelReward(level.number) ?? []; if (!id || prize.on) return;
  const fresh = !run.won || run.gifts?.includes(id) || !rewards.has(id);
  if (run.won) rewards.give(...run.won); // you may have typed another name
  hud.end(null); run.to("prize"); power.reset(); mode = "normal"; lampOn = 0;
  onward.hidden = !nextLevel; if (nextLevel) onward.textContent = `next: ${nextLevel.name.toLowerCase()}`;
  prize.start(id, r, { fresh, lead: `you survived night ${level.number}`, taken: () => { rewards.give(id); } });
}
claim.addEventListener("click", showPrize);
onward.addEventListener("click", () => { sessionStorage.setItem("duck-onward", "1"); choose("level", `${nextLevel.number}`); });
document.querySelector(".prize .replay").addEventListener("click", () => restart());
// Your light is gone, but you have a syringe
function revive() {
  if (!perk.revive || spent >= perk.revive.uses) return false;
  spent++; outFor = 0; hud.prompt(null); hud.quiet(); hud.use("syringe"); audio.hush(true, 0.25); for (const b of beasts) if (b.holding) b.reset();
  rescue.start(() => { power.out = false; power.charge = perk.revive.revive; power.flash = calm ? 0 : 0.7; outFor = 0; mode = "normal"; audio.hush(false, 0.4); hud.zap(); });
  return true;
}
function tellTale() {
  run.to("tale");
  music.resolve(false);
  tale.start(() => { run.told = true; run.to("won"); run.since = 9; lampOn = calm ? 0.4 : 0.85; survived(); });
}
function quack() {
  if (run.phase !== "play" || paused || quackIn > 0) return;
  quackIn = config.quack.wait;
  ping = 1;
  run.quacks++;
  duck.quack();
  audio.play(Math.random() < 0.6 ? "quack-1" : "quack-2", { gain: 0.9, echo: 1.2, rate: 1.05, spread: 0.12 });
  noises.push({ x: me.pos.x, z: me.pos.z, loud: config.noise.quack });
  fight?.quack();
}
let wearNext = null; // a duck picked during the death scene
const deal = (keep) => { // shuffle a fresh set of objects. keep = the run goes on (into the boss fight, or a new try)
  const old = keep && { time: run.time, batteries: run.batteries, quacks: run.quacks, found: run.found };
  deathScene.stop(); tale.stop(); prize.stop(); triumph.stop(); rescue.stop(); music.resolve(false); if (!old) book?.reset();
  falling = -1; dusk = 0; walkOn = null;
  if (!old) spent = 0;
  myPerks();
  if (wearNext) dress(wearNext);
  audio.hush(false);
  noises = []; ping = quackIn = safe = danger = fear = looked = 0; lastBite = null;
  walker.reset(); world.reset(); hazards?.reset(); physics.step(); power.reset();
  if (!old) { stains.reset(); pickups.reset(); items.reset(); }
  run.reset(items.list);
  if (old) Object.assign(run, old);
  nav.rescan();
  beasts.forEach((b) => b.reset());
  kit.blood?.clear();
  director.reset();
  scares.reset();
  const boss = !!fight?.on;
  document.body.toggleAttribute("data-boss", boss);
  for (const p of world.props) p.body.setEnabled(!boss || forFight(p));
  if (boss) { fight.start(); fewer(); arenaCells.reset(); } else fight?.stop();
  if (arenaCells) arenaCells.root.visible = boss;
  showDesk();
  hud.setList(run.list);
  paintNote();
  focus.copy(me.pos);
  shake = punch = outFor = lampOn = scareKick = 0;
  beam.intensity = 0;
  rocker.rotation.x = 0.2;
};
function myPerks() { perk = perks(level.number); hud.owned(owned(level.number).map((r) => ({ ...r, used: r.uses && spent >= r.uses }))); }
const startRun = () => (level.number === 1 ? api.start() : null); // the leaderboard only knows level 1 for now
const wake = () => {
  if (run.phase !== "intro") return;
  hud.note(null);
  audio.unlock();
  audio.play("switch", { gain: 0.5, delay: 0.05 });
  run.to("play");
  setMode("normal");
  run.ticket = startRun();
  duck.bounce(5);
  document.activeElement?.blur();
};
const restart = () => {
  if (run.phase === "intro" || run.phase === "title" || menus.busy) return;
  if (["home", "tale", "cheer"].includes(run.phase) || (run.phase === "dying" && outFor < death.skipAfter)) return; // the first second always plays
  pause(false);
  deal(fight?.on);
  if (!fight?.on) run.ticket = startRun();
  hud.end(null);
  hud.quiet();
  setMode("normal");
  document.activeElement?.blur();
};

const begin = () => { // from the start screen to the note
  if (run.phase !== "title") return;
  menus.show(null);
  audio.unlock();
  audio.play("switch", { gain: 0.6 });
  audio.play("crackle", { gain: 0.5 });
  if (dev && fight && location.search.includes("boss")) { run.to("intro"); return toBoss(/boss=2/.test(location.search) ? 1 : 0); } // localhost:5180/?boss goes straight to the fight, ?boss=2 to phase 2
  run.to("intro");
  hud.note(noteCanvas);
  document.querySelector(".wake").focus({ preventScroll: true });
};
function pause(on) {
  if (paused === on || (on && !["play", "dying"].includes(run.phase))) return;
  paused = on;
  document.body.toggleAttribute("data-paused", on);
  audio.hold(on);
  menus.show(on ? "pause" : null);
  if (!on) document.activeElement?.blur();
}
const menus = createMenus({
  onPlay: begin, onResume: () => pause(false), onRestart: restart, onEscape: () => pause(!paused), result: () => run, autoQuality: quality.auto, onTop: cheer,
  onClick: () => { audio.unlock(); audio.play("click", { gain: 0.4, rate: 1.2, echo: 0.2 }); },
});
const NUMBERS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
function interact() {
  if (run.phase !== "play" || paused || falling >= 0 || book?.on) return;
  if (fight?.on) return fight.use();
  if (near) {
    items.take(near);
    audio.play("chime", { gain: 0.35, rate: 1 + run.found.size * 0.12, spread: 0 });
    audio.play("click", { gain: 0.5 });
    run.found.add(near.id);
    director.found(run.found.size);
    noises.push({ x: me.pos.x, z: me.pos.z, loud: config.noise.land });
    hud.tick(near.id);
    paintNote();
    duck.bounce(3.5);
    if (run.finale && fight && beast.ready) nightfall();
    else if (run.finale) { hud.say("that's all of them. now RUN.", 3.5); audio.play("sting", { gain: 0.9, rate: 0.8, echo: 1 }); scareKick = 1; shake = 0.4; }
    else if (near.cursed) { hud.say("you should not have touched that.", 3); audio.play("sting", { gain: 0.7, rate: 0.6 }); pack.call(3, me.pos); scareKick = 1.4; shake = 0.35; }
    else hud.say(`${NUMBERS[run.left] ?? run.left} left`, 1.6);
  } else if (atSwitch) {
    if (!run.finale) return hud.say(`not yet. ${NUMBERS[run.left] ?? run.left} left.`, 2);
    win();
  }
}
// A new top 3 time (ui/menus.js asks for it, and opens the leaderboard after)
function cheer(rank, name, time) {
  const back = run.phase, lit = lampOn;
  return new Promise((done) => { run.to("cheer"); hud.quiet(); hud.prompt(null); power.reset(); mode = "normal"; triumph.start(rank, { name, time, done: () => { run.to(back); if (back === "won") { run.since = 9; lampOn = lit; } done(); } }); });
}
function win() {
  run.to("won");
  menus.fresh();
  if (level.number === 1) triumph.ready(renderer, camera).catch(() => {});
  hud.quiet();
  hud.prompt(null);
  rocker.rotation.x = -0.2;
  audio.play("switch", { gain: 1 });
  audio.play("warm", { gain: 0.5, delay: 0.5, spread: 0 });
  music.resolve(true);
  calmDown();
  beam.shadow.needsUpdate = true;
  shake = 0.25;
  duck.bounce(6);
}

onPress("Digit1", () => setMode("off"));
onPress("Digit2", () => setMode("normal"));
onPress("Digit3", () => setMode("bright"));
const skip = () => {
  if (paused) return;
  if (deathScene.canSkip && run.phase === "dying") deathScene.skip();
  else if (run.phase === "tale" && tale.canSkip) tale.skip();
  else if (run.phase === "cheer") triumph.skip();
  else if (run.phase === "play" && fight?.on && fight.canSkip) fight.skip();
  else if (book?.canSkip) book.skip();
};
onPress("Space", () => { if (book?.on) return skip(); if (run.phase === "play" && !paused && !(fight?.on && fight.canSkip)) { if (fight?.on && fight.noHop) duck.bounce(-3); else walker.hop(); } else skip(); });
onPress("KeyE", interact);
onPress("Enter", () => { wake(); skip(); });
onPress("KeyR", restart);
onPress("KeyQ", quack);
onPress("KeyM", () => hud.say(audio.mute() ? "sound off" : "sound on", 1.2));
for (const e of ["pointerdown", "keydown"]) addEventListener(e, () => audio.unlock());
document.addEventListener("visibilitychange", () => { if (document.hidden) { pause(true); audio.ctx.suspend(); } else audio.unlock(); });
addEventListener("blur", () => pause(true));

onChange("volume", (v) => audio.setVolume((v / 100) ** 1.6)); // ears hear quiet changes better than loud ones
for (const k of ["music", "sfx", "ambience"]) onChange(k, (v) => audio.setBus(k, (v / 80) ** 1.6));
onChange("fewerScares", audio.soften);
onChange("lessHoles", (on) => { for (const p of world.props) p.group.traverse((o) => { if (o.name === "pod") o.visible = !on; if (o.name === "soft") o.visible = on; }); }); // smooth growths instead of holes
onChange("lessGore", (on) => { stains.ink(on); puddles?.ink(on); });
onChange("pixelEyes", (on) => document.body.toggleAttribute("data-no-eye", !on));
onChange("lessFlash", (v) => { calm = v; document.body.toggleAttribute("data-calm", v); });
const captions = createCaptions(document.querySelector(".captions"), audio.side);
audio.onSound = captions.hear;
onChange("subtitles", captions.toggle);
const hat = skull({ hat: true });
hat.traverse((o) => { o.receiveShadow = false; o.layers.enable(1); });
const putHat = () => { // the skull, if you won it and want it
  hat.removeFromParent();
  if (!settings.hat || !rewards.has("skull")) return;
  const w = config.rewards.skull[settings.duck] ?? config.rewards.skull.night;
  hat.scale.setScalar(w.size); hat.position.set(0, w.y, w.z); hat.rotation.set(w.tilt, 0, w.lean ?? 0.08);
  duck.hat.add(hat);
};
const dress = (name) => { wearNext = null; duck.wear(name); putHat(); };
onChange("duck", (name) => { if (deathScene.active) wearNext = name; else dress(name); }); // not while its head is off
onChange("hat", putHat); onChange("name", () => { putHat(); if (run.phase === "title") myPerks(); }); // rewards belong to a name

// Drag to look around the desk
let dragging = false;
renderer.domElement.addEventListener("pointerdown", (e) => { skip(); dragging = true; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener("pointermove", (e) => { if (dragging && !paused && run.phase === "play") looked -= e.movementX * settings.mouse * 0.00012; });
for (const e of ["pointerup", "pointercancel"]) renderer.domElement.addEventListener(e, () => { dragging = false; });

const dev = import.meta.env.DEV;
document.body.dataset.level = level.number;
if (level.goal) document.querySelector(".goal").lastChild.textContent = level.goal;
onChange("level", (v) => { if (+v !== level.number && levels.some((l) => l.number === +v && (l.ready || dev))) location.reload(); }); // each level loads fresh
if (!dev) document.querySelectorAll(".dev").forEach((el) => el.remove());
if (dev) onPress("F9", () => { if (run.phase !== "play" || paused) return; const n = scares.test(sense); if (n) hud.say(`scare: ${n}`, n.length > 12 ? 4 : 1.2); });
if (dev) { onPress("F10", () => (greybox ? hud.say(greybox.toggle() ? "rough boss arena on" : "arena off", 1.4) : fight?.on && run.phase !== "dying" ? leaveBoss() : toBoss(0))); onPress("F11", () => toBoss(1)); }
if (dev) onPress("F6", () => { if (["title", "won"].includes(run.phase) && !menus.busy) triumph.ready(renderer, camera).then(() => menus.pretend()); }); // F6: pretend you set a top time: #1, then #2, then #3. Nothing is saved
if (dev) { // F7: your light goes out now, and you have a syringe. F8: the reward screen of this level
  onPress("F7", () => { if (run.phase !== "play" || paused || rescue.on) return; perk = { ...perk, revive: config.rewards.syringe }; spent = 0; power.boost = 0; power.charge = 0; });
  onPress("F8", () => { if (["play", "title", "intro", "won"].includes(run.phase) && !paused) { menus.show(null); hud.note(null); showPrize(); } });
}
deal();
run.to("title");
menus.show("title");
const ready = createWarmUp(scene), warmUp = () => ready.start([...beasts.filter((b) => b.root).map((b) => b.root), ...world.props.filter((p) => p.kind === "jug").map((p) => p.group)]);
skinsReady.then(warmUp);
skinsReady.then(() => beast.load({ burns: !!level.boss })).then(() => level.tale !== false && tale.ready(renderer, camera)).then(() => { const id = levelReward(level.number)?.[0]; return id && prize.ready(id, renderer, camera); }).then(() => (perk.revive || dev) && rescue.ready(renderer, camera)).catch((e) => console.warn("The Hatchling did not load, so it stays away", e));

const resize = () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  post.composer.setSize(innerWidth, innerHeight);
};
addEventListener("resize", resize);
resize();

// Light wobble: steady when healthy, stuttering when low, a last gasp when it dies.
function flicker(t) {
  if (run.phase === "intro") return 0;
  if (run.phase === "title") return !calm && Math.sin(t * 0.9) > 0.985 && Math.sin(t * 60) > 0 ? 0.3 : 1 + Math.sin(t * 7.3) * 0.02;
  if (power.out) return outFor < death.gutter && !calm && Math.sin(outFor * 38) > 0.2 ? 0.5 * (1 - outFor / death.gutter) : 0;
  const steady = 1 + Math.sin(t * 7.3) * 0.012 + Math.sin(t * 17.1) * 0.01;
  if (scareKick > 0 && !calm) return Math.sin(t * 47) + Math.sin(t * 29) > 0.4 ? 0.25 : steady;
  if (!power.low || calm) return steady;
  const dip = Math.sin(t * 3.1) + Math.sin(t * 7.7) + Math.sin(t * 13.3);
  return dip > 1 + power.charge / battery.lowAt ? 0.15 : steady + dip * 0.05;
}

// Fixed-rate game step: physics and battery behave the same on every computer.
function tick() {
  const input = axis(), a = viewTurn();
  want.set(input.x * Math.cos(a) - input.y * Math.sin(a), 0, -input.x * Math.sin(a) - input.y * Math.cos(a)).normalize();
  const live = run.phase === "play";
  if (!live || book?.on || rescue.on || (fight?.on && fight.held)) want.set(0, 0, 0);
  if (run.phase === "home") homeward();
  const running = sprinting() && want.lengthSq() > 0;
  const speed = feel.speed * (run.phase === "home" ? config.aftermath.walk : 1) * (running ? feel.sprint : 1) * perk.speed * (power.boost > 0 ? pickup.boostSpeed : 1) * Math.min(1, ...beasts.map((b) => b.slows ?? 1));
  world.beforeStep();
  walker.step(STEP, want, speed, duck.phase);
  physics.step();
  walker.afterStep();
  quackIn -= STEP;
  safe = Math.max(0, safe - STEP);
  if (live && !book?.on && !rescue.on) { // while the drawing looks at you, everything else waits: monsters, battery and clock
    if (running && me.grounded) noises.push({ x: me.pos.x, z: me.pos.z, loud: config.noise.sprint });
    if (me.grounded && me.speed > 1.5) {
      stepIn -= STEP * me.speed;
      if (stepIn < 0) { audio.play("step", { gain: running ? 0.5 : 0.22, rate: running ? 1 : 1.25, spread: 0.2, echo: 0.3 }); stepIn = 1.55; }
    }
    if (falling >= 0) { // the lights die, and nothing else happens
      falling += STEP; run.time += STEP; chased = 0; noises = [];
      if (falling > config.nightfall.secs) meetBoss();
    } else if (fight?.on) {
      chased = 0; noises = [];
      fight.step(STEP, mode);
      run.time += STEP;
      if (fight.live) power.step(STEP, mode, running, fight.drain * perk.drain);
      else power.flash *= Math.exp(-4.5 * STEP);
      if (fight.phase !== cellsFor) { cellsFor = fight.phase; fewer(); }
    } else {
    nav.update();
    director.step(STEP, sense, run);
    chased = beasts.some((b) => b.state === "chase") ? 1.5 : Math.max(0, chased - STEP); // stays true for a moment after
    if (level.scares !== false) scares.step(STEP, sense, { found: run.found.size / Math.max(1, run.list.length - 1), danger, charge: power.charge, low: power.low, awake: director.awake, finale: run.finale, chased: chased > 0 });
    hazards?.step(STEP, sense);
    if (!scares.holding && !greybox?.on) for (const b of beasts) b.step(STEP, sense); // while the Hatchling has the camera, nothing else may touch you
    noises = [];
    run.time += STEP;
    if (!scares.spared) power.step(STEP, mode, running, (run.finale ? finale.drain : 1) * perk.drain * (level.drain ?? 1));
    }
    if (power.out && !revive()) { run.to("dying"); outFor = 0; mode = "off"; if (fight?.on) fight.died(); hud.prompt(null); hud.quiet(); audio.play("crackle", { gain: 0.8 }); audio.hush(true, 0.35); }
  }
  run.since += STEP;
  for (const e of walker.takeEvents()) {
    if (e.type === "hop") { duck.bounce(4.5); audio.play("whoosh", { gain: 0.18, rate: 1.5 }); }
    if (e.type === "flap") { duck.bounce(3); duck.flap(); audio.play("whoosh", { gain: 0.32, rate: 1.9 }); audio.play("whoosh", { gain: 0.25, rate: 2.2, delay: 0.12 }); }
    if (e.type === "land") { audio.play("bump", { gain: Math.min(0.6, e.force / 28) }); if (live && e.force > 8) noises.push({ x: me.pos.x, z: me.pos.z, loud: config.noise.land }); duck.bounce(-Math.min(e.force * 0.38, 6)); shake = Math.max(shake, Math.min(e.force / 60, 0.35)); }
  }
}

// Which feet are on the ground, and where
const feet = [new THREE.Vector3(), new THREE.Vector3()];
function feetDown() {
  if (!me.grounded || staged) return [];
  const k = Math.min(me.speed / feel.speed, 1), s = Math.sin(me.heading), c = Math.cos(me.heading);
  return feet.filter((f, i) => {
    const a = duck.phase + (i ? 0 : Math.PI), x = i ? 0.42 : -0.42, z = 0.45 + Math.cos(a) * 0.24 * k;
    f.set(me.at.x + x * c + z * s, me.at.y, me.at.z - x * s + z * c);
    return k < 0.15 || Math.sin(a) < 0.2;
  });
}
let clicked = 0;
function keyClick(at, pressed) {
  if (run.phase !== "play" || clock - clicked < 0.035) return;
  clicked = clock;
  audio.play("key", { at, gain: (pressed ? 0.5 : 0.22) * config.sound.keys, rate: pressed ? 1 : 1.45, spread: 0.14, echo: 0.15 }); // only for your ears: monsters do not hear it
}

function draw(dt, blend) {
  clock += dt;
  const t = clock, a = viewTurn();
  walker.draw(blend);
  world.draw(blend);
  if (power.out) outFor += dt;
  scareKick = Math.max(0, scareKick - dt);
  pickups.root.visible = items.root.visible = run.phase !== "intro" && run.phase !== "title" && !staged && !fight?.on;
  if (fight?.on) arenaCells.root.visible = !staged;
  if (["play", "won", "home"].includes(run.phase) && !fight?.on) { if (!greybox?.on) for (const b of beasts) b.draw(dt, t); kit.blood?.draw(dt, nav.heightAt); }
  warning?.draw(dt, beasts, me.at, run.phase === "play" && !fight?.on && !staged && !greybox?.on);
  hazards?.draw(dt, t, calm); flame?.draw(t, calm);
  if (growth) {
    growth.step(dt, t, me.at, lamp, lampOn, calm);
    benchLife.step(dt, me.at);
    for (const h of beating) { const far = Math.hypot(me.at.x + 4.6, me.at.z + 14.6), b = t * 1.2 % 1, k = far > 6 ? Math.exp(-b * 9) + 0.6 * Math.exp(-((b + 0.75) % 1) * 9) : 0; h.scale.setScalar(1 + k * 0.07); } // it only beats when you are not near
    for (const p of peeking) p.visible = Math.sin(t * 0.4) > 0.2 && Math.sin(t * 2.7) > -0.95 && Math.hypot(me.at.x + 6.9, me.at.z + 2.4) > 5.5;
  }
  scares.draw(dt, t, calm, run.phase === "play", me);
  shake = Math.max(shake, scares.takeShake());
  if (falling >= 0) { // it is already breathing, all around you
    dusk = calm ? THREE.MathUtils.smoothstep(falling, 0, config.nightfall.dies) : falling > config.nightfall.dies ? 1 : [0.7, 0.1, 0.9, 0.35, 0.95, 0.6][Math.floor((falling / config.nightfall.dies) * 6)];
    const turn = falling * 0.9, k = THREE.MathUtils.smoothstep(falling, 0.8, 3.4), far = 9 - 5 * k;
    beast.breathe(k * config.nightfall.breath, chest.set(me.at.x + Math.sin(turn) * far, 3, me.at.z + Math.cos(turn) * far));
  }
  if (fight?.on && !staged) { fight.draw(dt, t, camera); shake = Math.max(shake, fight.takeShake()); }

  if (run.phase === "play" && (fight?.on ? arenaCells : pickups).update(dt, t, me.at)) {
    power.refill();
    if (fight?.on) fight.stats.batteries++;
    run.batteries++;
    hud.zap();
    audio.play(`battery-${config.sound.battery}`, { gain: config.sound.batteryGain, echo: 0.2, spread: 0.02 });
    duck.bounce(6);
    shake = 0.5;
    punch = 1;
  }
  duck.root.position.copy(me.at);
  duck.root.rotation.y = me.heading;
  const stage = prize.on ? prize : triumph.on ? triumph : null; // the duck stands somewhere else for a moment
  if (stage) { duck.root.position.copy(stage.stand); duck.root.rotation.y = stage.turn; }
  mood(dt);
  if (deathScene.active) duck.animate(dt * deathScene.act.pace, t, deathScene.act, feel, deathScene.act.fear);
  else duck.animate(dt, t, me, feel, fear);
  world.pressKeys(feetDown(), dt, keyClick);

  const seen = run.phase === "title" ? "normal" : mode, target = glow[seen];
  for (const k of ["radius", "power", "body"]) now[k] = scares.snap ? target[k] * (k === "radius" ? perk.radius : 1) : damp(now[k], target[k] * (k === "radius" ? perk.radius : 1), wears.fade, dt);
  isOff = damp(isOff, seen === "off" ? 1 : 0, wears.fade, dt);
  scare = damp(scare, scareKick > 0 ? 1 : power.out ? 0.6 : 0, 5, dt);
  lastFlicker = flicker(t);
  const f = lastFlicker * power.strength * (1 - scares.light) * (1 - 0.97 * dusk) * (fight?.on && !power.out ? (1 - 0.94 * fight.dark) * (1 - config.bosses[level.boss.id].hazards.smoke.dims * fight.fire.choke) : 1), burst = power.flash * (calm ? 0.25 : 1);
  ping = Math.max(0, ping - dt * 1.5);
  const sonar = power.out ? 0 : ping * ping * (calm ? 0.4 : 1);
  // The colour turns from warm to sickly as the battery drains.
  const ill = run.phase === "title" || run.phase === "intro" || run.phase === "won" || run.phase === "home" ? 0 : 1 - THREE.MathUtils.smoothstep(power.charge, 4, glow.coldFrom);
  lamp.color.copy(warm.set(wears.color)).lerp(cold.set(glow.cold), ill).lerp(cold.set("#ff3a10"), scares.red * 0.9);
  duck.setGlow(power.out ? f : now.body * f + burst * 0.5 + sonar * 0.7, isOff, skinTint.setRGB(1, 1, 1).lerp(coldSkin, ill));
  hat.userData.light(0.05 + 1.05 * Math.min(1, power.out ? f : now.body * f * 0.8) + 0.5 * lampOn);
  ringMark.position.set(me.at.x, me.at.y + 0.08, me.at.z);
  ringMark.scale.setScalar(1 + (1 - ping) * config.quack.reach);
  ringMark.material.opacity = ping * 0.5;
  ringMark.visible = ping > 0;
  lamp.intensity = (power.out ? glow.normal.power : now.power) * f * wearPower() + burst * pickup.flash + sonar * config.quack.power;
  lamp.distance = power.out ? glow.normal.radius : Math.max(now.radius, ping > 0 ? config.quack.reach * Math.min(1, ping * 2) : 0) + burst * 40;
  lamp.decay = glow.falloff;
  lamp.shadow.radius = glow.size;
  lamp.position.set(me.at.x, me.at.y + (wears.height ?? glow.height), me.at.z);
  story(dt, t);
  spill?.update(dt, t, lamp, me, now.body * f, lampOn);
  spill?.ghost(scares.big === "reflection" ? beast.ember : 0);
  items.update(dt, t, me.at, lamp.distance, (level.glint ?? 1) * (mode === "bright" && level.glint ? 1.6 : 1));
  dust.update(t, me.at, lamp.distance, Math.min(1, lamp.intensity / glow.normal.power), staged ? 0 : Math.min(1, pullBack * 1.5));
  clueGlow = damp(clueGlow, mode === "bright" && !power.out ? 1 : 0, 3, dt);
  world.showClues(clueGlow);

  // Camera: chases the duck, drifts back at speed, kicks on impacts.
  aim.copy(me.at).addScaledVector(me.vel, cam.lookAhead / feel.speed);
  aim.y = me.at.y * 0.6;
  let zoom = 1, ease = cam.follow;
  if (run.phase === "won") { aim.copy(deskMiddle); zoom = level.overview ?? 2.35; ease = 1.3; }
  if (run.phase === "intro") { zoom = 0.72; aim.x += 2.4; aim.z -= 1.7; }
  if (run.phase === "title") { zoom = 0.62; aim.x -= Math.cos(a) * 2.3; aim.z += Math.sin(a) * 2.3; }
  if (run.phase === "dying") zoom = 0.8;
  if (run.phase === "home") { zoom = 0.86; ease = 2.2; }
  shot = damp(shot, zoom, run.phase === "won" ? 1.1 : 2.2, dt);
  focus.lerp(aim, 1 - Math.exp(-ease * dt));
  pullBack = damp(pullBack, Math.max(0, me.speed / feel.speed - 1), 3, dt);
  shake *= Math.exp(-7 * dt);
  punch *= Math.exp(-5 * dt);
  const S = fight?.on && fight.shot.k > 0.002 && run.phase === "play" ? fight.shot : scares.shot, K = calm && !S.cut ? Math.min(S.k, 0.7) : S.k, mixTo = THREE.MathUtils.lerp; // a scare can borrow the camera
  eyeOn.copy(focus);
  if (S.at) eyeOn.lerp(S.at, S.look * K);
  const B = fight?.on && ["play", "beaten"].includes(run.phase) ? config.bosses[level.boss.id].camera : null; // a boss fight has its own camera: behind you, with the boss ahead
  bossView = damp(bossView, B ? 1 : 0, B ? 2.4 : 20, dt);
  if (B) { eyeOn.x += (fight.pos.x - me.at.x) * B.look * bossView * (1 - K); eyeOn.z += (fight.pos.z - me.at.z) * B.look * bossView * (1 - K); }
  const Q = config.bosses[level.boss?.id]?.camera ?? cam, V = B ? bossView : 0;
  const e = degToRad(mixTo(mixTo(cam.height, Q.height, V), S.height, K)), far = mixTo(mixTo(cam.distance, Q.distance, V) * shot * (1 + pullBack * 0.1), S.distance, K), r = far * Math.cos(e), lift = 0.8 + (Q.lift ?? 0) * V + S.lift * K;
  const jolt = calm ? 0 : shake * look.shake;
  camera.position.set(eyeOn.x + Math.sin(a) * r + Math.sin(t * 61) * jolt, eyeOn.y + 0.8 + far * Math.sin(e) + Math.sin(t * 73) * jolt, eyeOn.z + Math.cos(a) * r);
  camera.lookAt(eyeOn.x, eyeOn.y + lift, eyeOn.z);
  const fov = mixTo(mixTo(cam.fov, Q.fov, V), S.fov, K) + (calm ? 0 : punch * 5);
  camera.fov = fov + focusOff * 5 * config.lens.breathe; // the view widens a hair while the focus catches up
  camera.updateProjectionMatrix();
  const snap = fight?.on ? fight.pos : (monsters.stapler ? world.find("stapler").body.translation() : (beasts.find((b) => b.active) ?? beasts[0])?.pos ?? me.at);
  if (tale.on) tale.update(dt, { camera, lamp, calm });
  if (prize.on) prize.update(dt, { camera, lamp, calm, shake: (v) => { shake = Math.max(shake, v); } });
  if (triumph.on) triumph.update(dt, { camera, lamp, calm, shake: (v) => { shake = Math.max(shake, v); } });
  if (triumph.on) { camera.position.x += Math.sin(t * 61) * jolt; camera.position.y += Math.sin(t * 73) * jolt; camera.updateProjectionMatrix(); }
  if (rescue.on) { if (rescue.update(dt, { camera, lamp, calm, at: me.at, duck, shake: (v) => { shake = Math.max(shake, v); } })) { safe = perk.revive?.safe ?? 2; hud.say("not yet, little duck", 2); } } else rescue.after(dt);
  if (book && run.phase === "play" && !fight?.on) {
    if (falling < 0 && mode !== "off" && me.grounded && !run.finale && chased <= 0 && danger < 0.35 && !scares.holding && !scares.big && !rescue.on && book.wants(me.at)) { book.start(); hud.quiet(); hud.prompt(null); }
    book.update(dt, { camera, duckAt: me.at, calm }); if (book.on) { shake = Math.max(shake, book.takeShake()); lamp.intensity *= 1 - book.dark; }
  } else if (book?.on) book.skip();
  if (gloss) gloss.half = !!book?.on;
  if (tale.on) post.lens.move(0, tale.focus.x, 0, tale.focus.z, 6); else if (stage) post.lens.move(0, stage.focus.x, 2, stage.focus.z, triumph.on ? 14 : 6); else post.lens.move(0, me.at.x, me.at.y + 1, me.at.z, 1.9);
  post.lens.move(1, snap.x, snap.y + 0.8, snap.z, 2.8);
  const lunging = run.phase === "play" && (monsters.stapler ?? monsters.leech)?.state === "chase";
  post.lens.streak = calm || run.phase !== "play" ? 0 : damp(post.lens.streak, lunging ? 1 : Math.min(1, pullBack * 1.7), 9, dt);
  Object.assign(post.air.now, { t, lamp, desk: level.desk, fog: staged ? 0.5 : 1, flare: (calm ? 0.4 : 1) * THREE.MathUtils.smoothstep(lamp.intensity, glow.normal.power * 1.6, glow.bright.power) });
  world.fadeBlockers(camera.position, chest.copy(me.at).setY(me.at.y + 1), dt);
  if (deathScene.active && run.phase === "dying") {
    if (deathScene.update(dt, t, { camera, lamp, calm, power: death.light, falloff: death.falloff })) { run.to("dead"); if (fight?.on) lost(); else hud.end(run); }
  }
  focusOff = post.refocus(dt, tale.on ? chest.copy(tale.focus) : stage ? chest.copy(stage.focus) : rescue.on ? chest.copy(rescue.focus) : book?.on ? chest.copy(book.focus) : scares.focus ? chest.copy(scares.focus) : deathScene.active ? chest.copy(deathScene.focus) : chest.copy(duck.root.position).setY(duck.root.position.y + 1), t, calm ? 0 : fear, staged || fight?.on ? config.lens.death : 1);
  audio.listen(me.at, camera);
  hud.update(power, mode, run);
  hud.seek(run.phase === "play" && falling < 0 && power.charge < config.battery.seekAt && !(fight?.on && !fight.live) ? toBattery() : null);
  // The baked light belongs to the full desk, so it goes out when the desk is cleared for the last scene.
  const away = staged || fight?.on || tale.on || !!stage, moon = away ? 0 : room.moon * (1 - dusk);
  moonlight.tune(moon, away ? 0 : room.corners);
  setAir(moon);
  scene.environmentIntensity = deathScene.dark ? 0 : room.glint * (1 - dusk);
  hud.redden(calm ? 0 : deathScene.hit * 0.55);
  hud.skip((deathScene.canSkip && run.phase === "dying") || (run.phase === "play" && !!fight?.on && fight.canSkip) || (run.phase === "tale" && tale.canSkip) || triumph.canSkip || !!book?.canSkip);
  post.update(scare + (calm ? 0 : punch * 0.6), fear, run.phase === "play" ? 1 - THREE.MathUtils.smoothstep(power.charge, 4, 45) : 0, calm ? 0 : deathScene.hit);
}

// Which way something is, as you see it on screen
const onScreen = (dx, dz) => { const a = viewTurn(); return Math.atan2(dx * Math.cos(a) - dz * Math.sin(a), -dx * Math.sin(a) - dz * Math.cos(a)); };
function toBattery() { // null = there is none right now
  const cells = (fight?.on ? arenaCells : pickups).items.filter((i) => i.spot).map((i) => i.group.position), far = (p) => Math.hypot(p.x - me.at.x, p.z - me.at.z), p = cells.sort((p, q) => far(p) - far(q))[0];
  return p ? onScreen(p.x - me.at.x, p.z - me.at.z) : null;
}

// The switch, the lamp, the win and the death.
function story(dt, t) {
  const live = run.phase === "play" && falling < 0, inFight = !!fight?.on;
  near = live && !inFight && !book?.on ? items.nearest(me.at) : null;
  atSwitch = live && !inFight && !book?.on && Math.hypot(me.at.x - exit.x, me.at.z - exit.z) < finale.switchReach;
  if (live && inFight) { const h = fight.hint; hud.prompt(h?.words, h?.key); }
  else if (live && beasts.some((b) => b.hint)) { const h = beasts.find((b) => b.hint).hint; hud.prompt(h.words, h.key); }
  else if (live) hud.prompt(near ? `pick up the ${near.name}` : atSwitch ? level.exit.words ?? "press the lamp switch" : null);
  if (live && run.finale) {
    // Arrow points at the lamp as you see it on screen.
    hud.point(onScreen(exit.x - me.at.x, exit.z - me.at.z));
  }
  const ready = (live && !inFight && run.finale) || run.phase === "home", won = run.phase === "won", pulse = 0.6 + 0.4 * Math.sin(t * 6);
  switchLed.material.color.set(ready || won ? "#52ff80" : "#ff2a12").multiplyScalar(ready ? 1 + pulse * 2 : 1.6);
  switchLed.getWorldPosition(halo.position);
  halo.material.opacity = ready ? 0.25 + pulse * 0.3 : 0;

  lampOn = won ? Math.min(1, run.since < 0.5 && !calm ? (Math.sin(run.since * 60) > 0 ? 0.5 : 0.05) : lampOn + dt * 1.4) : 0;
  beam.intensity = lampOn * config.aftermath.lamp * (level.exit.beam?.power ?? 1);
  roomLight.intensity = lampOn * config.aftermath.room + (level.glow ?? 0) * (1 - scares.light);
  bulb.material.color.set("#ffe2b0").multiplyScalar(lampOn * 3);
  if (won) {
    // It is only a desk. Except the stapler turns to look.
    const s = world.find("stapler");
    if (s && run.since > 2.2 && run.since < 6 && s.body.isEnabled()) { world.lookAt(s, me.at, 0.55 * dt); beam.shadow.needsUpdate = true; }
    if (run.boss === undefined) { if (run.since > 4.6 && run.since - dt <= 4.6) hud.end(run, level.ending && { ...level.ending, rows: [["time", minutes(run.time)], ["batteries", `${run.batteries}`], ["quacks", `${run.quacks}`]] }); }
    else if (!run.told && run.since > config.aftermath.lit) { if (level.tale === false) { run.told = true; survived(); } else tellTale(); }
  }
  if (run.phase === "dying" && !deathScene.active && outFor > death.gutter) {
    audio.hush(false, 0.3);
    for (const b of beasts) if (b !== monsters.stapler) { b.reset(); b.draw(9, t); }
    const who = inFight ? level.boss.id : lastBite && run.time - bittenAt < death.bitten ? level.deaths?.[lastBite] ?? lastBite : level.killer ?? "hatchling"; // nobody near? Then the dark itself comes
    deathScene.start(who, me.at, viewTurn(), !settings.lessGore);
  }
}

// Fear: how close the nearest hunting thing is. Drives the heartbeat, the breathing and the shiver.
function mood(dt) {
  const live = run.phase === "play";
  let close = 0;
  if (live) for (const b of beasts) if (b.active) close = Math.max(close, 1 - Math.hypot(b.pos.x - me.at.x, b.pos.z - me.at.z) / 15);
  const boss = live && fight?.on;
  if (boss) close = 0.25;
  danger = damp(danger, Math.max(0, close), close > danger ? 4 : 0.7, dt);
  fear = damp(fear, live ? Math.min(1, danger * 1.2 + (safe > 0 ? 0.6 : 0) + (power.low ? 0.25 : 0)) : 0, 3, dt);
  breath.set(live && !scares.silent ? Math.max(0, danger - 0.2) * 0.55 : 0, 1 + danger * 0.7);
  const { phase } = run, calmly = phase === "title" || phase === "intro";
  music.update(dt, {
    on: live || calmly ? 1 : 0, tension: calmly ? 0.42 : scares.tension, danger: boss ? 0.9 : live ? danger : 0, silent: falling >= 0 || (boss ? fight.silent : live && scares.silent) || phase === "dying",
    chase: live && (boss ? fight.phase > 0 || (fight.live && fight.health < fight.full * 0.45) : run.finale || chased > 0) ? 1 : 0, hatchling: boss ? 1 : live ? scares.near : 0, burning: boss && fight.phase > 0 ? 1 : 0, pulse: live ? Math.max(danger, power.low ? 0.45 : 0) : 0,
    weak: live ? 1 - Math.min(1, power.charge / config.music.sagBelow) : 0,
  });
}

// Picture quality: Low to Ultra, from config.quality.
const SHARP = [2, 1.5, 1.25, 1, 0.8];
let sharp = 0, slowFor = 0;
onChange("quality", () => {
  const q = quality.now, limit = Math.min(q.pixels, devicePixelRatio);
  sharp = Math.max(0, SHARP.findIndex((s) => s <= limit));
  renderer.setPixelRatio(SHARP[sharp]);
  post.apply();
  dust.share(q.dust);
  beast.dress().catch((e) => console.warn("The Hatchling kept its old skin", e));
  for (const l of [lamp, beam]) { l.shadow.mapSize.setScalar(l === beam ? 2048 : q.shadow); l.shadow.map?.dispose(); l.shadow.map = null; l.shadow.needsUpdate = true; }
  scene.traverse((o) => { for (const m of [o.material ?? []].flat()) if (m.isMeshStandardMaterial) { if (m.userData.coat) m.clearcoat = q.coat * m.userData.coat; m.needsUpdate = true; } });
  clutter.thin();
  stains.sharpness(q.stains);
  spill?.apply(); gloss?.apply();
  (level.marble ? loadBench : loadDesk)(q.wood).catch((e) => console.warn("The desk photo did not load", e));
  moonlight.load(q.bake).catch(() => {});
  warmUp(); // new quality, new shaders
  resize();
});

// Slow computer? Trade a little sharpness for smooth movement. Never when the player picked the quality.
function keepSmooth(dt) {
  if (document.hidden || paused || quality.level !== quality.auto) return;
  slowFor = dt > 0.024 ? slowFor + dt : Math.max(0, slowFor - dt * 2);
  if (slowFor < 2.5 || sharp === SHARP.length - 1) return;
  slowFor = 0;
  renderer.setPixelRatio(SHARP[++sharp]);
  resize();
}

let last = performance.now(), owed = 0;
const advance = (dt) => {
  if (fight?.on && run.phase === "play") dt *= calm ? Math.max(0.5, fight.tempo) : fight.tempo; // slow motion
  owed += dt;
  while (owed >= STEP) { tick(); owed -= STEP; }
  draw(dt, owed / STEP);
};
renderer.setAnimationLoop((ms) => {
  const dt = Math.min(Math.max((ms - last) / 1000, 0.001), 0.1);
  last = ms;
  keepSmooth(dt);
  if (!paused) advance(dt);
  ready.before();
  gloss?.render();
  post.composer.render(dt);
  ready.after();
});

if (import.meta.env.DEV) window.game = { triumph, cheer, ready, greybox, warning, prize, rescue, showPrize, get perk() { return perk; }, get spent() { return spent; }, book, benchLife, kit, nav, growth, puddles, level, hazards, flame, gloss, duck, tale, rewards, nightfall, get falling() { return falling; }, toBoss, get fight() { return fight; }, get arenaCells() { return arenaCells; }, stains, beast, scares, music, post, menus, begin, pause, get paused() { return paused; }, get sharp() { return SHARP[sharp]; }, monsters, director, deathScene, audio, sense, nav, settings, stop: () => renderer.setAnimationLoop(null), get mode() { return mode; }, get fear() { return fear; }, advance, run, items, wake, interact, power, pickups, world, me, walker, setMode, scene, config, quality, choose, post, skinsReady, spill, clutter, moonlight, renderer, camera, composer: post.composer };
if (sessionStorage.getItem("duck-onward")) { sessionStorage.removeItem("duck-onward"); begin(); } // straight on from the level before
