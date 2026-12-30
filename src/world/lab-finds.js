import * as THREE from "three";
import { brokenThermometer } from "./thermometer.js";
import { mat, place, turn, box, cyl, ball, donut } from "./kit.js";

// The things to find on the lab bench
const M = { pale: mat("#c9c6b8", 0.6, { kind: "plastic" }), mid: mat("#777d7c", 0.6, { kind: "metal" }), dark: mat("#26292a", 0.6, { kind: "plastic" }), paper: mat("#cfc9b4", 0.9, { kind: "paper" }) };
const gold = mat("#b9a06a", 0.4, { metalness: 0.5 }), blood = mat("#7a1a14", 0.3);
const scaled = (list, k) => { const g = new THREE.Group().add(...list); g.scale.setScalar(k); return g; };
const LAB = [
  { id: "eggshell", name: "hatched egg", make: () => { const m = mat("#c9c6b8", 0.7, { side: THREE.DoubleSide }), cup = (y) => new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 10, 0, 6.29, y, 1.5), m); return [turn(place(cup(1.64), -0.35, 0.55, 0), 0.3), turn(place(cup(1.64), 0.75, 0.5, 0.3), 1.2, 0.6)]; } },
  { id: "badge", name: "id badge", make: () => [place(box(1.3, 0.1, 1.8, M.paper, 0.04), 0, 0.06, 0), place(box(0.6, 0.12, 0.7, M.dark, 0.03), -0.2, 0.08, -0.1), place(box(0.5, 0.2, 0.25, M.mid, 0.05), 0, 0.1, -0.95)] },
  { id: "slide", name: "microscope slide", make: () => [place(box(0.8, 0.1, 2, M.pale, 0.03), 0, 0.06, 0), place(cyl(0.26, 0.26, 0.04, blood), 0, 0.13, 0)] },
  { id: "bloodtube", name: "tube of blood", cursed: true, make: () => [turn(place(cyl(0.3, 0.3, 1.6, blood), 0, 0.32, 0), Math.PI / 2), turn(place(cyl(0.36, 0.36, 0.45, M.dark), 0, 0.36, -0.95), Math.PI / 2)] },
  { id: "smallkey", name: "small key", make: () => [turn(place(donut(0.38, 0.1, gold), 0, 0.12, -0.6), Math.PI / 2), place(box(0.18, 0.16, 1.3, gold, 0.04), 0, 0.12, 0.35), place(box(0.42, 0.14, 0.18, gold, 0.03), 0.2, 0.12, 0.85)] },
  { id: "thermometer", name: "broken thermometer", make: () => [scaled(brokenThermometer(9), 0.44)] },
  { id: "nametag", name: "name tag", make: () => [place(box(1.7, 0.12, 0.8, M.pale, 0.04), 0, 0.07, 0), place(box(1.2, 0.04, 0.16, M.dark, 0.01), 0, 0.14, 0.05)] },
  { id: "boxkey", name: "music box key", make: () => [turn(place(donut(0.3, 0.1, gold), -0.33, 0.5, 0), 0, 0, 0), place(donut(0.3, 0.1, gold), 0.33, 0.5, 0), place(cyl(0.12, 0.12, 0.7, gold), 0, 0.25, 0)] },
];
export const labPool = (desk) => [...LAB, ...desk.filter((i) => ["ring", "polaroid"].includes(i.id)).map((i) => (i.id === "polaroid" ? { ...i, name: "photo of you" } : i))];
