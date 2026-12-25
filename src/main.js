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
import { createItems } from "./world/items.js";
import { createDust } from "./world/dust.js";
import { drawNote, polaroid } from "./world/art.js";
import { createRun } from "./game/run.js";
import { image, loadModels } from "./core/slots.js";
import "@fontsource/reenie-beanie/400.css";
import { createPost } from "./render/post.js";
import { createAudio } from "./core/audio.js";
import { settings, onChange } from "./core/settings.js";
import { api } from "./core/api.js";
import { createMenus } from "./ui/menus.js";
import { createCaptions } from "./ui/captions.js";
import { createNav } from "./monsters/nav.js";
import { createStapler } from "./monsters/stapler.js";
import { createCrawler } from "./monsters/crawler.js";
import { createPostits } from "./monsters/postits.js";
import { faceMaps } from "./monsters/models.js";
import { createDirector } from "./game/director.js";
import { createDeath } from "./game/death.js";
import { RAPIER } from "./core/physics.js";
import level from "./levels/late-shift.js";

const { camera: cam, duck: feel, glow, look, battery, pickup, finale, death } = config;
let calm = settings.lessFlash;
const { degToRad, damp } = THREE.MathUtils;

const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector("#game"), antialias: false, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#000");
const camera = new THREE.PerspectiveCamera(cam.fov, 1, 1, 120);
const post = createPost(renderer, scene, camera, look);

const [physics, notePaper, photo, faceArt] = await Promise.all([
  createPhysics(config.world.gravity), image("note"), image("polaroid"),
  Promise.all(Array.from({ length: 8 }, (_, i) => image(`faces/face-0${i + 1}`))), loadModels(),
  document.fonts.load('40px "Reenie Beanie"'), document.fonts.load('700 40px "Geist Mono"'),
]);

// One sticky note, shown both on screen and on the desk.
const noteCanvas = Object.assign(document.createElement("canvas"), { width: 1024, height: 1024 });
const noteMap = new THREE.CanvasTexture(noteCanvas);
noteMap.colorSpace = THREE.SRGBColorSpace;
noteMap.anisotropy = 8;
const run = createRun();
const paintNote = () => { drawNote(noteCanvas.getContext("2d"), 1024, run.list, run.found, notePaper); noteMap.needsUpdate = true; };

const extras = { noteMap, photo: polaroid(photo) };
const world = buildLevel(level, physics, extras);
const duck = createDuck();
const walker = createController(physics, level.spawn, feel);
const power = createBattery(battery, pickup);
physics.step(); // lets batteries and objects see what is on the desk
const pickups = createPickups(level, pickup, world);
const items = createItems(level, config.items, world, extras);
const dust = createDust(config.world.dust);
const audio = createAudio(config.sound);
const hud = createHud({ onStart: () => wake(), onRetry: () => restart() });
scene.add(world.root, duck.root, pickups.root, items.root, dust.points);

// The desk lamp: dark until the switch is pressed.
const deskLamp = world.find("lamp").group;
const [bulb, rocker, switchLed] = ["bulb", "switch", "led"].map((n) => deskLamp.getObjectByName(n));
const beam = new THREE.SpotLight("#ffe2b0", 0, 0, 1.15, 0.7, 1);
beam.position.set(12.8, 11.2, -8);
beam.target.position.set(2, 0, 1);
beam.castShadow = true;
beam.shadow.mapSize.set(2048, 2048);
beam.shadow.bias = -0.0005;
beam.shadow.normalBias = 0.05;
beam.shadow.autoUpdate = false;
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: "#52ff80", blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0 }));
halo.scale.setScalar(5);
scene.add(beam, beam.target, halo);

// The monsters
const nav = createNav(level, physics, walker.body);
nav.ignore.add(world.find("stapler").body.handle);
const faces = faceMaps(faceArt), kit = { level, world, nav, audio, items, scene, faces };
const monsters = { stapler: createStapler(config.stapler, kit), crawler: createCrawler(config.crawler, kit), postits: createPostits(config.postits, kit) };
const beasts = Object.values(monsters);
const director = createDirector(config.pace, { world, audio, hud, scene, postits: monsters.postits });
const ringMark = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ringArt(), color: "#ffd9a0", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
scene.add(ringMark);
let staged = false; // while the death scene plays, the desk is cleared
const stageDesk = (on) => { staged = on; world.props.forEach((p) => { if (on) { p.wasSeen = p.group.visible; p.group.visible = false; } else if (p.wasSeen !== undefined) p.group.visible = p.wasSeen; }); };
const deathScene = createDeath({ scene, duck, world, audio, faces, hide: stageDesk });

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
lamp.shadow.mapSize.set(1024, 1024);
lamp.shadow.camera.near = 0.3;
lamp.shadow.bias = -0.002;
lamp.shadow.normalBias = 0.04;
const workLights = new THREE.HemisphereLight("#fff", "#998", 0);
scene.add(lamp, workLights);

const me = walker.state;
const want = new THREE.Vector3(), focus = me.pos.clone(), aim = new THREE.Vector3(), chest = new THREE.Vector3();
let looked = 0, paused = false; // how far the mouse has turned the view
const viewTurn = () => degToRad(cam.turn) + looked;
let mode = "off", working = false, scareKick = 0, lampOn = 0, clueGlow = 0, near = null, atSwitch = false;
let scare = 0, isOff = 0, shake = 0, punch = 0, shot = 0.72, pullBack = 0, outFor = 0, clock = 0;
let lastFlicker = 1, ping = 0, quackIn = 0, safe = 0, lastBite = null, danger = 0, fear = 0, beatIn = 0, stepIn = 0, noises = [];
const drone = audio.loop("drone", { echo: 0 }), breath = audio.loop("breath", { echo: 0 }), sight = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
const now = { ...glow.off };
const exit = new THREE.Vector3(level.exit.at[0], 0, level.exit.at[1]), deskMiddle = new THREE.Vector3(0, 1, -0.5);

const labels = [...document.querySelectorAll(".keys span")];
const paintKeys = () => {
  const state = { 1: mode === "off", 2: mode === "normal", 3: mode === "bright", L: working };
  labels.forEach((el) => el.classList.toggle("on", !!state[el.querySelector("kbd").textContent]));
};
const setMode = (m) => { if (run.phase === "play" && !paused) { if (m !== mode) audio.play("click", { gain: 0.25, rate: m === "bright" ? 1.5 : 1, echo: 0.2 }); mode = m; paintKeys(); } };
// Everything a monster knows about you
const sense = {
  duck: me, exit,
  get view() { return viewTurn(); },
  get mode() { return mode; }, get noises() { return noises; }, get finale() { return run.finale; }, get awake() { return director.awake; },
  // Is this spot in the duck's light, with nothing in the way?
  lit(p) {
    // A dying battery shrinks your safe circle, and every flicker is a chance for them to move.
    const reach = Math.max(mode === "off" || (power.low && lastFlicker < 0.3) ? 0 : glow[mode].radius * 0.64 * power.strength, ping > 0.35 ? config.quack.reach : 0);
    const from = sight.origin, to = sight.dir;
    from.x = me.pos.x; from.y = me.pos.y + glow.height; from.z = me.pos.z;
    to.x = p.x - from.x; to.y = p.y + 1.2 - from.y; to.z = p.z - from.z;
    const far = Math.hypot(to.x, to.y, to.z);
    if (far > reach) return false;
    return !physics.castRay(sight, 0.93, true, undefined, undefined, undefined, walker.body);
  },
  heard() { scareKick = Math.max(scareKick, 0.3); },
  hurt(kind, amount, from) {
    if (safe > 0 || run.phase !== "play") return false;
    safe = config.hurt.safe;
    lastBite = kind;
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
function quack() {
  if (run.phase !== "play" || paused || quackIn > 0) return;
  quackIn = config.quack.wait;
  ping = 1;
  run.quacks++;
  duck.quack();
  audio.play(Math.random() < 0.6 ? "quack-1" : "quack-2", { gain: 0.9, echo: 1.2, rate: 1.05, spread: 0.12 });
  noises.push({ x: me.pos.x, z: me.pos.z, loud: config.noise.quack });
}
const deal = () => { // shuffle a fresh set of objects
  deathScene.stop();
  audio.hush(false);
  noises = []; ping = quackIn = safe = danger = fear = looked = 0; lastBite = null;
  walker.reset(); world.reset(); physics.step(); pickups.reset(); items.reset(); power.reset();
  run.reset(items.list);
  nav.rescan();
  beasts.forEach((b) => b.reset());
  director.reset();
  hud.setList(run.list);
  paintNote();
  focus.copy(me.pos);
  shake = punch = outFor = lampOn = scareKick = 0;
  beam.intensity = 0;
  rocker.rotation.x = 0.2;
};
const wake = () => {
  if (run.phase !== "intro") return;
  hud.note(null);
  audio.unlock();
  audio.play("switch", { gain: 0.5, delay: 0.05 });
  run.to("play");
  setMode("normal");
  run.ticket = api.start();
  duck.bounce(5);
  document.activeElement?.blur();
};
const restart = () => {
  if (run.phase === "intro" || run.phase === "title" || menus.busy) return;
  pause(false);
  deal();
  run.ticket = api.start();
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
  onPlay: begin, onResume: () => pause(false), onRestart: restart, onEscape: () => pause(!paused), result: () => run,
  onClick: () => { audio.unlock(); audio.play("click", { gain: 0.4, rate: 1.2, echo: 0.2 }); },
});
const NUMBERS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
function interact() {
  if (run.phase !== "play" || paused) return;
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
    if (run.finale) { hud.say("that's all of them. now RUN.", 3.5); audio.play("sting", { gain: 0.9, rate: 0.8, echo: 1 }); scareKick = 1; shake = 0.4; }
    else if (near.cursed) { hud.say("you should not have touched that.", 3); audio.play("sting", { gain: 0.7, rate: 0.6 }); monsters.postits.call(3, me.pos); scareKick = 1.4; shake = 0.35; }
    else hud.say(`${NUMBERS[run.left] ?? run.left} left`, 1.6);
  } else if (atSwitch) {
    if (!run.finale) return hud.say(`not yet. ${NUMBERS[run.left] ?? run.left} left.`, 2);
    win();
  }
}
function win() {
  run.to("won");
  menus.fresh();
  hud.quiet();
  hud.prompt(null);
  rocker.rotation.x = -0.2;
  audio.play("switch", { gain: 1 });
  audio.play("warm", { gain: 0.5, delay: 0.5, spread: 0 });
  monsters.stapler.sleep(); monsters.crawler.reset(); monsters.postits.reset();
  beam.shadow.needsUpdate = true;
  shake = 0.25;
  duck.bounce(6);
}

onPress("Digit1", () => setMode("off"));
onPress("Digit2", () => setMode("normal"));
onPress("Digit3", () => setMode("bright"));
onPress("Space", () => run.phase === "play" && !paused && walker.hop());
onPress("KeyE", interact);
onPress("Enter", wake);
onPress("KeyR", restart);
onPress("KeyQ", quack);
onPress("KeyM", () => hud.say(audio.mute() ? "sound off" : "sound on", 1.2));
for (const e of ["pointerdown", "keydown"]) addEventListener(e, () => audio.unlock());
document.addEventListener("visibilitychange", () => { if (document.hidden) { pause(true); audio.ctx.suspend(); } else audio.unlock(); });
addEventListener("blur", () => pause(true));

onChange("volume", (v) => audio.setVolume((v / 100) ** 1.6)); // ears hear quiet changes better than loud ones
onChange("lessFlash", (v) => { calm = v; document.body.toggleAttribute("data-calm", v); });
const captions = createCaptions(document.querySelector(".captions"), audio.side);
audio.onSound = captions.hear;
onChange("subtitles", captions.toggle);

// Drag to look around the desk
let dragging = false;
renderer.domElement.addEventListener("pointerdown", (e) => { dragging = true; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener("pointermove", (e) => { if (dragging && !paused && run.phase === "play") looked -= e.movementX * settings.mouse * 0.00012; });
for (const e of ["pointerup", "pointercancel"]) renderer.domElement.addEventListener(e, () => { dragging = false; });

const dev = import.meta.env.DEV;
if (!dev) document.querySelectorAll(".dev").forEach((el) => el.remove());
if (dev) onPress("KeyL", () => { working = !working; paintKeys(); });
deal();
run.to("title");
menus.show("title");
paintKeys();

// Designer sliders, loaded only when asked for.
let gui;
if (dev) onPress("KeyT", async () => {
  if (gui) return gui._hidden ? gui.show() : gui.hide();
  const { default: GUI } = await import("three/addons/libs/lil-gui.module.min.js");
  gui = new GUI({ title: "Sliders" });
  const c = gui.addFolder("Camera");
  c.add(cam, "distance", 12, 50); c.add(cam, "height", 20, 85); c.add(cam, "turn", -90, 90); c.add(cam, "fov", 15, 60); c.add(cam, "follow", 1, 12);
  const l = gui.addFolder("Light");
  l.add(glow.normal, "radius", 3, 25).name("normal radius"); l.add(glow.normal, "power", 5, 150).name("normal power");
  l.add(glow.bright, "radius", 8, 45).name("bright radius"); l.add(glow.bright, "power", 20, 400).name("bright power");
  l.add(glow, "height", 0.8, 5); l.add(glow, "softness", 0, 12); l.addColor(glow, "color");
  const k = gui.addFolder("Look");
  k.add(look, "bloom", 0, 3); k.add(look, "grain", 0, 0.5); k.add(look, "vignette", 0, 1);
  const d = gui.addFolder("Duck");
  d.add(feel, "speed", 2, 14); d.add(feel, "waddle", 0, 0.5);
  d.add(feel, "sprint", 1, 3); d.add(feel, "accel", 1, 15); d.add(feel, "brake", 1, 15); d.add(feel, "hop", 6, 20); d.add(feel, "flap", 0, 18);
  const b = gui.addFolder("Battery");
  b.add(battery.drain, "normal", 0, 6).name("normal drain"); b.add(battery.drain, "bright", 0, 20).name("bright drain"); b.add(battery, "sprintDrain", 0, 10).name("sprint drain");
  b.add(pickup, "boostTime", 0, 8).name("boost seconds"); b.add(pickup, "boostSpeed", 1, 3).name("boost speed"); b.add(pickup, "flash", 0, 500).name("light burst");
  gui.add({ copy: () => navigator.clipboard.writeText(JSON.stringify(config, null, 2)) }, "copy").name("Copy my settings");
});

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
  if (power.out) return outFor < 0.9 && !calm && Math.sin(outFor * 38) > 0.2 ? 0.5 * (1 - outFor) : 0;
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
  if (!live) want.set(0, 0, 0);
  const running = sprinting() && want.lengthSq() > 0;
  const speed = feel.speed * (running ? feel.sprint : 1) * (power.boost > 0 ? pickup.boostSpeed : 1);
  world.beforeStep();
  walker.step(STEP, want, speed, duck.phase);
  physics.step();
  walker.afterStep();
  quackIn -= STEP;
  safe = Math.max(0, safe - STEP);
  if (live) {
    if (running && me.grounded) noises.push({ x: me.pos.x, z: me.pos.z, loud: config.noise.sprint });
    if (me.grounded && me.speed > 1.5) {
      stepIn -= STEP * me.speed;
      if (stepIn < 0) { audio.play("step", { gain: running ? 0.5 : 0.22, rate: running ? 1 : 1.25, spread: 0.2, echo: 0.3 }); stepIn = 1.55; }
    }
    nav.update();
    director.step(STEP, sense, run);
    for (const b of beasts) b.step(STEP, sense);
    noises = [];
    run.time += STEP;
    power.step(STEP, mode, running, run.finale ? finale.drain : 1);
    if (power.out) { run.to("dying"); outFor = 0; mode = "off"; paintKeys(); hud.prompt(null); hud.quiet(); audio.play("crackle", { gain: 0.8 }); audio.hush(true, 0.35); }
  }
  run.since += STEP;
  for (const e of walker.takeEvents()) {
    if (e.type === "hop") { duck.bounce(4.5); audio.play("whoosh", { gain: 0.18, rate: 1.5 }); }
    if (e.type === "flap") { duck.bounce(3); duck.flap(); audio.play("whoosh", { gain: 0.32, rate: 1.9 }); audio.play("whoosh", { gain: 0.25, rate: 2.2, delay: 0.12 }); }
    if (e.type === "land") { audio.play("bump", { gain: Math.min(0.6, e.force / 28) }); if (live && e.force > 8) noises.push({ x: me.pos.x, z: me.pos.z, loud: config.noise.land }); duck.bounce(-Math.min(e.force * 0.38, 6)); shake = Math.max(shake, Math.min(e.force / 60, 0.35)); }
  }
}

function draw(dt, blend) {
  clock += dt;
  const t = clock, a = viewTurn();
  walker.draw(blend);
  world.draw(blend);
  if (power.out) outFor += dt;
  scareKick = Math.max(0, scareKick - dt);
  pickups.root.visible = items.root.visible = run.phase !== "intro" && run.phase !== "title" && !staged;
  if (run.phase === "play" || run.phase === "won") { for (const b of beasts) b.draw(dt, t); }
  director.draw(dt, t, calm);

  if (run.phase === "play" && pickups.update(dt, t, me.at)) {
    power.refill();
    run.batteries++;
    hud.zap();
    audio.play("zap", { gain: 0.7 });
    duck.bounce(6);
    shake = 0.5;
    punch = 1;
  }
  duck.root.position.copy(me.at);
  duck.root.rotation.y = me.heading;
  mood(dt);
  duck.animate(dt, t, me, feel, fear);
  world.pressKeys(me.at, dt);

  const seen = run.phase === "title" ? "normal" : mode, target = glow[seen];
  for (const k of ["radius", "power", "body"]) now[k] = damp(now[k], target[k], glow.fade, dt);
  isOff = damp(isOff, seen === "off" ? 1 : 0, glow.fade, dt);
  scare = damp(scare, scareKick > 0 ? 1 : power.out ? 0.6 : 0, 5, dt);
  lastFlicker = flicker(t);
  const f = lastFlicker * power.strength, burst = power.flash * (calm ? 0.25 : 1);
  ping = Math.max(0, ping - dt * 1.5);
  const sonar = power.out ? 0 : ping * ping * (calm ? 0.4 : 1);
  duck.setGlow(power.out ? f : now.body * f + burst * 0.5 + sonar * 0.7, isOff);
  ringMark.position.set(me.at.x, me.at.y + 0.08, me.at.z);
  ringMark.scale.setScalar(1 + (1 - ping) * config.quack.reach);
  ringMark.material.opacity = ping * 0.5;
  ringMark.visible = ping > 0;
  lamp.color.set(glow.color);
  lamp.intensity = (power.out ? glow.normal.power : now.power) * f + burst * pickup.flash + sonar * config.quack.power;
  lamp.distance = power.out ? glow.normal.radius : Math.max(now.radius, ping > 0 ? config.quack.reach * Math.min(1, ping * 2) : 0) + burst * 40;
  lamp.decay = glow.falloff;
  lamp.shadow.radius = glow.softness;
  lamp.position.set(me.at.x, me.at.y + glow.height, me.at.z);
  story(dt, t);
  items.update(dt, t, me.at, lamp.distance);
  dust.update(t, me.at, lamp.distance, Math.min(1, lamp.intensity / 20));
  clueGlow = damp(clueGlow, mode === "bright" && !power.out ? 1 : 0, 3, dt);
  world.showClues(clueGlow);

  // Camera: chases the duck, drifts back at speed, kicks on impacts.
  aim.copy(me.at).addScaledVector(me.vel, cam.lookAhead / feel.speed);
  aim.y = me.at.y * 0.6;
  let zoom = 1, ease = cam.follow;
  if (run.phase === "won") { aim.copy(deskMiddle); zoom = 2.35; ease = 1.3; }
  if (run.phase === "intro") { zoom = 0.72; aim.x += 2.4; aim.z -= 1.7; }
  if (run.phase === "title") { zoom = 0.62; aim.x -= Math.cos(a) * 2.3; aim.z += Math.sin(a) * 2.3; }
  if (run.phase === "dying") zoom = 0.8;
  shot = damp(shot, zoom, run.phase === "won" ? 1.1 : 2.2, dt);
  focus.lerp(aim, 1 - Math.exp(-ease * dt));
  pullBack = damp(pullBack, Math.max(0, me.speed / feel.speed - 1), 3, dt);
  shake *= Math.exp(-7 * dt);
  punch *= Math.exp(-5 * dt);
  const e = degToRad(cam.height), far = cam.distance * shot * (1 + pullBack * 0.1), r = far * Math.cos(e);
  const jolt = calm ? 0 : shake * look.shake;
  camera.position.set(focus.x + Math.sin(a) * r + Math.sin(t * 61) * jolt, focus.y + 0.8 + far * Math.sin(e) + Math.sin(t * 73) * jolt, focus.z + Math.cos(a) * r);
  camera.lookAt(focus.x, focus.y + 0.8, focus.z);
  const fov = cam.fov + (calm ? 0 : punch * 5);
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  world.fadeBlockers(camera.position, chest.copy(me.at).setY(me.at.y + 1), dt);
  if (deathScene.active && run.phase === "dying") {
    if (deathScene.update(dt, t, { camera, lamp, calm })) { run.to("dead"); hud.end(run); }
  }
  audio.listen(me.at, camera);
  hud.update(power, mode, run);
  post.update(scare + (calm ? 0 : punch * 0.6));
}

// The switch, the lamp, the win and the death.
function story(dt, t) {
  const live = run.phase === "play";
  near = live ? items.nearest(me.at) : null;
  atSwitch = live && Math.hypot(me.at.x - exit.x, me.at.z - exit.z) < finale.switchReach;
  if (live) hud.prompt(near ? `pick up the ${near.name}` : atSwitch ? "press the lamp switch" : null);
  if (live && run.finale) {
    // Arrow points at the lamp as you see it on screen.
    const a = viewTurn(), dx = exit.x - me.at.x, dz = exit.z - me.at.z;
    hud.point(Math.atan2(dx * Math.cos(a) - dz * Math.sin(a), -dx * Math.sin(a) - dz * Math.cos(a)));
  }
  const ready = live && run.finale, won = run.phase === "won", pulse = 0.6 + 0.4 * Math.sin(t * 6);
  switchLed.material.color.set(ready || won ? "#52ff80" : "#ff2a12").multiplyScalar(ready ? 1 + pulse * 2 : 1.6);
  switchLed.getWorldPosition(halo.position);
  halo.material.opacity = ready ? 0.25 + pulse * 0.3 : 0;

  lampOn = won ? Math.min(1, run.since < 0.5 && !calm ? (Math.sin(run.since * 60) > 0 ? 0.5 : 0.05) : lampOn + dt * 1.4) : 0;
  beam.intensity = lampOn * 95;
  workLights.intensity = working ? 2.2 : lampOn * 0.75;
  bulb.material.color.set("#ffe2b0").multiplyScalar(lampOn * 3);
  if (won) {
    // It is only a desk. Except the stapler turns to look.
    const s = world.find("stapler");
    if (run.since > 2.2 && run.since < 6 && s.body.isEnabled()) { world.lookAt(s, me.at, 0.55 * dt); beam.shadow.needsUpdate = true; }
    if (run.since > 4.6 && run.since - dt <= 4.6) hud.end(run);
  }
  if (run.phase === "dying" && !deathScene.active && outFor > 0.9 + death.silence) {
    audio.hush(false, 0.3);
    monsters.crawler.reset(); monsters.postits.reset();
    monsters.crawler.draw(0, t); monsters.postits.draw(9, t);
    deathScene.start(lastBite ?? ["stapler", "crawler", "postits"][Math.floor(Math.random() * 3)], me.at, viewTurn(), !settings.lessGore);
  }
}

// Fear: how close the nearest hunting thing is. Drives the heartbeat, the breathing and the shiver.
function mood(dt) {
  const live = run.phase === "play";
  let close = 0;
  if (live) for (const b of beasts) if (b.active) close = Math.max(close, 1 - Math.hypot(b.pos.x - me.at.x, b.pos.z - me.at.z) / 15);
  danger = damp(danger, Math.max(0, close), close > danger ? 4 : 0.7, dt);
  fear = damp(fear, live ? Math.min(1, danger * 1.2 + (safe > 0 ? 0.6 : 0) + (power.low ? 0.25 : 0)) : 0, 3, dt);
  const pulse = Math.max(danger, live && power.low ? 0.45 : 0);
  beatIn -= dt;
  if (live && pulse > 0.12 && beatIn < 0) {
    audio.play("thump", { gain: 0.25 + pulse * 0.75, spread: 0.02, echo: 0 });
    audio.play("thump", { gain: 0.15 + pulse * 0.5, rate: 0.85, delay: 0.17, spread: 0.02, echo: 0 });
    beatIn = 1.15 - pulse * 0.7;
  }
  breath.set(live ? Math.max(0, danger - 0.2) * 0.55 : 0, 1 + danger * 0.7);
  drone.set(live ? 0.12 + director.heat * 0.16 + danger * 0.1 : run.phase === "dying" ? 0.2 : run.phase === "intro" || run.phase === "title" ? 0.12 : 0, 1);
}

// Slow computer? Trade a little sharpness for smooth movement.
const SHARP = [1.5, 1.25, 1, 0.8];
let sharp = SHARP.findIndex((s) => s <= devicePixelRatio), slowFor = 0;
if (sharp < 0) sharp = SHARP.length - 1;
function keepSmooth(dt) {
  if (document.hidden || paused) return;
  slowFor = dt > 0.024 ? slowFor + dt : Math.max(0, slowFor - dt * 2);
  if (slowFor < 2.5 || sharp === SHARP.length - 1) return;
  slowFor = 0;
  renderer.setPixelRatio(SHARP[++sharp]);
  resize();
}

let last = performance.now(), owed = 0;
const advance = (dt) => {
  owed += dt;
  while (owed >= STEP) { tick(); owed -= STEP; }
  draw(dt, owed / STEP);
};
renderer.setAnimationLoop((ms) => {
  const dt = Math.min(Math.max((ms - last) / 1000, 0.001), 0.1);
  last = ms;
  keepSmooth(dt);
  if (!paused) advance(dt);
  post.composer.render(dt);
});

if (import.meta.env.DEV) window.game = { menus, begin, pause, get paused() { return paused; }, get sharp() { return SHARP[sharp]; }, monsters, director, deathScene, audio, sense, nav, settings, stop: () => renderer.setAnimationLoop(null), get mode() { return mode; }, get fear() { return fear; }, advance, run, items, wake, interact, power, pickups, world, me, walker, setMode, renderer, camera, composer: post.composer };
