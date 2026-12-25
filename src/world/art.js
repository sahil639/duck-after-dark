import { paint, write, dice, HAND, MONO } from "./kit.js";

const TAU = Math.PI * 2;

export const wood = () => paint(2048, 1280, (c, w, h) => {
  const r = dice(7), planks = 5, ph = h / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * ph, l = 35 + r() * 7;
    c.fillStyle = `hsl(${21 + r() * 5} 42% ${l}%)`;
    c.fillRect(0, y, w, ph);
    c.save();
    c.beginPath(); c.rect(0, y, w, ph); c.clip();
    const knot = { x: r() * w, y: y + ph * (0.3 + r() * 0.4) };
    for (let i = 0; i < 90; i++) {
      const gy = y + r() * ph, dark = r() > 0.35;
      c.strokeStyle = dark ? `rgba(35,14,4,${0.06 + r() * 0.2})` : `rgba(255,190,120,${0.03 + r() * 0.07})`;
      c.lineWidth = 0.6 + r() * 3;
      c.beginPath();
      const f = 0.002 + r() * 0.003, a = 3 + r() * 9, o = r() * 9;
      for (let x = 0; x <= w; x += 24) {
        const near = Math.exp(-(((x - knot.x) / 90) ** 2)) * 34 * Math.sign(gy - knot.y);
        c.lineTo(x, gy + Math.sin(x * f + o) * a + near);
      }
      c.stroke();
    }
    c.fillStyle = "rgba(30,12,4,.55)";
    c.beginPath(); c.ellipse(knot.x, knot.y, 24, 11, 0, 0, TAU); c.fill();
    c.restore();
    c.fillStyle = "rgba(15,6,2,.75)";
    c.fillRect(0, y - 2, w, 4);
  }
  // Coffee rings, ink and scratches: someone works too late here.
  for (const [x, y, s] of [[560, 700, 78], [640, 760, 74], [1500, 980, 70]]) for (let i = 0; i < 5; i++) {
    c.strokeStyle = `rgba(30,12,3,${0.12 + r() * 0.16})`;
    c.lineWidth = 2 + r() * 7;
    c.beginPath(); c.arc(x + r() * 4, y + r() * 4, s, r() * TAU, r() * TAU + 4); c.stroke();
  }
  for (let i = 0; i < 70; i++) {
    c.strokeStyle = `rgba(255,205,150,${0.05 + r() * 0.13})`;
    c.lineWidth = 1 + r();
    const x = r() * w, y = r() * h, a = r() * TAU, l = 20 + r() * 110;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
});

// Only shows under Bright Mode.
export const clues = () => paint(2048, 1280, (c) => {
  const r = dice(3);
  const say = (t, x, y, size, a = 0) => { c.save(); c.translate(x, y); c.rotate(a); for (let i = 0; i < 3; i++) write(c, t, r() * 4, r() * 4, size, "#fff", HAND); c.restore(); };
  const eye = (x, y, s) => {
    c.strokeStyle = c.fillStyle = "#fff"; c.lineWidth = 4;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(x + r() * 4, y + r() * 4, s, s * 0.55, r() * 0.2, 0, TAU); c.stroke(); }
    c.beginPath(); c.arc(x, y, s * 0.26, 0, TAU); c.fill();
  };
  say("it is not a stapler", 470, 1045, 74, -0.12);
  say("don't quack", 1000, 1185, 88, 0.05);
  say("it hears you run", 1430, 700, 70, -0.5);
  say("keep looking at them", 560, 395, 66, 0.2);
  say("3:00  3:00  3:00", 1320, 140, 70, 0.02);
  say("the lamp. the lamp.", 1700, 610, 64, 0.1);
  [[250, 130, 44], [330, 175, 30], [1230, 1000, 34], [1890, 1080, 46], [1800, 1120, 28], [130, 800, 40], [900, 420, 30]].forEach((e) => eye(...e));
  c.strokeStyle = "#fff"; c.lineWidth = 5;
  for (let g = 0; g < 4; g++) {
    const x = 1640 + g * 74, y = 1190;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x + i * 13, y + r() * 6); c.lineTo(x + i * 13 + 3, y + 48 + r() * 8); c.stroke(); }
    c.beginPath(); c.moveTo(x - 9, y + 42); c.lineTo(x + 50, y + 8); c.stroke();
  }
});

const ROWS = [
  "esc 1 2 3 4 5 6 7 8 9 0 - = del pg", "tab Q W E R T Y U I O P [ ] \\ up", "caps A S D F G H J K L ; ' # ret dn",
  "shft Z X C V B N M , . / ? shft ↑ end", "ctrl alt cmd . . . . . . . cmd fn ← ↓ →",
].map((r) => r.split(" "));
export const keyLabel = (i) => ROWS[Math.floor(i / 15)][i % 15];
export const legends = () => paint(1920, 640, (c) => {
  for (let i = 0; i < 75; i++) {
    const t = keyLabel(i), x = (i % 15) * 128 + 64, y = Math.floor(i / 15) * 128 + 64;
    if (i < 63 || i > 69) write(c, t, x, y, t.length > 1 ? 34 : 62, "#fff", MONO, "center", 600);
  }
});

export const paper = (kind) => paint(720, 960, (c, w, h) => {
  const r = dice(kind.length * 31), wob = () => (r() - 0.5) * 5;
  c.fillStyle = "#e9e1cf"; c.fillRect(0, 0, w, h);
  c.strokeStyle = "#3b3630"; c.lineWidth = 5; c.lineJoin = "round";
  const rect = (x, y, a, b) => { c.beginPath(); c.moveTo(x + wob(), y + wob()); c.lineTo(x + a + wob(), y + wob()); c.lineTo(x + a + wob(), y + b + wob()); c.lineTo(x + wob(), y + b + wob()); c.closePath(); c.stroke(); };
  if (kind === "wireframe") {
    write(c, "homepage v14 FINAL final", w / 2, 70, 62, "#3b3630", HAND);
    rect(90, 130, 540, 230); rect(90, 400, 160, 160); rect(280, 400, 160, 160); rect(470, 400, 160, 160);
    c.beginPath(); c.moveTo(90, 130); c.lineTo(630, 360); c.moveTo(630, 130); c.lineTo(90, 360); c.stroke();
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(90, 620 + i * 44); c.lineTo(400 + r() * 220, 620 + i * 44 + wob()); c.stroke(); }
    write(c, "make the logo bigger", 440, 890, 66, "#c0341d", HAND);
  } else {
    for (let i = 0; i < 17; i++) write(c, "it was on the desk", w / 2 + wob() * 5, 60 + i * 54, 58 + i * 1.5, `rgba(40,34,28,${0.35 + i * 0.04})`, HAND);
  }
  c.fillStyle = "rgba(120,80,30,.12)"; c.fillRect(0, 0, w, h * 0.03); c.fillRect(0, 0, w * 0.03, h);
});

export const mugBand = () => paint(1536, 512, (c, w, h) => {
  c.fillStyle = "#e6ddc9"; c.fillRect(0, 0, w, h);
  for (const x of [w * 0.25, w * 0.75]) {
    write(c, "WORLD'S", x, h * 0.3, 62, "#2a2622", MONO, "center", 700);
    write(c, "OKAYEST", x, h * 0.47, 84, "#cf3f22", MONO, "center", 800);
    write(c, "DESIGNER", x, h * 0.64, 62, "#2a2622", MONO, "center", 700);
  }
  const r = dice(4);
  for (let i = 0; i < 7; i++) { c.fillStyle = "rgba(70,34,10,.5)"; const x = r() * w; c.fillRect(x, 0, 5 + r() * 9, 40 + r() * 190); }
});

export const spine = (title, color) => paint(1024, 160, (c, w, h) => {
  c.fillStyle = color; c.fillRect(0, 0, w, h);
  c.fillStyle = "rgba(255,235,200,.75)"; c.fillRect(46, 0, 8, h); c.fillRect(w - 54, 0, 8, h);
  write(c, title.toUpperCase(), w / 2, h / 2 + 4, 62, "#ffeccb", MONO, "center", 700);
});
export const cover = (title, color) => paint(800, 600, (c, w, h) => {
  c.fillStyle = color; c.fillRect(0, 0, w, h);
  c.strokeStyle = "rgba(255,235,200,.6)"; c.lineWidth = 6; c.strokeRect(36, 36, w - 72, h - 72);
  title.toUpperCase().split(" ").forEach((t, i) => write(c, t, 80, 120 + i * 92, 84, "#ffeccb", MONO, "left", 800));
  c.lineWidth = 4;
  for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(w - 190, h - 180, 18 + i * 15, 0, TAU); c.stroke(); }
});

export const phoneFace = () => paint(512, 1024, (c, w, h) => {
  c.fillStyle = "#07080a"; c.fillRect(0, 0, w, h);
  const r = dice(12); c.strokeStyle = "rgba(220,225,235,.55)"; c.lineWidth = 2;
  for (let i = 0; i < 15; i++) {
    let x = 380, y = 230, a = (i / 15) * TAU;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 7; k++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * (20 + r() * 46); y += Math.sin(a) * (20 + r() * 46); c.lineTo(x, y); }
    c.stroke();
  }
});

export const matGrid = () => paint(1536, 640, (c, w, h) => {
  c.fillStyle = "#22352c"; c.fillRect(0, 0, w, h);
  for (let x = 0; x <= w; x += 32) { c.fillStyle = x % 160 ? "rgba(160,220,180,.13)" : "rgba(180,240,200,.34)"; c.fillRect(x, 0, 2, h); }
  for (let y = 0; y <= h; y += 32) { c.fillStyle = y % 160 ? "rgba(160,220,180,.13)" : "rgba(180,240,200,.34)"; c.fillRect(0, y, w, 2); }
});

export const smudges = () => paint(1024, 576, (c, w, h) => {
  c.fillStyle = "#0b0d10"; c.fillRect(0, 0, w, h);
  const r = dice(9);
  // A handprint someone left on the inside.
  c.fillStyle = "rgba(190,205,215,.16)";
  c.beginPath(); c.ellipse(730, 370, 50, 58, 0.1, 0, TAU); c.fill();
  [[-62, -26, -0.9], [-36, -98, -0.25], [0, -116, 0], [34, -106, 0.2], [62, -76, 0.45]].forEach(([x, y, a]) => { c.beginPath(); c.ellipse(730 + x, 370 + y, 13, 48, a, 0, TAU); c.fill(); });
  for (let i = 0; i < 24; i++) { c.fillStyle = `rgba(200,210,220,${r() * 0.05})`; c.beginPath(); c.ellipse(r() * w, r() * h, 20 + r() * 90, 8 + r() * 20, r() * 3, 0, TAU); c.fill(); }
});

// The sticky note with the list. Uses your note.png as the paper when it exists.
export function drawNote(c, s, list, found, img) {
  if (img) c.drawImage(img, 0, 0, s, s);
  else {
    const g = c.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, "#f3cf5c"); g.addColorStop(0.16, "#ffe07a"); g.addColorStop(1, "#ffe68e");
    c.fillStyle = g; c.fillRect(0, 0, s, s);
    c.save(); c.translate(s / 2, s * 0.15); c.rotate(-0.035);
    write(c, "find these before", 0, -s * 0.035, s * 0.125, "#2b2320", HAND);
    write(c, "it wakes up", 0, s * 0.065, s * 0.125, "#b3230f", HAND);
    c.restore();
  }
  const r = dice(5);
  list.forEach((o, i) => {
    const y = s * (0.37 + i * 0.12), x = s * 0.2;
    c.save(); c.translate(x, y); c.rotate((r() - 0.5) * 0.05);
    c.font = `${s * 0.115}px ${HAND}`;
    const fit = Math.min(1, (s * 0.72) / c.measureText(o.name).width); // long names shrink to fit
    write(c, o.name, 0, 0, s * 0.115 * fit, "#2b2320", HAND, "left");
    if (found.has(o.id)) {
      const w = c.measureText(o.name).width;
      c.strokeStyle = "#b3230f"; c.lineWidth = s * 0.012; c.lineCap = "round";
      c.beginPath(); c.moveTo(-s * 0.02, s * 0.01); c.quadraticCurveTo(w / 2, -s * 0.025, w + s * 0.02, s * 0.008); c.stroke();
      c.beginPath(); c.moveTo(-s * 0.12, 0); c.lineTo(-s * 0.09, s * 0.035); c.lineTo(-s * 0.03, -s * 0.045); c.stroke();
    }
    c.restore();
  });
}

export const polaroid = (img) => paint(800, 960, (c, w, h) => {
  if (img) return c.drawImage(img, 0, 0, w, h);
  c.fillStyle = "#ece6d8"; c.fillRect(0, 0, w, h);
  const g = c.createRadialGradient(400, 560, 40, 400, 420, 480);
  g.addColorStop(0, "#8a5a2c"); g.addColorStop(0.5, "#2e1c10"); g.addColorStop(1, "#0a0706");
  c.fillStyle = g; c.fillRect(56, 56, 688, 688);
  c.fillStyle = "#3a2414"; c.fillRect(56, 560, 688, 184);
  c.fillStyle = "#120c09"; c.fillRect(150, 320, 330, 200); c.fillRect(290, 510, 50, 60);
  c.beginPath(); c.ellipse(620, 300, 42, 62, 0, 0, TAU); c.fill(); c.fillRect(592, 340, 56, 230);
  c.fillStyle = "#f5efdc"; c.beginPath(); c.arc(604, 290, 7, 0, TAU); c.arc(636, 290, 7, 0, TAU); c.fill();
  write(c, "you, working late", w / 2, 850, 96, "#2b2320", HAND);
});

// What the monitor shows when it turns itself on.
export const badSignal = () => paint(1024, 512, (c, w, h) => {
  c.fillStyle = "#9db4c9"; c.fillRect(0, 0, w, h);
  const g = c.createRadialGradient(w / 2, h * 0.55, 40, w / 2, h * 0.55, 330);
  g.addColorStop(0, "#e9f2fa"); g.addColorStop(0.6, "#8fa6bb"); g.addColorStop(1, "#33424f");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = "#07090c";
  for (const [x, y, rx, ry] of [[410, 215, 46, 70], [612, 222, 54, 62], [512, 408, 150, 44]]) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
  c.fillStyle = "#e9f2fa";
  for (let i = 0; i < 9; i++) c.fillRect(384 + i * 29, 372, 21, 26 + (i * 7) % 15);
  for (let y = 0; y < h; y += 4) { c.fillStyle = `rgba(0,0,0,${0.12 + Math.random() * 0.25})`; c.fillRect(0, y, w, 2); }
  for (let i = 0; i < 9000; i++) { c.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,.35)" : "rgba(0,0,0,.4)"; c.fillRect(Math.random() * w, Math.random() * h, 5, 2); }
});
export const phoneNotice = () => paint(512, 1024, (c, w, h) => {
  c.fillStyle = "#0b1017"; c.fillRect(0, 0, w, h);
  write(c, "3:00", w / 2, 250, 130, "#dfe9f5", MONO);
  c.fillStyle = "#26303d"; c.beginPath(); c.roundRect(34, 400, w - 68, 190, 34); c.fill();
  write(c, "Unknown", 74, 455, 40, "#ffffff", MONO, "left", 700);
  write(c, "1 new message", 74, 525, 34, "#9fb0c4", MONO, "left");
});
