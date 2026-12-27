import { paint, dice } from "./kit.js";

// Ten horror paperbacks. A painting saved as art/books/<id>.png replaces the drawing here (run art/books/pack.py after adding it).
// One texture per book, 1024 x 1536: the spine is the left 128, the front is the rest. See art/books/template.svg.
const TAU = Math.PI * 2, W = 896, H = 1536, SERIF = 'Georgia, "Times New Roman", serif';
const fade = (c, stops, x0 = 0, y0 = 0, x1 = 0, y1 = H) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([k, v]) => g.addColorStop(k, v)); return g; };
const back = (c, stops) => { c.fillStyle = fade(c, stops); c.fillRect(0, 0, W, H); };
const glow = (c, x, y, r, rgb, a = 1, sy = 1) => { c.save(); c.translate(x, y); c.scale(1, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.45, `rgba(${rgb},${a * 0.4})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); };
const shape = (c, fill, ...p) => { c.fillStyle = fill; c.beginPath(); c.moveTo(...p[0]); p.slice(1).forEach((q) => (q.length === 2 ? c.lineTo(...q) : q.length === 4 ? c.quadraticCurveTo(...q) : c.bezierCurveTo(...q))); c.closePath(); c.fill(); };
const oval = (c, fill, x, y, rx, ry, a = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
const stroke = (c, color, lw, ...p) => { c.strokeStyle = color; c.lineWidth = lw; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(...p[0]); p.slice(1).forEach((q) => (q.length === 2 ? c.lineTo(...q) : q.length === 4 ? c.quadraticCurveTo(...q) : c.bezierCurveTo(...q))); c.stroke(); };
// A long bony finger, lit from one side: joints are points, thick at the knuckles
function finger(c, pts, w, dark, light) {
  for (const [col, k, dx] of [[dark, 1, 0], [light, 0.42, -w * 0.18]]) for (let i = 0; i < pts.length - 1; i++) { const lw = w * (1 - i * 0.16) * k; stroke(c, col, lw, [pts[i][0] + dx, pts[i][1]], [pts[i + 1][0] + dx, pts[i + 1][1]]); if (i) oval(c, col, pts[i][0] + dx, pts[i][1], lw * 0.62, lw * 0.62); }
}
const feather = (c, x, y, s, a, col = "#efe8d8", tip) => { c.save(); c.translate(x, y); c.rotate(a); shape(c, col, [0, s], [-s * 0.42, 0, 0, -s], [s * 0.42, 0, 0, s]); if (tip) { c.globalAlpha = 0.85; shape(c, tip, [0, -s], [-s * 0.32, -s * 0.2, 0, -s * 0.1], [s * 0.32, -s * 0.2, 0, -s]); c.globalAlpha = 1; } stroke(c, "rgba(60,40,30,.6)", s * 0.05, [0, s * 1.25], [0, -s * 0.8]); for (let i = -2; i < 3; i++) stroke(c, "rgba(60,40,30,.28)", s * 0.025, [0, i * s * 0.25], [s * 0.2, i * s * 0.25 - s * 0.14]); c.restore(); };
const eyes = (c, x, y, gap, r, col) => { for (const s of [-1, 1]) { glow(c, x + s * gap, y, r * 4, "255,190,80", 0.5); oval(c, col, x + s * gap, y, r, r); oval(c, "#120503", x + s * gap, y, r * 0.4, r * 0.62); } };

export const BOOKS = {
  "hollow-nest": { title: ["The Hollow", "Nest"], by: "Marla Quill", ink: "#d8241c", line: "Something is brooding.", spine: "#16211a", art(c, r) {
    back(c, [[0, "#04080a"], [0.45, "#10251d"], [0.75, "#2b4a2c"], [1, "#070b08"]]);
    glow(c, 470, 800, 620, "150,215,110", 0.75); oval(c, "#c8dc94", 470, 780, 250, 250); for (let i = 0; i < 9; i++) oval(c, "rgba(110,140,80,.35)", 320 + r() * 300, 620 + r() * 320, 16 + r() * 40, 12 + r() * 26);
    const branch = (x, y, a, l, w) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; stroke(c, "#050706", w, [x, y], [(x + X) / 2 + (r() - 0.5) * l * 0.4, (y + Y) / 2, X, Y]); if (w > 4) for (let i = 0; i < 2 + (w > 20); i++) branch(X, Y, a + (r() - 0.5) * 1.7, l * (0.62 + r() * 0.2), w * 0.6); };
    branch(450, 1600, -Math.PI / 2, 300, 90); branch(420, 1330, -2.5, 260, 44); branch(480, 1330, -0.6, 270, 44);
    glow(c, 450, 1040, 330, "255,190,70", 0.8);
    for (const [a, l] of [[-2.2, 150], [-1.9, 190], [-1.55, 205], [-1.25, 180], [-0.95, 140]]) finger(c, [[450, 1040], [450 + Math.cos(a) * l * 0.6, 1040 + Math.sin(a) * l * 0.6], [450 + Math.cos(a + 0.35) * l * 0.95, 1030 + Math.sin(a + 0.35) * l], [450 + Math.cos(a + 0.5) * l, 1030 + Math.sin(a + 0.5) * l * 1.3]], 26, "#7d6a52", "#f1dfb8");
    shape(c, "#e8dcc0", [310, 1120], [300, 1010, 350, 985], [385, 1035], [420, 990], [455, 1050], [500, 985], [530, 1035], [565, 985], [610, 1020, 600, 1120]);
    for (let i = 0; i < 230; i++) { const a = r() * Math.PI, R = 190 + r() * 110; stroke(c, ["#0b0d0a", "#1d1a12", "#3a2f1d", "#050505"][i & 3], 3 + r() * 8, [450 - Math.cos(a) * R, 1090 + Math.sin(a) * 120 * r()], [450 + (r() - 0.5) * 300, 1130 + r() * 130, 450 + Math.cos(a + r()) * R * 1.1, 1090 + Math.sin(a) * 110]); }
  } },
  "feathers-basement": { title: ["Feathers", "in the", "Basement"], by: "D. R. Hask", ink: "#d9b52e", line: "They were never birds.", spine: "#2a1c12", art(c, r) {
    back(c, [[0, "#0a0605"], [0.4, "#1d110a"], [1, "#3a2413"]]);
    glow(c, 640, 520, 560, "255,200,110", 0.6);
    shape(c, "#020101", [360, 720], [360, 520, 450, 520], [540, 520, 540, 720], [540, 900], [360, 900]);
    for (let i = 0; i < 9; i++) { const k = (i / 8) ** 1.7, y = 890 + k * 700, w = 130 + k * 520, h = 26 + k * 100; shape(c, `rgb(${70 + k * 70 | 0},${42 + k * 40 | 0},${22 + k * 18 | 0})`, [450 - w, y], [450 + w, y], [450 + w * 1.12, y + h], [450 - w * 1.12, y + h]); shape(c, "#120a05", [450 - w * 1.12, y + h], [450 + w * 1.12, y + h], [450 + w * 1.12, y + h * 1.9], [450 - w * 1.12, y + h * 1.9]); }
    stroke(c, "#1a0f08", 26, [325, 850], [-60, 1300]); stroke(c, "#1a0f08", 26, [575, 850], [960, 1300]);
    stroke(c, "#000", 5, [640, 380], [640, 500]); glow(c, 640, 530, 150, "255,235,170", 1); oval(c, "#fff3c4", 640, 530, 27, 36);
    eyes(c, 450, 740, 34, 13, "#ffc64a");
    for (let i = 0; i < 46; i++) { const k = r(), y = 800 + k * 700; feather(c, 450 + (r() - 0.5) * (260 + k * 800), y, 16 + k * 52, r() * TAU, k < 0.45 ? "#b8382a" : "#efe5cf", k < 0.8 ? "#8d120c" : null); }
  } },
  "from-the-drawer": { title: ["It Came From", "The Drawer"], by: "Vernon Pike", ink: "#a6e02c", line: "You left it open.", low: true, spine: "#123b32", art(c, r) {
    back(c, [[0, "#04070c"], [0.5, "#0a1a20"], [1, "#020304"]]);
    shape(c, "#3a1e0f", [0, 180], [896, 90], [896, 330], [0, 400]); shape(c, "#552b14", [0, 160], [896, 70], [896, 120], [0, 215]);
    glow(c, 450, 560, 600, "255,130,30", 0.95, 0.65);
    shape(c, "#150a05", [70, 420], [830, 345], [830, 620], [70, 640]); shape(c, "#ff9a35", [100, 470], [800, 405], [790, 600], [110, 620]); glow(c, 450, 560, 340, "255,235,150", 0.9, 0.5);
    shape(c, "#6b3817", [30, 610], [870, 590], [880, 960], [20, 940]); shape(c, "#8a4a20", [30, 610], [870, 590], [872, 630], [28, 650]); for (let i = 0; i < 16; i++) stroke(c, "rgba(30,12,4,.35)", 3, [40, 670 + i * 17], [300, 660 + i * 17 + r() * 22, 860, 655 + i * 18]);
    oval(c, "#1a0d06", 660, 790, 56, 30); oval(c, "#b8923e", 660, 780, 46, 20);
    for (const [x, d] of [[230, -60], [310, -26], [390, 0], [470, 30]]) finger(c, [[360 + (x - 360) * 0.4, 500], [x, 540], [x + d * 0.5, 640], [x + d, 800], [x + d * 1.1, 930], [x + d * 0.9, 1010]], 62, "#39503a", "#a9c690");
    finger(c, [[250, 520], [150, 600], [120, 720], [150, 800]], 58, "#39503a", "#a9c690");
    for (const [x, y] of [[262, 700], [404, 860], [505, 760], [330, 620]]) { c.save(); c.translate(x, y); c.rotate(r() * 3); c.strokeStyle = "#dfe6ea"; c.lineWidth = 6; c.beginPath(); c.roundRect(-13, -32, 26, 64, 13); c.stroke(); c.beginPath(); c.roundRect(-7, -20, 14, 46, 7); c.stroke(); c.restore(); }
    for (const x of [207, 312, 392, 498]) for (let i = 0; i < 3; i++) { const X = x + (r() - 0.5) * 30, l = 20 + r() * 80; stroke(c, "rgba(190,240,170,.65)", 5, [X, 1005], [X, 1005 + l]); oval(c, "rgba(200,245,180,.8)", X, 1008 + l, 6, 9); }
  } },
  "switch-it-off": { title: ["Do Not", "Switch", "It Off"], by: "Ines Corvo", ink: "#f4efe2", line: "They can count to dark.", spine: "#0c0f1d", art(c, r) {
    back(c, [[0, "#02030a"], [0.55, "#080c20"], [1, "#04050c"]]);
    glow(c, 450, 1150, 560, "255,190,90", 0.9, 0.55); oval(c, "rgba(255,205,120,.5)", 450, 1160, 330, 135);
    const man = (x, y, h, lean, col = "#010104") => { const w = h * 0.052, tx = x + lean * h * 0.5, ty = y - h; shape(c, col, [x - w * 0.8, y], [x - w * 1.3, y - h * 0.65, tx - w * 1.1, ty + h * 0.2], [tx, ty + h * 0.12, tx + w * 1.1, ty + h * 0.2], [x + w * 1.3, y - h * 0.6, x + w * 0.8, y]); oval(c, col, tx + lean * h * 0.1, ty + h * 0.09, w * 0.85, w * 1.35, lean); stroke(c, col, w * 0.45, [tx - w * 0.7, ty + h * 0.24], [x - w * 1.6 + lean * h * 0.35, y - h * 0.4]); stroke(c, col, w * 0.45, [tx + w * 0.7, ty + h * 0.24], [x + w * 1.6 + lean * h * 0.35, y - h * 0.4]); };
    glow(c, 450, 930, 620, "120,90,150", 0.55);
    for (let i = 0; i < 12; i++) man(20 + i * 78, 1050 + r() * 20, 400 + r() * 90, (450 - (20 + i * 78)) / 2600, "#141328");
    for (let i = 0; i < 7; i++) { const x = 70 + i * 127; if (i !== 3) man(x, 1130 + Math.abs(i - 3) * 34, 470 + r() * 60, (450 - x) / 1500); }
    for (const [x, h] of [[20, 740], [880, 760]]) man(x, 1520, h, (450 - x) / 1900);
    glow(c, 450, 1130, 170, "255,240,190", 1); oval(c, "#fff6d6", 450, 1130, 56, 62); shape(c, "#caa268", [404, 1165], [496, 1165], [510, 1200], [390, 1200]);
  } },
  "moulting-season": { title: ["Moulting", "Season"], by: "Agnes Thorne", ink: "#ff4fa0", line: "Every spring she loses a little more.", low: true, spine: "#0b4a50", art(c, r) {
    back(c, [[0, "#06343a"], [0.5, "#0e6a6b"], [0.8, "#3a1238"], [1, "#0b0510"]]);
    for (let y = 0; y < 14; y++) for (let x = 0; x < 9; x++) { c.strokeStyle = "rgba(2,20,24,.45)"; c.lineWidth = 5; c.strokeRect(x * 104 - 20, y * 90, 104, 90); }
    glow(c, 450, 520, 560, "255,90,180", 0.45);
    oval(c, "#c79a48", 450, 520, 340, 440); oval(c, "#071a22", 450, 520, 306, 406); glow(c, 450, 480, 330, "120,230,225", 0.55, 1.2);
    shape(c, "#f2ede0", [250, 900], [250, 620, 330, 560], [270, 440, 340, 300], [450, 190, 560, 300], [630, 440, 570, 560], [650, 620, 650, 900]);
    for (const s of [-1, 1]) { oval(c, "#101014", 450 + s * 66, 390, 32, 38); oval(c, "#fff", 450 + s * 60, 378, 9, 9); }
    shape(c, "#e8a13a", [420, 440], [450, 425, 480, 440], [450, 520]); stroke(c, "#7d1230", 9, [370, 520], [450, 600, 530, 520]);
    for (let i = 0; i < 40; i++) feather(c, 290 + r() * 320, 640 + r() * 240, 34, Math.PI + (r() - 0.5) * 0.9, "#ddd6c4");
    shape(c, "#160812", [120, 1536], [130, 1180, 290, 1110], [340, 1080, 345, 1010], [270, 860, 350, 770], [450, 690, 550, 770], [630, 860, 555, 1010], [560, 1080, 610, 1110], [770, 1180, 780, 1536]);
    shape(c, "#8d2f6a", [200, 1536], [215, 1260, 330, 1180], [450, 1260, 570, 1180], [685, 1260, 700, 1536]);
    for (const s of [-1, 1]) for (let i = 0; i < 16; i++) feather(c, 450 + s * (150 + i * 13 + r() * 30), 1110 + i * 20, 54 + r() * 26, s * (0.7 + r() * 0.7), i % 3 ? "#e9e0d2" : "#bfe3dd", i % 5 ? null : "#b2223d");
  } },
  "drowned-bell": { title: ["The Ninth", "Drowned Bell"], by: "Otto Grieve", ink: "#e0b13c", line: "It tolls for the ones below.", spine: "#071f33", art(c, r) {
    back(c, [[0, "#0c3a56"], [0.4, "#072338"], [1, "#010509"]]);
    c.globalCompositeOperation = "screen"; shape(c, "rgba(90,180,220,.25)", [330, 0], [560, 0], [820, 1400], [120, 1400]); shape(c, "rgba(120,200,235,.22)", [410, 0], [500, 0], [640, 1400], [300, 1400]); c.globalCompositeOperation = "source-over";
    shape(c, "#02070b", [400, 455], [500, 455], [485, 482], [450, 490, 415, 482]); stroke(c, "#02070b", 5, [440, 460], [385, 505]);
    shape(c, "#1f1608", [410, 690], [410, 640, 450, 640], [490, 640, 490, 690]); glow(c, 450, 990, 480, "90,190,220", 0.35);
    shape(c, fade(c, [[0, "#1c1407"], [0.35, "#a37b2c"], [0.55, "#d6ac50"], [1, "#150e05"]], 200, 0, 720, 0), [360, 720], [390, 680, 450, 680], [510, 680, 540, 720], [590, 1000, 690, 1190], [700, 1240], [200, 1240], [210, 1190], [310, 1000, 360, 720]);
    stroke(c, "rgba(40,26,8,.8)", 12, [232, 1160], [450, 1200, 668, 1160]); stroke(c, "rgba(40,26,8,.7)", 8, [345, 800], [450, 822, 555, 800]);
    for (const [x, y, s] of [[380, 900, 0.8], [500, 880, 0.85], [440, 1000, 1], [330, 1060, 0.95], [560, 1050, 1], [450, 1120, 0.85]]) { c.globalAlpha = 0.85; oval(c, "#cfe4dc", x, y, 40 * s, 54 * s); glow(c, x, y, 70 * s, "190,235,230", 0.5); for (const k of [-1, 1]) stroke(c, "#1b3034", 6 * s, [x + k * 24 * s, y - 8 * s], [x + k * 14 * s, y, x + k * 6 * s, y - 6 * s]); oval(c, "#1b3034", x, y + 27 * s, 9 * s, 13 * s); c.globalAlpha = 1; }
    for (let i = 0; i < 26; i++) { const x = r() * W, h = 160 + r() * 420; stroke(c, i % 2 ? "#031a16" : "#06302a", 8 + r() * 14, [x, 1560], [x + (r() - 0.5) * 200, 1540 - h / 2, x + (r() - 0.5) * 120, 1540 - h]); }
    for (let i = 0; i < 40; i++) { c.strokeStyle = "rgba(200,240,250,.6)"; c.lineWidth = 3; c.beginPath(); c.arc(400 + r() * 130, 500 + r() * 900, 3 + r() * 13, 0, TAU); c.stroke(); }
  } },
  "fed-the-cat": { title: ["Something", "Fed the Cat"], by: "Lorna Vetch", ink: "#ff8a1e", line: "The bowl is always full.", low: true, spine: "#3a1326", art(c, r) {
    back(c, [[0, "#0d1022"], [0.6, "#1c1a38"], [1, "#0a0712"]]);
    shape(c, "#28406e", [130, 90], [770, 90], [770, 760], [130, 760]); glow(c, 560, 270, 420, "200,220,255", 0.7); oval(c, "#f3f0d8", 580, 260, 90, 90);
    stroke(c, "#0a0913", 26, [450, 80], [450, 770]); stroke(c, "#0a0913", 26, [120, 420], [780, 420]); c.strokeStyle = "#0a0913"; c.lineWidth = 34; c.strokeRect(120, 80, 660, 690);
    shape(c, "#020104", [560, 1010], [520, 600, 590, 380], [600, 330], [700, 330], [780, 600, 790, 1010]); oval(c, "#020104", 648, 240, 62, 104, -0.12);
    finger(c, [[610, 440], [470, 560], [350, 640], [330, 760], [352, 830]], 46, "#020104", "#15131f"); oval(c, "rgba(255,255,255,.75)", 626, 236, 7, 7); oval(c, "rgba(255,255,255,.75)", 664, 230, 7, 7);
    shape(c, "#d8cfc0", [0, 1000], [896, 1000], [896, 1536], [0, 1536]); for (let y = 0; y < 8; y++) for (let x = -3; x < 12; x++) if ((x + y) & 1) { const k = (n) => 1 + n * 0.16, X = (n, m) => 450 + (n * 100 - 450) * k(m); shape(c, "#a3151b", [X(x, y), 1000 + y * 66], [X(x + 1, y), 1000 + y * 66], [X(x + 1, y + 1), 1066 + y * 66], [X(x, y + 1), 1066 + y * 66]); }
    oval(c, "rgba(10,0,10,.5)", 370, 1060, 260, 34); shape(c, "#08070b", [200, 1050], [170, 850, 280, 800], [240, 700, 262, 610], [310, 650], [385, 650], [430, 610], [455, 710, 420, 800], [540, 860, 520, 1050]); stroke(c, "#08070b", 40, [500, 1030], [660, 1060, 620, 940]);
    for (const x of [312, 382]) { oval(c, "#f5c63a", x, 716, 20, 14); oval(c, "#08070b", x, 716, 4, 13); } stroke(c, "#6b5a52", 4, [322, 760], [348, 782, 374, 760]);
    shape(c, "#3f7fa0", [590, 1020], [800, 1020], [770, 1110], [620, 1110]); oval(c, "#7a1010", 695, 1020, 105, 24); oval(c, "#b52a1c", 670, 1010, 40, 15); oval(c, "#d8cfc0", 730, 1008, 26, 8, 0.4);
  } },
  "dracula": { title: ["Dracula"], by: "Bram Stoker", ink: "#c81414", line: "The oldest hunger.", spine: "#3d0709", big: true, art(c, r) {
    back(c, [[0, "#2c0306"], [0.35, "#8d0f12"], [0.7, "#e0561e"], [1, "#1a0204"]]);
    for (let i = 0; i < 26; i++) stroke(c, `rgba(40,0,6,${0.1 + r() * 0.2})`, 12 + r() * 40, [r() * 900 - 200, 420 + r() * 620], [500, 420 + r() * 620, 1100, 440 + r() * 560]);
    glow(c, 450, 860, 430, "255,190,90", 0.7);
    const k = "#120308"; shape(c, k, [150, 1536], [230, 1250], [250, 900], [250, 720], [300, 590], [350, 720], [350, 640], [450, 470], [550, 640], [550, 720], [600, 590], [650, 720], [650, 900], [670, 1250], [760, 1536]);
    shape(c, k, [200, 960], [200, 850], [232, 770], [262, 850], [262, 960]); shape(c, k, [640, 960], [640, 850], [670, 770], [700, 850], [700, 960]);
    for (const s of [-1, 1]) { shape(c, "#ffb43c", [450 + s * 150, 850], [450 + s * 105, 800, 450 + s * 50, 850], [450 + s * 105, 880, 450 + s * 150, 850]); stroke(c, k, 9, [450 + s * 154, 846], [450 + s * 100, 868, 450 + s * 46, 850]); stroke(c, "#4a1016", 14, [450 + s * 165, 800], [450 + s * 100, 760, 450 + s * 40, 815]); shape(c, "#e8dccb", [450 + s * 8, 1010], [450 + s * 70, 985, 450 + s * 150, 1085], [450 + s * 70, 1050, 450 + s * 8, 1045]); }
    shape(c, "#2c0a10", [430, 840], [470, 840], [486, 985], [450, 1000, 414, 985]); shape(c, "#ff8a2a", [390, 1190], [390, 1070, 450, 1060], [510, 1070, 510, 1190]); for (const x of [416, 450, 484]) shape(c, k, [x - 12, 1055], [x + 12, 1055], [x, 1100]);
    for (let i = 0; i < 60; i++) { const q = r() ** 0.7, x = 450 + (r() - 0.35) * 900 * q, y = 1130 - q * 640 * r() - q * 90, s = 8 + q * 34; c.save(); c.translate(x, y); c.rotate((r() - 0.5) * 0.8); shape(c, "#0a0104", [0, s * 0.3], [-s * 0.5, -s * 0.1, -s * 1.3, s * 0.25], [-s, -s * 0.6, -s * 0.2, -s * 0.2], [0, -s * 0.45], [s * 0.2, -s * 0.2], [s, -s * 0.6, s * 1.3, s * 0.25], [s * 0.5, -s * 0.1, 0, s * 0.3]); c.restore(); }
    for (let i = 0; i < 22; i++) { const x = i * 44 - 20, h = 130 + r() * 190; shape(c, "#050103", [x - 48, 1540], [x, 1540 - h], [x + 48, 1540]); }
  } },
  "frankenstein": { title: ["Frankenstein"], by: "Mary Shelley", ink: "#bfeaff", line: "He asked only for warmth.", low: true, big: true, spine: "#1a1840", art(c, r) {
    back(c, [[0, "#05031a"], [0.5, "#1a1450"], [0.72, "#3f6fa0"], [0.73, "#bfe0ee"], [1, "#3a6d92"]]);
    c.globalCompositeOperation = "screen"; for (let i = 0; i < 90; i++) { const x = i * 10, y = 330 + Math.sin(i * 0.12) * 130 + Math.sin(i * 0.31) * 40, h = 240 + r() * 160; c.fillStyle = fade(c, [[0, "rgba(120,60,220,0)"], [0.6, i % 30 < 16 ? "rgba(70,230,150,.55)" : "rgba(170,90,240,.5)"], [1, "rgba(40,220,160,0)"]], 0, y - h, 0, y + 60); c.fillRect(x, y - h, 12, h + 60); } c.globalCompositeOperation = "source-over";
    shape(c, "#0a1026", [90, 1100], [110, 1140], [250, 1140], [275, 1096]); for (const x of [130, 180, 230]) { stroke(c, "#0a1026", 6, [x, 1100], [x - 8, 940]); stroke(c, "#0a1026", 4, [x - 34, 990], [x + 26, 984]); }
    for (let i = 0; i < 22; i++) { const x = r() * W, y = 1110 + r() * 380, s = 60 + r() * 130; shape(c, ["#e6f6fb", "#9cc9de", "#5e97b8"][i % 3], [x - s, y + s * 0.4], [x - s * 0.2, y - s * 0.5], [x + s * 0.4, y - s * 0.1], [x + s, y + s * 0.5]); }
    glow(c, 520, 520, 430, "255,190,100", 0.75);
    const skin = [["#4d6b52", "#a5bd8a"], ["#6d5a4a", "#c9ab88"], ["#4a5f6e", "#9db9c4"], ["#64603c", "#bdb67c"]];
    shape(c, "#55705a", [400, 1240], [380, 1040, 380, 930], [370, 800, 460, 780], [600, 770, 650, 830], [670, 950, 630, 1050], [620, 1160, 640, 1240]); shape(c, "#8fae84", [410, 1230], [395, 1010, 400, 900], [450, 820, 500, 820], [470, 1000, 480, 1230]);
    [[410, 830, -90], [480, 800, -34], [555, 800, 16], [628, 840, 54]].forEach(([x, y, d], i) => { finger(c, [[x, y + 60], [x + d * 0.8, y - 90], [x + d * 0.75, y - 190], [x + d * 0.2 + 10, y - 260]], 70, ...skin[i]); for (let k = -2; k < 3; k++) stroke(c, "#150c10", 5, [x + d * 0.4 - 34, y - 20 + k * 3 + (k + 2) * 5], [x + d * 0.4 + 34, y - 26 + (k + 2) * 5]); });
    finger(c, [[620, 980], [740, 900], [740, 780], [660, 700]], 74, ...skin[1]); stroke(c, "#150c10", 7, [395, 960], [520, 1000, 640, 930]); for (let i = 0; i < 11; i++) stroke(c, "#150c10", 6, [400 + i * 23, 946 + Math.sin(i * 0.4) * 26], [408 + i * 23, 990 + Math.sin(i * 0.4) * 22]);
    shape(c, "#f4ead2", [545, 770], [545, 610], [585, 610], [585, 770]); glow(c, 565, 560, 170, "255,225,140", 1); shape(c, "#fff3b8", [565, 490], [600, 560, 565, 606], [530, 560, 565, 490]);
  } },
  "tell-tale-heart": { title: ["The Tell-Tale", "Heart"], by: "Edgar Allan Poe", ink: "#f2e2bd", line: "Listen.", spine: "#33100b", art(c, r) {
    back(c, [[0, "#ff3a1a"], [1, "#a80c08"]]);
    for (let i = 0; i < 7; i++) { const x = i * 130 - 8, y = 1 + r() * 9; c.fillStyle = fade(c, [[0, "#0d0604"], [0.35, "#24120a"], [0.65, "#4a2415"], [1, "#160a06"]]); c.fillRect(x, 0, 122 - y * 0.4, H); for (let k = 0; k < 13; k++) stroke(c, "rgba(8,2,1,.45)", 2 + r() * 3, [x + r() * 118, 0], [x + r() * 118, H * r(), x + r() * 118, H]); for (const Y of [60, 800, 1480]) oval(c, "#070302", x + 60, Y + r() * 20, 6, 6); }
    c.globalCompositeOperation = "screen"; glow(c, 460, 960, 520, "255,40,16", 0.75);
    shape(c, "rgba(190,14,10,.72)", [450, 1290], [200, 1100, 215, 900], [240, 740, 390, 770], [440, 780, 465, 830], [510, 730, 640, 770], [740, 830, 700, 990], [650, 1160, 450, 1290]); stroke(c, "rgba(255,90,50,.7)", 34, [420, 800], [400, 680, 480, 640]); stroke(c, "rgba(255,90,50,.6)", 26, [560, 780], [580, 690, 660, 680]);
    for (let i = 0; i < 9; i++) stroke(c, "rgba(255,120,70,.4)", 6, [450 + (r() - 0.5) * 60, 850], [300 + r() * 300, 960 + r() * 100, 260 + r() * 380, 960 + r() * 200]); c.globalCompositeOperation = "source-over";
    for (let i = 1; i < 7; i++) stroke(c, "#0a0302", 7, [i * 130 - 12, 0], [i * 130 - 12, H]);
    shape(c, "#1c0c06", [632, 560], [764, 520], [790, 1120], [650, 1100]); shape(c, "#5a2e1a", [640, 550], [752, 516], [770, 1096], [652, 1080]);
    oval(c, "#050201", 188, 1180, 62, 78); oval(c, "#d8d3c4", 188, 1180, 48, 40); oval(c, "#9fc4d2", 188, 1180, 27, 27); oval(c, "#e6f0f2", 188, 1180, 15, 15); shape(c, "#120705", [130, 1150], [188, 1120, 246, 1150], [188, 1140, 130, 1150]);
  } },
};

// Big letters that fill the width, like a paperback at a train station
function title(c, b, only) {
  const lines = b.title, max = 780, sizes = lines.map((t) => { c.font = `900 100px ${SERIF}`; return Math.min(b.big ? 190 : 150, 100 * max / c.measureText(t).width); }), tall = b.big ? 1.6 : 1.25, total = sizes.reduce((s, v) => s + v * tall * 0.86, 0);
  let y = b.low ? H - 190 - total : 120;
  c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
  lines.forEach((t, i) => {
    y += sizes[i] * tall * 0.86;
    c.save(); c.translate(W / 2, y - sizes[i] * 0.1); c.scale(1, tall); c.font = `900 ${sizes[i]}px ${SERIF}`;
    if (!only) { c.fillStyle = c.strokeStyle = "rgba(0,0,0,.75)"; c.lineWidth = 12; c.strokeText(t, 5, 6); }
    c.fillStyle = only ?? b.ink; c.fillText(t, 0, 0);
    if (!only) { c.globalAlpha = 0.35; c.fillStyle = fade(c, [[0, "rgba(255,255,255,.9)"], [0.5, "rgba(255,255,255,0)"], [1, "rgba(0,0,0,.7)"]], 0, -sizes[i] * 0.75, 0, 0); c.fillText(t, 0, 0); }
    c.restore();
  });
  if (only) return;
  const say = (t, Y, s, col, style = "") => { c.font = `${style} ${s}px ${SERIF}`; c.fillStyle = "rgba(0,0,0,.8)"; c.fillText(t, W / 2 + 3, Y + 3); c.fillStyle = col; c.fillText(t, W / 2, Y); };
  say(b.by.toUpperCase(), b.low ? H - 78 : H - 92, 50, "#f3ead4", "700");
  say(b.line, b.low ? 78 : 84, 38, "#f3ead4", "italic");
}
function spine(c, b, only) {
  c.save(); c.translate(64, H / 2); c.rotate(Math.PI / 2); c.textBaseline = "middle"; c.textAlign = "left";
  const t = b.title.join(" ").toUpperCase(); c.font = `900 74px ${SERIF}`;
  const k = Math.min(1, 960 / c.measureText(t).width);
  c.fillStyle = only ?? b.ink; c.save(); c.translate(-H / 2 + 60, 4); c.scale(k, 1); c.fillText(t, 0, 0); c.restore();
  if (!only) { c.textAlign = "right"; c.font = `700 38px ${SERIF}`; c.fillStyle = "#efe4cb"; c.fillText(b.by.toUpperCase().split(" ").pop(), H / 2 - 60, 4); }
  c.restore();
}
// White creases where a cover was bent, worn corners, a cracked spine
function wear(c, r, light) {
  const line = (x0, y0, x1, y1, w) => { let x = x0, y = y0; for (let i = 1; i <= 26; i++) { const X = x0 + (x1 - x0) * i / 26 + (r() - 0.5) * 7, Y = y0 + (y1 - y0) * i / 26 + (r() - 0.5) * 7; if (r() < 0.86) stroke(c, light(0.3 + r() * 0.55), w * (0.4 + r()), [x, y], [X, Y]); x = X; y = Y; } };
  for (let i = 0; i < 4; i++) line(24 + r() * 84, 0, 24 + r() * 84, H, 3);
  line(172, 0, 178, H, 4); line(132, 0, 132, H, 5);
  const n = 2 + r() * 2; for (let i = 0; i < n; i++) { const s = 130 + r() * 330; r() < 0.6 ? line(1024 - s, r() < 0.5 ? 0 : H, 1024, r() < 0.5 ? s : H - s, 4) : line(128, 300 + r() * 900, 1024, 300 + r() * 900, 3); }
  for (let i = 0; i < 300; i++) { const side = r() * 4 | 0, t = r(), d = r() ** 4 * 46, x = side === 0 ? 1024 - d : side === 1 ? 128 + t * 896 : side === 2 ? 128 + (r() - 0.5) * 14 : 1024 - d, y = side === 1 ? (r() < 0.5 ? d : H - d) : side === 3 ? (r() < 0.5 ? r() * 110 : H - r() * 110) : t * H; c.fillStyle = light(0.15 + r() * 0.45); c.beginPath(); c.ellipse(x, y, 1.5 + r() * 7, 1 + r() * 3.5, r() * 3, 0, TAU); c.fill(); }
}

// k = how sharp. yours = your painting, or null. full = your painting already has the words
export function coverMaps(id, { yours, full } = {}, k = 0.625) {
  const b = BOOKS[id], seed = [...id].reduce((s, l) => s * 31 + l.charCodeAt(0) | 0, 7);
  const map = paint(1024 * k, H * k, (c) => {
    c.scale(k, k);
    if (full) c.drawImage(full, 0, 0, 1024, H);
    else {
      c.save(); c.translate(128, 0); c.beginPath(); c.rect(0, 0, W, H); c.clip();
      if (yours) { const s = Math.max(W / yours.width, H / yours.height), w = yours.width * s, h = yours.height * s; c.drawImage(yours, (W - w) / 2, (H - h) / 2, w, h); } else b.art(c, dice(seed));
      title(c, b); c.restore();
      c.fillStyle = b.spine; c.fillRect(0, 0, 128, H); spine(c, b);
    }
    const r = dice(seed + 1);
    c.fillStyle = "rgba(214,176,112,.13)"; c.fillRect(0, 0, 1024, H); // sun and time
    for (let i = 0; i < 5000; i++) { c.fillStyle = r() < 0.5 ? "rgba(255,240,210,.07)" : "rgba(0,0,0,.1)"; c.fillRect(r() * 1024, r() * H, 3, 3); }
    wear(c, r, (a) => `rgba(228,217,194,${a})`);
  });
  const relief = paint(512, 768, (c) => { // raised letters and sunk creases
    c.scale(0.5, 0.5); c.fillStyle = "#808080"; c.fillRect(0, 0, 1024, H);
    if (!full) { c.save(); c.translate(128, 0); title(c, b, "#e0e0e0"); c.restore(); }
    const r = dice(seed + 1); for (let i = 0; i < 10000; i++) r(), r(); wear(c, r, (a) => `rgba(30,30,30,${a})`);
  });
  relief.colorSpace = "";
  return { map, relief };
}

// Two pages of the open book. Nobody knows who wrote it.
const TEXT = ["It is important to remember that the light was never meant for you. It was put there for the thing that sleeps beside the bed, so that it would know how far it was allowed to come.",
  "On the first night it stood by the door. On the second night it stood by the lamp. The small glowing animal looked at it, and it looked at the small glowing animal, and both of them were very still.",
  "\"Does it hurt,\" it asked, \"when they switch you off?\"", "The duck did not answer. There were feathers on the floor that had not been there before, and they were not the duck's.",
  "There is one way to be left alone. It has worked every time. You must do it before three o'clock, with the lamp behind you, and you must not run. It is quite simple. All you have to do is"];
export const pages = (left) => paint(640, 1100, (c, w, h) => {
  const r = dice(left ? 4 : 9); c.fillStyle = "#d9c69b"; c.fillRect(0, 0, w, h);
  c.fillStyle = fade(c, [[0, "rgba(120,80,30,.45)"], [0.12, "rgba(120,80,30,0)"], [0.88, "rgba(120,80,30,0)"], [1, "rgba(120,80,30,.5)"]]); c.fillRect(0, 0, w, h);
  const g = fade(c, [[0, "rgba(60,35,12,.55)"], [0.2, "rgba(60,35,12,0)"]], left ? w : 0, 0, left ? 0 : w, 0); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.font = `27px ${SERIF}`; c.fillStyle = "#2a1c10"; c.textBaseline = "alphabetic"; c.textAlign = "left";
  let y = 120;
  for (const para of left ? TEXT : ["quiet again.", "In the morning the bed was made and the lamp was cold. Nobody asked about the duck. Nobody asked about the child, either, because there had only ever been one of them, and it was still there, and it was smiling.", "It had learned to do that from a book."]) {
    let line = "    "; for (const word of para.split(" ")) { if (c.measureText(line + word).width > w - 150) { c.fillText(line, 78, y); y += 37; line = ""; } line += word + " "; } c.fillText(line, 78, y); y += 44;
  }
  c.textAlign = "center"; c.fillText(left ? "212" : "215", w / 2, h - 52);
  for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(110,70,24,${0.05 + r() * 0.12})`; c.beginPath(); c.ellipse(r() * w, r() * h, 3 + r() * 16, 3 + r() * 12, 0, 0, TAU); c.fill(); }
});
