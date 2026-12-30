import art from "./pixels/eye.png";
import { settings } from "../core/settings.js";

// The 8-bit eye over the boss: Sahil's own drawing, dot for dot (80 x 80, 8 colours). It shows if you can blind the boss, and turns red before it strikes.
// The iris is cut out so it can look at the duck, and the lids are drawn over it. 12 pictures a second, like an old game.
const S = 80, MID = 39.5, IRIS = [35, 43, 25.4], FPS = 12, RED = { "0,255,0": [255, 0, 0], "0,255,255": [255, 176, 176], "0,0,255": [120, 0, 0], "255,0,255": [160, 0, 0], "128,128,128": [90, 20, 20], "255,255,0": [255, 255, 255] };
const sheet = () => { const c = Object.assign(document.createElement("canvas"), { width: S, height: S }); return [c, c.getContext("2d")]; };
export function createPixelEye() {
  const [el, x] = sheet(), looks = {}; let seen = "", clock = 0, open = 0, px = 0, py = 0, blink = 3; x.imageSmoothingEnabled = false;
  const img = new Image(); img.onload = () => {
    for (const red of [false, true]) {
      const [ball, b] = sheet(), [iris, i] = sheet(); b.drawImage(img, 0, 0); const all = b.getImageData(0, 0, S, S), cut = i.createImageData(S, S), d = all.data;
      for (let y = 0; y < S; y++) for (let q = 0; q < S; q++) {
        const k = (y * S + q) * 4; if (red) { const r = RED[`${d[k]},${d[k + 1]},${d[k + 2]}`]; if (r) d.set(r, k); }
        if (Math.hypot(q - IRIS[0], y - IRIS[1]) > IRIS[2]) continue; const cyan = d[k + 1] > 150 && d[k + 2] > 150, blank = d[k] + d[k + 1] + d[k + 2] === 765 && Math.hypot(q - IRIS[0], y - IRIS[1]) > 22.5;
        if (!cyan && !blank || Math.hypot(q - IRIS[0], y - IRIS[1]) < 22.5) cut.data.set(d.subarray(k, k + 4), k); // the iris
        const low = (q - MID) * 0.55 + (y - MID), shade = low > 24 || (low > 17 && (q + y) & 1); d.set(shade ? (red ? [255, 176, 176] : [0, 255, 255]) : [255, 255, 255], k); // and what is behind it
      }
      b.putImageData(all, 0, 0); i.putImageData(cut, 0, 0); looks[red ? "red" : "green"] = { ball, iris };
    }
    seen = "";
  }; img.src = art;
  return {
    el,
    // state = fight.gaze.state, k = its bar, warn = 0 to 1 before a strike, strike = now, look = [across, down] to the duck, -1 to 1
    draw(dt, { state, k = 1, warn = 0, strike = false, look = [0, 0] }) {
      clock += dt; blink -= dt; if (!looks.green) return; const tick = Math.floor(clock * FPS); if (`${tick}` === seen) return; seen = `${tick}`;
      const calm = settings.lessFlash, mad = (warn > 0 || strike) && !["blind", "hurt"].includes(state), art = looks[mad ? "red" : "green"];
      let want = { open: 1, far: 0.5, burning: 1 - 0.85 * k, blind: k < 0.2 ? 0.3 * (1 - k / 0.2) : 0, shut: 0.1 + 0.3 * k, waste: 0, smoke: 0.4, hurt: 0 }[state] ?? 1; if (mad) want = 1;
      if (blink < 0 && state === "open" && !mad) { open = 0.15; blink = 2.5 + Math.random() * 4; } open += (want - open) * 0.55;
      px += (look[0] * 9 - px) * 0.4; py += (look[1] * 9 - py) * 0.4; const shake = (mad || state === "burning") && !calm ? 1 : 0, sx = shake * (tick % 2 ? 1 : -1), sy = shake * (tick % 3 - 1), flash = strike && !calm && tick % 2;
      x.clearRect(0, 0, S, S); const half = Math.round(39 * open);
      if (half < 3) { x.fillStyle = mad ? "#ff0000" : "#00ff00"; for (let q = 4; q < 76; q++) { const y = 42 + Math.round(5 * Math.sqrt(Math.max(0, 1 - ((q - MID) / 37) ** 2))); if (q % 9) x.fillRect(q, y, 1, 2); if (q % 12 === 5) x.fillRect(q, y + 2, 1, 4); } return; } // shut: a line with lashes
      x.save(); x.translate(sx, sy); x.drawImage(art.ball, 0, 0); x.globalCompositeOperation = "source-atop"; x.drawImage(art.iris, Math.round(px), Math.round(py)); x.globalCompositeOperation = "source-over"; if (flash) { x.globalCompositeOperation = "source-atop"; x.fillStyle = "#fff"; x.fillRect(0, 0, S, S); x.globalCompositeOperation = "source-over"; }
      // The lids: everything above and below a curve goes, and the edge is a dark line. Angry = one straight, slanted lid
      if (half < 38 || mad) for (let q = 0; q < S; q++) { const bow = Math.sqrt(Math.max(0, 1 - ((q - MID) / 39.5) ** 2)), top = Math.round(mad ? Math.max(MID - half * bow, 11 + q * 0.2) : MID - half * bow), low = Math.round(MID + half * bow); x.clearRect(q, -4, 1, top + 4); x.clearRect(q, low + 1, 1, S); if (bow > 0.08) { x.fillStyle = "#000"; x.fillRect(q, top, 1, 2); x.fillRect(q, low, 1, 1); x.fillStyle = mad ? "#ff0000" : "#00ff00"; if (q % 3) x.fillRect(q, top - 1, 1, 1); } }
      x.restore();
    },
  };
}
