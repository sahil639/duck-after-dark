// Test helper, only loaded by hand in development. Films the game with its real sound, in real time, and saves it.
const tap = (code) => { for (const type of ["keydown", "keyup"]) dispatchEvent(new KeyboardEvent(type, { code })); };

// scenes: [{ label, secs, start(), each(t) }]
export async function film(g, name, scenes, { w = 1280, h = 720, save = "http://127.0.0.1:5199/" } = {}) {
  g.stop();
  g.renderer.setPixelRatio(1);
  g.camera.aspect = w / h; g.camera.updateProjectionMatrix(); g.composer.setSize(w, h, false);
  const page = Object.assign(document.createElement("canvas"), { width: w, height: h }), x = page.getContext("2d");
  const { ctx } = g.audio, ear = ctx.createMediaStreamDestination(), stream = page.captureStream(30), parts = [], marks = [];
  g.audio.out.connect(ear);
  stream.addTrack(ear.stream.getAudioTracks()[0]);
  const tape = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp9,opus", videoBitsPerSecond: 9e6 });
  tape.ondataavailable = (e) => parts.push(e.data);
  if (g.run.phase === "title") g.begin();
  tap("Enter"); g.run.to("dead"); tap("KeyR"); tap("Digit2");
  for (let i = 0; i < 90; i++) g.advance(1 / 60);
  tape.start(500);
  let begun = performance.now(), frames = 0;
  for (const s of scenes) {
    s.start?.();
    marks.push([s.label, +((performance.now() - begun) / 1000).toFixed(2)]);
    let last = performance.now(), t = 0;
    while (t < s.secs) {
      await new Promise((r) => setTimeout(r, 12));
      const now = performance.now(), dt = Math.min((now - last) / 1000, 0.1);
      last = now; t += dt; frames++;
      if (g.paused) g.pause(false); // the window lost focus: keep filming
      if (Math.abs(g.camera.aspect - w / h) > 0.001) { g.renderer.setPixelRatio(1); g.camera.aspect = w / h; g.camera.updateProjectionMatrix(); g.composer.setSize(w, h, false); }
      s.each?.(t);
      g.advance(dt);
      g.composer.render(dt);
      x.drawImage(g.renderer.domElement, 0, 0, w, h);
      const red = +getComputedStyle(document.querySelector(".bite")).opacity; // the red flash lives on the page, not in the 3D picture
      if (red > 0.01) { const f = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.6); f.addColorStop(0.2, "#ff1a0a22"); f.addColorStop(0.75, "#e01005"); f.addColorStop(1, "#7a0000"); x.globalAlpha = red; x.globalCompositeOperation = "screen"; x.fillStyle = f; x.fillRect(0, 0, w, h); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; }
      const bar = document.querySelector(".boss"), card = document.querySelector(".card"); // these two live on the page as well
      if (!bar.hidden) { x.font = '19px "Audio Junglism", monospace'; x.fillStyle = "#ffcfa0"; x.fillText(bar.querySelector("b").textContent, w - 356, 40, 330); x.drawImage(bar.querySelector("canvas"), w - 364, 46, 340, 34); }
      const sign = document.querySelector(".sign"); // and the sign over its head, simply
      if (!sign.hidden && g.fight.live) {
        const v = g.fight.gaze, c = getComputedStyle(sign).getPropertyValue("--eye").trim(), sx = w / 2, sy = 62; x.save(); x.strokeStyle = x.fillStyle = c; x.lineWidth = 5; x.textAlign = "center"; x.shadowColor = "#000"; x.shadowBlur = 8;
        x.beginPath(); x.arc(sx, sy, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * v.k); x.stroke(); x.beginPath(); x.ellipse(sx, sy, 13, v.state === "blind" ? 6 : 8, 0, 0, 7); v.state === "blind" ? x.fill() : (x.lineWidth = 2, x.stroke(), x.beginPath(), x.arc(sx, sy, 4, 0, 7), x.fill());
        x.font = '600 17px "Geist Mono", monospace'; x.fillText(sign.querySelector("p").textContent, sx, sy + 46); if (v.state === "blind") { x.fillRect(sx - 95, sy + 56, 190 * v.k, 9); x.fillText(`${v.secs.toFixed(1)}s`, sx, sy + 84); }
        x.restore();
      }
      if (!card.hidden) { x.globalAlpha = +getComputedStyle(card).opacity; x.font = '52px "Audio Junglism", monospace'; x.textAlign = "center"; x.fillStyle = "#ffdcae"; x.shadowColor = "#ff5a0f"; x.shadowBlur = 34; x.fillText(card.querySelector("span").textContent.toLowerCase(), w / 2, h * 0.7); x.shadowBlur = 0; x.font = '34px "Reenie Beanie", cursive'; x.fillText(card.querySelector("small").textContent, w / 2, h * 0.7 + 48); x.textAlign = "left"; x.globalAlpha = 1; }
      x.font = '20px "Geist Mono", monospace'; x.fillStyle = "rgba(255,227,166,.85)"; x.fillText(s.label, 28, h - 28);
    }
  }
  const fps = Math.round(frames / ((performance.now() - begun) / 1000));
  await new Promise((r) => { tape.onstop = r; tape.stop(); });
  g.audio.out.disconnect(ear);
  await fetch(save + name, { method: "POST", body: new Blob(parts, { type: "video/webm" }) });
  return { marks, fps };
}

export const calm = (g) => { g.monsters.crawler.reset(); g.monsters.postits.reset(); g.monsters.stapler.reset(); };
export const put = (g, x, z) => { g.walker.body.setTranslation({ x, y: 0.1, z }, true); g.walker.body.setLinvel({ x: 0, y: 0, z: 0 }, true); };

// The Hatchling scares, each from a good spot, with what the player does in it
export function beastScenes(g) {
  const press = (c, on) => dispatchEvent(new KeyboardEvent(on ? "keydown" : "keyup", { code: c }));
  const go = (name) => { g.scares.reset(); for (let i = 0; i < 30 && !g.scares.stage.startsWith("build") && !g.scares.stage.startsWith("armed"); i++) g.scares.force(name, g.sense); };
  const scene = (label, x, z, secs, extra = {}) => ({ label, secs, start() { this.on = 0; put(g, x, z); g.setMode("normal"); extra.start?.(); }, each(t) { calm(g); g.power.charge = 90; if (t > 0.4 && !this.on) { this.on = 1; go(label); } extra.each?.(t); } });
  return [
    scene("slam", 6, 9.5, 5.5),
    scene("swallow", 6, 9.5, 6.5, { each() { g.power.charge = 11; } }),
    scene("watcher", 9, 9.5, 12),
    scene("looming", -8, 9.8, 7.5),
    scene("behind", 6, 9.5, 9),
    scene("reflection", -2.4, 10.6, 8),
    scene("monitor", 3, 1, 6),
    scene("face", 8.5, 9.5, 11, { each(t) { if (t > 0.5 && t < 0.6) g.setMode("off"); if (t > 4.6 && t < 4.7) g.setMode("normal"); } }),
  ];
}

// All four deaths, from the last bite to the black, as they happen in the game
export function deathScenes(g, list = ["stapler", "crawler", "postits", "hatchling"], label = (k) => k) {
  return list.map((k) => ({ label: label(k), secs: 6, start() {
    this.on = 0; if (g.run.phase === "dying") g.run.to("dead"); tap("KeyR"); tap("Digit2"); put(g, -3, 9.5);
  }, each(t) {
    if (g.run.phase === "play") calm(g);
    if (t > 0.9 && !this.on) { this.on = 1; if (k !== "hatchling") g.sense.hurt(k, 1, { x: 0, z: 0 }); g.power.hit(200); }
  } }));
}

// From the last object to the last clip, in one go
export function finaleScenes(g, F) {
  let shut = 0;
  return [
    { label: "the last object", secs: 16.5, start: () => { const it = g.run.list; F.findAll(g); }, each: () => { g.power.charge = Math.max(g.power.charge, 60); } },
    { label: "the last hit", secs: 14, start: () => { shut = 0; g.toBoss(1); F.until(g, () => g.fight.live, 14); const f = g.fight; f.health = 0.5; f.now.rest = [99, 99]; f.pos.set(-3, 0, 4); g.walker.place(-5.5, 9.5, 0); }, each: (t) => {
      const f = g.fight; if (g.run.phase !== "play") return; g.power.charge = 90;
      if (t > 1 && f.live && f.health > 0) { g.setMode("bright"); if (f.stunned && f.stunLeft < 2 && !shut) { shut = 1; g.setMode("normal"); f.traps.fire(f.traps.all.find((o) => o.id === "water"), f); } }
    } },
    { label: "the lamp", secs: 11 },
    { label: "what comes next", secs: 10 },
  ];
}

// Phase 2: the change, every new move, and the fan
export function burningScenes(g) {
  const send = (t, c) => dispatchEvent(new KeyboardEvent(t, { code: c })), f = () => g.fight;
  let keys = [];
  const hold = (...c) => { keys.filter((k) => !c.includes(k)).forEach((k) => send("keyup", k)); c.filter((k) => !keys.includes(k)).forEach((k) => send("keydown", k)); keys = c; };
  const only = (name, from = [0, 40]) => { f().now.attacks = { [name]: 1 }; f().c.attacks[name].from = from; f().now.rest = [0.4, 0.5]; };
  const full = () => { g.power.charge = 90; };
  const pace = (t) => { full(); hold(Math.floor(t / 1.1) % 2 ? "KeyA" : "KeyD"); };
  const fan = () => f().traps.all.find((o) => o.id === "fan");
  return [
    { label: "the last hit of phase 1", secs: 19.5, start: () => { g.toBoss(0); }, each: (t) => {
      full();
      if (f().phase) { hold(); if (f().live) only("feint"); return; }
      if (t > 2.7 && f().live) { f().now.rest = [99, 99]; f().health = Math.min(f().health, 0.5); if (f().far > 11) hold("KeyW"); else hold(); if (g.mode !== "bright") send("keydown", "Digit3"); }
      if (f().stunned && f().stunLeft < 0.75) { f().traps.fire(f().traps.all.find((o) => o.id === "water"), f()); f().trapped(f().traps.all.find((o) => o.id === "water")); }
    } },
    { label: "the fake lunge", secs: 5.5, start: () => { g.walker.place(-3, 9, 0); only("feint"); }, each: (t) => { full(); f().attack === "feint" && f().attackK > 0.6 ? hold("KeyD", "ShiftLeft") : hold(); } },
    { label: "smoke, then the fan", secs: 9, start: () => { only("smoke"); }, each: (t) => { pace(t); if (f().fire.smoky) f().now.rest = [99, 99]; if (t > 7 && f().fire.smoky) f().traps.fire(fan(), f()); } },
    { label: "raining coals", secs: 9, start: () => { g.toBoss(1); g.walker.place(-3, 9, 0); }, each: (t) => { only("rain"); if (f().fire.raining) f().now.rest = [99, 99]; pace(t); } },
    { label: "burning post-its. bright light kills them", secs: 9, start: () => { g.toBoss(1); g.walker.place(-3, 9, 0); }, each: (t) => { full(); hold(); only("summon"); if (f().fire.faces) { f().now.rest = [99, 99]; const near = f().fire.papers.some((p) => Math.hypot(p.pos.x - g.me.pos.x, p.pos.z - g.me.pos.z) < 5.5); if (near && g.mode !== "bright") send("keydown", "Digit3"); } } },
  ];
}
