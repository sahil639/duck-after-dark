import { tools } from "./garage-tools.js";
import { power } from "./garage-power.js";
import { store } from "./garage-store.js";
import { story } from "./garage-story.js";

// Everything that can stand on the workbench. What it all looks like is in the four files above, what it is made of in garage-looks.js
const tilted = (list, { tilt = 0 }) => { const r = tilt * Math.PI / 180; for (const o of list) { const x = o.position.x, y = o.position.y; o.position.set(x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r), o.position.z); o.rotation.z += r; } return list; };
export const garageBuild = { ...tools, ...power, ...store, ...story, plank: (size, p) => tilted(power.plank(size), p) };
