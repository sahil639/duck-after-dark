import * as THREE from "three";
import { surface } from "../render/surface.js";
import { mat, led, edged, place, box, paint, write, MONO } from "./kit.js";

// A full-size ANSI keyboard, 104 keys, true to scale: the duck is 8 cm, so one key step (19 mm) is 0.46.
// All keys are one small cap, drawn 104 times. Wide keys are pulled apart in the middle, so their corners stay round.
export const STEP = 0.46;
const EDGE = 0.18, PLATE = 0.3, CASE = 0.42, CAP = 0.21, COLS = 16, LINES = 7;

// Each row: [y, keys...]. A key is "name" or "name:width", "_" is a gap, and "!/1" puts two signs on one key.
const ROWS = [
  [0, "esc _1 f1 f2 f3 f4 _.5 f5 f6 f7 f8 _.5 f9 f10 f11 f12 _.25 prt scr brk"],
  [1.5, "~/` !/1 @/2 #/3 $/4 %/5 ^/6 &/7 */8 (/9 )/0 _/- +/= back:2 _.25 ins home pgup _.25 num / * -"],
  [2.5, "tab:1.5 Q W E R T Y U I O P {/[ }/] |/\\:1.5 _.25 del end pgdn _.25 7 8 9"],
  [3.5, "caps:1.75 A S D F G H J K L :/; \"/' enter:2.25 _3.5 4 5 6"],
  [4.5, "shift:2.25 Z X C V B N M </, >/. ?// shift:2.75 _1.25 ↑ _1.25 1 2 3"],
  [5.5, "ctrl:1.25 win:1.25 alt:1.25 space:6.25 alt:1.25 win:1.25 menu:1.25 ctrl:1.25 _.25 ← ↓ → _.25 0:2 ."],
];
// height, and how much the top leans. The back rows lean towards you, the front rows away: that is what makes it sculpted.
const ROW = [[1.22, -0.13], [1.22, -0.13], [1.05, -0.06], [0.95, 0], [0.96, 0.07], [1.0, 0.1]];
const USED = { W: 1, A: 1, S: 0.95, D: 1, space: 1, E: 0.65, Q: 0.45, R: 0.4, shift: 0.55, enter: 0.6, back: 0.5, ctrl: 0.4, tab: 0.3 }; // rubbed the most

export const KEYS = [];
ROWS.forEach(([y, line], row) => {
  let x = 0;
  for (const word of line.split(" ")) {
    const gap = word.match(/^_([\d.]+)$/), [, name, w = 1] = word.match(/^(.+?)(?::([\d.]+))?$/);
    if (!gap) KEYS.push({ name, x, y, w: +w, d: 1, row });
    x += +(gap?.[1] ?? w);
  }
});
KEYS.push({ name: "+", x: 21.5, y: 2.5, w: 1, d: 2, row: 2 }, { name: "enter", x: 21.5, y: 4.5, w: 1, d: 2, row: 4 });

const legends = () => paint(COLS * 128, LINES * 128, (c) => KEYS.forEach(({ name }, i) => {
  const x = (i % COLS) * 128, y = Math.floor(i / COLS) * 128, two = name.length === 3 && name[1] === "/";
  if (name === "space") return;
  if (name === "win") { c.fillStyle = "#fff"; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) c.fillRect(x + 24 + a * 21, y + 44 + b * 21, 18, 18); return; }
  if (name === "menu") { c.fillStyle = "#fff"; for (let k = 0; k < 3; k++) c.fillRect(x + 22, y + 46 + k * 15, 42, 6); return; }
  if (two) { write(c, name[0], x + 50, y + 38, 44, "#fff", MONO, "center", 600); write(c, name[2], x + 50, y + 92, 48, "#fff", MONO, "center", 600); }
  else if (name.length > 1) write(c, name, x + 14, y + 62, name.length > 4 ? 33 : 37, "#fff", MONO, "left", 600);
  else write(c, name, x + 58, y + 60, 74, "#fff", MONO, "center", 600);
}));

// One cap, 1 step wide: straight skirt, sides that lean in, a soft edge, and a hollow top
function capShape() {
  const P = STEP, pos = [], nor = [], hollow = [], idx = [], per = 7, n = per * 4, deep = 0.055 * P;
  // half width, half depth, corner, height, how much it faces up
  const rings = [[0.474, 0.474, 0.06, 0, 0.15], [0.466, 0.468, 0.065, 0.12, 0.2], [0.372, 0.41, 0.1, 0.86, 0.24], [0.357, 0.396, 0.105, 0.945, 0.55], [0.335, 0.374, 0.1, 0.99, 0.88], [0.31, 0.35, 0.09, 1, 1], [0.24, 0.27, 0.07, 1, 1], [0.16, 0.18, 0.05, 1, 1], [0.08, 0.09, 0.03, 1, 1]];
  for (const [hx, hz, r, up, face] of rings) for (let q = 0; q < 4; q++) for (let i = 0; i < per; i++) {
    const a = (q + i / (per - 1)) * Math.PI / 2, sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1, x = sx * (hx - r) + Math.cos(a) * r, z = sz * (hz - r) + Math.sin(a) * r;
    const flat = Math.sqrt(1 - face * face), h = up === 1 ? deep * Math.max(0, 1 - (x / 0.315) ** 2) : 0;
    pos.push(x * P, up * CAP - h, (z - up * 0.012) * P); hollow.push(h);
    nor.push(up === 1 ? -2 * deep * x / (0.315 ** 2 * P) : Math.cos(a) * flat, up === 1 ? 1 : face, up === 1 ? 0 : Math.sin(a) * flat);
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
  const mid = pos.length / 3, last = (rings.length - 1) * n;
  pos.push(0, CAP - deep, -0.012 * P); hollow.push(deep); nor.push(0, 1, 0);
  for (let i = 0; i < n; i++) idx.push(mid, last + (i + 1) % n, last + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("hollow", new THREE.Float32BufferAttribute(hollow, 1));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(hollow.length * 2), 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); // by hand: guessed ones leave creases at the corners
  g.normalizeNormals();
  g.setIndex(idx);
  return edged(g);
}

function capLook() {
  const look = mat("#ffffff", 0.55, { kind: "keys" }), print = legends(), P = STEP.toFixed(4);
  look.onBeforeCompile = function (s) {
    surface.call(this, s);
    s.uniforms.legend = { value: print };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float hollow; attribute vec2 cell, wide; attribute vec4 how; varying vec3 vLeg; varying vec2 vCell, vWide; varying vec4 vHow;")
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        if (how.y > .5 && hollow > 0.) objectNormal.xz *= -1.; // the spacebar bulges instead
        objectNormal = vec3(objectNormal.x * wide.x, objectNormal.y, (objectNormal.z - how.w * objectNormal.y) * wide.y); // undoes the stretch`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vec2 real = position.xz + sign(position.xz) * (wide - 1.) * ${P} * .5;
        transformed.xz = real / wide;
        transformed.y += hollow * 1.6 * how.y;
        vLeg = vec3(real, normal.y); vCell = cell; vWide = wide; vHow = how;`)
      .replace("#include <fog_vertex>", `#include <fog_vertex>
        vSkin.xz += real - position.xz;
        { mat3 way = mat3(instanceMatrix); way[0] = normalize(way[0]); way[1] = normalize(way[1]); way[2] = normalize(way[2]); vToView = normalMatrix * way; vToView /= length(vToView[0]); }`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D legend; varying vec3 vLeg; varying vec2 vCell, vWide; varying vec4 vHow;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        float onTop = smoothstep(.75, .95, vLeg.z);
        vec2 half_ = (vWide - 1.) * .5 + vec2(.33, .37), key = vLeg.xy / ${P};
        vec2 seat = vec2(key.x + (vWide.x - 1.) * .5 * vHow.z, key.y) / vec2(.62, .7) + .5; // words start at the left, letters sit in the middle
        float inside_ = step(0., min(seat.x, seat.y)) * step(max(seat.x, seat.y), 1.);
        float leg = texture2D(legend, (vCell + vec2(clamp(seat.x, .01, .99), 1. - clamp(seat.y, .01, .99))) / vec2(${COLS}., ${LINES}.)).a * onTop * inside_;`)
      .replace("#include <clearcoat_normal_fragment_begin>", `#include <clearcoat_normal_fragment_begin>
        // Fingers: the print rubs off, the middle goes shiny, dirt stays in the corners and down the sides
        float use = vHow.x, rub = texture2D(grimeMap, (vCell * 1.7 + key) * .19).r, rim = length(max(abs(key) - half_ + .2, 0.) / .2), shine = onTop * (1. - smoothstep(.35, 1., rim));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .04, .035), leg * mix(.92, .16, smoothstep(.55, .95, rub + use * .42)));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.62, .52, .4), clamp(onTop * smoothstep(.45, 1.1, rim) * (.25 + .55 * use) * (.5 + rub) + (1. - onTop) * (.18 + .3 * rub), 0., 1.));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.08, 1.02, .9), shine * use);
        roughnessFactor = mix(roughnessFactor, .17, shine * (.12 + .78 * use));`);
  };
  return look;
}

// The top of the case, with a hole for each group of keys
function caseTop(w, d, m) {
  const at = (x, y) => [x * STEP - w / 2 + EDGE, d / 2 - EDGE - y * STEP], o = 0.012, r = 0.16, s = new THREE.Shape(), a = w / 2 - 0.03, b = d / 2 - 0.03;
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  const hole = (...pts) => { const h = new THREE.Path(); pts.forEach(([x, y], i) => h[i ? "lineTo" : "moveTo"](...at(x, y))); h.closePath(); s.holes.push(h); };
  const rect = (x, y, rw, rh) => hole([x - o, y - o], [x - o, y + rh + o], [x + rw + o, y + rh + o], [x + rw + o, y - o]);
  rect(0, 0, 1, 1); rect(2, 0, 4, 1); rect(6.5, 0, 4, 1); rect(11, 0, 4, 1); rect(15.25, 0, 3, 1); rect(0, 1.5, 15, 5); rect(15.25, 1.5, 3, 2); rect(18.5, 1.5, 4, 5);
  hole([16.25 - o, 4.5 - o], [16.25 - o, 5.5 - o], [15.25 - o, 5.5 - o], [15.25 - o, 6.5 + o], [18.25 + o, 6.5 + o], [18.25 + o, 5.5 - o], [17.25 + o, 5.5 - o], [17.25 + o, 4.5 - o]);
  const g = new THREE.ExtrudeGeometry(s, { depth: CASE - PLATE - 0.02, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 8 });
  g.rotateX(-Math.PI / 2);
  return place(new THREE.Mesh(edged(g), m), 0, PLATE - 0.01, 0);
}

export function keyboard([w, , d]) {
  const shell = mat("#cbbfa6", 0.55, { kind: "plastic" }), plate = mat("#1c1a19", 0.6, { kind: "plastic" }), n = KEYS.length;
  const geo = capShape(), caps = new THREE.InstancedMesh(geo, capLook(), n), m = new THREE.Matrix4(), color = new THREE.Color();
  const cell = new Float32Array(n * 2), wide = new Float32Array(n * 2), how = new Float32Array(n * 4);
  KEYS.forEach((k, i) => {
    const [tall, lean] = ROW[k.row], space = k.name === "space", numpad = k.x >= 18.5, word = k.name.length > 1 && k.name[1] !== "/";
    k.at = [(k.x + k.w / 2) * STEP - w / 2 + EDGE, (k.y + k.d / 2) * STEP - d / 2 + EDGE];
    m.set(k.w, 0, 0, k.at[0], 0, tall, lean * k.d, 0.35, 0, 0, k.d, k.at[1], 0, 0, 0, 1);
    caps.setMatrixAt(i, m);
    cell.set([i % COLS, LINES - 1 - Math.floor(i / COLS)], i * 2);
    wide.set([k.w, k.d], i * 2);
    how.set([(numpad ? 0.2 : USED[k.name]) ?? 0.12, space ? 1 : 0, word ? 1 : 0, lean], i * 4);
    const mod = (word && !space) || "←↓→↑".includes(k.name) || (numpad && !/^[\d.]$/.test(k.name));
    caps.setColorAt(i, color.set(k.name === "P" ? "#52d98a" : k.name === "esc" ? "#d2452c" : k.name === "enter" && !numpad ? "#e08a2e" : mod ? "#8f8a80" : "#d9cfba"));
  });
  geo.setAttribute("cell", new THREE.InstancedBufferAttribute(cell, 2));
  geo.setAttribute("wide", new THREE.InstancedBufferAttribute(wide, 2));
  geo.setAttribute("how", new THREE.InstancedBufferAttribute(how, 4));
  caps.userData.pressable = KEYS;
  const lights = [0, 1, 2].map((i) => place(box(0.13, 0.02, 0.05, i ? plate : led("#b9c8ff", 0.5), 0.01), (19.2 + i * 1.3) * STEP - w / 2 + EDGE, CASE + 0.018, 0.55 * STEP - d / 2 + EDGE));
  return [place(box(w, PLATE, d, shell, 0.1), 0, PLATE / 2, 0), place(box(w - 0.24, 0.04, d - 0.24, plate, 0.01), 0, PLATE + 0.005, 0), caseTop(w, d, shell), ...lights, caps];
}

// Single keys that came off, for the death scene
export function looseCap(name, colour) {
  const i = KEYS.findIndex((k) => k.name === name), geo = capShape(), m = new THREE.InstancedMesh(geo, capLook(), 1);
  geo.setAttribute("cell", new THREE.InstancedBufferAttribute(new Float32Array([i % COLS, LINES - 1 - Math.floor(i / COLS)]), 2));
  geo.setAttribute("wide", new THREE.InstancedBufferAttribute(new Float32Array([1, 1]), 2));
  geo.setAttribute("how", new THREE.InstancedBufferAttribute(new Float32Array([0.5, 0, name.length > 1 ? 1 : 0, 0]), 4));
  m.setMatrixAt(0, new THREE.Matrix4()); m.setColorAt(0, new THREE.Color(colour)); m.frustumCulled = false;
  return m;
}
export { CAP };
