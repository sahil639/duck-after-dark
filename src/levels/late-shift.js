// Level 1: The Late Shift. Levels are plain data, so new ones are just new files.
// at: [x, z] on the desk. size: [width, height, depth]. turn: degrees. y: lift off the desk.
// weight: how heavy it is to push (the duck is 4). No weight = bolted down.
export default {
  name: "The Late Shift",
  desk: [48, 30],
  spawn: { at: [-3, 9.5], turn: 36 },
  props: [
    { kind: "mat", at: [1.5, 4.4], size: [28, 0.03, 8.6], turn: -2 },
    { kind: "keyboard", at: [-1, 4], size: [16, 0.7, 5.6], turn: -2 },
    { kind: "monitor", at: [0, -9.5], size: [21, 12, 0.9] },
    { kind: "mouse", at: [11.5, 4.5], size: [2.4, 1.2, 3.8], turn: -8, weight: 1.5 },
    { kind: "mug", at: [-13, -1], size: [3.4, 3.8], weight: 3.5 },
    { kind: "book", at: [-18, -8], size: [8, 1.3, 6], turn: 6, weight: 16, title: "Grids and Ghosts", color: "#7a2418" },
    { kind: "book", at: [-18.3, -8], size: [7.2, 1.1, 5.4], turn: -9, y: 1.3, weight: 9, title: "Dead Pixels", color: "#1f5348" },
    { kind: "book", at: [-17.8, -8.1], size: [6.4, 0.9, 5], turn: 14, y: 2.4, weight: 6, title: "Kerning at Night", color: "#b8741c" },
    { kind: "phone", at: [15.5, 10], size: [3.6, 0.4, 7.2], turn: 24, weight: 2.5 },
    { kind: "notepad", at: [-10.5, 10], size: [2.8, 0.7, 2.8], turn: 12, weight: 1.2 },
    { kind: "stapler", at: [-17, 6.5], size: [1.9, 2, 5.6], turn: 58, weight: 4 },
    { kind: "tape", at: [8.5, -2.2], size: [3.2, 1.2], weight: 1 },
    { kind: "lamp", at: [18.5, -8], size: [6, 1, 6] },
    { kind: "plant", at: [-21.2, 0.6], size: [4, 3] },
    { kind: "headphones", at: [18.5, 2], size: [6.4, 1.6, 5], turn: -28, weight: 3 },
    { kind: "pencil", at: [5, 10.6], size: [0.42, 7], turn: 68, weight: 0.3 },
    { kind: "pencil", at: [-7.4, -3.4], size: [0.42, 6], turn: 20, weight: 0.3 },
    { kind: "eraser", at: [9.5, 11.5], size: [1.2, 0.8, 2], turn: -30, weight: 0.5 },
    { kind: "scrap", at: [-6.5, 13], size: [1.7], weight: 0.25 },
    { kind: "scrap", at: [13.5, -10.5], size: [1.9], weight: 0.25 },
    { kind: "scrap", at: [-10.5, -5.5], size: [1.5], weight: 0.25 },
    { kind: "paper", at: [-15.5, 12], size: [6, 0, 8], turn: 74, art: "wireframe" },
    { kind: "paper", at: [13, -4.5], size: [6, 0, 8], turn: -38, art: "note" },
    { kind: "clip", at: [1.5, 12.8], size: [1], turn: 30 },
    { kind: "clip", at: [3.4, 13.4], size: [1], turn: 100 },
    { kind: "clip", at: [-11, 5.6], size: [1], turn: -20 },
    { kind: "cable", path: [[-1, 1.3], [-3.5, -1.8], [1.5, -4], [-1, -8.5]] },
    { kind: "cable", plug: true, path: [[14.4, 0.6], [12.6, -1.6], [10, -5], [6, -9]] },
  ],
  // Places a battery can appear: [x, height, z]. Some are easy, most need a hop or a detour.
  batteries: {
    first: [3, 0, 10],
    spots: [[-18, 3.3, -8], [-13, 3.6, -1], [0, 0, -13], [21.5, 0, -12], [16.8, 1, -7], [6.5, 1.15, 2.5], [-21.5, 0, 12.5], [22, 0, 6.5], [-9, 0, -12]],
  },
  // Places an object to find can be hidden. Add more any time.
  hiding: [
    [-4.5, 0, -6], [13, 0, -13], [-22, 0, -13], [-6, 1.15, 4.5], [2.8, 0.5, -8.4], [21.5, 0, 12.5], [-14, 0, 13.4], [-12, 0, -8.5], [-22.4, 0, -3],
    [14.5, 0, -1.5], [11.5, 0, 13.3], [8.5, 1.2, -2.2], [15.5, 0.4, 10], [7.5, 0, -13], [-15, 0, 2.8], [22.3, 0, -3], [-12.5, 0, -13], [4, 1.15, 5],
  ],
  crawlerHole: [-1, 4], // where the Cord Crawler sleeps, under the keyboard
  pick: 5, // how many objects per run
  exit: { kind: "lamp", at: [18.5, -6.2] },
};
