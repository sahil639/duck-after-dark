import * as THREE from "three";
import { mat, box, cyl, place, turn, sheet, ball, write, HAND, dice } from "../world/kit.js";
import { build } from "../world/props.js";
import { seenScenes } from "../core/rewards.js";

// The last clip: the kid's homework desk in the next room. A crayon drawing of the duck slowly turns its head.
// Everything here is drawn in code. The set stands far away from the real desk.
const { smoothstep, lerp, clamp } = THREE.MathUtils, W = 1024, H = 1280, AT = new THREE.Vector3(260, 0, 0);

// A crayon: many short wobbly strokes that miss bits of the paper
function crayon(x, seed) {
  const rnd = dice(seed);
  const stroke = (pts, colour, wide = 13) => {
    x.strokeStyle = colour; x.lineCap = "round";
    for (let pass = 0; pass < 5; pass++) {
      const ox = (rnd() - 0.5) * wide * 0.7, oy = (rnd() - 0.5) * wide * 0.7;
      x.globalAlpha = 0.34; x.lineWidth = wide * (0.25 + rnd() * 0.35); x.setLineDash([12 + rnd() * 30, 1 + rnd() * 5]);
      x.beginPath();
      pts.forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](a + ox + (rnd() - 0.5) * 4, b + oy + (rnd() - 0.5) * 4));
      x.stroke();
    }
    x.globalAlpha = 1; x.setLineDash([]);
  };
  const round = (cx, cy, rx, ry, a0 = 0, a1 = 6.5, tilt = 0) => Array.from({ length: 36 }, (_, i) => { const a = a0 + (i / 35) * (a1 - a0), u = Math.cos(a) * rx, v = Math.sin(a) * ry; return [cx + u * Math.cos(tilt) - v * Math.sin(tilt), cy + u * Math.sin(tilt) + v * Math.cos(tilt)]; });
  const fill = (cx, cy, rx, ry, colour, gap = 15, lean = 0.5) => { for (let d = -1; d < 1; d += gap / ry) { const w = Math.sqrt(1 - d * d) * rx * (0.93 + rnd() * 0.1), y = cy + d * ry; stroke([[cx - w, y + w * lean * 0.3], [cx, y + (rnd() - 0.5) * 8], [cx + w, y - w * lean * 0.3]], colour, 15); } };
  return { stroke, round, fill, rnd };
}

// look: 0 = it looks away, 1 = it looks at you. mad: how wrong the eyes are
function draw(x, look, mad, frame) {
  x.fillStyle = "#efe6d0"; x.fillRect(0, 0, W, H);
  x.strokeStyle = "rgba(90,130,190,.28)"; x.lineWidth = 2;
  for (let y = 150; y < H; y += 62) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  x.strokeStyle = "rgba(210,80,80,.35)"; x.beginPath(); x.moveTo(110, 0); x.lineTo(110, H); x.stroke();
  { const c = crayon(x, 5); // what never moves
    write(x, "my new frend", W / 2 + 20, 92, 118, "#4a63b8", HAND);
    c.stroke([[60, 1085], [300, 1075], [640, 1090], [970, 1078]], "#7a4a24", 20); c.stroke([[60, 1105], [500, 1100], [970, 1102]], "#7a4a24", 18);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; c.stroke([[850 + Math.cos(a) * 82, 265 + Math.sin(a) * 82], [850 + Math.cos(a) * 128, 265 + Math.sin(a) * 128]], "#e0a92c", 13); } c.fill(850, 265, 62, 62, "#efc13a", 16); // a lamp, or the sun
    for (let i = 0; i < 15; i++) c.stroke(c.round(205, 860 - i * 24, 62 + c.rnd() * 34, 46 + c.rnd() * 30, i, i + 5.6), "#1d1a22", 12); // something tall and black behind it
    c.stroke([[262, 690], [330, 730], [382, 800]], "#1d1a22", 12); c.stroke([[250, 760], [320, 800], [360, 868]], "#1d1a22", 12);
    write(x, "8/10  good job!", 790, 1210, 66, "#c03a34", HAND);
  }
  const c = crayon(x, 40 + (frame % 3)), hx = lerp(608, 572, look), hy = 545; // the duck is drawn again a few times a second, so it is alive
  c.fill(570, 850, 205, 178, "#f2cf4a", 17); c.stroke(c.round(570, 850, 210, 184), "#c98a1c", 12);
  c.stroke(c.round(520, 850, 92, 66, 0.2, 3.6), "#c98a1c", 12);
  c.stroke([[505, 1030], [500, 1080], [455, 1086]], "#e0762a", 14); c.stroke([[640, 1030], [645, 1080], [690, 1086]], "#e0762a", 14);
  c.fill(hx, hy, 142, 136, "#f6d95a", 17); c.stroke(c.round(hx, hy, 148, 142), "#c98a1c", 12);
  const side = Math.sin((1 - look) * Math.PI / 2), beak = hx + side * 150, bw = lerp(74, 58, side); // turning = everything on its face slides round
  c.fill(beak, hy + 38, bw, 32, "#e8792c", 12, 0.1); c.stroke([[beak - bw, hy + 40], [beak, hy + 47 + mad * 18], [beak + bw, hy + 38]], "#9c4312", 9);
  for (const s of [-1, 1]) {
    const a = s * 0.46 + side * 1.15; if (Math.abs(a) > 1.5) continue; // the far eye is round the corner
    const ex = hx + Math.sin(a) * 128, ew = Math.cos(a) * 20 + 7, big = 1 + mad * 0.95;
    c.fill(ex, hy - 26, ew * big, 25 * big, "#17131a", 8, 0.2);
    if (mad > 0.4) { c.stroke(c.round(ex, hy - 26, ew * big * 1.25, 25 * big * 1.25), "#17131a", 10); x.fillStyle = `rgba(214,34,22,${mad})`; x.beginPath(); x.arc(ex, hy - 26, 9, 0, 7); x.fill(); }
  }
  if (mad > 0.15) { const m = Array.from({ length: 13 }, (_, i) => [hx - 78 + i * 13, hy + 92 + (i % 2 ? 1 : -1) * 13 * mad]); x.save(); x.globalAlpha = mad; c.stroke(m, "#17131a", 8); x.restore(); }
}

export function createTale({ scene, audio, extras }) {
  const root = new THREE.Group(), page = Object.assign(document.createElement("canvas"), { width: W, height: H }), x = page.getContext("2d");
  let map = null, t = 0, on = false, shown = -1, cues = new Set(), done = null, known = false;
  const wood = () => { const m = mat("#b9854d", 0.62, { kind: "card" }); return m; };
  const make = () => { // only built when it is needed
    map = new THREE.CanvasTexture(page); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    draw(x, 0, 0, 0);
    const rnd = dice(3), paper = place(sheet(8, 10, mat("#fff", 0.95, { map, kind: "paper" })), 0, 0.05, 0);
    root.add(place(box(46, 1, 34, wood(), 0.2), 0, -0.5, 0), turn(paper, -Math.PI / 2, 0, 0.09), turn(place(box(8.2, 0.03, 10.2, mat("#d8d2c2", 0.95, { kind: "paper" }), 0.01), 1.1, 0.012, 0.5), 0, -0.16, 0));
    [["#c0392b", 6.2, 1.6, 0.5], ["#2f62b5", 7, -1.2, 1.2], ["#2c8a4b", -6.2, 3.4, -0.4], ["#17131a", 5.1, 4.3, 2.0], ["#e8792c", -6.8, -1.4, 0.9], ["#7a3fa0", 7.6, 3.5, 0.1]].forEach(([c, px, pz, a]) => {
      const wax = mat(c, 0.55, { kind: "eraser" }), g = new THREE.Group().add(cyl(0.3, 0.3, 2.5, wax, 24), place(cyl(0.31, 0.31, 1.7, mat(new THREE.Color(c).lerp(new THREE.Color("#fff"), 0.25), 0.9, { kind: "paper" }), 24), 0, -0.1, 0), place(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 0.42, 20), wax), 0, 1.45, 0));
      root.add(turn(place(g, px, 0.31, pz), Math.PI / 2, 0, a, "XYZ"));
    });
    for (let i = 0; i < 40; i++) { const b = ball(0.03 + rnd() * 0.05, mat(["#17131a", "#e8792c", "#efc13a"][i % 3], 0.8), 5); root.add(place(b, (rnd() - 0.5) * 13, 0.05, (rnd() - 0.5) * 12)); }
    const rub = new THREE.Group().add(...build.eraser([1.2, 0.8, 2])), pen = new THREE.Group().add(...build.pencil([0.42, 7]));
    root.add(turn(place(rub, -5.4, 0, 5.6), 0, 0.7, 0), turn(place(pen, 6.1, 0, -4.4), 0, 0.35, 0));
    root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    root.position.copy(AT); root.visible = false;
    scene.add(root);
  };
  const cue = (at, fn) => { if (t >= at && !cues.has(at)) { cues.add(at); fn(); } }, spot = AT.clone().setY(1), eye = new THREE.Vector3(), aim = new THREE.Vector3();
  return {
    secs: 9.6, focus: spot,
    get on() { return on; },
    get canSkip() { return on && known; }, // seen it before? Then you may skip it
    // So the first time does not stutter
    async ready(renderer, camera) { if (!map) make(); root.visible = true; await renderer.compileAsync(scene, camera).catch(() => {}); renderer.initTexture(map); root.visible = on; },
    start(then) { if (!map) make(); known = seenScenes.has("tale"); seenScenes.add("tale"); t = 0; on = root.visible = true; shown = -1; cues.clear(); done = then; draw(x, 0, 0, 0); map.needsUpdate = true; },
    stop() { on = root.visible = false; done = null; },
    skip() { if (on) t = this.secs; },
    update(dt, { camera, lamp, calm }) {
      t += dt;
      const look = smoothstep(t, 3.4, 6.6), mad = smoothstep(t, 6.9, 7.5), frame = Math.floor(t * 6);
      cue(0.2, () => audio.play("creak", { at: spot, gain: 4, rate: 0.7, echo: 1.2 }));
      for (const [i, s] of [3.4, 4.1, 4.7, 5.3, 5.8, 6.3].entries()) cue(s, () => audio.play("crayon", { at: spot, gain: 6, rate: 0.75 + i * 0.05 }));
      cue(6.95, () => { audio.play("sting", { gain: 0.8, rate: 0.62, echo: 1 }); audio.play("giggle-1", { at: spot, gain: 0.9, rate: 0.62, echo: 1 }); });
      cue(8.7, () => audio.play("crackle", { gain: 0.9 }));
      if (frame !== shown && (t > 3.3 || shown < 0)) { shown = frame; draw(x, look, mad, frame); map.needsUpdate = true; }
      const k = smoothstep(t, 0, this.secs), near = smoothstep(t, 6.8, 7.3);
      aim.copy(AT).add(eye.set(lerp(1.4, 0.35, k), 0, lerp(1.6, -0.75, smoothstep(t, 0.5, 6.5))));
      camera.position.copy(aim).add(eye.set(lerp(2.6, 0.5, k), lerp(14.5, 9.6, k) - near * 2.2, lerp(9.5, 4.4, k)));
      camera.lookAt(aim);
      camera.fov = 38; camera.updateProjectionMatrix();
      // A night light that dies
      const dying = t > 8.7 ? (calm ? 1 - smoothstep(t, 8.7, 9.2) : t < 9.25 && Math.sin(t * 70) > 0.1 ? 0.6 : 0) : 1;
      lamp.color.set("#ffcf94"); lamp.position.copy(AT).add(eye.set(-5.5, 6.5, -3.5));
      lamp.distance = 34; lamp.intensity = 105 * smoothstep(t, 0, 1.4) * dying * (0.96 + 0.04 * Math.sin(t * 9)); lamp.shadow.radius = 0.5;
      if (t >= this.secs) { const go = done; this.stop(); go?.(); }
    },
  };
}
