// Choices the player makes. Remembered between visits.
const KEY = "duck-after-dark", saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })();
export const DEFAULT_NAME = "Anonymous Duck";
export const settings = { name: "", volume: 80, lessGore: false, lessFlash: matchMedia("(prefers-reduced-motion: reduce)").matches, subtitles: false, mouse: 50, ...saved };
const listeners = new Map();
export const onChange = (name, fn) => { listeners.set(name, fn); fn(settings[name]); };
export function choose(name, value) {
  settings[name] = value;
  listeners.get(name)?.(value);
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* private window: just not remembered */ }
}
