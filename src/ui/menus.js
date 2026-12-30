import { settings, choose, DEFAULT_NAME } from "../core/settings.js";
import { api } from "../core/api.js";
import { rewards, owned } from "../core/rewards.js";
import { icon } from "./icons.js";
import { clock } from "../game/run.js";

const $ = (s) => document.querySelector(s);

// The one in first place: a small glowing duck with a crown
function crownedDuck() {
  const s = document.createElement("span"); s.className = "crowned"; s.setAttribute("aria-hidden", "true");
  s.innerHTML = '<svg viewBox="0 0 32 36"><g class="duck"><path class="body" d="M4 24 Q4 18 9 19 Q12 20.5 12.5 18 Q10.5 9.5 18 9 Q25.5 9.5 25 17 Q29 22 26.5 28 Q23.5 33.5 15.5 33.5 Q5 33.5 4 24 Z"/><path class="wing" d="M10 25.5 Q15.500 22 20 25 Q18 30.500 13 29.500 Q10.500 28.500 10 25.500 Z"/><path class="bill" d="M24.300 14 Q30.500 14 30.800 16.200 Q29.500 18.600 24.300 17.600 Z"/><circle class="eye" cx="20.800" cy="14.400" r="1.500"/><path class="crown" d="M12.500 9.500 L11.500 2.500 L15.200 5.600 L18 1 L20.800 5.600 L24.500 2.500 L23.500 9.500 Q18 7.800 12.500 9.500 Z"/></g></svg>';
  return s;
}

// Start, pause, settings and leaderboard screens. One base screen, with at most one panel over it.
export function createMenus({ onPlay, onResume, onRestart, onEscape, onClick, onTop, result, autoQuality }) {
  const bases = { title: $(".title"), pause: $(".pause"), end: $(".end"), prize: $(".prize") }, panels = { settings: $(".settings"), board: $(".board"), controls: $(".controls") };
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
      const mine = owned(+settings.level); $(".perks").hidden = !rewards.has("skull") && !mine.length;
      $(".won-list").replaceChildren(...mine.map((r) => { const li = document.createElement("li"); li.style.setProperty("--tint", r.color); li.append(icon(r.icon), `${r.name}${r.works ? "" : ` (from night ${r.from})`}`); return li; })); el.parentElement.hidden = !rewards.has("skull");
    }
  });
  controls.forEach((el) => el.addEventListener("input", () => { choose(el.dataset.set, el.type === "checkbox" ? el.checked : el.type === "range" ? +el.value : el.value.slice(0, 20)); paint(); }));
  paint();
  $(".who").addEventListener("submit", (e) => { e.preventDefault(); onClick(); onPlay(); });

  const table = $(".scores"), state = $(".state"); let coming = null, landed = false; // coming = a list that is already on its way, landed = your row slides in
  async function loadBoard() {
    table.replaceChildren();
    state.hidden = false;
    state.textContent = "listening...";
    $("[data-do=retry]").hidden = true;
    try {
      const list = coming, slide = landed; coming = null; landed = false;
      const scores = await (list ?? api.scores());
      state.hidden = scores.length > 0;
      state.textContent = "nobody has made it out yet.";
      table.replaceChildren(...scores.map((s, i) => {
        const tr = document.createElement("tr"); if (i < 3) tr.dataset.top = i + 1;
        [`${i + 1}`, s.name, clock(s.time / 1000), s.batteries, s.quacks].forEach((v) => { const td = document.createElement("td"); td.textContent = v; tr.append(td); });
        if (s.assist) { const b = document.createElement("small"); b.className = "badge"; b.textContent = "assist"; b.title = "used Assist in the boss fight"; tr.children[1].append(" ", b); }
        if (mine && s.name === mine.name && s.time === mine.time) tr.className = "mine";
        if (i === 0) tr.children[1].prepend(crownedDuck());
        return tr;
      }));
      const own = table.querySelector(".mine"); if (own && slide) { own.classList.add("lands"); for (let r = own.nextElementSibling; r; r = r.nextElementSibling) r.classList.add("moves"); }
      table.querySelector(".mine")?.scrollIntoView({ block: "center" });
    } catch (e) {
      state.textContent = `${e.message}.`;
      $("[data-do=retry]").hidden = false;
    }
  }

  // A top 3 time: first the celebration, then the leaderboard with your row sliding in
  async function honour(rank, name, time, list) { coming = list; list.catch(() => {}); await onTop(rank, name, clock(time / 1000)); landed = true; open("board"); }
  let turn = 0;
  const PRETEND = [["Night Heron", 251300], ["Moth", 268900], ["Quackula", 290400], ["Lampwick", 311700], ["Pip", 342200], ["Soggy Bread", 377000]];

  // Saving a winning time
  const form = $(".save"), said = $(".said"), button = form.querySelector("button");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    said.textContent = "saving...";
    const run = result(), ticket = run.ticket; if (run.won) rewards.give(...run.won); // you may have typed another name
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
      if (r.rank <= 3) honour(r.rank, r.name, time, api.scores());
    } catch (err) {
      if (result().ticket !== ticket) return;
      said.textContent = `${err.message}.`;
      button.disabled = false;
      if (err.field === "name") form.querySelector("input").select();
    }
  });

  return {
    // Test key F6: a made-up list, and you come 1st, 2nd or 3rd in it
    pretend() {
      const rank = (turn++ % 3) + 1, name = settings.name.trim() || DEFAULT_NAME, time = PRETEND[rank - 1][1] - 4200, rows = PRETEND.map(([n, t], i) => ({ name: n, time: t, batteries: 7 + i, quacks: 3 + i * 4, assist: i === 4 }));
      rows.splice(rank - 1, 0, { name, time, batteries: 9, quacks: 12, assist: false }); mine = { name, time }; return honour(rank, name, time, Promise.resolve(rows));
    },
    get busy() { return !!panel; },
    show(name) {
      if (panel) back();
      for (const [k, el] of Object.entries(bases)) if (k !== "end" && k !== "prize") el.hidden = k !== name;
      paint();
      if (name === "title") $(".title .go").focus({ preventScroll: true });
      if (name === "pause") $("[data-do=resume]").focus({ preventScroll: true });
    },
    fresh() { form.classList.remove("done"); said.textContent = ""; button.disabled = false; paint(); }, // ready for a new result
  };
}
