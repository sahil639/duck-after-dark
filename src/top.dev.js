// Test helper, only loaded by hand in development. The top 3 celebration: the real way in, with a made-up server so nothing is saved.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const key = (code) => dispatchEvent(new KeyboardEvent("keydown", { code }));
export async function boot() {
  window.errs = []; const ce = console.error; console.error = (...a) => { window.errs.push(a.map(String).join(" ").slice(0, 300)); ce(...a); };
  for (let i = 0; i < 280 && !window.game?.advance; i++) await wait(100);
  const g = window.G = window.game; await g.triumph.ready(g.renderer, g.camera); g.stop(); return [g.level.number, Math.round(performance.now())];
}
const json = (o) => new Response(JSON.stringify(o), { headers: { "content-type": "application/json" } });
export async function save(g, rank = 1) { // wins, types nothing, presses "save my time"
  const real = window.fetch, asked = []; let mine = null;
  const others = [["Moth", 400000], ["Pip", 420000], ["Lampwick", 431000]].map(([name, time]) => ({ name, time: rank > 1 && name === "Moth" ? 100000 : time, batteries: 3, quacks: 4, assist: false }));
  window.fetch = async (u, o) => { if (!String(u).startsWith("/api/")) return real(u, o); asked.push(String(u)); if (String(u).endsWith("scores")) return json({ scores: [...others, mine].filter(Boolean).sort((a, b) => a.time - b.time) }); mine = JSON.parse(o.body); return json({ name: mine.name, rank }); };
  if (g.run.phase === "title") { g.begin(); g.wake(); }
  for (let i = 0; i < 30; i++) g.advance(1 / 60);
  g.run.time = 250; g.run.ticket = Promise.resolve("test"); g.run.to("won"); g.menus.fresh(); for (let i = 0; i < 360; i++) g.advance(1 / 60);
  const end = !document.querySelector(".end").hidden; document.querySelector(".save").requestSubmit(); await wait(300);
  const phase = g.run.phase, ms = speed(g); await wait(2300); window.fetch = real;
  const out = { end, phase, ms, after: g.run.phase, board: !document.querySelector(".board").hidden, mine: document.querySelector(".scores .mine")?.innerText, asked };
  key("Escape"); for (let i = 0; i < 90; i++) g.advance(1 / 60); g.composer.render(1 / 60);
  return { ...out, endBack: !document.querySelector(".end").hidden, last: g.run.phase };
}
function speed(g) { // every picture of the celebration, at 1600 x 900, in milliseconds
  const gl = g.renderer.getContext(), px = new Uint8Array(4), t = []; g.renderer.setPixelRatio(1); g.composer.setSize(1600, 900, false); g.camera.aspect = 16 / 9;
  while (g.triumph.on && t.length < 400) { const a = performance.now(); g.advance(1 / 60); g.composer.render(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); }
  const s = [...t].sort((a, b) => a - b), q = (k) => +s[Math.min(s.length - 1, Math.floor(s.length * k))]?.toFixed(1); return { pictures: t.length, typical: q(0.5), slow: q(0.95), worst: q(1) };
}
export async function calm(g) { // "less flashing": how the light rises, ten times a second
  g.choose("lessFlash", true); g.cheer(1, "Test", "4:07.1"); const lamp = g.scene.children.find((o) => o.isPointLight), out = []; let i = 0;
  while (g.triumph.on && g.triumph.t < 2.9) { g.advance(1 / 60); if (i++ % 12 === 0) out.push(Math.round(lamp.intensity)); }
  dispatchEvent(new Event("resize")); g.composer.render(1 / 60); await wait(1300); return out;
}
