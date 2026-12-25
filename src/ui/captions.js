// Subtitles for sounds, with where they come from.
const WORDS = {
  "quack-1": "quack", "quack-2": "quack", whisper: "whispers", "whisper-far": "distant whispers", "giggle-1": "a giggle", "giggle-2": "a giggle",
  stapler: "stapler snaps", "stapler-click": "metal clicks", "paper-1": "paper rustles", "paper-2": "paper rustles", wet: "something wet",
  scrape: "cables scraping", clack: "keys rattle", buzz: "phone buzzes", static: "static", thud: "a heavy thud", thump: "heartbeat", breath: "breathing",
  crackle: "light dies", slash: "slash", tear: "tearing", sting: "sharp strings", warm: "lamp hums",
};
export function createCaptions(el, side) {
  const lines = new Map();
  let on = false;
  return {
    toggle(v) { on = v; el.hidden = !v; },
    hear(name, at) {
      if (!on || !WORDS[name]) return;
      const from = at ? side(at) : "", old = lines.get(WORDS[name]), now = performance.now();
      if (old) { if (now - old.at > 900) { old.at = now; old.li.textContent = `[${WORDS[name]}${from}]`; clearTimeout(old.timer); old.timer = setTimeout(old.end, 1900); } return; }
      const li = document.createElement("li");
      li.textContent = `[${WORDS[name]}${from}]`;
      el.append(li);
      const end = () => { li.remove(); lines.delete(WORDS[name]); };
      lines.set(WORDS[name], { li, at: now, end, timer: setTimeout(end, 1900) });
      if (el.children.length > 3) [...lines.values()][0].end();
    },
  };
}
