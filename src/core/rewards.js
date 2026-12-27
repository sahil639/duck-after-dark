import { settings } from "./settings.js";

// What a player has won, kept on this computer under their name. And which cutscenes they have seen, so those can be skipped.
const KEY = "duck-after-dark-rewards";
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })();
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private window: just not remembered */ } };
const who = () => `name:${settings.name.trim().toLowerCase()}`;
export const rewards = {
  has: (what) => !!saved[who()]?.[what],
  // Returns the ones that are new
  give(...list) { const mine = (saved[who()] ??= {}), fresh = list.filter((k) => !mine[k]); for (const k of fresh) mine[k] = Date.now(); if (fresh.length) keep(); return fresh; },
};
export const seenScenes = {
  has: (name) => !!saved.scenes?.[name],
  add(name) { if (seenScenes.has(name)) return; (saved.scenes ??= {})[name] = 1; keep(); },
};
