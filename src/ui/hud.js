import { clock } from "../game/run.js";
import { createBossBar } from "./bossbar.js";
import { icon } from "./icons.js";
import { settings } from "../core/settings.js";

const $ = (s) => document.querySelector(s);
const NAMES = { off: "glow off", normal: "normal glow", bright: "bright mode" };
const replay = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };
const text = (el, v) => { if (el.textContent !== v) el.textContent = v; };

export function createHud({ onStart, onRetry }) {
  const meter = $(".meter"), cells = $(".cells"), flash = $(".flash"), list = $(".list"), prompt = $(".prompt"), toast = $(".toast"), end = $(".end"), note = $(".note"), arrow = $(".goal .arrow"), seek = $(".seek"), face = $(".face"), goal = $(".goal");
  cells.innerHTML = "<i></i>".repeat(10);
  const bars = [...cells.children], lights = ["off", "normal", "bright"].map((m) => { const el = icon(m); el.dataset.mode = m; $(".lights").append(el); return el; });
  let hush;
  $(".wake").addEventListener("click", onStart);
  $(".again").addEventListener("click", onRetry);

  return {
    boss: createBossBar($(".boss"), $(".sign"), $(".traps")),
    update(b, mode, run) {
      const live = run.phase === "play";
      document.body.dataset.phase = run.phase;
      bars.forEach((el, i) => (el.style.opacity = Math.min(1, Math.max(0.12, (b.charge - i * 10) / 10)).toFixed(2)));
      text($(".pct"), `${Math.ceil(b.charge)}%`);
      text($(".mode"), b.boost > 0 ? "supercharged" : NAMES[mode]);
      lights.forEach((el) => el.classList.toggle("on", el.dataset.mode === mode));
      if (face.dataset.who !== settings.duck) { face.dataset.who = settings.duck; face.src = `/ui/duck-${settings.duck}.jpg`; }
      text($(".time"), clock(run.time));
      meter.classList.toggle("low", b.low);
      goal.hidden = !(live && run.finale);
    },
    // Small pictures of what you have won. used = nothing left of it tonight
    owned(items) { const ul = $(".owned"); ul.hidden = !items.length; ul.replaceChildren(...items.map((r) => { const li = document.createElement("li"); li.dataset.id = r.id; li.title = r.name; li.style.setProperty("--tint", r.color); li.className = r.used ? "used" : r.works ? "" : "rests"; li.append(icon(r.icon)); return li; })); },
    use(id) { const li = $(`.owned [data-id="${id}"]`); if (li) { li.className = "used"; replay(li, "now"); } },
    seek(angle) { seek.hidden = angle === null; if (angle !== null) seek.firstElementChild.style.transform = `rotate(${angle}rad)`; },
    point(angle) { arrow.style.transform = `rotate(${angle}rad)`; },
    setList(items) {
      list.replaceChildren(...items.map((o) => {
        const li = document.createElement("li");
        li.dataset.id = o.id;
        li.innerHTML = `<svg viewBox="0 0 30 24"><path pathLength="1" d="M3 13 L11 21 L27 3"/></svg><span></span><svg class="strike" viewBox="0 0 100 10" preserveAspectRatio="none"><path pathLength="1" d="M1 6 Q30 1 55 5 T99 4"/></svg>`;
        li.children[1].textContent = o.name;
        return li;
      }));
    },
    tick(id) { list.querySelector(`[data-id="${id}"]`)?.classList.add("found"); },
    prompt(v, key = "E") { prompt.hidden = !v; if (v) { text(prompt.lastElementChild, v); text(prompt.firstElementChild, key); prompt.firstElementChild.hidden = !key; } },
    skip(on) { $(".skip").hidden = !on; },
    say(v, secs = 3) {
      text(toast, v);
      replay(toast, "show");
      clearTimeout(hush);
      hush = setTimeout(() => toast.classList.remove("show"), secs * 1000);
    },
    card(title, line = "") { const el = $(".card"); el.hidden = !title; if (title) { text(el.firstElementChild, title); text(el.lastElementChild, line); replay(el, "in"); } }, // a boss's name, across the screen
    quiet() { toast.classList.remove("show"); },
    bite() { replay($(".bite"), "now"); }, // the red flash
    redden(v) { const to = v > 0.01 ? v.toFixed(2) : ""; if ($(".bite").style.opacity !== to) $(".bite").style.opacity = to; }, // the same red, for the beheading
    zap() { replay(meter, "zap"); replay(flash, "zap"); },
    hurt() { replay(meter, "hurt"); },
    note(canvas) { note.hidden = !canvas; if (canvas) $(".paper").replaceChildren(canvas); },
    end(run, other) { // other: { title, line, rows, gifts } for an ending of its own
      end.hidden = !run;
      if (!run) return;
      const won = run.phase === "won";
      end.classList.toggle("won", won);
      $(".assist").hidden = !other?.assist;
      text(end.querySelector("h1"), other ? other.title : won ? "YOU MADE IT" : "LIGHTS OUT");
      text(end.querySelector(".line"), other ? other.line : won ? "the lamp is on. it is only a desk." : run.finale ? "you were so close to the lamp." : "something was waiting for the dark.");
      const rows = other?.rows ?? [["time", clock(run.time)], ["found", `${run.found.size} of ${run.list.length}`], ["batteries", `${run.batteries}`], ["quacks", `${run.quacks}`]];
      end.querySelector("dl").replaceChildren(...rows.map(([k, v]) => {
        const d = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
        dt.textContent = k; dd.textContent = v; d.append(dt, dd);
        return d;
      }));
      $(".gifts").replaceChildren(...(other?.gifts ?? []).map((g) => { const li = document.createElement("li"), [name, what] = g.split(": "), b = document.createElement("b"); b.textContent = name; li.append(b, ` ${what}`); return li; }));
      $(".claim").hidden = !(won && other?.reward);
      $(".save").hidden = $(".said").hidden = !won;
      (won ? $(".save button") : $(".again")).focus({ preventScroll: true });
    },
  };
}
