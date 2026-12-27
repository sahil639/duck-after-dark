// Test helper: close-up photos of the duck while it walks, sprints, hops and glows on the real desk.
export async function walkshots(g, prefix, save = "http://127.0.0.1:5199/") {
  const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code })), out = {};
  g.stop();
  g.renderer.setPixelRatio(1); g.camera.aspect = 1; g.composer.setSize(700, 700, false);
  if (g.run.phase === "title") { g.begin(); key("keydown", "Enter"); key("keyup", "Enter"); }
  g.deathScene.stop(); g.run.to("play"); key("keydown", "KeyR"); key("keyup", "KeyR");
  const calm = () => { g.monsters.crawler.reset(); g.monsters.postits.reset(); g.monsters.stapler.reset(); };
  const go = (n) => { for (let i = 0; i < n; i++) { calm(); g.advance(1 / 60); } };
  const snap = async (name) => {
    const c = g.camera, p = c.position.clone(), q = c.quaternion.clone(), f = c.fov, d = g.duck.root.position;
    c.position.set(d.x + 3.6, d.y + 2.6, d.z + 6.4); c.fov = 24; c.lookAt(d.x, d.y + 0.85, d.z); c.updateProjectionMatrix(); c.updateMatrixWorld();
    g.post.refocus(1, d.clone().setY(d.y + 1), 0, 0, 0);
    g.composer.render(1 / 60);
    const b = await new Promise((r) => g.renderer.domElement.toBlob(r)); out[name] = (await fetch(save + prefix + "-" + name, { method: "POST", body: b })).status;
    c.position.copy(p); c.quaternion.copy(q); c.fov = f; c.updateProjectionMatrix();
  };
  const at = (x, z) => { g.walker.body.setTranslation({ x, y: 0.1, z }, true); g.walker.body.setLinvel({ x: 0, y: 0, z: 0 }, true); };
  const mode = (n) => { key("keydown", "Digit" + n); key("keyup", "Digit" + n); };
  at(-3, 9.5);
  mode(1); go(60); await snap("sit-off");
  mode(2); go(60); await snap("sit-normal");
  mode(3); go(60); await snap("sit-bright");
  mode(2); go(30); key("keydown", "KeyD"); go(26); await snap("walk-1"); go(5); await snap("walk-2"); go(5); await snap("walk-3"); key("keyup", "KeyD");
  at(-3, 9.5); go(40); key("keydown", "Space"); go(8); await snap("hop"); key("keyup", "Space"); go(60);
  return out;
}
