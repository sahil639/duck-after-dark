import * as THREE from "three";
import { config } from "../config.js";
import { stain } from "../render/surface.js";

// Blood on the desk, different every run. All stains are painted on one map, seen from straight above.
// Every surface looks up its own spot on that map (render/surface.js), so a stain follows keys, paper and book edges.
// Red = wet and fresh, green = old and dry. How bright = how thick.
const S = 384, TAU = Math.PI * 2, R = () => Math.random(), span = ([a, b]) => a + R() * (b - a), pick = (list) => list[Math.floor(R() * list.length)];
const canvas = (w, h = w) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const grey = (v) => `rgb(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0})`;
const dot = (c, x, y, r, v = 1) => { c.fillStyle = grey(v); c.beginPath(); c.ellipse(x, y, r, r * (0.8 + R() * 0.3), R() * 3, 0, TAU); c.fill(); };
const blob = (c, x, y, r, rough, v = 1) => { // a wobbly round shape
  const n = 14, p = Array.from({ length: n }, (_, i) => { const k = r * (1 + (R() - 0.5) * rough), a = i / n * TAU; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; });
  c.fillStyle = grey(v); c.beginPath();
  p.forEach((q, i) => { const m = p[(i + 1) % n], mid = [(q[0] + m[0]) / 2, (q[1] + m[1]) / 2]; i ? c.quadraticCurveTo(...q, ...mid) : c.moveTo(...mid); });
  c.quadraticCurveTo(...p[0], (p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2); c.fill();
};
// Streaks left by something dragged from left to right. It starts thick and runs dry.
function streaks(c, x0, x1, y, wide, n) {
  const arc = (R() - 0.5) * wide * 1.3;
  for (let i = 0; i < n; i++) {
    const k = (i + R()) / n - 0.5, from = x0 + Math.abs(k) * wide * 0.5 + R() * wide * 0.25, end = x0 + (x1 - x0) * (0.3 + R() ** 1.5 * 0.7) * (1 - Math.abs(k) * 0.6), lw = wide / n * (0.5 + R() * 1.9), swing = (R() - 0.5) * wide * 0.14;
    const at = (x) => { const q = (x - x0) / (x1 - x0); return y + k * wide * (1 - q * 0.25) + arc * q * q + Math.sin(q * 5 + i) * swing * q; };
    for (let x = from, gap = 0; x < end; x += 4) { // many short bits, thinner and thinner, with dry gaps near the end
      const q = (x - from) / (end - from);
      if (gap > 0) { gap--; continue; }
      if (R() < q * q * 0.22) { gap = 1 + R() * 6 | 0; continue; }
      c.strokeStyle = grey(0.95 - q * 0.4); c.lineWidth = Math.max(0.8, lw * Math.min(1, 0.3 + q * 8) * (1 - q ** 1.6 * 0.9)); c.lineCap = "round";
      c.beginPath(); c.moveTo(x, at(x)); c.lineTo(x + 4.5, at(x + 4.5)); c.stroke();
    }
  }
}

// draw = one stamp. size = how big on the desk. The duck is about 2 tall
const KINDS = {
  drip: { size: [1.1, 2.4], draw(c) { let x = S * 0.2, y = S * (0.35 + R() * 0.3); for (let i = 0; i < 6; i++) { const r = S * (0.018 + R() ** 2 * 0.075); dot(c, x, y, r); for (let k = 0; k < 5; k++) if (R() < r / S * 9) { const a = R() * TAU; dot(c, x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6, 2 + R() * 4, 0.8); } x += S * (0.08 + R() * 0.07); y += (R() - 0.5) * S * 0.2; } } },
  splatter: { size: [1.6, 3.8], draw(c) {
    const m = S / 2, lean = R() * TAU;
    blob(c, m, m, S * 0.1, 0.7);
    for (let i = 0; i < 46; i++) {
      const a = R() < 0.6 ? lean + (R() - 0.5) * 1.8 : R() * TAU, d = S * (0.1 + R() ** 1.6 * 0.36), r = S * (0.004 + R() ** 3 * 0.03), long = 1 + d / S * 7 * R();
      c.save(); c.translate(m + Math.cos(a) * d, m + Math.sin(a) * d); c.rotate(a); c.fillStyle = grey(0.7 + R() * 0.3); c.beginPath(); c.ellipse(0, 0, r * long, r, 0, 0, TAU); c.fill(); c.restore();
      if (i < 9) { c.strokeStyle = grey(0.85); c.lineWidth = S * (0.006 + R() * 0.02); c.lineCap = "round"; c.beginPath(); c.moveTo(m, m); c.lineTo(m + Math.cos(a) * d * 0.7, m + Math.sin(a) * d * 0.7); c.stroke(); }
    }
  } },
  smear: { size: [2, 4.2], draw(c) { blob(c, S * 0.2, S / 2, S * 0.1, 0.5); streaks(c, S * 0.16, S * 0.94, S / 2, S * 0.24, 17); } },
  drag: { size: [4, 7], draw(c) { streaks(c, S * 0.03, S * 0.97, S / 2, S * 0.3, 26); streaks(c, S * 0.1, S * 0.9, S * 0.46, S * 0.12, 8); } },
  prints: { size: [2, 2.5], draw(c) { // the tips of three or four fingers
    const n = R() < 0.6 ? 4 : 3;
    for (let f = 0; f < n; f++) {
      c.save(); c.translate(S * (0.16 + f * 0.22), S * (0.5 - Math.sin((f + 0.6) / n * Math.PI) * 0.2 + R() * 0.04)); c.rotate((f - 1.5) * 0.12 + (R() - 0.5) * 0.15);
      const w = S * 0.082, h = S * 0.125, slip = R() < 0.35;
      c.beginPath(); c.ellipse(0, 0, w, h, 0, 0, TAU); c.fillStyle = grey(0.16); c.fill(); c.clip();
      c.lineWidth = S * 0.0095;
      for (let i = 0; i < 11; i++) { c.strokeStyle = grey(0.62 + R() * 0.35); c.setLineDash([20 + R() * 40, R() * 5]); c.beginPath(); c.ellipse(w * 0.08, h * 0.18, i * w * 0.155 + 2, i * h * 0.15 + 3, 0.1, 0, TAU); c.stroke(); }
      c.restore(); c.setLineDash([]);
      if (slip) { c.save(); c.translate(S * (0.16 + f * 0.22), S * 0.62); c.rotate(Math.PI / 2); streaks(c, 0, S * 0.3, 0, w * 1.5, 7); c.restore(); }
    }
  } },
  pool: { size: [1.7, 3], draw(c) { const m = S / 2; blob(c, m, m, S * 0.26, 0.5); for (let i = 0; i < 4; i++) { const a = R() * TAU; blob(c, m + Math.cos(a) * S * 0.2, m + Math.sin(a) * S * 0.2, S * (0.06 + R() * 0.11), 0.4); } for (let i = 0; i < 6; i++) { const a = R() * TAU; dot(c, m + Math.cos(a) * S * 0.42, m + Math.sin(a) * S * 0.42, 3 + R() * 8); } } },
};

// Thick in the middle, thin at the rim
function soften(from) {
  const small = canvas(S / 12), out = canvas(S), c = out.getContext("2d");
  small.getContext("2d").drawImage(from, 0, 0, S / 12, S / 12);
  c.fillStyle = "#000"; c.fillRect(0, 0, S, S);
  c.globalAlpha = 0.68; c.drawImage(from, 0, 0);
  c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.36; c.imageSmoothingQuality = "high"; c.drawImage(small, 0, 0, S, S);
  return out;
}
const tint = (from, color) => { const o = canvas(S), c = o.getContext("2d"); c.drawImage(from, 0, 0); c.globalCompositeOperation = "multiply"; c.fillStyle = color; c.fillRect(0, 0, S, S); return o; };
function makeStamps() {
  return Object.fromEntries(Object.entries(KINDS).map(([name, k]) => [name, Array.from({ length: 4 }, () => {
    const o = canvas(S), c = o.getContext("2d");
    c.fillStyle = "#000"; c.fillRect(0, 0, S, S);
    k.draw(c);
    const soft = soften(o);
    return { fresh: tint(soft, "#f00"), old: tint(soft, "#0f0") };
  })]));
}

export function createStains({ near, always = [], many: more }, [w, d]) {
  const o = config.stains, sheet = canvas(16, 10), c = sheet.getContext("2d"), list = [];
  let map = null, stamps = null, unit = 1;
  const put = (kind, x, z, { old = R() < o.old, size = span(KINDS[kind].size), turn = R() * TAU } = {}) => {
    list.push({ kind, x, z, old, size });
    c.save(); c.translate((x + w / 2) * unit, (z + d / 2) * unit); c.rotate(turn);
    c.globalCompositeOperation = "lighten"; c.globalAlpha = o.faint + R() * (1 - o.faint);
    c.drawImage(pick(stamps[kind])[old ? "old" : "fresh"], -size * unit / 2, -size * unit / 2, size * unit, size * unit);
    c.restore();
  };
  const around = ([x, z, r]) => { const a = R() * TAU, k = Math.sqrt(R()) * r; return [THREE.MathUtils.clamp(x + Math.cos(a) * k, -w / 2 + 0.6, w / 2 - 0.6), THREE.MathUtils.clamp(z + Math.sin(a) * k, -d / 2 + 0.6, d / 2 - 0.6)]; };
  const somewhere = () => (R() < o.near ? around(pick(near)) : [(R() - 0.5) * (w - 2), (R() - 0.5) * (d - 2)]);
  // Something was pulled over the edge
  function trail() {
    const [x, z] = around(pick(near)), ends = [[-w / 2 - 0.4, z + (R() - 0.5) * 5], [w / 2 + 0.4, z + (R() - 0.5) * 5], [x + (R() - 0.5) * 6, d / 2 + 0.4]].sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)), [ex, ez] = ends[0];
    const far = Math.hypot(ex - x, ez - z), a = Math.atan2(ez - z, ex - x), bow = (R() - 0.5) * far * 0.25, n = Math.max(2, Math.round(far / 2.2));
    const at = (k, off) => { const side = Math.sin(k * Math.PI) * bow + off; return [(x + (ex - x) * k - Math.sin(a) * side + w / 2) * unit, (z + (ez - z) * k + Math.cos(a) * side + d / 2) * unit]; };
    put("pool", x, z, { old: false, size: 2.4, turn: a });
    c.save(); c.globalCompositeOperation = "lighten"; c.lineCap = "round";
    for (let i = 0; i < 30; i++) { // one long drag, made of many thin lines
      const off = ((i + R()) / 30 - 0.5) * 1.5, wide = (0.03 + R() * 0.09) * unit, len = Math.max(2, Math.round(far * 6)), start = R() * 0.08, thin = Math.abs(off) * 0.35 + R() * 0.25;
      for (let j = Math.round(start * len), gap = 0; j < len; j++) {
        if (gap > 0) { gap--; continue; }
        if (R() < thin * 0.22) { gap = 2 + R() * 9 | 0; continue; }
        const k = j / len, wave = Math.sin(k * 7 + i * 0.4) * 0.05;
        c.strokeStyle = `rgb(${175 + R() * 60 - thin * 60 | 0},0,0)`; c.lineWidth = wide * (0.7 + R() * 0.5);
        c.beginPath(); c.moveTo(...at(k, off + wave)); c.lineTo(...at(k + 1.15 / len, off + wave)); c.stroke();
      }
    }
    c.restore();
    list.push({ kind: "trail", x: (x + ex) / 2, z: (z + ez) / 2, old: false, size: far });
    for (let i = 0; i < n; i++) put("drip", x + (ex - x) * i / n + (R() - 0.5) * 2.8, z + (ez - z) * i / n + (R() - 0.5) * 2.8, { old: false });
  }
  return {
    list, sheet,
    reset() {
      if (!map) return;
      list.length = 0;
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.fillStyle = "#000"; c.fillRect(0, 0, sheet.width, sheet.height);
      const many = Math.round(span(more ?? o.many)), names = Object.keys(KINDS);
      for (const [kind, x, z, size] of always) put(kind, x + (R() - 0.5), z + (R() - 0.5), { size });
      trail();
      for (let i = 0; i < 2 + R() * 2; i++) put("pool", ...somewhere(), { old: true });
      for (const k of names) put(k, ...somewhere());
      while (list.length < many) put(pick(["drip", "drip", "splatter", "splatter", "smear", "smear", "prints", "prints", "drag"]), ...somewhere());
      map.needsUpdate = true;
    },
    // Bigger map = sharper stains
    sharpness(px) {
      if (sheet.width === px) return;
      stamps ??= makeStamps();
      sheet.width = px; sheet.height = Math.round(px * d / w); unit = px / w;
      map?.dispose();
      map = new THREE.CanvasTexture(sheet);
      map.anisotropy = 4;
      stain.stainMap.value = map;
      stain.stainStep.value.set(1 / sheet.width, 1 / sheet.height);
      this.reset();
    },
    ink(on) { stain.stainInk.value = on ? 1 : 0; }, // less gore: ink and coffee instead
  };
}

// Tells a prop's surfaces where they sit on the map. Things that can be pushed take their stains with them.
export function stainable(group) {
  group.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  group.traverse((o) => {
    if (!o.isMesh || !o.material.isMeshStandardMaterial) return;
    if (o.isInstancedMesh) return o.geometry.setAttribute("home", new THREE.InstancedBufferAttribute(new Float32Array(o.count * 4).fill(2), 4)); // 2 = look at where it is now
    const p = o.geometry.attributes.position, a = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(a, i * 4);
    o.geometry.setAttribute("home", new THREE.BufferAttribute(a, 4)); // the last number stays 0 = use this spot. Missing = no stains
  });
}
