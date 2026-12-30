import { paint, write, dice, HAND, MONO } from "./kit.js";

const TAU = Math.PI * 2;

// Coffee rings, ink and scratches: someone works too late here. Drawn over the photo of the wood.
export const deskMarks = () => paint(2048, 1280, (c, w, h) => {
  const r = dice(7);
  for (const [x, y, s] of [[560, 700, 78], [640, 760, 74], [1500, 980, 70], [1180, 1080, 72]]) {
    const g = c.createRadialGradient(x, y, s * 0.7, x, y, s);
    g.addColorStop(0, "rgba(28,12,4,0)"); g.addColorStop(1, "rgba(28,12,4,.16)");
    c.fillStyle = g; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); // the ring dries darker at its rim
    for (let i = 0; i < 9; i++) {
      c.strokeStyle = `rgba(26,10,3,${0.12 + r() * 0.2})`;
      c.lineWidth = 1 + r() * 5;
      c.beginPath(); c.arc(x + r() * 3, y + r() * 3, s + (r() - 0.5) * 3, r() * TAU, r() * TAU + 4); c.stroke();
    }
    for (let i = 0; i < 7; i++) { const a = r() * TAU, d = s * (1.1 + r() * 0.9); c.fillStyle = `rgba(26,10,3,${0.2 + r() * 0.25})`; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1 + r() * 5, 0, TAU); c.fill(); }
  }
  for (let i = 0; i < 90; i++) {
    c.strokeStyle = `rgba(205,150,100,${0.06 + r() * 0.22})`;
    c.lineWidth = 0.6 + r() * 1.2;
    const x = r() * w, y = r() * h, a = r() * TAU, l = 20 + r() * 120, k = (r() - 0.5) * 30;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l / 2 + k, y + Math.sin(a) * l / 2 - k, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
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

// A print after hundreds of washes: soft edges, rubbed patches and fine scratches.
function worn(photo) {
  const n = 640, el = Object.assign(document.createElement("canvas"), { width: n, height: n }), c = el.getContext("2d"), r = dice(11);
  c.drawImage(photo, 0, 0, n, n);
  c.globalCompositeOperation = "destination-out";
  const rub = (x, y, size, k) => { const g = c.createRadialGradient(x, y, 0, x, y, size); g.addColorStop(0, `rgba(0,0,0,${k})`); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2); };
  for (let i = 0; i < 90; i++) { const t = r() * n, d = r() * 26, side = i % 4; rub(side < 2 ? t : side === 2 ? d : n - d, side === 0 ? d : side === 1 ? n - d : t, 30 + r() * 55, 0.75); }
  for (let i = 0; i < 26; i++) rub(r() * n, r() * n, 25 + r() * 80, 0.12 + r() * 0.3);
  rub(n * 0.2, n * 0.95, 260, 0.8); // one corner is almost gone
  c.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const x = r() * n, y = r() * n, a = -0.5 + r() * 0.7, l = 10 + r() * 80;
    c.strokeStyle = `rgba(0,0,0,${0.2 + r() * 0.5})`; c.lineWidth = 0.6 + r() * 1.8;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  return el;
}
// Put a picture at public/textures/mug.png (or webp) to print it on the mug.
export const mugBand = (photo) => paint(1536, 512, (c, w, h) => {
  c.fillStyle = "#e6ddc9"; c.fillRect(0, 0, w, h);
  for (const x of [w * 0.25, w * 0.75]) {
    if (photo) {
      const ph = 420, pw = ph * 0.85 * (photo.width / photo.height); // the band is stretched a little around the mug, 0.85 keeps the picture's own shape
      c.save();
      c.globalCompositeOperation = "multiply"; // like ink on the glaze
      c.globalAlpha = 0.72; // lower = more faded
      c.filter = "saturate(.6)";
      c.drawImage(worn(photo), x - pw / 2, (h - ph) / 2, pw, ph);
      c.restore();
      continue;
    }
    write(c, "WORLD'S", x, h * 0.3, 62, "#2a2622", MONO, "center", 700);
    write(c, "OKAYEST", x, h * 0.47, 84, "#cf3f22", MONO, "center", 800);
    write(c, "DESIGNER", x, h * 0.64, 62, "#2a2622", MONO, "center", 700);
  }
  const r = dice(4);
  for (let i = 0; i < 7; i++) { c.fillStyle = "rgba(70,34,10,.5)"; const x = r() * w; c.fillRect(x, 0, 5 + r() * 9, 40 + r() * 190); }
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
    const y = s * (0.37 + i * (list.length > 5 ? 0.1 : 0.12)), x = s * 0.2;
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

// An open sketchbook. The drawings start out cute.
export const sketchbook = () => paint(1540, 1056, (c, w, h) => {
  const r = dice(41), j = (k = 4) => (r() - 0.5) * k;
  c.fillStyle = "#e4dac4"; c.fillRect(0, 0, w, h);
  c.fillStyle = "rgba(90,80,60,.22)";
  for (let x = 24; x < w; x += 33) for (let y = 24; y < h; y += 33) c.fillRect(x, y, 2.5, 2.5);
  const g = c.createLinearGradient(w / 2 - 90, 0, w / 2 + 90, 0);
  g.addColorStop(0, "rgba(60,40,20,0)"); g.addColorStop(0.5, "rgba(50,32,16,.6)"); g.addColorStop(1, "rgba(60,40,20,0)");
  c.fillStyle = g; c.fillRect(w / 2 - 90, 0, 180, h);
  c.lineCap = c.lineJoin = "round";
  const pen = (pts, lw = 4, col = "rgba(48,42,38,.85)") => { c.strokeStyle = col; c.lineWidth = lw; for (let k = 0; k < 2; k++) { c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x + j(), y + j())); c.stroke(); } };
  const ring = (x, y, a, b, lw = 4, n = 3) => { c.strokeStyle = "rgba(48,42,38,.8)"; c.lineWidth = lw; for (let k = 0; k < n; k++) { c.beginPath(); c.ellipse(x + j(6), y + j(6), a + j(6), b + j(6), j(0.1), 0, TAU); c.stroke(); } };
  const duck = (x, y, s, mad) => {
    ring(x, y, s, s * 0.92); ring(x, y + s * 0.18, s * 0.24, s * 0.08, 3);
    for (const k of [-1, 1]) { c.fillStyle = "#2b2623"; c.beginPath(); c.arc(x + k * s * 0.38, y - s * 0.05, s * (mad ? 0.17 : 0.08), 0, TAU); c.fill(); pen([[x + k * s * 0.3, y + s * 0.95], [x + k * s * 0.5, y + s * 1.12], [x + k * s * 0.15, y + s * 1.12]], 3); }
  };
  write(c, "night light duck", 200, 70, 62, "#3b3630", HAND);
  duck(190, 240, 105); duck(470, 230, 82); duck(600, 420, 60);
  pen([[330, 150], [360, 130]]); pen([[345, 235], [385, 235]]); pen([[60, 420], [430, 420]], 3);
  write(c, "warm? 2700K", 230, 470, 50, "#6b5a48", HAND);
  // Half way down the page something changes
  for (let i = 0; i < 6; i++) { ring(130 + (i % 3) * 210, 640 + Math.floor(i / 3) * 190, 70 - i * 3, 64, 4); c.fillStyle = "#1d1714"; for (const k of [-1, 1]) { c.beginPath(); c.arc(130 + (i % 3) * 210 + k * 24, 630 + Math.floor(i / 3) * 190, 6 + i * 3, 0, TAU); c.fill(); } }
  write(c, "it moved", 610, 985, 58, "#a8281a", HAND);
  // Right page: the stapler, with teeth
  pen([[860, 300], [1400, 180], [1440, 250], [900, 390]], 7); pen([[860, 420], [1450, 440], [1450, 500], [870, 490], [860, 420]], 7); pen([[900, 390], [870, 420]], 7);
  for (let i = 0; i < 13; i++) { const x = 925 + i * 38, y = 385 - i * 10.5; pen([[x, y], [x + 15, y + 34 + r() * 14], [x + 28, y - 7]], 4); }
  ring(1180, 270, 30, 28, 5); c.fillStyle = "#1d1714"; c.beginPath(); c.arc(1186, 274, 10, 0, TAU); c.fill();
  write(c, "it is not a", 1080, 585, 74, "#3b3630", HAND); write(c, "stapler", 1310, 585, 92, "#a8281a", HAND);
  for (let i = 0; i < 9; i++) write(c, "don't let the light go out", 1160 + j(20), 670 + i * 42, 46 + i * 2.5, `rgba(40,34,28,${0.4 + i * 0.06})`, HAND);
  for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(60,50,44,${r() * 0.05})`; c.beginPath(); c.arc(r() * w, r() * h, 10 + r() * 50, 0, TAU); c.fill(); }
});

export const receipt = (seed) => paint(300, 960, (c, w, h) => {
  c.fillStyle = "#e6e2d6"; c.fillRect(0, 0, w, h);
  const ink = "rgba(50,46,60,.82)", line = (a, b, y, s = 22) => { write(c, a, 22, y, s, ink, MONO, "left", 500); if (b) write(c, b, w - 22, y, s, ink, MONO, "right", 500); };
  const [shop, items] = [["NIGHT OWL MART", [["coffee xl", "4.50"], ["coffee xl", "4.50"], ["coffee xl", "4.50"], ["AA batteries", "7.99"], ["cookie", "1.20"]]], ["OFFICE & CO", [["stapler red", "12.00"], ["staples", "2.10"], ["raw meat?", "0.00"], ["sticky notes", "3.40"]]], ["24H PHARMACY", [["eye drops", "6.80"], ["melatonin", "9.99"], ["ear plugs", "3.00"], ["duck lamp", "19.99"]]]][(seed - 1) % 3];
  write(c, shop, w / 2, 50, 30, ink, MONO, "center", 700);
  write(c, "03:00  03:00  03:00", w / 2, 96, 20, ink);
  items.forEach(([a, b], i) => line(a, b, 170 + i * 42));
  const y = 200 + items.length * 42;
  c.fillStyle = ink; for (let x = 22; x < w - 22; x += 12) c.fillRect(x, y, 6, 2);
  line("TOTAL", "go home", y + 40, 26);
  write(c, "you were served by", w / 2, y + 110, 20, ink); write(c, "NOBODY", w / 2, y + 150, 38, ink, MONO, "center", 800);
  const r = dice(seed * 9); for (let x = 40; x < w - 40;) { const b = 2 + r() * 6; c.fillStyle = ink; c.fillRect(x, y + 200, b, 80); x += b + 3 + r() * 5; }
  const g = c.createLinearGradient(0, h * 0.6, 0, h); g.addColorStop(0, "rgba(230,226,214,0)"); g.addColorStop(1, "rgba(230,226,214,.7)"); c.fillStyle = g; c.fillRect(0, h * 0.6, w, h * 0.4);
});

// Four fallen notes in one picture
export const stickies = () => paint(1024, 1024, (c) => {
  [["#ffd95e", ["call mum", "(3 days late)"]], ["#9fd9a8", ["it only moves", "in the dark"]], ["#f58f7c", ["STOP", "LOOKING", "AT IT"]], ["#a9cfe0", ["eat", "sleep", "ship it"]]].forEach(([col, lines], i) => {
    const x = (i % 2) * 512, y = Math.floor(i / 2) * 512;
    c.fillStyle = col; c.fillRect(x, y, 512, 512); c.fillStyle = "rgba(0,0,0,.1)"; c.fillRect(x, y, 512, 70);
    lines.forEach((l, k) => write(c, l, x + 256, y + 280 + (k - (lines.length - 1) / 2) * 105, 104, "#2b2320", HAND));
  });
});
