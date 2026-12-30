import { mat, place, turn, box, cyl, ball, donut, lathe, tube } from "./kit.js";

// The things to find on the workbench. All of them belonged to a duck, or to the one who made them
const M = { pale: mat("#c9c6b8", 0.6, { kind: "plastic" }), mid: mat("#8a8f8e", 0.35, { metalness: 0.7, kind: "metal" }), dark: mat("#26292a", 0.6, { kind: "plastic" }), gold: mat("#b9a06a", 0.4, { metalness: 0.5 }), red: mat("#8c1a12", 0.6, { kind: "plastic" }), yellow: mat("#c08e1e", 0.5, { kind: "plastic" }), wool: mat("#a8482a", 1, { kind: "rag" }), card: mat("#b89f70", 0.9, { kind: "card" }), blood: mat("#6a0d08", 0.25) };
const PI = Math.PI;
const GARAGE = [
  { id: "pencil", name: "his pencil", make: () => [turn(place(cyl(0.16, 0.16, 2, M.red, 6), 0, 0.17, 0), PI / 2), turn(place(cyl(0.02, 0.16, 0.4, M.card, 6), 0, 0.17, -1.2), -PI / 2)] },
  { id: "sparkplug", name: "spark plug", make: () => [turn(place(lathe([[0, 0], [0.12, 0], [0.12, 0.3], [0.2, 0.34], [0.24, 0.9], [0.24, 1]], M.pale), 0, 0.36, -1), PI / 2), turn(place(cyl(0.36, 0.36, 0.3, M.mid, 6), 0, 0.36, 0.14), PI / 2), turn(place(cyl(0.22, 0.22, 0.6, M.mid), 0, 0.36, 0.55), PI / 2)] },
  { id: "glasseye", name: "spare eye", make: () => [place(ball(0.46, M.dark, 24), 0, 0.46, 0), place(donut(0.4, 0.07, M.gold), 0, 0.1, 0)].map((o, i) => (i ? turn(o, PI / 2) : o)) },
  { id: "squeaker", name: "a voice", make: () => [place(cyl(0.6, 0.6, 0.5, M.pale), 0, 0.25, 0), place(cyl(0.2, 0.26, 0.4, M.red), 0, 0.66, 0), ...[-1, 0, 1].map((i) => place(box(0.7, 0.03, 0.05, M.dark, 0.01), 0, 0.51, i * 0.2 + 0.001))] },
  { id: "tag33", name: "tag 33", make: () => [place(box(1.5, 0.08, 0.9, M.card, 0.03), 0, 0.06, 0), turn(place(donut(0.14, 0.05, M.gold), -0.55, 0.12, 0), PI / 2), ...[0.05, 0.42].flatMap((x) => [-0.2, 0, 0.2].map((z) => place(box(0.22, 0.03, 0.06, M.red, 0.01), x, 0.11, z)))] },
  { id: "plumb", name: "plumb bob", make: () => [turn(place(lathe([[0, 0], [0.42, 0.9], [0.42, 1.2], [0.16, 1.4], [0.16, 1.6], [0, 1.6]], M.gold), 0, 0.42, -0.7), PI / 2), tube([[0, 0.4, 0.9], [0.3, 0.1, 1.2], [0.7, 0.06, 0.6], [0.9, 0.05, 1]], 0.04, M.pale, 16)] },
  { id: "mitten", name: "small mitten", make: () => [place(ball(0.6, M.wool, 20), 0, 0.26, -0.2), place(ball(0.26, M.wool, 14), 0.6, 0.2, 0), turn(place(cyl(0.36, 0.4, 0.5, M.pale), 0, 0.3, 0.55), PI / 2)].map((o, i) => { if (!i) o.scale.set(0.9, 0.42, 1.2); return o; }) },
  { id: "deadbulb", name: "a light that went out", cursed: true, make: () => [turn(place(lathe([[0.14, 0], [0.16, 0.2], [0.42, 0.7], [0.3, 1.1], [0, 1.24]], M.dark), 0, 0.4, -0.3), PI / 2), turn(place(cyl(0.18, 0.18, 0.5, M.gold), 0, 0.4, -0.5), PI / 2)] },
  { id: "bill", name: "a broken bill", cursed: true, make: () => { const o = place(ball(0.5, M.yellow, 20), 0, 0.2, 0); o.scale.set(1.1, 0.34, 1.3); return [o, place(box(0.8, 0.06, 0.1, M.blood, 0.02), 0, 0.3, -0.56)]; } },
];
export const garagePool = (desk) => [...GARAGE, ...desk.filter((i) => i.id === "ring")];
