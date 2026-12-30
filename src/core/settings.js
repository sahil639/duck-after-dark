// Choices the player makes. Remembered between visits.
const KEY = "duck-after-dark", saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })();
export const DEFAULT_NAME = "Anonymous Duck";
export const settings = { name: "", duck: "night", level: "1", hat: false, volume: 80, music: 80, sfx: 80, ambience: 80, fewerScares: false, lessGore: false, lessHoles: false, lessFlash: matchMedia("(prefers-reduced-motion: reduce)").matches, subtitles: false, pixelEyes: true, mouse: 50, quality: "auto", ...saved };
if (!["night", "bunny", "panda", "capybara"].includes(settings.duck)) settings.duck = "night"; // the original duck is gone
const listeners = new Map();
export const onChange = (name, fn) => { listeners.set(name, fn); fn(settings[name]); };
export function choose(name, value) {
  settings[name] = value;
  listeners.get(name)?.(value);
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* private window: just not remembered */ }
}
