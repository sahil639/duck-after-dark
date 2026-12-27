// Test helper: close-up photos of anything on the desk. shots: { name, duck: [x, z], eye: [x, y, z], at: [x, y, z], mode, fov, w, h, room }
export async function look(g, prefix, shots, save = "http://127.0.0.1:5199/") {
  const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code })), tap = (c) => { key("keydown", c); key("keyup", c); }, out = {};
  g.stop(); g.renderer.setPixelRatio(1);
  if (g.run.phase === "title") { g.begin(); tap("Enter"); }
  g.deathScene.stop(); g.run.to("play"); tap("KeyR");
  for (const s of shots) {
    const { w = 1280, h = 720 } = s, c = g.camera;
    tap("Digit" + (s.mode ?? 2)); g.power.charge = 100;
    if (s.hide) g.duck.root.visible = false;
    g.walker.body.setTranslation({ x: s.duck[0], y: s.duck[2] ?? 0.1, z: s.duck[1] }, true); g.walker.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    for (let i = 0; i < 90; i++) { for (const b of Object.values(g.monsters)) b.reset(); g.advance(1 / 60); }
    const l = g.scene.children.find((o) => o.isPointLight && o.castShadow); for (let i = 0; i < 60 && l.intensity < 60 && s.mode !== 1; i++) g.advance(1 / 60);
    const p = c.position.clone(), q = c.quaternion.clone(), f = c.fov, keep = [];
    if (s.room) { l.position.set(...s.room); l.intensity = 900 * (s.bright ?? 1); l.distance = 90; l.color.set("#fff1dc"); }
    c.aspect = w / h; g.composer.setSize(w, h, false); c.position.set(...s.eye); c.fov = s.fov ?? 26; c.lookAt(...s.at); c.updateProjectionMatrix(); c.updateMatrixWorld();
    g.post.refocus(1, c.position.clone().set(...s.at), 0, 0, 0.15);
    g.composer.render(1 / 60);
    const b = await new Promise((r) => g.renderer.domElement.toBlob(r)); out[s.name] = (await fetch(save + prefix + "-" + s.name, { method: "POST", body: b })).status;
    c.position.copy(p); c.quaternion.copy(q); c.fov = f; g.duck.root.visible = true;
  }
  return out;
}
export const DESK = [
  { name: "board", duck: [-4.6, 7.2], eye: [-1, 10.5, 12.5], at: [-1, 0.4, 4.2], room: [-7, 9, 9], hide: true },
  { name: "keys", duck: [-3.2, 7.3], eye: [-5.6, 3.6, 8.6], at: [-3.6, 0.5, 4.2] },
  { name: "space", duck: [-2.6, 5, 1], eye: [-1.2, 2.6, 9.4], at: [-2.4, 0.9, 4.6] },
  { name: "mouse", duck: [5.2, 2.6], eye: [3.9, 3, 9.4], at: [7.2, 0.5, 4.8] },
  { name: "mousedark", duck: [-20, 12], eye: [4.2, 2.6, 9], at: [7.5, 0.4, 4.7], mode: 1 },
  { name: "play", duck: [-1.6, 4.6, 1], eye: [6, 9.5, 19], at: [0, 0.6, 5], fov: 28 },
  { name: "mousetop", duck: [5, 7], eye: [7.9, 8, 7], at: [7.6, 0.4, 4.7], room: [4, 7, 9], hide: true },
];
export const HORROR = [
  { name: "top", duck: [-3, 9.5], eye: [0, 41, 10], at: [0, 0, 0.5], fov: 48, room: [0, 22, 6], bright: 4, hide: true },
  { name: "books", duck: [-14.4, -3.6], eye: [-6.5, 9.5, 3], at: [-16.4, 1.2, -6.8], fov: 27 },
  { name: "bookslit", duck: [-3, 9.5], eye: [-15.5, 13, -1], at: [-17.2, 1, -7.4], fov: 30, room: [-10, 10, 2], hide: true },
  { name: "open", duck: [-7.6, -5.2], eye: [-8.6, 6.4, -2], at: [-9.2, 0.3, -8.4], fov: 34 },
  { name: "blood", duck: [-13.4, 8.4], eye: [-9.5, 7, 16.5], at: [-14, 0.3, 7.6], fov: 34, mode: 3 },
  { name: "keysblood", duck: [-3.4, 7.4], eye: [-1.5, 5.4, 11.5], at: [-1.6, 0.5, 4.6], fov: 34 },
  { name: "play", duck: [-3, 9.5], eye: [6, 16, 26], at: [-4, 0.6, 7], fov: 30, mode: 3 },
];
// All covers next to each other
export async function covers(save = "http://127.0.0.1:5199/") {
  const { BOOKS, coverMaps } = await import("/src/world/covers.js"), c = document.createElement("canvas"), x = c.getContext("2d");
  c.width = 2100; c.height = 1270;
  Object.keys(BOOKS).forEach((id, i) => x.drawImage(coverMaps(id).map.image, (i % 5) * 420, (i / 5 | 0) * 635, 415, 630));
  return (await fetch(save + "covers", { method: "POST", body: await new Promise((r) => c.toBlob(r)) })).status;
}
// The desk from above, a few runs, plus the raw map of the last one
export async function runs(g, n = 3, save = "http://127.0.0.1:5199/") {
  const out = [];
  for (let i = 0; i < n; i++) { await look(g, "run" + i, [HORROR[0]], save); out.push(g.stains.list.length); }
  await fetch(save + "map", { method: "POST", body: await new Promise((r) => g.stains.sheet.toBlob(r)) });
  return out;
}
