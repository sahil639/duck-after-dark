import { clock } from "../game/run.js";

const $ = (s) => document.querySelector(s);
const NAMES = { off: "glow off", normal: "normal glow", bright: "bright mode" };
const replay = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };
const text = (el, v) => { if (el.textContent !== v) el.textContent = v; };

export function createHud({ onStart, onRetry }) {
  const meter = $(".meter"), cells = $(".cells"), flash = $(".flash"), list = $(".list"), prompt = $(".prompt"), toast = $(".toast"), end = $(".end"), note = $(".note"), arrow = $(".arrow"), goal = $(".goal");
  cells.innerHTML = "<i></i>".repeat(10);
  const bars = [...cells.children];
  let hush;
  $(".wake").addEventListener("click", onStart);
  $(".again").addEventListener("click", onRetry);

  return {
    update(b, mode, run) {
      const live = run.phase === "play";
      document.body.dataset.phase = run.phase;
      bars.forEach((el, i) => (el.style.opacity = Math.min(1, Math.max(0.12, (b.charge - i * 10) / 10)).toFixed(2)));
      text($(".pct"), `${Math.ceil(b.charge)}%`);
      text($(".mode"), b.boost > 0 ? "supercharged" : NAMES[mode]);
      text($(".time"), clock(run.time));
      meter.classList.toggle("low", b.low);
      goal.hidden = !(live && run.finale);
    },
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
    prompt(v) { prompt.hidden = !v; if (v) text(prompt.lastElementChild, v); },
    say(v, secs = 3) {
      text(toast, v);
      replay(toast, "show");
      clearTimeout(hush);
      hush = setTimeout(() => toast.classList.remove("show"), secs * 1000);
    },
    quiet() { toast.classList.remove("show"); },
    zap() { replay(meter, "zap"); replay(flash, "zap"); },
    hurt() { replay(meter, "hurt"); },
    note(canvas) { note.hidden = !canvas; if (canvas) $(".paper").replaceChildren(canvas); },
    end(run) {
      end.hidden = !run;
      if (!run) return;
      const won = run.phase === "won";
      end.classList.toggle("won", won);
      text(end.querySelector("h1"), won ? "YOU MADE IT" : "LIGHTS OUT");
      text(end.querySelector(".line"), won ? "the lamp is on. it is only a desk." : run.finale ? "you were so close to the lamp." : "something was waiting for the dark.");
      const rows = [["time", clock(run.time)], ["found", `${run.found.size} of ${run.list.length}`], ["batteries", `${run.batteries}`], ["quacks", `${run.quacks}`]];
      end.querySelector("dl").replaceChildren(...rows.map(([k, v]) => {
        const d = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
        dt.textContent = k; dd.textContent = v; d.append(dt, dd);
        return d;
      }));
      $(".save").hidden = $(".said").hidden = !won;
      (won ? $(".save button") : $(".again")).focus({ preventScroll: true });
    },
  };
}
