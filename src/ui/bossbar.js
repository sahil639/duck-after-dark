// The boss, on screen: its panel in the corner (name, phase, health), the sign over its head (can you blind it? how long is it blind?), and the row of traps.
import { icon } from "./icons.js";
import { createPixelEye } from "./pixel-eye.js";
const COALS = 26, W = 340, H = 34, soft = (x) => Math.min(1, Math.max(0, x)), text = (el, v) => { if (el.textContent !== v) el.textContent = v; }, mark = (el, k, v) => { if (el.dataset[k] !== v) el.dataset[k] = v; };

// What its eyes are doing, in words: [over its head, in the panel]. fight.gaze says which one it is
const EYES = {
  open: ["blind it now", "eyes open"], far: ["get closer to blind it", "eyes open"], burning: ["keep shining", "almost blind"], blind: ["blinded", "blinded"],
  shut: ["not yet", "eyes recovering"], waste: ["save your light", "eyes recovering"], smoke: ["use the fan", "hidden in smoke"], hurt: ["hit!", "hit"],
};
const MOVES = { slam: "claw! run aside", bite: "lunge! run sideways", feint: "lunge! run sideways", stomp: "stomp! leave the ring", smoke: "smoke is coming", rain: "coals! keep moving", summon: "burning faces" };

export function createBossBar(el, sign, row) {
  const canvas = el.querySelector("canvas"), x = canvas.getContext("2d"), name = el.querySelector("b"), pips = el.querySelector(".pips"), eyeWord = el.querySelector(".gaze span"), eyeSecs = el.querySelector(".gaze em"), scale = Math.min(2, devicePixelRatio || 1);
  const word = sign.querySelector("p"), secs = sign.querySelector("em"), move = sign.querySelector("small");
  el.querySelector(".gaze").prepend(icon("eye")); const eye = createPixelEye(); sign.querySelector(".ring").append(eye.el);
  canvas.width = W * scale; canvas.height = H * scale;
  const coals = Array.from({ length: COALS }, (_, i) => ({ x: 8 + (i + 0.5) * ((W - 16) / COALS), y: H / 2 + (Math.random() - 0.5) * 4, r: 7.4 + Math.random() * 2.4, seed: Math.random() * 99, heat: 1, turn: Math.random() * 6, sides: 5 + Math.floor(Math.random() * 3) }));
  let shown = 0, ash = [], late = 0, tiles = null, px = 0, py = 0, fresh = true;
  const hide = () => { el.hidden = sign.hidden = row.hidden = true; fresh = true; };
  const setTiles = (all) => {
    tiles = all.map((t) => {
      const li = document.createElement("li"), i = document.createElement("i"), s = document.createElement("span");
      s.textContent = t.d.label ?? t.d.name; li.append(i, icon(t.d.icon ?? t.id), s); row.append(li);
      return { t, li };
    });
  };
  return {
    show(title) { el.hidden = false; name.textContent = title; coals.forEach((c) => { c.heat = 0; }); ash = []; shown = 0; },
    rename(title) { name.textContent = title; },
    hide,
    hit() { el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit"); },
    // head = where the top of its head is on the screen, 0 to 1 across and down
    draw(dt, t, f, head) {
      const live = f.live && !el.hidden, g = live ? f.gaze : null;
      sign.hidden = row.hidden = !live;
      if (live) {
        // The sign follows its head, but never leaves the screen or covers the corners
        const w = innerWidth, h = innerHeight;
        const tx = Math.min(w - 150, Math.max(150, head.x * w)), ty = Math.min(h * 0.6, Math.max(178, head.y * h)), k = fresh ? 1 : 1 - Math.exp(-14 * dt);
        px += (tx - px) * k; py += (ty - py) * k; fresh = false;
        sign.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
        const [over, panel] = EYES[g.state], left = g.secs > 0.05 ? `${g.secs.toFixed(1)}s` : "", k2 = g.k.toFixed(3);
        mark(sign, "eye", g.state); mark(el, "eye", g.state);
        text(word, over); text(secs, left); text(eyeWord, panel); text(eyeSecs, left);
        sign.style.setProperty("--k", k2); el.style.setProperty("--k", k2);
        { const dx = (head.duck.x - px / w) * 3, dy = (head.duck.y - py / h) * 2.4, l = Math.max(1, Math.hypot(dx, dy)); eye.draw(dt, { state: g.state, k: g.k, warn: f.state === "tell" ? Math.max(0.01, f.attackK) : 0, strike: f.state === "strike", look: [dx / l, dy / l] }); }
        text(move, f.state === "tell" ? (f.moves ?? MOVES)[f.attack] ?? "" : "");
        if (!tiles) setTiles(f.traps.all);
        for (const { t: trap, li } of tiles) {
          const ready = trap.wait <= 0, near = ready && f.traps.inReach(trap, f), now = f.traps.now(trap, f);
          mark(li, "is", now ? "now" : near ? "near" : ready ? "ready" : "wait");
          li.style.setProperty("--k", (ready ? 1 : 1 - trap.wait / (trap.long || 1)).toFixed(2));
        }
      }
      if (el.hidden || (late += dt) < 1 / 40) return;
      dt = late; late = 0;
      const many = f.c.phases.length;
      if (pips.children.length !== many) pips.replaceChildren(...f.c.phases.map(() => document.createElement("i")));
      [...pips.children].forEach((p, i) => { mark(p, "is", i < f.phase ? "done" : i === f.phase ? "now" : "next"); });
      const k = f.health / f.full, hot = f.now.heat ?? 1; // 1 = red coals, higher = yellow
      shown += (k - shown) * Math.min(1, dt * (k < shown ? 5 : 2.2));
      x.setTransform(scale, 0, 0, scale, 0, 0);
      x.clearRect(0, 0, W, H);
      for (const [i, c] of coals.entries()) {
        const on = soft(shown * COALS - i), was = c.heat;
        c.heat += (on - c.heat) * Math.min(1, dt * 7);
        if (was > 0.5 && c.heat <= 0.5) for (let n = 0; n < 4; n++) ash.push({ x: c.x, y: c.y, vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 40, a: 1 });
        const v = c.heat * (0.8 + 0.2 * Math.sin(t * (2.2 + (c.seed % 1) * 2) + c.seed));
        x.beginPath();
        for (let s = 0; s < c.sides; s++) { const a = c.turn + (s / c.sides) * Math.PI * 2, r = c.r * (0.82 + 0.18 * Math.sin(s * 7 + c.seed)); x.lineTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); }
        x.closePath();
        x.fillStyle = `rgb(${34 + 221 * soft(v * 1.25)},${Math.min(255, 30 + 130 * soft(v * 1.5 - 0.45) * hot)},${Math.min(255, 30 + 60 * soft(v * 1.6 - 1) * hot)})`;
        x.shadowColor = hot > 1 ? "#ff8a1c" : "#ff4a12"; x.shadowBlur = v > 0.2 ? 9 * v * scale : 0;
        x.fill();
      }
      x.shadowBlur = 0;
      ash = ash.filter((p) => (p.a -= dt * 1.5) > 0);
      for (const p of ash) { p.x += p.vx * dt; p.y += p.vy * dt; x.fillStyle = `rgba(255,150,60,${p.a})`; x.fillRect(p.x, p.y, 2, 2); }
    },
  };
}
