import * as THREE from "three";
import { dice } from "../world/kit.js";

// The warning. A pair of 8-bit eyes over whatever is about to hurt you: shut, opening, watching you, locked on (red, about a second), and a flash when it strikes.
// Drawn like the reference: hard pixels, few colours, 32 x 16 a frame, no smoothing. Every monster tells its own mood: beast.alarm = { state, y }. Sizes and speed are in config.eyes.
const W = 32, H = 16, FRAMES = 6;
const INK = { white: "#ffffff", black: "#000000", green: "#00ff00", cyan: "#00ffff", blue: "#0000ff", pink: "#ff00ff", grey: "#7a7a7a", yellow: "#ffff00", red: "#ff0000", dark: "#8a0000", rose: "#ffb0b0" };
const LOOKS = [[0, 0], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]; // where the pupils point, y down
const ROWS = ["closed", "opening", ...LOOKS.map((_, i) => `watching${i}`), "locked", "attack"];
// One eye, dot by dot. open: 0 to 1, look: where to, mad: red, narrow and slanted. side: -1 left, 1 right
function eye(dot, cx, { open = 1, look = [0, 0], mad = false, side = 1, flash = false, seed = 1 }) {
  const r = dice(seed), cy = 8, R = 6.7, ix = cx + look[0] * 1.9 - 0.4, iy = cy + look[1] * 1.7 + 0.3, main = mad ? INK.red : INK.green;
  const top = (x) => cy - R * open + (mad ? Math.max(-1, 2.4 - side * (x - cx) * 0.62) : 0), low = cy + R * Math.min(1, open * 1.15) * (mad ? 0.72 : 1);
  if (open < 0.12) { for (let x = -6; x <= 6; x++) { dot(cx + x, cy + (Math.abs(x) > 4 ? 0 : 1), x % 3 ? INK.green : INK.grey); if (x % 4 === 0 && Math.abs(x) < 6) dot(cx + x, cy + 2, INK.black); } return; } // shut: a thin line
  for (let y = 0; y < H; y++) for (let x = Math.ceil(cx - 7.5); x <= cx + 7.5; x++) {
    const d = Math.hypot(x - cx, y - cy), odd = (x + y) & 1; if (d > 7.35) continue;
    const t = top(x); if (y < t - 1 || y > low + 0.6) continue;
    if (y < t) { dot(x, y, INK.black); continue; } // the lid
    if (flash) { dot(x, y, d > 6.5 ? INK.red : INK.white); continue; }
    if (d > R) { const k = r(); dot(x, y, mad ? (k < 0.5 ? INK.dark : INK.black) : k < 0.4 ? INK.black : k < 0.8 ? INK.green : INK.grey); continue; }
    let c = mad ? (odd && y < cy ? INK.rose : INK.white) : INK.white; const low2 = (x - cx) * 0.6 + (y - cy);
    if (low2 > 3.2 || (low2 > 1.6 && odd)) c = mad ? (odd ? INK.red : INK.rose) : INK.cyan;
    const q = Math.hypot(x - ix, y - iy);
    if (q < 4.5) c = q > 3.95 ? (odd ? (mad ? INK.dark : INK.blue) : r() < 0.3 ? INK.pink : INK.black) : q > 3 ? INK.black : (x - ix) + (y - iy) > 1.6 && odd ? INK.black : main;
    if (Math.hypot(x - ix + 0.3, (y - iy) * (mad ? 0.62 : 1) - 0.2) < (mad ? 1.15 : 1.5)) c = INK.black;
    if (x === Math.round(ix - 1) && y === Math.round(iy - 2)) c = INK.white; if (x === Math.round(ix) && y === Math.round(iy - 2)) c = mad ? INK.white : INK.yellow;
    dot(x, y, c);
  }
}
export function eyeSheet() {
  const s = Object.assign(document.createElement("canvas"), { width: W * FRAMES, height: H * ROWS.length }), c = s.getContext("2d");
  ROWS.forEach((row, j) => { for (let i = 0; i < FRAMES; i++) {
    const dot = (x, y, col) => { if (x < 0 || y < 0 || x >= W || y >= H) return; c.fillStyle = col; c.fillRect(i * W + Math.round(x), j * H + Math.round(y), 1, 1); }, both = (o, dx = 0, dy = 0) => { for (const side of [-1, 1]) eye((x, y, col) => dot(x + dx, y + dy, col), side < 0 ? 7.5 : 23.5, { ...o, side, seed: j * 7 + side + 3 }); };
    if (row === "closed") both({ open: i === 4 ? 0.16 : 0 }); // a twitch now and then
    else if (row === "opening") both({ open: [0, 0.2, 0.4, 0.34, 0.62, 0.8][i], look: [0, 0] });
    else if (row === "locked") both({ mad: true, open: [0.72, 0.6, 0.72, 0.56, 0.7, 0.6][i] }, [0, 1, -1, 1, 0, -1][i], [0, 0, 1, 0, -1, 1][i]); // it shakes
    else if (row === "attack") both(i % 2 ? { open: 1, mad: true } : { open: 1, flash: true });
    else both({ look: LOOKS[+row.slice(8)], open: [1, 1, 1, 1, 0.3, 1][i] }); // it blinks once
  } });
  return s;
}

export function createPixelEyes(c, { camera, on = () => true }) {
  const sheet = eyeSheet(), scene = new THREE.Scene(), all = new Map(), v = new THREE.Vector3(), n = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
  const image = () => { const t = new THREE.CanvasTexture(sheet); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / FRAMES, 1 / ROWS.length); return t; };
  const pointer = (() => { const s = Object.assign(document.createElement("canvas"), { width: 8, height: 8 }), x = s.getContext("2d"); x.fillStyle = "#ff0000"; for (let i = 0; i < 4; i++) x.fillRect(2 + i, i + 1, 1, 7 - i * 2); const t = new THREE.CanvasTexture(s); t.magFilter = t.minFilter = THREE.NearestFilter; return t; })(); // a pixel arrow to the right
  const make = () => {
    const map = image(), look = (o) => new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, ...o });
    const m = { map, halo: new THREE.Sprite(look({ opacity: c.glow, blending: THREE.AdditiveBlending })), eyes: new THREE.Sprite(look()), arrow: new THREE.Sprite(look({ map: pointer })), state: "", since: 0, seen: 0 };
    m.halo.renderOrder = 1; m.eyes.renderOrder = 2; m.arrow.renderOrder = 3; scene.add(m.halo, m.eyes, m.arrow); return m;
  };
  return {
    scene, sheet, get list() { return [...all.values()]; },
    draw(dt, beasts, duck, show = true) {
      for (const b of beasts) {
        if (!b.alarm) continue; let m = all.get(b); if (!m) all.set(b, m = make());
        const { state, y = 3 } = b.alarm, far = Math.hypot(b.pos.x - duck.x, b.pos.z - duck.z), want = show && on() && state && (["locked", "attack"].includes(state) || far < c.shows);
        m.seen = THREE.MathUtils.damp(m.seen, want ? 1 : 0, 14, dt); const vis = m.seen > 0.05; m.halo.visible = m.eyes.visible = vis; m.arrow.visible = false; if (!vis) continue;
        if (state && state !== m.state) { m.state = state; m.since = 0; } m.since += dt;
        v.set(b.pos.x, b.pos.y + y, b.pos.z); const far2 = camera.position.distanceTo(v); n.copy(v).project(camera);
        const behind = n.z > 1, edge = c.edge, out = behind || Math.abs(n.x) > edge || Math.abs(n.y) > edge, hot = ["locked", "attack"].includes(m.state);
        if (out && !hot) { m.halo.visible = m.eyes.visible = false; continue; } // off the screen it only matters when it is about to strike
        let size = c.size; if (out) { if (behind) n.multiplyScalar(-1); const k = edge / Math.max(Math.abs(n.x), Math.abs(n.y), 0.001); n.x *= k; n.y *= k; n.z = 0.5; v.copy(n).unproject(camera).sub(camera.position).normalize().multiplyScalar(far2).add(camera.position); size *= c.small; }
        const steady = far2 / 25; size *= 0.35 * steady + 0.65; // far away it shrinks less than the rest, so you can still read it
        const f = Math.floor(m.since * c.fps), frame = m.state === "opening" ? Math.min(FRAMES - 1, f) : f % FRAMES; let row = m.state;
        if (row === "watching") { side.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1); const dx = duck.x - v.x, dy = duck.y + 1 - v.y, dz = duck.z - v.z, sx = dx * side.x + dy * side.y + dz * side.z, sy = -(dx * up.x + dy * up.y + dz * up.z), a = Math.round(Math.atan2(sy, sx) / (Math.PI / 4)); row = `watching${Math.hypot(sx, sy) < 1.2 ? 0 : (a + 8) % 8 + 1}`; if (f % 23 !== 4) m.map.offset.x = 0; }
        const blink = m.state === "watching" ? (f % 23 === 4 ? 4 : f % 4) : frame; m.map.offset.set(blink / FRAMES, 1 - (ROWS.indexOf(row) + 1) / ROWS.length);
        const pop = m.seen * (hot ? 1.12 : 1); m.eyes.position.copy(v); m.halo.position.copy(v); m.eyes.scale.set(size * pop, size * pop / 2, 1); m.halo.scale.set(size * pop * 1.16, size * pop / 2 * 1.24, 1); m.eyes.material.opacity = m.state === "closed" ? 0.75 : 1;
        if (out) { m.arrow.visible = true; const a = Math.atan2(n.y * camera.projectionMatrix.elements[0] / camera.projectionMatrix.elements[5], n.x); m.arrow.material.rotation = a; m.arrow.material.map = pointer; side.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1); m.arrow.position.copy(v).addScaledVector(side, Math.cos(a) * size * 0.72).addScaledVector(up, Math.sin(a) * size * 0.5); m.arrow.scale.setScalar(size * 0.3); }
      }
    },
    // On top of the finished picture, so the pixels stay hard
    render(renderer) { if (![...all.values()].some((m) => m.eyes.visible)) return; const was = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(scene, camera); renderer.autoClear = was; },
  };
}
