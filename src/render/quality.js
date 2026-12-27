import { config } from "../config.js";
import { settings } from "../core/settings.js";

// Picks Low, Medium, High or Ultra for this computer. The player can overrule it in Settings.
export const LEVELS = ["low", "medium", "high", "ultra"];
const KEY = "duck-gpu";

const chip = () => {
  const gl = document.createElement("canvas").getContext("webgl2"), e = gl?.getExtension("WEBGL_debug_renderer_info"), n = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : "";
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return n.toLowerCase();
};
async function guess() {
  try {
    const known = JSON.parse(sessionStorage.getItem(KEY));
    if (LEVELS.includes(known)) return known;
  } catch { /* not remembered: just look again */ }
  let level = "medium", sure = false;
  try {
    const { getGPUTier } = await import("detect-gpu");
    // The list of graphics chips is served from this site, so nothing about the player goes anywhere else.
    const { tier, fps = 0, type, gpu = "" } = await Promise.race([getGPUTier({ benchmarksURL: "/gpu" }), new Promise((r) => setTimeout(() => r({ tier: 2, type: "SLOW" }), 2500))]);
    const real = chip(), name = /gpu\b/.test(real) || !real ? gpu : real; // the list only gives its closest match, so trust the browser first
    const strong = /rtx|apple m\d+ (pro|max|ultra)/.test(name), light = /intel/.test(name) && !/arc/.test(name); // some scores are capped at the screen's 60, so the name helps
    level = type === "FALLBACK" || type === "SLOW" ? "medium" : tier <= 1 ? "low" : tier === 2 || light ? "medium" : strong || fps >= config.quality.ultraFrom ? "ultra" : "high";
    sure = type === "BENCHMARK";
  } catch { /* stay on medium */ }
  if (sure) try { sessionStorage.setItem(KEY, JSON.stringify(level)); } catch { /* fine */ }
  return level;
}

const auto = await guess();
export const quality = {
  auto,
  get level() { return LEVELS.includes(settings.quality) ? settings.quality : auto; },
  get now() { return config.quality[this.level]; },
};
