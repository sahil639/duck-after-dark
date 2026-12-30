// Level 1: The Late Shift. Levels are plain data, so new ones are just new files.
// at: [x, z] on the desk. size: [width, height, depth]. turn: degrees. y: lift off the desk.
// weight: how heavy it is to push (the duck is 4). No weight = bolted down.
export default {
  name: "The Late Shift", number: 1, ready: true,
  monsters: ["stapler", "crawler", "postits"],
  desk: [48, 30],
  spawn: { at: [-3, 9.5], turn: 36 },
  props: [
    { kind: "mat", at: [1.5, 4.4], size: [28, 0.03, 8.6], turn: -2 },
    { kind: "keyboard", at: [-1, 4], size: [10.71, 0.42, 3.35], turn: -2 },
    { kind: "monitor", at: [0, -9.5], size: [21, 12, 0.9], stays: true },
    { kind: "mouse", at: [7.6, 4.7], size: [1.72, 1, 2.8], turn: -10, weight: 1.5 },
    { kind: "receiver", at: [5.9, 1.7], turn: 58 },
    { kind: "mug", at: [-13, -1], size: [3.4, 3.8], weight: 3.5 },
    // Paperbacks, true to scale: 10 x 17.5 cm. id = which one, from world/covers.js. under = another book lies on it, so its corners stay down
    { kind: "book", id: "drowned-bell", at: [-18.60, -8.30], size: [2.38, 0.5, 4.08], turn: 8, y: 0.000, weight: 5.0, under: true, stays: true },
    { kind: "book", id: "fed-the-cat", at: [-18.42, -8.42], size: [2.38, 0.58, 4.08], turn: -14, y: 0.545, weight: 4.5, under: true, stays: true },
    { kind: "book", id: "frankenstein", at: [-18.70, -8.20], size: [2.38, 0.62, 4.08], turn: 16, y: 1.170, weight: 4.0, under: true, stays: true },
    { kind: "book", id: "moulting-season", at: [-18.46, -8.14], size: [2.38, 0.46, 4.08], turn: -5, y: 1.835, weight: 3.5, under: true, stays: true },
    { kind: "book", id: "feathers-basement", at: [-18.72, -8.35], size: [2.38, 0.52, 4.08], turn: 20, y: 2.340, weight: 3.0, under: true, stays: true },
    { kind: "book", id: "tell-tale-heart", at: [-18.50, -8.25], size: [2.38, 0.36, 4.08], turn: -10, y: 2.905, weight: 2.5, stays: true },
    { kind: "book", id: "hollow-nest", at: [-15.7, -6.3], size: [2.38, 0.54, 4.08], turn: 64, y: 0.000, weight: 3, under: true },
    { kind: "book", id: "switch-it-off", at: [-15.6, -6.4], size: [2.38, 0.48, 4.08], turn: 48, y: 0.585, weight: 3 },
    { kind: "book", id: "from-the-drawer", at: [-10.2, 6.6], size: [2.38, 0.44, 4.08], turn: 28, weight: 3 },
    { kind: "book", id: "dracula", at: [8.6, -5.6], size: [2.38, 0.6, 4.08], turn: -24, weight: 3 },
    { kind: "openBook", at: [-9.2, -8.6], size: [4.9, 0.42, 4.08], turn: 16 },
    { kind: "phone", at: [15.5, 10], size: [3.6, 0.4, 7.2], turn: 24, weight: 2.5 },
    { kind: "notepad", at: [-10.5, 10], size: [2.8, 0.7, 2.8], turn: 12, weight: 1.2 },
    { kind: "stapler", at: [-17, 6.5], size: [1.9, 2, 5.6], turn: 58, weight: 4 },
    { kind: "tape", at: [8.5, -2.2], size: [3.2, 1.2], weight: 1 },
    { kind: "lamp", at: [18.5, -8], size: [6, 1, 6], stays: true },
    { kind: "plant", at: [-21.2, 0.6], size: [4, 3], turn: 20 },
    { kind: "headphones", at: [18.5, 2], size: [6.4, 1.6, 5], turn: -28, weight: 3 },
    { kind: "pencil", y: 0.17, at: [5, 10.6], size: [0.42, 7], turn: 68, weight: 0.3 },
    { kind: "pencil", at: [-7.4, -3.4], size: [0.42, 6], turn: 20, weight: 0.3 },
    { kind: "sketchbook", at: [7.4, 12.1], size: [7, 0.16, 4.8], turn: -7, stays: true },
    { kind: "eraser", y: 0.17, at: [9.5, 11.5], size: [1.2, 0.8, 2], turn: -30, weight: 0.5 },
    { kind: "scrap", at: [-9.4, 13.7], size: [1.7], weight: 0.25 },
    { kind: "scrap", at: [13.5, -10.5], size: [1.9], weight: 0.25 },
    { kind: "scrap", at: [-10.5, -5.5], size: [1.5], weight: 0.25 },
    { kind: "paper", at: [-15.5, 12], size: [6, 0, 8], turn: 74, art: "wireframe", stays: true },
    { kind: "paper", at: [13, -4.5], size: [6, 0, 8], turn: -38, art: "note", stays: true },
    { kind: "clip", at: [1.5, 12.8], size: [1], turn: 30 },
    { kind: "clip", at: [-11, 5.6], size: [1], turn: -20 },
    { kind: "tumbler", at: [-7.3, 12.1], size: [2.3, 3.2], turn: -14 },
    { kind: "stylus", at: [21, 9.4], size: [0.44, 5], turn: 14, weight: 0.4 },
    { kind: "napkin", at: [-20.4, 9.6], size: [4.4, 0, 4.4], turn: 24 },
    { kind: "cookie", at: [-20.6, 9.7], size: [2.9, 0.5], y: 0.05, turn: 40, weight: 0.8 },
    { kind: "receipt", at: [-8.6, -0.9], size: [1.7, 0, 5.4], turn: 62, seed: 1 },
    { kind: "receipt", at: [16.4, 5.6], size: [1.7, 0, 4.2], turn: -72, seed: 2 },
    { kind: "receipt", at: [-14.6, -10.9], size: [1.7, 0, 6], turn: 100, seed: 3 },
    { kind: "sticky", at: [-5.4, -10], size: [2.1], turn: 28, seed: 0, stays: true },
    { kind: "sticky", at: [15.2, 14], size: [2.1], turn: -16, seed: 1, stays: true },
    { kind: "sticky", at: [-22.4, 5], size: [2.1], turn: 70, seed: 2, stays: true },
    { kind: "sticky", at: [2.6, -5.2], size: [2.1], turn: -34, seed: 3, stays: true },
    { kind: "cable", tangle: [21.3, -0.3, 1.5], path: [[23.9, -0.2], [23.3, -0.5]] },
    { kind: "cable", tangle: [-15.6, -13, 1.5], path: [[-17.4, -14.9], [-17, -14.2]] },
    { kind: "cable", path: [[18.5, -10.6], [19.6, -12.2], [17, -13.6], [17.6, -14.9]] },
    { kind: "cable", path: [[-1, 2.42], [-3.2, -0.6], [1.5, -4], [-1, -8.5]] },
    { kind: "cable", plug: true, path: [[14.4, 0.6], [12.6, -1.6], [10, -5], [6.4, -8.2], [3, -9.2]] },
  ],
  // The water from the glass: round blobs that flow together, [x, z, radius]
  spill: { pool: [[-4.9, 12.7, 0.95], [-3.5, 12.4, 1.1], [-2.2, 13.1, 0.7], [-3.9, 13.7, 0.55], [-0.6, 12.6, 0.24], [-1.3, 14.1, 0.2]] },
  // Blood, new every run. near = where there is most of it, [x, z, how wide]: the stapler, the crawler's hole, the lamp, the books, the front edge.
  // always = stains that are there every time: [kind, x, z, size]
  stains: {
    near: [[-16, 7, 5], [-15, 5, 7], [-1, 4, 6], [-1, 6.5, 5], [17, -5.5, 5], [-16.5, -7.5, 4.5], [2, 11, 6]],
    always: [["splatter", -18, -7.6, 3.4], ["smear", -16.4, -6.6, 3], ["pool", -9.2, -8.4, 2.2], ["prints", -10, -7.6, 2.2]],
  },
  // Small mess, just for looks: [x, z], how far it spreads, how many
  clutter: [
    { kind: "crumb", at: [-20.2, 9.8], spread: 3.6, count: 150 }, { kind: "crumb", at: [-1, 8.4], spread: 9, count: 110 }, { kind: "crumb", at: [6, 2], spread: 16, count: 170 },
    { kind: "staple", at: [-14.6, 7.6], spread: 3.2, count: 34 }, { kind: "staple", at: [-19, 4], spread: 4, count: 14 }, { kind: "staple", at: [5, -7], spread: 9, count: 12 },
    { kind: "rubbing", at: [10.4, 12.4], spread: 3, count: 120 }, { kind: "rubbing", at: [-13.6, 11], spread: 3.6, count: 60 },
    { kind: "shaving", at: [2.4, 9.2], spread: 2.4, count: 16 }, { kind: "shaving", at: [-7, -4.6], spread: 2.2, count: 9 },
    { kind: "clip", at: [2.2, 13.8], spread: 1.4, count: 3 }, { kind: "clip", at: [12, 9.6], spread: 2, count: 4 }, { kind: "clip", at: [-9, -9.4], spread: 2.4, count: 4 }, { kind: "clip", at: [21.4, 4.4], spread: 1.6, count: 3 },
    { kind: "penCap", at: [12.8, 11.4], turn: 70 }, { kind: "penCap", at: [-12.2, 2.6], turn: -30 }, { kind: "penCap", at: [5.4, -6.6], turn: 15 }, { kind: "penCap", at: [-1.8, 14.3], turn: 100 }, { kind: "penCap", at: [22.6, -8.4], turn: 160 },
    { kind: "fluff", at: [2, -13.2], spread: 9, count: 7 }, { kind: "fluff", at: [-23, -4.6], spread: 0.6, count: 2 }, { kind: "fluff", at: [22.6, 13.6], spread: 0.7, count: 2 },
    { kind: "fly", at: [0.6, 9.4], turn: 50 }, { kind: "fly", at: [15.4, -3.2], turn: -20 },
  ],
  // Places a battery can appear: [x, height, z]. Some are easy, most need a hop or a detour.
  batteries: {
    first: [3, 0, 10],
    spots: [[-18.6, 3.3, -8.3], [-13, 3.6, -1], [0, 0, -13], [21.5, 0, -12], [16.8, 1, -7], [3.3, 0.6, 3.2], [-21.5, 0, 12.5], [22, 0, 6.5], [-9, 0, -12]],
  },
  // Places an object to find can be hidden. Add more any time.
  hiding: [
    [-4.5, 0, -6], [13, 0, -13], [-22, 0, -13], [-5.2, 0.6, 4.4], [2.8, 0.5, -8.4], [21.5, 0, 12.5], [-14, 0, 13.4], [-12, 0, -8.5], [-22.4, 0, -3],
    [14.5, 0, -1.5], [11.5, 0, 13.3], [7.3, 1.2, -1.8], [15.5, 0.4, 10], [7.5, 0, -13], [-15, 0, 2.8], [22.3, 0, -3], [-12.5, 0, -13], [1.6, 0.6, 4.9],
  ],
  crawlerHole: [-1, 4], // where the Cord Crawler sleeps, under the keyboard
  // The boss fight, on the same desk. Props with stays: true stay where they are, the rest is swept off
  boss: {
    id: "hatchling",
    desk: [48, 30], light: 0.12,
    duck: [-3, 9.5], boss: [11.4, -2.4],    // where you both start: it rises in front of the lamp switch
    // Afterwards, on the real desk: where the ash lies, where you wake up, and how you walk to the switch
    after: { ash: [5.4, 0.6], duck: [10.6, 3.2], path: [[14.2, -2.4], [18.3, -3.9]] },
    room: { from: [-15, -5], to: [17, 8] }, // how far the boss may walk
    keepOff: [[18.5, -8, 9], [-18.6, -8.3, 8]],
    // small things that jump when it stamps: kind, x, z, size
    loose: [["scrap", -1, 3, 1.5], ["eraser", 4, 6, 1.2, 0.8, 2], ["scrap", -9, 2, 1.8], ["notepad", 11, 10.4, 2.2, 0.5, 2.2], ["tape", -4, -6, 2.6, 1], ["scrap", 6, -7, 1.6], ["eraser", 14.6, 11.6, 1.1, 0.7, 1.8], ["cookie", -13, 9, 2.3, 0.45], ["scrap", 1, 11.4, 1.4], ["scrap", -20.6, 0, 1.7]],
    // ring = how big the circle around it is, keepOff = the boss walks around it, use = how close you must be
    traps: [
      { id: "water", kind: "pour", name: "water glass", label: "water", at: [-8, 11.6], size: [1.15, 3.2], colour: "#93a9bd", liquid: "#3d5f80", clear: true, ring: 2.2, keepOff: 6.6, use: 5 },
      { id: "stapler", kind: "snap", name: "stapler", at: [-18.4, 4], size: [2.2, 1.7, 5.6], turn: 70, colour: "#a5443a", ring: 3.6, keepOff: 7.4, use: 6 },
      { id: "fan", kind: "wind", name: "desk fan", label: "fan", at: [20.4, 11], turn: -130, colour: "#7d9a92", ring: 2.8, keepOff: 7, use: 4.6 },
      { id: "coffee", kind: "pour", name: "coffee mug", label: "mug", at: [-10.2, -7], size: [1.6, 3], colour: "#a39a8d", liquid: "#2a1608", handle: true, ring: 2.5, keepOff: 6.6, use: 5 },
      { id: "cables", kind: "trip", name: "cables tight", label: "cables", at: [12.5, 3.4], size: [4], colour: "#b8612c", ring: 4.6, use: 0 },
    ],
    batteries: { first: [-14, 0, 11.5], spots: [[-14, 0, 11.5], [8, 0, 12.6], [21, 0, 2], [-20.5, 0, -2.4], [-6.8, 0, -6.2], [13, 0, -12], [-20.5, 0, 12], [15.5, 0, 13], [0, 0, 7.5]] },
  },
  pick: 5, // how many objects per run
  exit: { kind: "lamp", at: [18.5, -6.2] },
};
