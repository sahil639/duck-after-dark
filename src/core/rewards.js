import { settings } from "./settings.js";
import { config } from "../config.js";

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
const block = Object.entries(config.rewards).filter(([, r]) => r.level);
export const levelReward = (number) => block.find(([, r]) => r.level === number); // [name, block]
// Everything this name has won, in the order of the levels. works = it does something on this level
export const owned = (number) => block.filter(([id]) => rewards.has(id)).map(([id, r]) => ({ id, ...r, works: number >= r.from }));
// All of them together, on this level
export const perks = (number) => { const p = { radius: 1, drain: 1, speed: 1, revive: null }; for (const r of owned(number)) if (r.works) { for (const k of ["radius", "drain", "speed"]) p[k] *= r[k] ?? 1; if (r.revive) p.revive = r; } return p; };
export const seenScenes = {
  has: (name) => !!saved.scenes?.[name],
  add(name) { if (seenScenes.has(name)) return; (saved.scenes ??= {})[name] = 1; keep(); },
};
