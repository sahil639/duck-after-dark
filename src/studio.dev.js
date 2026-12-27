// Test helper. Photographs the night light duck in an empty black studio, from the same four sides as Sahil's pictures.
import * as THREE from "three";
import { config } from "./config.js";
const VIEWS = [[295.5, 0, 0, 528], [761, 30, 528, 1000], [1243, 90, 1000, 1470], [1707, 180, 1470, 2000]];
export async function studio(g, prefix, modes = ["off", "normal", "bright"], { save = "http://127.0.0.1:5199/", pitch = 2.2, fov = 14, floor = "#332e29", who = "night", base = 488, H = 612 } = {}) {
  g.stop();
  const { scene, camera, renderer, composer, duck, post } = g, W = 2000, U = config.ducks.night.tall / 343, L = config.look, F = config.air, G = config.glow;
  const lamp = scene.children.find((o) => o.isPointLight && o.castShadow), hidden = scene.children.filter((o) => o.visible && o !== duck.root && o !== lamp), keep = { ...L }, fog = { ...F };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: floor }));
  ground.receiveShadow = true;
  hidden.forEach((o) => (o.visible = false));
  const env = scene.environment, back = scene.background; scene.environment = null; scene.background = new THREE.Color(0);
  scene.add(ground);
  Object.assign(L, { grain: 0, grainWeak: 0, vignette: 0 }); F.fog = 0; F.dirt = 0; F.away = 0; // in here nothing is behind the duck, so nothing may fade
  duck.wear(who);
  renderer.setPixelRatio(1); composer.setSize(W, H, false);
  const page = Object.assign(document.createElement("canvas"), { width: W, height: H }), x = page.getContext("2d"), out = {};
  const still = { speed: 0, grounded: true, push: 0, vy: 0, side: 0 };
  for (const mode of modes) {
    for (const [cx, turn, from, to] of VIEWS) {
      duck.root.position.set(0, 0, 0); duck.root.rotation.set(0, 0, 0);
      duck.animate(1e-5, 0, { ...still, speed: 1 }, config.duck, 0); // so it does not get bored and look away
      for (let i = 0; i < 70 || duck.blinking; i++) duck.animate(1 / 60, 0, still, config.duck, 0);
      const a = THREE.MathUtils.degToRad(-turn), e = THREE.MathUtils.degToRad(pitch), far = (H * U) / 2 / Math.tan(THREE.MathUtils.degToRad(fov / 2)), mid = new THREE.Vector3(0, (base - H / 2) * U, 0);
      camera.fov = fov; camera.aspect = W / H; camera.position.set(Math.sin(a) * Math.cos(e) * far, mid.y + Math.sin(e) * far, Math.cos(a) * Math.cos(e) * far); camera.lookAt(mid);
      camera.setViewOffset(W, H, W / 2 - cx, 0, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
      duck.setGlow(G[mode].body, mode === "off" ? 1 : 0, new THREE.Color(1, 1, 1));
      lamp.color.set(config.ducks.night.color); lamp.intensity = G[mode].power * (config.ducks.night.power[mode] ?? 1); lamp.distance = G[mode].radius; lamp.position.set(0, config.ducks.night.height, 0);
      post.update(0, 0, 0); post.refocus(1, mid, 0, 0, 0);
      composer.render(1 / 60);
      x.drawImage(renderer.domElement, from, 0, to - from, H, from, 0, to - from, H);
    }
    const blob = await new Promise((r) => page.toBlob(r)); out[mode] = (await fetch(`${save}${prefix}-${mode}`, { method: "POST", body: blob })).status;
  }
  camera.clearViewOffset(); Object.assign(L, keep); Object.assign(F, fog); ground.removeFromParent(); hidden.forEach((o) => (o.visible = true)); scene.environment = env; scene.background = back;
  return out;
}

// Small pictures for the duck picker, also big close-ups. looks: [name, duck, mode, turn, frame height in duck heights, width, height]
export async function portraits(g, looks, save = "http://127.0.0.1:5199/") {
  g.stop();
  const { scene, camera, renderer, composer, duck, post } = g, L = config.look, F = config.air, G = config.glow, out = {};
  const lamp = scene.children.find((o) => o.isPointLight && o.castShadow), hidden = scene.children.filter((o) => o.visible && o !== duck.root && o !== lamp), keep = { ...L }, fog = { ...F }, env = scene.environment, back = scene.background;
  hidden.forEach((o) => (o.visible = false)); scene.environment = null; scene.background = new THREE.Color(0); Object.assign(L, { grain: 0, grainWeak: 0, vignette: 0 }); Object.assign(F, { fog: 0, dirt: 0, away: 0 });
  renderer.setPixelRatio(1);
  for (const [name, who, mode, turn, size, w, h, high = 0.88] of looks) {
    duck.wear(who); composer.setSize(w, h, false);
    duck.root.position.set(0, 0, 0); duck.root.rotation.set(0, 0, 0);
    duck.animate(1e-5, 0, { speed: 1, grounded: true, push: 0, vy: 0, side: 0 }, config.duck, 0);
    for (let i = 0; i < 70 || duck.blinking; i++) duck.animate(1 / 60, 0, { speed: 0, grounded: true, push: 0, vy: 0, side: 0 }, config.duck, 0);
    const a = THREE.MathUtils.degToRad(turn), far = (1.8 * size) / 2 / Math.tan(THREE.MathUtils.degToRad(8)), mid = new THREE.Vector3(0, high, 0);
    camera.fov = 16; camera.aspect = w / h; camera.position.set(Math.sin(a) * far, mid.y + far * 0.06, Math.cos(a) * far); camera.lookAt(mid); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
    duck.setGlow(G[mode].body, mode === "off" ? 1 : 0, new THREE.Color(1, 1, 1)); lamp.intensity = 0;
    post.update(0, 0, 0); post.refocus(1, mid, 0, 0, 0); composer.render(1 / 60);
    const blob = await new Promise((r) => renderer.domElement.toBlob(r)); out[name] = (await fetch(save + name, { method: "POST", body: blob })).status;
  }
  Object.assign(L, keep); Object.assign(F, fog); hidden.forEach((o) => (o.visible = true)); scene.environment = env; scene.background = back;
  return out;
}
