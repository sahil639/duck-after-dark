import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { config } from "../config.js";
import { quality } from "../render/quality.js";
import { photo } from "../render/skins.js";
import { marble } from "../render/surface.js";
import { SCRAWL } from "./papers.js";
import { dice, mat, paint, write, HAND } from "./kit.js";

// The lab bench: a slab of dark marble with broken edges, old stains and a weak mirror. How it shines is in render/surface.js, numbers in config.bench.
const TAU = Math.PI * 2;
export function benchTop({ desk: [w, d], prints = [] }) {
  const W = w / 2, D = d / 2, r = dice(21), chips = [];
  for (let i = 0; i < 150; i++) chips.push([r() * (w + d) * 2, 0.1 + r() ** 3 * 0.9, (0.06 + r() ** 2.5 * 0.5) * config.bench.chips]); // where, how wide, how deep
  const broken = (s) => { let c = 0.02 * Math.sin(s * 3.1) ** 2 * config.bench.chips; for (const [at, wide, deep] of chips) { const k = Math.abs(s - at) / wide; if (k < 1) c = Math.max(c, deep * (1 - k ** 2.5) * (0.72 + 0.28 * Math.sin(s * 17 + at) * Math.sin(s * 41 + at * 3))); } return c; };
  // Go round the edge. Each step has a few points from the flat top down to the underside
  const path = [], step = 0.08;
  for (const [x0, z0, x1, z1] of [[-W, D, W, D], [W, D, W, -D], [W, -D, -W, -D], [-W, -D, -W, D]]) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / step); for (let i = 0; i < n; i++) path.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n]); }
  const PROFILE = [[0.9, 0, 0, 0], [0.16, 0, 1, 0], [0.05, -0.05, 0.9, 0.3], [0, -0.16, 0.8, 0.8], [0, -0.32, 0.5, 0.9], [0, -0.5, 0.2, 0.8], [0, -0.9, 0, 0], [0, -1.36, 0, 0], [0.14, -1.5, 0, 0]], P = PROFILE.length, pos = [], index = [];
  path.forEach(([x, z], i) => { const c = broken(i * step); for (const [inset, y, pull, drop] of PROFILE) { const k = Math.min(inset + c * pull, 0.85 + inset * 0.05); pos.push(THREE.MathUtils.clamp(x, -W + k, W - k), y - c * drop * 0.7, THREE.MathUtils.clamp(z, -D + k, D - k)); } });
  path.forEach((_, i) => { const a = i * P, b = ((i + 1) % path.length) * P; for (let j = 0; j < P - 1; j++) index.push(a + j, a + j + 1, b + j, b + j, a + j + 1, b + j + 1); });
  const rim = new THREE.BufferGeometry();
  rim.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); rim.setIndex(index); rim.computeVertexNormals();
  const n = rim.attributes.normal; for (let i = 0; i < path.length; i++) n.setXYZ(i * P, 0, 1, 0);
  const flat = new THREE.PlaneGeometry(w - 1.8, d - 1.8).rotateX(-Math.PI / 2); flat.deleteAttribute("uv");
  marble.benchMarks.value = benchMarks(w, d, prints);
  return new THREE.Group().add(new THREE.Mesh(mergeGeometries([rim, flat]), mat("#ffffff", 0.4, { kind: "marble" })));
}

// Rings left by flasks, and pale spots where something ate the polish. Then what was written on the bench, and the footprints of another duck
// One foot, toes to +x: heel, three toes with a claw, skin between them, and what it dragged along
function webbed(c, u, r, much) {
  const full = c.fillStyle, toes = [[0.44, -0.4], [0.62, 0], [0.44, 0.4]]; c.globalAlpha = 0.6; c.beginPath(); c.moveTo(-0.36 * u, 0); c.quadraticCurveTo(-0.1 * u, -0.2 * u, toes[0][0] * u, toes[0][1] * u); c.quadraticCurveTo(0.3 * u, -0.14 * u, toes[1][0] * u, 0); c.quadraticCurveTo(0.3 * u, 0.14 * u, toes[2][0] * u, toes[2][1] * u); c.quadraticCurveTo(-0.1 * u, 0.2 * u, -0.36 * u, 0); c.fill();
  c.globalAlpha = 1; c.strokeStyle = full; c.lineCap = "round"; c.lineWidth = u * 0.1; for (const [x, y] of toes) { c.beginPath(); c.moveTo(-0.3 * u, 0); c.quadraticCurveTo(0.05 * u, y * 0.35 * u, x * u, y * u); c.stroke(); c.beginPath(); c.arc((x + 0.1) * u, y * 1.12 * u, u * 0.035, 0, 7); c.fill(); }
  c.beginPath(); c.arc(-0.36 * u, 0, u * 0.09, 0, 7); c.fill(); for (let i = 0; i < 2 + much * 6; i++) { c.beginPath(); c.arc((r() - 0.9) * 1.1 * u, (r() - 0.5) * 0.8 * u, u * 0.05 * r() ** 2 + u * 0.01, 0, 7); c.fill(); }
}
const benchMarks = (w, d, prints) => paint(2048, Math.round(2048 * d / w), (c, W, H) => {
  const r = dice(5), u = W / w, at = (x, z) => [(x + w / 2) * u, (z + d / 2) * u];
  const ring = (x, z, size, color, a) => { const [X, Y] = at(x, z); for (let i = 0; i < 8; i++) { c.strokeStyle = `rgba(${color},${a * (0.4 + r() * 0.6)})`; c.lineWidth = u * (0.03 + r() * 0.13); c.beginPath(); c.arc(X + r() * 2, Y + r() * 2, size * u + (r() - 0.5) * 3, r() * TAU, r() * TAU + 4); c.stroke(); } };
  for (const [x, z, s] of [[-17, -14, 1.6], [-9.6, -9.4, 1.5], [-5.6, -9, 1.3], [-24.4, -11, 1.7], [-13, -2.4, 1.5], [0.6, -14, 2], [11.4, -11.4, 1.6], [18.6, -14.2, 1.8], [-31, 11, 2], [29.6, 5, 1.4]]) ring(x, z, s, r() < 0.5 ? "120,116,98" : "40,26,14", 0.3);
  for (let i = 0; i < 26; i++) { // etched
    const [X, Y] = at((r() - 0.5) * w, (r() - 0.5) * d), s = u * (0.4 + r() ** 2 * 2.2);
    for (let k = 0; k < 9; k++) { const x = X + (r() - 0.5) * s * 1.5, y = Y + (r() - 0.5) * s * 1.5, q = s * (0.25 + r() * 0.6), g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, "rgba(116,120,114,.09)"); g.addColorStop(0.8, "rgba(116,120,114,.07)"); g.addColorStop(1, "rgba(116,120,114,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); }
  }
  // Dried crusts, in the colour of what was spilled
  for (const [x, z, s, col] of [[-33, 0.4, 2.6, "122,132,40"], [-6, 12, 2.4, "122,132,40"], [12.6, 17, 2.8, "76,34,84"], [2.6, -17, 2.4, "76,34,84"], [28, -11.4, 3, "134,84,24"], [36.6, -17.6, 2.6, "134,84,24"], [-14, 6, 2, "96,42,16"], [20, 14.4, 2.2, "150,140,110"], [-37, -10, 2, "60,110,110"]]) for (let k = 0; k < 14; k++) { const [X, Y] = at(x + (r() - 0.5) * s * 1.5, z + (r() - 0.5) * s * 1.2), q = u * s * (0.2 + r() * 0.5); c.fillStyle = `rgba(${col},.1)`; c.beginPath(); c.arc(X, Y, q, 0, TAU); c.fill(); c.strokeStyle = `rgba(${col},.34)`; c.lineWidth = u * 0.05; c.stroke(); }
  for (const [x, z, size, turned, words, red] of SCRAWL) if (words) { const [X, Y] = at(x, z); c.save(); c.translate(X, Y); c.rotate(-turned * Math.PI / 180); for (let k = 0; k < (red ? 3 : 2); k++) write(c, words, r() * 2, r() * 2, size * u * 1.25, red ? "rgba(150,16,10,.8)" : "rgba(176,172,150,.6)", HAND); if (red) { c.strokeStyle = "rgba(150,16,10,.75)"; c.lineWidth = u * 0.1; c.beginPath(); c.moveTo(-size * u * 2, size * u * 0.62); c.lineTo(size * u * 2.2, size * u * (0.5 + r() * 0.2)); c.stroke(); } c.restore(); }
  let side = 1, left = 0; // webbed feet, bloodier with every step
  for (let i = 0; i < prints.length - 1; i++) { const [ax, az] = prints[i], [bx, bz] = prints[i + 1], l = Math.hypot(bx - ax, bz - az), a = Math.atan2(bz - az, bx - ax); for (; left < l; left += 1.15) { const k = left / l, much = (i + k) / prints.length, [X, Y] = at(ax + (bx - ax) * k - Math.sin(a) * 0.42 * side, az + (bz - az) * k + Math.cos(a) * 0.42 * side); side *= -1; c.save(); c.translate(X, Y); c.rotate(a + side * 0.2); c.fillStyle = `rgba(${70 + much * 40},${26 - much * 20},${14 - much * 8},${0.45 + much * 0.45})`; webbed(c, u, r, much); c.restore(); } left -= l; }
});

let size = 0;
export async function loadBench(px) { // the sharp version is only fetched for High and Ultra
  if (px === size) return;
  size = px;
  const got = await Promise.all([photo(`marble-color-${px}`, true), photo(`marble-depth-${px}`)]);
  if (px !== size) return got.forEach((t) => t.dispose());
  ["marbleColor", "marbleDepth"].forEach((k, i) => { marble[k].value.dispose(); marble[k].value = got[i]; got[i].anisotropy = 8; });
}

// Draws the bench from below into a small picture, which the marble then shows. Only things on layer 1 are in it
export function createGloss(renderer, scene, camera, c) {
  const eye = new THREE.PerspectiveCamera(), look = new THREE.Vector3(), up = new THREE.Vector3(), px = new THREE.Vector2(), half = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  let target = null, odd = false;
  eye.layers.set(1); eye.matrixAutoUpdate = true;
  return {
    show(...things) { for (const g of things) g?.traverse((o) => o.layers.enable(1)); },
    get target() { return target; }, get power() { return marble.mirrorPower.value; },
    get size() { return target ? [target.width, target.height] : null; },
    apply() { if (!quality.now.gloss) { target?.dispose(); target = null; marble.mirrorPower.value = 0; } },
    half: false, // true = only every second picture, for the notebook scene
    render() {
      if (this.half && target && (odd = !odd)) return;
      const k = quality.now.gloss;
      if (!k || !c.reflect || camera.position.y < 0.1) { marble.mirrorPower.value = 0; return; }
      renderer.getDrawingBufferSize(px).multiplyScalar(k).round();
      if (!target) { target = new THREE.WebGLRenderTarget(px.x, px.y, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); marble.mirrorMap.value = target.texture; }
      else if (target.width !== px.x || target.height !== px.y) target.setSize(px.x, px.y);
      camera.updateMatrixWorld();
      camera.getWorldDirection(look); up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      eye.position.copy(camera.position); eye.position.y *= -1;
      eye.up.set(up.x, -up.y, up.z);
      eye.lookAt(look.x + eye.position.x, eye.position.y - look.y, look.z + eye.position.z);
      eye.updateMatrixWorld();
      eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      marble.mirrorView.value.copy(half).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      const was = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false; marble.mirrorPower.value = 0; // the marble itself is not in its own mirror
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, eye);
      renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = shadows;
      marble.mirrorPower.value = c.reflect;
    },
  };
}
