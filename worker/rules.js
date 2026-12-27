import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from "obscenity";

const rude = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });

export const NAME_MAX = 20;
// Returns a tidy name, or null if it can't be used.
export function cleanName(raw) {
  if (typeof raw !== "string") return null;
  const name = raw.normalize("NFKC").replace(/[^\p{L}\p{M}\p{N}\p{Emoji_Presentation} ._'!?-]/gu, "").replace(/\p{M}{3,}/gu, "").replace(/\s+/g, " ").trim();
  if (!/[\p{L}\p{N}\p{Emoji_Presentation}]/u.test(name) || [...name].length > NAME_MAX) return null;
  return rude.hasMatch(name) || rude.hasMatch(name.replace(/[ ._'!?-]/g, "")) ? null : name;
}

const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const FASTEST = 45_000;  // nobody can find 5 objects and beat both halves of the boss quicker than this
const LATENCY = 4_000;   // the server hears about the start a little late
// Returns what is wrong with a score, or null if it is believable.
export function checkScore({ time, batteries, quacks, assist = false }, sinceStart) {
  if (typeof assist !== "boolean") return "assist";
  if (!whole(time, 3_600_000) || time < FASTEST) return "time";
  if (time > sinceStart + LATENCY) return "faster than the clock";
  if (!whole(batteries, 3 + time / 2_500)) return "batteries";
  if (!whole(quacks, 2 + time / 650)) return "quacks";
  return null;
}
