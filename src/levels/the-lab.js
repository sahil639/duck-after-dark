import { labPool } from "../world/lab-finds.js";
import { LABELS } from "../world/labels.js";

// Level 2: The Lab Bench. x goes left to right (-42 to 42), z goes back to front (-22 to 22). 1 unit = 4 cm, the duck is 2 tall.
// Rule: 2.5 ducks (4.65) of free space around everything that stands. Check it with: node art/lab/map.mjs
// See late-shift.js for what the words mean. zone = which station a thing belongs to (only for the map). y = it stands on something. joined = these touch on purpose.
const A4 = [5.2, 0.03, 7.4], BOOK = [6.4, 0.2, 4.6];
export default {
  name: "The Lab Bench", number: 2, ready: false, // ready: true = players can pick it
  monsters: ["gloveHand", "acidJug", "stitchedFrog"],
  killer: "examiner", tale: false, deaths: { hand: "examiner", jug: "examiner", frog: "examiner" }, // whose death scene plays. They have none of their own yet. killer = who comes when the dark itself gets you
  beast: "examiner", // the microscope
  scares: { gap: [8, 18], bigFirst: [14, 34], bigGap: [22, 46], weights: { lens: 4, slam: 3, wake: 3, stare: 0, phone: 0, monitor: 0, reflection: 0 } }, // The Examiner is behind all of them. These numbers go over the ones in config.scares
  desk: [84, 44], far: 220, overview: 3.5,
  marble: true, light: false, glow: 0.7,
  parts: ["head", "skull", "brain", "heart", "duck", "glove", "glove2", "gloveheap", "hand", "frog", "pod1", "pod2", "pod3", "soft1", "soft2", "soft3"], // sculpted pieces it needs
  art: ["chemistry", "biology", "magic", "grimoire", ...Object.keys(LABELS).map((id) => `label-${id}`)], // pictures it needs, from public/textures/lab
  spawn: { at: [-35, 14.5], turn: 70 },
  zones: { jugs: "Reagent jugs", glass: "Glassware", heat: "Burner and heating", specimens: "Specimen corner", growth: "Bacteria and growth", weigh: "Weighing station", gloves: "Glove box", high: "High places to climb" },
  props: [
    // Specimen corner, back right
    { zone: "specimens", kind: "headJar", label: "head jar", at: [33.8, -13.6], size: [5.6, 7.2], turn: 22, stays: true },
    { zone: "specimens", kind: "duckJar", label: "duck jar", at: [23.9, -14.4], size: [4.2, 6.6], turn: 26, stays: true },
    { zone: "specimens", kind: "eyeJar", label: "eye jar", at: [31.6, -4.4], size: [2.6, 5], turn: 30, stays: true, joined: "eyes" },
    { zone: "specimens", kind: "dissectionTray", label: "frog's tray", at: [18.2, -3.3], size: [10, 1, 6.6], turn: -10, stays: true },
    { zone: "specimens", kind: "organTray", label: "heart and brain", at: [-4.46, -14.6], size: [7.1, 0.9, 4.5], turn: 4, stays: true, bloody: true, high: true },
    // Burner and heating, back middle
    { zone: "heat", kind: "ringStand", label: "ring stand + burner", at: [6.5, -13.4], size: [5.2, 11, 3.6], stays: true, joined: "heat" },
    { zone: "heat", kind: "burner", at: [7.4, -11], size: [2.4, 3.8], stays: true, joined: "heat" },
    { zone: "heat", kind: "mortar", label: "mortar", at: [15.45, -14.74], size: [3.4, 2.3], turn: 40, stays: true },
    // Metal stands, each next to the station it belongs to
    { zone: "heat", kind: "buretteStand", label: "burette stand", at: [5.4, -16.2], size: [3, 11.4, 2], stays: true, joined: "heat" },
    { zone: "specimens", kind: "retort", label: "retort stand", at: [32.2, -2.1], size: [3.2, 9.4, 2], turn: 8, stays: true, joined: "eyes" },
    { zone: "weigh", kind: "buretteStand", label: "burette holder", one: true, fill: "amber", at: [25.3, 14.1], size: [3, 10.6, 2], turn: 8, stays: true, joined: "drum" },
    { zone: "heat", kind: "tripod", label: "tripod", at: [-9.8, 7.55], size: [3.9, 3.4], stays: true },
    { zone: "gloves", kind: "tubeHolder", label: "tube holder", at: [-19.8, 11.9], size: [3.6, 1.9, 1.5], turn: 104, stays: true, joined: "gloves" },
    ...[[0, -28.4, 0.8, 70], [1, 3.8, 18.8, 20], [2, 12.6, -5.4, 62], [0, 38.4, -4.4, -40], [1, -29.4, -17.8, 130]].map(([what, x, z, turn]) => ({ kind: "looseIron", what, at: [x, z], size: [3, 0.3, 3], turn, stays: true })),
    { zone: "heat", kind: "thermometer", at: [2.2, -6.6], size: [0.9, 0.24, 4.6], turn: 52, stays: true },
    // Back left
    { zone: "glass", kind: "flaskDown", label: "tipped flask", at: [-15.2, -14], size: [3.4, 5.2], turn: -24, stays: true },
    { zone: "growth", kind: "microscope", label: "microscope", at: [-25.6, -14.2], size: [4.2, 9.42, 5.4], turn: 14, stays: true }, // its height decides how big it is. Width and depth are only its foot. Same height as ASLEEP in boss/examiner-body.js
    // Reagent jugs. One of them is not a jug
    ...[[-35.2, -14.4, 60], [-30.8, -5.4, 20], [-35.2, 3.6, 44], [-3.4, 14.4, 30]].map(([x, z, turn]) => ({ zone: "jugs", kind: "jug", label: "jug", at: [x, z], size: [4, 5.6], turn, stays: true })),
    // High places: three books like stairs, a ruler as a bridge, a crate. And a drum on the right, over the scale
    { zone: "high", kind: "bookStairs", label: "book stairs", at: [-19.9, -1], size: [8, 3.9, 9.6], stays: true, bloody: true, joined: "high" },
    { zone: "high", kind: "grimoire", at: [-21.6, 4.9], size: [5, 0.42, 3.75], turn: 5, stays: true, low: true, ramp: true, joined: "high" }, // you can walk up it
    ...[[0, -34.6, -18.4, 28], [1, 9.4, -18.2, -14], [2, 37.6, -12.6, 50], [3, -2.8, 4.4, 20]].map(([n, x, z, turn]) => ({ kind: "tornPage", n, at: [x, z], size: [2.9, 0.03, 2.25], turn, stays: true })),
    { zone: "high", kind: "crate", label: "crate", at: [-6.9, -2.4], size: [7.6, 3.9, 6.4], stays: true, bloody: true, joined: "crate" },
    { zone: "high", kind: "ruler", at: [-13, -2.6], y: 3.9, size: [7.6, 0.12, 2.5], turn: 3, stays: true, low: true, bloody: true },
    { zone: "high", kind: "skull", at: [-21.4, -4], y: 3.9, size: [3.4, 3.9, 5.1], turn: 28, stays: true },
    { zone: "glass", kind: "flask", at: [-5, -4], y: 3.9, size: [2.5, 3.9], fill: "blood", stays: true },
    { zone: "high", kind: "centrifuge", label: "centrifuge", at: [28.6, 10.2], size: [6.6, 3], turn: 10, stays: true, bloody: true, joined: "drum", low: true },
    { zone: "weigh", kind: "balance", label: "scale", at: [22.3, 9.6], size: [5.4, 1.2, 5.6], turn: 6, stays: true, joined: "drum" },
    // Bacteria and growth, middle
    { zone: "growth", kind: "petriDish", label: "petri dish", at: [5.2, 2.6], size: [7, 1.1], turn: 30, stays: true },
    { zone: "growth", kind: "tubeRack", label: "test tube rack", at: [8.8, 14.2], size: [10, 4.4, 2.8], turn: 14, stays: true },
    // Weighing, front right
    { zone: "weigh", kind: "weightStack", label: "weights", at: [36.2, 15.7], size: [2.2, 3.4], stays: true },
    { zone: "weigh", kind: "periodicTable", at: [19.4, 16.6], size: [10.5, 0.03, 7], turn: 20, stays: true },
    ...[[34.6, 11, 1.2, 1.7], [26.4, 17.4, 0.9, 1.3], [33, 18.6, 1.9, 0.42, "200"], [38.6, 10.6, 1.5, 0.36, "100"], [18.2, 5.2, 1.2, 0.32, "50"], [21.4, 16.4, 0.9, 0.28, "20"]].map(([x, z, w, h, slotted]) => ({ zone: "weigh", kind: "weight", slotted, at: [x, z], size: [w, h], turn: 36 + x * 9 % 50, weight: 1 + w * 2 })),
    // The way out: small, lying flat, with its own light
    { kind: "powerSwitch", label: "power switch", at: [36.2, 5], size: [2.6, 0.45, 3.4], turn: 30, stays: true, always: true },
    // Gloves, front left
    { zone: "gloves", kind: "gloveBox", label: "glove box", at: [-24.4, 13.4], size: [6.2, 2.6, 3.4], turn: 16, stays: true, joined: "gloves" },
    ...[[-30, 17.8, 40, "glove2"], [-17.6, 18.2, -110, "glove"], [-26.6, 8.4, 170, "glove", true], [-21.4, 17.4, 15, "glove2", true], [23.4, 1.2, 60, "glove2"], [30.6, -10, 200, "glove"]].map(([x, z, turn, look, flip]) => ({ zone: "gloves", kind: "glove", look, flip, at: [x, z], size: [2.2, 0.12, 4.4], turn, stays: true })),
    // Pages, everywhere they were dropped. page = which one, see world/papers.js
    ...[[0, -31.4, 9.4, 30], [1, -14, -8.6, 44], [2, 26.4, -8.6, 28], [3, 14, -8.8, 38], [4, 37.2, -7.4, 24], [5, 18.4, -17.2, 46], [6, -5.4, 7.8, 32], [7, 27, 3.6, 40], [2, -37.2, -4.6, 52], [7, -20.6, -17.2, 26], [4, 1.4, 17.1, 36], [3, 31, 17.4, 48]].map(([page, x, z, turn]) => ({ kind: "leaflet", page, at: [x, z], size: A4, turn, stays: true })),
    ...[[8, -0.6, -8.4, 30], [9, -18.4, 8.6, 34], [10, 27.4, -0.8, 34]].map(([page, x, z, turn]) => ({ kind: "notebook", page, at: [x, z], size: BOOK, turn, stays: true })),
    // The notebook with the drawing that looks at you. It lies where the old prints cross the middle
    { kind: "fieldBook", at: [14, 6.5], size: [5.2, 0.3, 7.4], turn: 34, stays: true },
    // Small and loose: the duck pushes these away
    ...[[-12, 5, 1.1], [0.2, -4.6, 0.9], [11.6, -8, 1.1], [10.6, 8.2, 0.9], [-9, 17.6, 1], [2.2, 11, 0.8], [21.6, -9.8, 1], [-26, -8.8, 1.1], [33.4, 1.4, 0.9]].map(([x, z, w], i) => ({ kind: "stopper", at: [x, z], size: [w, w * 0.95], turn: i * 40, weight: 0.6 })),
    ...[[-31.4, -10.6, "pill-1"], [-30.2, -0.4, "pill-2"], [-15.6, 9.6, "pill-3"], [20, -13, "pill-4"]].map(([x, z, label], i) => ({ kind: "pillBottle", label, small: true, at: [x, z], size: [1.5, 2.3], turn: 36 + i * 9, weight: 1.2 })),
    { kind: "whiteBeaker", at: [10.6, 10.4], size: [2.1, 2.7], turn: 30, weight: 1.6 }, { kind: "whiteBeaker", at: [-9.2, -9.4], size: [1.7, 2.1], turn: 200, weight: 1.3 },
  ],
  // Liquid on the bench. run = which way it ran, bubbles = how many places it boils
  puddles: [
    { at: [-10.4, -12.4], r: 1.5, color: "blood", run: [1.6, 2.6], bubbles: 3 }, { at: [-3.4, -10.9], r: 1.1, color: "blood", run: [0, 1.6] }, { at: [27.8, -11.6], r: 1.7, color: "amber", bubbles: 2 }, { at: [33, -0.8], r: 1.2, color: "blood", run: [-1.4, 1] }, { at: [22.4, 1.4], r: 1.6, color: "blood", run: [0.8, 1.2] },
    { at: [-33.6, -0.6], r: 1.3, color: "acid", run: [1.4, 0.8], bubbles: 7 }, { at: [-6.4, 11.6], r: 1.2, color: "acid", bubbles: 6 }, { at: [12.2, 17.6], r: 1.5, color: "bruise", run: [1.6, 0.4], bubbles: 4 }, { at: [2.6, -17.4], r: 1.4, color: "bruise", bubbles: 3 }, { at: [-21.4, 4.9], r: 0.9, color: "blood", run: [0.6, 1.4] },
    { at: [-26.4, 17.2], r: 1.4, color: "blood", run: [-1.4, 0.5] }, { at: [32.4, 13.8], r: 1.3, color: "blood", run: [1.2, 0.9] }, { at: [-22, -9.6], r: 1.4, color: "water" }, { at: [-38.4, 9.6], r: 1.2, color: "water", run: [0.4, 1.4] }, { at: [37.4, -18], r: 1.3, color: "amber" }, { at: [-14.6, 17], r: 0.9, color: "blood" },
  ],
  // Where the 3 monsters rest, looking like things that belong here. The jug is a different one every night
  lairs: { hand: { at: [-12.6, 13.2], turn: -60 }, jug: { oneOf: "jug" }, frog: { at: [18.2, -3.2], y: 0.42, turn: 12 } },
  // Hooks for later: where sounds could come from
  hooks: { sounds: { flame: [7.4, 3.8, -11], growth: [5.6, 1, 2.6], jars: [30, 3, -10], jugs: [-32, 3, -4], frog: [18.2, 1, -3.6], gloves: [-24.4, 2, 13.4], switch: [36.2, 1, 5], crate: [-6.9, 2, -2.4] } },
  // The microscope wakes up. The middle of the bench is empty for the fight. late-shift.js explains the words
  boss: {
    id: "examiner", desk: [46, 30], light: 0.12, duck: [-3, 9.5], boss: [9, -3],
    clears: [-23, -12.2, 26, 22], gone: ["microscope"],      // everything between x -23 and 26, z -12.2 and 22 is swept away, and the microscope is not in its place any more
    after: { ash: [26.2, 4.4], duck: [30.6, 7.4], path: [[33.2, 6.6], [35, 5.4]] },
    room: { from: [-19, -7], to: [20, 9] }, keepOff: [[28.6, 10.2, 8], [-24.4, 13.4, 7]],
    loose: [["scrap", -1, 3, 1], ["scrap", -9, 2, 1.1], ["scrap", 6, -7, 0.9], ["scrap", -20.6, 0, 1.1], ["scrap", 15, 10.6, 0.9]],
    traps: [
      { id: "acid", kind: "pour", icon: "beaker", name: "beaker of acid", label: "acid", at: [-8, 11.6], size: [1.25, 3.3], colour: "#93a9bd", liquid: "#7fae1c", clear: true, ring: 2.3, keepOff: 6.6, use: 5 },
      { id: "shock", kind: "zap", icon: "shock", name: "red button", label: "shock", at: [-18, 3.4], size: [3, 1.1, 4], turn: 70, colour: "#3f5a52", ring: 3.2, keepOff: 7, use: 6 },
      { id: "burner", kind: "flame", icon: "burner", name: "gas burner", label: "burner", at: [20, 10.6], colour: "#8a6a34", ring: 2.7, keepOff: 7, use: 4.6 },
      { id: "spirit", kind: "pour", icon: "flaskIcon", name: "beaker of solvent", label: "solvent", at: [-10.2, -8], size: [1.35, 3], colour: "#93a9bd", liquid: "#a8480e", clear: true, ring: 2.4, keepOff: 6.6, use: 5 },
      { id: "hoses", kind: "trip", icon: "cables", name: "rubber hoses tight", label: "hoses", at: [11.6, 3.4], size: [4], colour: "#7d3f2a", ring: 4.6, use: 0 },
    ],
    batteries: { first: [-14, 0, 11.5], spots: [[-14, 0, 11.5], [7, 0, 12.6], [21.5, 0, 1.4], [-20.5, 0, -3.4], [-4.8, 0, -7.2], [13, 0, -10], [-20, 0, 11], [14.5, 0, 13], [0, 0, 7.5]] },
  },
  loose: ["stopper", "weight", "pillBottle"], tall: ["headJar", "duckJar", "eyeJar", "organTray", "ringStand", "jug", "microscope", "tubeRack", "retort", "buretteStand", "tripod"], wide: { tubeRack: 5 },
  stains: { many: [60, 85], near: [[31, -10, 8], [24, -11, 5], [-22, 13, 6], [18, -4, 6], [31, -4, 5], [-6, -11, 6], [-13, -2, 7], [28, 11, 6], [-20, 1, 6]], always: [["smear", 28.6, -8, 4.2], ["pool", 20.4, 1.6, 3], ["prints", -17, 10.8, 3], ["drag", -19, 16.4, 4.6], ["drag", -5, -10, 4.4], ["smear", -7, -1, 4], ["pool", -19, 3, 3], ["prints", 34, 8, 3], ["prints", 37.5, 2.4, 2.6], ["drag", 32, 7, 4.6], ["splatter", -4, -15, 5], ["splatter", 24, 10, 5], ["pool", 33, -10, 3.4], ["smear", -13, -3, 4]] },
  clutter: [{ kind: "scalpel", at: [0, 0], spread: 40, count: 20 }, { kind: "scalpel", at: [27, -9], spread: 8, count: 5 }, { kind: "scalpelRed", at: [28, -9], spread: 7, count: 6 }, { kind: "scalpelRed", at: [-4, -10.6], spread: 4, count: 2 }, { kind: "scalpelRed", at: [18, 1.4], spread: 3, count: 1 }, { kind: "scalpelStuck", at: [28.6, -11.8], turn: 60 }, { kind: "scalpelStuck", at: [-8.6, -12.6], turn: -40 }, { kind: "scalpelStuck", at: [24.6, -4.2], turn: 130 }, { kind: "tweezers", at: [13, 0.6], turn: 70 }, { kind: "tweezers", at: [0.4, -11.4], turn: -30 }, { kind: "tweezers", at: [-22, -11.4], turn: 20 }, { kind: "crumple", at: [-6, 3], spread: 34, count: 9 }, { kind: "cork", at: [6, 10], spread: 9, count: 8 }, { kind: "cork", at: [0, 0], spread: 40, count: 12 }, { kind: "bone", at: [-5, -10], spread: 8, count: 7 }, { kind: "bone", at: [10, 2], spread: 34, count: 14 }, { kind: "toothBit", at: [15, -12], spread: 5, count: 12 }, { kind: "toothBit", at: [0, 0], spread: 38, count: 26 }, { kind: "crumb", at: [4, 4], spread: 34, count: 50 }, { kind: "fly", at: [27, -5.4], turn: 40 }, { kind: "fly", at: [-10, 9.6], turn: -70 }, { kind: "fly", at: [-1, -11], turn: 10 }],
  flame: { at: [7.4, -11], height: 3.8 },
  batteries: {
    onDesk: 8, first: [-28.6, 0, 10.8],
    spots: [[-39, 0, -9], [-31, 0, -18.6], [-25.4, 0, -4], [-10.6, 0, -18.8], [-9, 0, 3.4], [1, 0, -18.8], [11.4, 0, -18.6], [11.2, 0, -4.8], [28.8, 0, -17.8], [38.8, 0, -9.6], [22.6, 0, 3.6], [38.6, 0, 18.4], [14.6, 0, 11.4], [3.6, 0, 18.6], [-6, 0, 18.6], [-17.4, 3.9, -4.8], [28.6, 3, 10.2]],
  },
  hiding: [
    [-39, 0, -18.4], [-30.6, 0, -18.6], [-39, 0, 0], [-29.6, 0, 3.2], [-15.4, 0, -18.6], [-20.6, 0, -9], [-38, 0, 18.4], [-21.6, 0, 18.4], [-14.4, 0, 7.6], [-13.4, 0, 1.4],
    [1, 0, -10.6], [11, 0, -14.8], [20.4, 0, -18.4], [38.8, 0, -17.6], [35.4, 0, -8], [27, 0, -5.4], [15.4, 0.45, -2.8], [12.4, 0, 0.8], [15.8, 0, 14.6], [33.2, 0, 7], [38.8, 0, -1], [22.2, 0, 14.6],
    [-9.4, 3.9, -1.2], [-19.3, 3.9, -1.9], [30.2, 3, 11.2], // up high
  ],
  // An old duck walked here before you. Its prints follow this line (world/bench.js)
  prints: [[-41, 8], [-33.6, 7], [-27, 6.6], [-20, 6.8], [-11, 7], [-4, 10.4], [6, 9.4], [13.4, 7], [12.2, -5.6], [18, -10], [23.6, -11.4]],
  drain: 0.8, // the battery lasts longer here, because everything is further away
  pool: labPool, pick: 6,
  goal: "get to the power switch",
  ending: { title: "THE POWER IS BACK", line: "the lights are on. count the jars again." },
  exit: { kind: "powerSwitch", at: [35.8, 5], words: "press the power switch", beam: { from: [20, 38, 8], to: [0, 0, -2], power: 4.5 } },
};
