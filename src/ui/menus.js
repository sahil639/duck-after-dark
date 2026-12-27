import { settings, choose, DEFAULT_NAME } from "../core/settings.js";
import { api } from "../core/api.js";
import { rewards } from "../core/rewards.js";
import { clock } from "../game/run.js";

const $ = (s) => document.querySelector(s);

// Start, pause, settings and leaderboard screens. One base screen, with at most one panel over it.
export function createMenus({ onPlay, onResume, onRestart, onEscape, onClick, result, autoQuality }) {
  const bases = { title: $(".title"), pause: $(".pause"), end: $(".end") }, panels = { settings: $(".settings"), board: $(".board"), controls: $(".controls") };
  let panel = null, from = null, mine = null;

  const open = (name) => {
    from = document.activeElement;
    panel = panels[name];
    panel.hidden = false;
    document.body.dataset.panel = name;
    if (name === "board") loadBoard();
    panel.querySelector("[data-do=back]").focus({ preventScroll: true });
  };
  const back = () => {
    if (!panel) return;
    panel.hidden = true;
    panel = null;
    delete document.body.dataset.panel;
    from?.focus({ preventScroll: true });
  };
  const actions = { resume: onResume, restart: onRestart, settings: () => open("settings"), controls: () => open("controls"), board: () => open("board"), back, retry: () => loadBoard() };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-do]");
    if (b) { onClick(); actions[b.dataset.do]?.(); }
  });

  // Esc closes what is open. Arrow keys walk through the buttons.
  addEventListener("keydown", (e) => {
    if (e.code === "Escape") { e.preventDefault(); return panel ? back() : onEscape(); }
    if (!["ArrowUp", "ArrowDown"].includes(e.code)) return;
    const screen = panel ?? Object.values(bases).find((s) => !s.hidden);
    if (!screen) return;
    const list = [...screen.querySelectorAll("button, a, input, select")].filter((el) => el.offsetParent && !el.disabled), i = list.indexOf(document.activeElement);
    e.preventDefault();
    list[(i + (e.code === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus();
  });

  // Every control with data-set is a setting. The same setting can appear on two screens.
  document.querySelector("[data-set=quality] [value=auto]").textContent = `auto (${autoQuality})`;
  const controls = [...document.querySelectorAll("[data-set]")];
  const paint = () => controls.forEach((el) => {
    const v = settings[el.dataset.set];
    if (el.type === "checkbox") el.checked = v;
    else if (el.type === "radio") el.checked = v === el.value;
    else if (document.activeElement !== el || el.type === "range") el.value = v;
    if (el.type === "range") el.style.setProperty("--fill", `${v}%`);
    if (el.dataset.set === "hat") { // what this name has won
      $(".perks").hidden = !rewards.has("skull") && !rewards.has("ember");
      $(".heart").hidden = !rewards.has("ember"); el.parentElement.hidden = !rewards.has("skull");
    }
  });
  controls.forEach((el) => el.addEventListener("input", () => { choose(el.dataset.set, el.type === "checkbox" ? el.checked : el.type === "range" ? +el.value : el.value.slice(0, 20)); paint(); }));
  paint();
  $(".who").addEventListener("submit", (e) => { e.preventDefault(); onClick(); onPlay(); });

  const table = $(".scores"), state = $(".state");
  async function loadBoard() {
    table.replaceChildren();
    state.hidden = false;
    state.textContent = "listening...";
    $("[data-do=retry]").hidden = true;
    try {
      const scores = await api.scores();
      state.hidden = scores.length > 0;
      state.textContent = "nobody has made it out yet.";
      table.replaceChildren(...scores.map((s, i) => {
        const tr = document.createElement("tr");
        [`${i + 1}`, s.name, clock(s.time / 1000), s.batteries, s.quacks].forEach((v) => { const td = document.createElement("td"); td.textContent = v; tr.append(td); });
        if (s.assist) { const b = document.createElement("small"); b.className = "badge"; b.textContent = "assist"; b.title = "used Assist in the boss fight"; tr.children[1].append(" ", b); }
        if (mine && s.name === mine.name && s.time === mine.time) tr.className = "mine";
        return tr;
      }));
      table.querySelector(".mine")?.scrollIntoView({ block: "center" });
    } catch (e) {
      state.textContent = `${e.message}.`;
      $("[data-do=retry]").hidden = false;
    }
  }

  // Saving a winning time
  const form = $(".save"), said = $(".said"), button = form.querySelector("button");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    said.textContent = "saving...";
    const run = result(), ticket = run.ticket;
    try {
      const id = await ticket;
      if (!id) throw new Error("the leaderboard was offline when this run began");
      const time = Math.round(run.time * 1000);
      const r = await api.save({ id, name: settings.name.trim() || DEFAULT_NAME, time, batteries: run.batteries, quacks: run.quacks, assist: !!run.assist });
      if (result().ticket !== ticket) return; // already on a new run
      mine = { name: r.name, time };
      form.classList.add("done");
      said.textContent = r.rank <= 50 ? `saved. you are number ${r.rank}.` : `saved. number ${r.rank}, the board shows the top 50.`;
      $(".end [data-do=board]").focus({ preventScroll: true });
    } catch (err) {
      if (result().ticket !== ticket) return;
      said.textContent = `${err.message}.`;
      button.disabled = false;
      if (err.field === "name") form.querySelector("input").select();
    }
  });

  return {
    get busy() { return !!panel; },
    show(name) {
      if (panel) back();
      for (const [k, el] of Object.entries(bases)) if (k !== "end") el.hidden = k !== name;
      paint();
      if (name === "title") $(".title .go").focus({ preventScroll: true });
      if (name === "pause") $("[data-do=resume]").focus({ preventScroll: true });
    },
    fresh() { form.classList.remove("done"); said.textContent = ""; button.disabled = false; paint(); }, // ready for a new result
  };
}
