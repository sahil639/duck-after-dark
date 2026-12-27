// Test helper, only loaded by hand in development. Takes the same photos every time, and measures speed.
import { dice } from "./world/kit.js";
import { maps } from "./render/skins.js";
import { marks } from "./render/surface.js";

const tap = (code) => { for (const type of ["keydown", "keyup"]) dispatchEvent(new KeyboardEvent(type, { code })); };
const SAVE = "http://127.0.0.1:5199/";

export function shots(g, { w = 1920, h = 1080, ratio = 1 } = {}) {
  g.stop();
  const real = Math.random;
  g.renderer.setPixelRatio(ratio);
  const size = () => { g.camera.aspect = w / h; g.camera.updateProjectionMatrix(); g.composer.setSize(w, h, false); };
  size();
  const run = (s) => { for (let i = 0; i < Math.round(s * 60); i++) g.advance(1 / 60); };
  const paint = () => g.composer.render(1 / 60);
  const save = async (name) => {
    paint();
    const b = await new Promise((r) => g.renderer.domElement.toBlob(r, "image/png"));
    return (await fetch(SAVE + name, { method: "POST", body: b })).status;
  };
  const put = (x, z, y = 0.1) => { g.walker.body.setTranslation({ x, y, z }, true); g.walker.body.setLinvel({ x: 0, y: 0, z: 0 }, true); };
  const calm = () => { g.monsters.crawler.reset(); g.monsters.postits.reset(); g.monsters.stapler.reset(); };
  const steady = () => { const l = g.scene.children.find((o) => o.isPointLight && o.castShadow); for (let i = 0; i < 40 && l.intensity < 60; i++) { g.monsters.postits.reset(); g.advance(1 / 60); } }; // not in the middle of a flicker
  const clear = () => { calm(); for (const b of Object.values(g.monsters)) b.draw(9, 0); }; // as the game does before a death
  const fresh = (seed = 7) => { Math.random = dice(seed); if (g.run.phase === "title") { g.begin(); tap("Enter"); } g.deathScene.stop(); g.run.to("play"); tap("KeyR"); tap("Digit2"); };
  const stand = (x, z, s = 1.6) => { put(x, z); for (let i = 0; i < s * 60; i++) { calm(); g.advance(1 / 60); } };

  const scenes = {
    title: () => { Math.random = dice(3); run(1); },
    start: () => { fresh(); stand(-3, 9.5); },
    keys: () => { fresh(); stand(-1, 8.2); },
    mug: () => { fresh(); stand(-10, 1.2); },
    metal: () => { fresh(); stand(14.6, -4.2); },
    bright: () => { fresh(); tap("Digit3"); stand(-6, 0.4); },
    low: () => { fresh(); g.power.hit(82); stand(-10, 1.2); },
    postits: () => { fresh(); put(8, 11.5); run(0.5); g.monsters.crawler.reset(); g.monsters.stapler.reset(); g.monsters.postits.call(5, g.me.pos); for (let i = 0; i < 100; i++) { put(8, 11.5); g.advance(1 / 60); } },
    crawler: () => { fresh(); put(-1, 9.4); run(12.5); g.monsters.postits.reset(); g.power.refill(); for (let i = 0; i < 150; i++) { if (i % 50 === 0) tap("KeyQ"); g.monsters.postits.reset(); g.monsters.stapler.reset(); g.advance(1 / 60); } steady(); },
    dying: () => { fresh(); clear(); g.run.to("dying"); g.deathScene.start("stapler", { x: 0, y: 0, z: 0 }, 0, true); run(2.1); },
    dead: () => { fresh(); clear(); g.run.to("dying"); g.deathScene.start("crawler", { x: 0, y: 0, z: 0 }, 0, true); run(3.7); },
    won: () => { fresh(); run(0.5); for (const i of g.run.list) g.run.found.add(i.id); for (let n = 0; n < 20 && g.run.phase === "play"; n++) { put(17, -4.4); run(0.05); tap("KeyE"); } run(7); },
  };

  return {
    names: Object.keys(scenes),
    async take(prefix, names = Object.keys(scenes)) {
      const out = {};
      for (const n of names) { scenes[n](); out[n] = await save(`${prefix}-${n}`); }
      Math.random = real;
      return out;
    },
    // Draws as fast as it can and waits for the graphics chip each time, so the screen's refresh rate does not hide the real cost.
    async speed(names = ["start", "bright", "crawler", "won"], frames = 90) {
      const gl = g.renderer.getContext(), px = new Uint8Array(4), info = g.renderer.info, out = {};
      info.autoReset = false;
      for (const n of names) {
        scenes[n]();
        const ms = [];
        for (let i = 0; i < frames + 15; i++) {
          info.reset();
          const t = performance.now();
          g.advance(1 / 60);
          paint();
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          if (i >= 15) ms.push(performance.now() - t);
          if (i % 30 === 0) await new Promise((r) => setTimeout(r, 0));
        }
        ms.sort((a, b) => a - b);
        out[n] = { ms: +ms[frames >> 1].toFixed(2), slow: +ms[Math.floor(frames * 0.95)].toFixed(2), fps: Math.round(1000 / ms[frames >> 1]), calls: info.render.calls, tris: info.render.triangles };
      }
      info.autoReset = true;
      Math.random = real;
      out.textures = info.memory.textures;
      out.textureMB = Math.round(textureMemory(g) / 1e6);
      return out;
    },
  };
}

// Adds up every texture the scene uses. An estimate: browsers do not report the real number.
function textureMemory(g) {
  let scene = g.world.root;
  while (scene.parent) scene = scene.parent;
  const seen = new Map();
  const add = (t) => {
    if (!t?.isTexture || seen.has(t)) return;
    const i = t.image ?? {}, w = i.width ?? 0, h = i.height ?? 0;
    seen.set(t, t.isCompressedTexture || t.mipmaps?.length ? t.mipmaps.reduce((s, m) => s + (m.data?.byteLength ?? 0), 0) : w * h * (t.type === 1016 ? 8 : 4) * (t.generateMipmaps ? 1.33 : 1));
  };
  add(scene.environment);
  Object.values(maps).forEach((u) => add(u.value));
  add(marks.value);
  scene.traverse((o) => { for (const m of [o.material ?? []].flat()) { Object.values(m).forEach(add); Object.values(m.uniforms ?? {}).forEach((u) => add(u?.value)); } });
  return [...seen.values()].reduce((a, b) => a + b, 0);
}
