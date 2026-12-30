import { garagePool } from "../world/garage-finds.js";

// Level 3: The Workbench. x goes left to right (-52 to 52), z goes back to front (-25 to 25). 1 unit = 4 cm, the duck is 2 tall.
// Rule: 2.5 ducks (4.65) of free space around everything that stands. Check it with rings() in lab.dev.js
// See late-shift.js for what the words mean. The plan and the story behind it: references/garage/PLAN.md
const thing = (kind, x, z, y, size, turn = 0, more = {}) => ({ kind, at: [x, z], ...(y ? { y } : {}), size, turn, stays: true, ...more });
export default {
  name: "The Workbench", number: 3, ready: false,
  monsters: ["liveWire", "magnet", "tin"],
  killer: "hatchling", tale: false, deaths: { wire: "hatchling", magnet: "hatchling", tin: "hatchling" }, // their own scenes come later
  scares: false, // hook: jumpscares are designed later
  desk: [104, 50], far: 220, overview: 4.2,
  wood: true, light: false, glow: 0.7,
  marks: { // what happened to the wood. [x, z, how big]
    oil: [[12.6, 14, 3], [-37, -13, 2.6], [-14, -3.4, 1.8], [6, -7, 2.2], [-42, 14.6, 2.4], [30, -11.6, 1.8], [-22, -17, 2]], burns: [[45, 6.2, 2.6], [40.6, 9.6, 1.4], [-18, -16.6, 2.2], [21, 9.6, 1.6]],
    dust: [[-45, -2.6, 3.6, 3], [-30.6, 13.4, 3.4, 2.4], [-42, 8.4, 2.4], [-20, -14.4, 3, 2], [-38, 2.4, 2.6], [27, 16, 2]],
    prints: [[36.6, 15.6], [31, 13], [25.6, 9.6], [19, 7.4], [12.6, 4.6], [6.4, 3]], // the first duck. It never walked back
  },
  spawn: { at: [40.6, 18.6], turn: -110 },
  zones: { project: "Where ducks are made", store: "Storage", power: "Power tools", hand: "Hand tools and vise", arena: "Middle: swept away for the boss", high: "The high way round" },
  props: [
    { kind: "pegboard", at: [0, -25.7], size: [104, 17, 0.6], stays: true, low: true },
    // Where ducks are made, front right. You woke up in the last place of the row
    thing("duckRow", 33, 19, 0, [11, 2.1, 2.6], 0, { zone: "project", label: "unfinished ducks" }), thing("solderStation", 44.6, 9, 0, [4, 3, 3.4], -12, { zone: "project", label: "soldering iron" }), thing("magnifier", 33.6, 8.4, 0, [5, 12], 200, { zone: "project", label: "magnifying lamp" }), thing("openedDuck", 43.6, -1.4, 0, [5.4, 3.6, 4.2], 14, { zone: "project", label: "opened duck" }), thing("shippingBox", 48.6, 21.8, 0, [5, 3, 4], -16, { zone: "project", wall: true }),
    // Storage, back right. The drawers are stairs
    thing("toolbox", 38, -19, 0, [13, 6.5, 12], 0, { zone: "store", label: "toolbox", wall: true }), thing("paintCan", 23.6, -21.4, 0, [3.9, 3.5], 0, { zone: "store", look: "night", wall: true }), thing("paintCan", 24, -8.4, 0, [3.9, 3.5], 20, { zone: "store", look: "blood" }), thing("paintCan", 20.4, 18.2, 0, [3.9, 3.5], 10, { zone: "arena", look: "duck" }), thing("screwJars", 33.6, -6.4, 0, [5, 3, 2.4], 10, { zone: "store", label: "jars" }), thing("partsOrganizer", 8, -22.5, 0, [9, 8.2, 4.6], 0, { zone: "store", label: "little drawers", wall: true }),
    thing("shelf", 8.5, -22.5, 0, [41, 8.8, 5], 0, { zone: "high", skip: true }), ...[["tins", -9.6, 3.6, 2.4], ["box", -3.4, 3.4, 2.2, 0], ["radio", 5.4, 5, 2.8], ["tins", 11.2, 4.8, 2], ["box", 18, 3, 2.4, 1], ["tins", 21.8, 2.4, 2.6], ["box", 27, 2.8, 1.8, 2]].map(([what, x, w, h, n = 1]) => thing("shelfThing", x, -24.35, 8.8, [w, h, 1.2], 0, { zone: "high", what, n })),
    // Power tools, back left
    thing("benchGrinder", -18, -21.6, 0, [8, 6, 6], 0, { zone: "power", label: "bench grinder", wall: true, joined: "steps" }), thing("drillCase", -25.4, -21.2, 0, [6, 3, 7], 0, { zone: "power", label: "drill case", wall: true, joined: "steps" }), thing("angleGrinder", -37.5, -16, 0, [7.5, 2.6, 3.4], 8, { zone: "power", label: "angle grinder" }), thing("drill", -31.6, -6.5, 0, [6.5, 5.5, 2.8], 24, { zone: "power", label: "drill" }), thing("jigsaw", -45, -7.2, 0, [2.4, 5, 6], 6, { zone: "power", label: "jigsaw" }),
    thing("powerStrip", -7, -22.8, 0, [7, 0.7, 1.7], 2, { zone: "power" }), thing("extensionCord", -1, -18.6, 0, [6, 0.6, 4.4], 10, { zone: "power", seed: 2 }), thing("extensionCord", 47, -8.6, 0, [5, 0.6, 4], 80, { seed: 5 }),
    // Hand tools and the vise, front left
    thing("benchVise", -42, 20.6, 0, [6, 5.5, 7.6], 0, { zone: "hand", label: "vise", wall: true }), thing("clampedBlock", -42.6, 4.6, 0, [6, 3, 4], 0, { zone: "hand", label: "block", joined: "wood" }), ...[[-45.9, 5.6, 0], [-39.3, 3.6, 180]].map(([x, z, t]) => thing("cClamp", x, z, 0, [2.2, 3.5], t, { joined: "wood", skip: true })), thing("woodSteps", -30.6, 8, 0, [6, 4.2, 8], 0, { zone: "hand", label: "offcuts", joined: "wood" }), thing("plank", -36.6, 6.2, 3.42, [11.4, 0.36, 2.6], -18.4, { zone: "high", tilt: 7, high: true, skip: true }), thing("screwdriverTin", -31, 18.7, 0, [3, 5.2], 0, { zone: "hand", label: "screwdrivers" }),
    // The middle. Something lies under the cloth
    thing("coveredThing", 0, 2, 0, [10, 5, 8], 0, { zone: "arena", label: "something under a cloth" }), thing("boltTin", -14, -6, 0, [3.2, 3.4], 40, { zone: "arena", label: "tin of bolts" }), thing("oilCan", 12.6, 12, 0, [3, 4.5], 20, { zone: "arena", label: "oil can" }), thing("barClamp", -13, 16.6, 0, [9, 2.2, 2], 4, { zone: "arena", label: "bar clamp" }), thing("tapeMeasure", 9.4, -10.4, 0, [2.2, 1.8, 1.8], 12, { zone: "arena", label: "tape measure" }),
    // Lying around. You walk over these
    thing("hammer", -8.6, 9.6, 0, [2.6, 0.8, 8], 62, { bloody: true }), thing("hammer", 28.4, 2.8, 0, [2.6, 0.8, 7.6], -30, { look: "rubber" }),
    ...[[-24.6, 15.4, 1.9, 7.4, 24, "24"], [-22.4, 13.4, 1.5, 6, 30, "19"], [-36.6, 15.8, 1.3, 5.2, 100, "15"], [34.2, -11.4, 1.2, 4.6, 66, "12"], [16.8, 0.6, 1.7, 6.8, -48, "22"], [-47.6, 11.2, 1.1, 4.2, 10, "10"], [-12.4, -14.6, 1.4, 5.4, 72, "17"]].map(([x, z, w, l, t, size], i) => thing("wrench", x, z, 0, [w, 0.4, l], t, { mark: size, old: i % 3 === 2 })),
    thing("spanner", 17, -6.4, 0, [1.9, 0.5, 7], 50), ...[[-25, 3.4, "red", 34, 5.8], [22.6, 6.4, "blue", -60, 5.4], [38.4, 13, "yellow", 74, 4.8], [4.6, -7.4, "black", 20, 5.8], [-41.4, -11.4, "red", 110, 5]].map(([x, z, color, t, l], i) => thing("screwdriver", x, z, 0, [0.8, 0.8, l], t, { color, cross: i % 2 === 1 })),
    thing("pliers", 38.2, -10, 0, [2.2, 0.6, 5.8], 40), thing("pliers", 39.4, 5.6, 0, [2.2, 0.6, 5.2], -30, { type: "long", color: "blue" }), thing("pliers", -7, -11.4, 0, [2.2, 0.6, 5.4], 110, { type: "cutter", color: "black" }), thing("hacksaw", -36.4, 0.2, 0, [3.6, 0.6, 11], 78), thing("chisel", -26, 9.4, 0, [0.9, 0.7, 6.4], 14), thing("chisel", -24.4, 7.4, 0, [0.6, 0.7, 5.8], 34), thing("knife", 14.6, -13, 0, [1, 0.6, 5.4], 58), thing("allenKeys", -28.4, -13.6, 0, [3, 0.6], 20),
    thing("ductTape", 17.4, -17.8, 0, [3.2, 1.2], 0, { seed: 2 }), thing("ductTape", -48.4, 0.6, 0, [2.8, 1], 0, { seed: 5 }),
    ...[[-36, 22, "red"], [-21.2, 21, "blue"], [2.7, -15, "grey"], [48.1, 2.9, "red"], [7.3, 20, "grey"], [-33, -15, "blue"], [20, -1.8, "red"], [-46, 16.6, "grey"]].map(([x, z, color], i) => thing("oilRag", x, z, 0, [5, 0.75, 4.4], i * 67, { color, seed: i + 1 })), ...[[-20.4, -15, 6, 0.7], [-46, -1.8, 5, 0.6], [-31, 14, 5.4, 0.5], [-39.6, 8.6, 3.4, 0.4]].map(([x, z, w, h], i) => thing("sawdustHeap", x, z, 0, [w, h, w], i * 50, { seed: i + 2 })),
    ...[["duck2", 28.6, 13, 6, 4.5, 24], ["duck", 39, 23, 5, 3.75, -8], ["first", 7.8, 8.6, 6, 4.5, 36], ["magnet", -47.6, -14.6, 4.6, 3.45, 30], ["wire", -14.6, 2.2, 4.6, 3.45, 44]].map(([id, x, z, w, d, t]) => thing("plan", x, z, 0, [w, 0.03, d], t, { id })), ...[[0, 25.4, -3.8, 28], [1, 38.6, -5.8, 40], [2, 47, 17.6, 14], [3, -27.4, -10, 46]].map(([n, x, z, t]) => thing("scrapNote", x, z, 0, [3.4, 0.03, 3.4], t, { n })),
    // Small and loose: you push these. So does The Magnet
    ...[[-20, 5.6, 1.1], [16, 4.8, 1.2], [30.6, -14.6, 1], [-34.4, -11, 1.1], [-3.4, -9.6, 0.9], [40, 2, 1]].map(([x, z, w], i) => ({ kind: i % 2 ? "socket" : "bigNut", at: [x, z], size: [w, i % 2 ? w : w * 0.55], turn: i * 25, weight: 1.4, steel: true })), ...[[-17.6, -9, 2.8], [24.4, 11.6, 2.2], [-37.6, 12.6, 2.6], [-9.4, -17, 2.2]].map(([x, z, l], i) => ({ kind: "bigBolt", at: [x, z], size: [0.8, 0.6, l], turn: i * 77 + 20, weight: 1.2, steel: true })),
    // The way out, on the wall in the far corner
    thing("breakerBox", -47.2, -23.4, 0, [5, 7, 3], 0, { zone: "power", label: "power switch", wall: true, always: true }),
  ],
  puddles: [{ at: [14.6, 13], r: 2, color: "oil", run: [1.4, 1.6] }, { at: [-38.6, -12.8], r: 1.7, color: "oil", run: [-1.2, 0.6] }, { at: [6, -4.8], r: 1.2, color: "oil", run: [0.4, -1.2] }, { at: [-42.4, 14], r: 1.4, color: "oil" }, { at: [29.8, -10.8], r: 1.1, color: "oil", run: [1, 0.2] }, { at: [-19.6, -11.4], r: 1.3, color: "oil", run: [0.2, 1.4] },
    { at: [6.6, 4], r: 1.6, color: "blood", run: [1.8, 0.4] }, { at: [-5.4, 7.6], r: 1.1, color: "blood", run: [-0.8, 1] }, { at: [40.4, 1.4], r: 1.3, color: "blood", run: [-1, 0.8] }, { at: [-38.4, 18.6], r: 1.5, color: "blood", run: [1.2, -0.8] }, { at: [-34.6, -3], r: 1.1, color: "blood" }, { at: [34.8, -11.8], r: 1.2, color: "blood", run: [-0.6, 1] }, { at: [-14.6, -17.4], r: 1.3, color: "blood", run: [0.6, 1.4] }, { at: [27.4, -6.4], r: 1, color: "paint", run: [0.8, 0.6] }],
  // Where the 3 small monsters wait. The Tin is one of the three paint cans, another one every night
  lairs: { wire: { at: [-21, 1.6], socket: [-10.4, -20.2] }, magnet: { at: [-37, 10.4], turn: 40 }, tin: { oneOf: "paintCan" } },
  hooks: { sounds: { iron: [44.6, 2, 9], grinder: [-18, 4, -21.6], radio: [5.4, 10, -24], cloth: [0, 3, 2], cans: [24, 3, -8.4], wall: [0, 12, -25], strip: [-7, 1, -22.8], switch: [-47.2, 3, -22] }, scares: { cloth: [0, 2, 2], outline: [40, 12.2, -25.4], opened: [43.6, 1.4, -1.4], vise: [-42, 4, 20.6] } },
  // Only a plan so far: a rough arena in the middle, to try the size of it (F10). The fight itself comes after the review
  arena: { from: [-26, -12.5], to: [18, 22.5], stays: ["pegboard", "benchVise", "benchGrinder", "solderStation"] },
  loose: ["socket", "bigNut", "bigBolt"], tall: ["toolbox", "paintCan", "partsOrganizer", "benchGrinder", "drill", "jigsaw", "benchVise", "magnifier", "screwdriverTin", "oilCan", "breakerBox", "coveredThing", "woodSteps", "shelf"], wide: { toolbox: 7, shelf: 6, coveredThing: 5 },
  stains: { many: [60, 85], near: [[2, 3, 8], [-42, 18, 6], [42, 0, 6], [35, -11, 6], [-33, -6, 7], [-18, -17, 6], [-10, 8, 7], [25, -9, 6], [-37, -13, 6], [33, 16, 6]], always: [["pool", 5.6, 5, 3.4], ["drag", 10, 5.4, 5], ["drag", 17, 8, 5], ["drag", 24, 10.6, 4.6], ["prints", 36, 2, 3], ["smear", -7, 11, 4.4], ["splatter", -9, 7, 5], ["splatter", 41, -4, 5], ["pool", -39.6, 16.4, 3], ["drag", -36.6, 13, 4.6], ["prints", -44, -16, 3], ["smear", -45, -19, 4], ["splatter", -30, -9, 5], ["pool", 36, -12, 3], ["prints", -46, -17.6, 2.6], ["splatter", -18, -16, 5], ["smear", 26, -12, 4]] },
  clutter: [{ kind: "screw", at: [0, 0], spread: 50, count: 70 }, { kind: "screw", at: [33, -9], spread: 5, count: 14 }, { kind: "nut", at: [0, 0], spread: 50, count: 34 }, { kind: "washer", at: [0, 0], spread: 50, count: 34 }, { kind: "bolt", at: [-14, -8], spread: 6, count: 12 }, { kind: "bolt", at: [0, 0], spread: 48, count: 16 }, { kind: "nail", at: [-36, 6], spread: 10, count: 22 }, { kind: "nail", at: [0, 0], spread: 50, count: 24 }, { kind: "swarf", at: [-18, -16], spread: 6, count: 24 }, { kind: "swarf", at: [-39, 15], spread: 6, count: 18 }, { kind: "swarf", at: [-37, -12], spread: 6, count: 14 }, { kind: "zipTie", at: [10, -16], spread: 14, count: 9 }, { kind: "zipTie", at: [42, 4], spread: 9, count: 6 }, { kind: "shaving", at: [-34, 9], spread: 11, count: 44 }, { kind: "shaving", at: [32, 16], spread: 8, count: 10 }, { kind: "crumb", at: [-38, 4], spread: 15, count: 70 }, { kind: "crumb", at: [10, 0], spread: 40, count: 40 }, { kind: "toothBit", at: [34, -9], spread: 4, count: 6 }, { kind: "toothBit", at: [0, 3], spread: 9, count: 8 }, { kind: "fly", at: [40, 1.6], turn: 40 }, { kind: "fly", at: [7.4, 1], turn: -60 }],
  batteries: {
    onDesk: 9, first: [41, 0, 13.2],
    spots: [[47.6, 0, 15.4], [37.4, 0, 3.4], [27.8, 0, 6.4], [48.6, 0, -6], [28.6, 0, -18.6], [14.6, 0, -3.6], [19, 8.8, -22], [-3.6, 0, -14.6], [-3, 8.8, -22], [-21.6, 0, -8], [-31, 0, -12], [-49, 0, -4], [-39, 0, -2.6], [-36.4, 0, 13.6], [-20, 0, 11], [-3, 0, 14.6], [13.6, 0, 22], [8.6, 0, -4.4]],
  },
  hiding: [
    [36, 2, -14.4], [41, 2, -14.4], [34.6, 4.2, -17.2], [42.4, 4.2, -17.2], [42, 6.5, -21.6], [24.4, 8.8, -22], [14.6, 8.8, -22], [2, 8.8, -22], [-8.6, 8.8, -22], [-18, 6, -21], [-24.6, 3, -19.4], // up high, and in the drawers
    [-41.6, 0, -20], [-34.8, 0, -10.2], [-49, 0, -11.4], [-43.4, 3, 4.6], [-30.6, 4.2, 8.6], [-49.4, 0, 18.6], [-20.6, 0, -15.4], [16.8, 0, -13.4], [28.4, 0, -15.6], [48.8, 0, -15], [37.6, 0, -2.6], [26.6, 0, 22.6], [14.6, 0, -21.6], // behind things
    [-36.9, 0, 22.8], [-22.4, 0, 22], [1.4, 0, -16], [49, 0, 4], [6, 0, 21], [28.6, 0, 12.8], // half under a rag or a drawing
  ],
  glint: 1.35, // how much brighter the things to find blink here. They are better hidden
  drain: 0.8, pool: garagePool, pick: 8,
  goal: "get to the power switch",
  ending: { title: "YOU WERE NEVER A TOY", line: "the box is closed. the address is a desk you know." },
  exit: { kind: "breakerBox", at: [-46.6, -18.6], words: "pull the main switch", beam: { from: [-24, 40, 14], to: [2, 0, -2], power: 5 } },
};
