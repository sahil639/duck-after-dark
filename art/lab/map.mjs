// Measures the lab bench and draws it from above: node art/lab/map.mjs [out.svg]
// Every gap between two standing things, and to the edge, must be at least 2.5 ducks wide.
import { writeFileSync } from "node:fs";
import level from "../../src/levels/the-lab.js";
import { labShapes } from "../../src/world/lab-shapes.js";
const DUCK = 1.86, NEED = DUCK * 2.5, [W, D] = level.desk, FLAT = 0.4, rad = Math.PI / 180;
const hull = (pts) => { pts = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(pts), ...half(pts.reverse())]; };
const outline = (p) => { // the footprint of its physics body
  const c = Math.cos((p.turn ?? 0) * rad), s = Math.sin((p.turn ?? 0) * rad), pts = []; let top = 0;
  for (const d of labShapes[p.kind]?.(p.size) ?? []) {
    if (d.shape.vertices) { for (let i = 0; i < d.shape.vertices.length; i += 3) { const [a, y, b] = d.shape.vertices.slice(i, i + 3); top = Math.max(top, y); pts.push([p.at[0] + a * c + b * s, p.at[1] - a * s + b * c]); } continue; }
    const t = d.translation, h = d.shape.halfExtents; top = Math.max(top, t.y + (h ? h.y : d.shape.halfHeight));
    const own = h ? [[-h.x, -h.z], [h.x, -h.z], [h.x, h.z], [-h.x, h.z]] : Array.from({ length: 40 }, (_, i) => [Math.cos(i * Math.PI / 20) * d.shape.radius, Math.sin(i * Math.PI / 20) * d.shape.radius]);
    const q = d.rotation ?? { y: 0, w: 1 }, k = 2 * Math.atan2(q.y, q.w); for (const [x, z] of own) { const a = x * Math.cos(k) + z * Math.sin(k) + t.x, b = -x * Math.sin(k) + z * Math.cos(k) + t.z; pts.push([p.at[0] + a * c + b * s, p.at[1] - a * s + b * c]); }
  }
  return pts.length ? { pts: hull(pts), top } : null;
};
const things = level.props.filter((p) => !p.y && !p.ramp).map((p) => ({ p, ...outline(p) })), solid = things.filter((t) => t.pts && t.top > FLAT && !t.p.weight);
const toLine = ([x, y], [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * k - x, ay + dy * k - y); };
const from = (q, poly) => { let d = 1e9, inside = true; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; d = Math.min(d, toLine(q, a, b)); if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) < 0) inside = false; }); return inside ? -d : d; };
const gap = (a, b) => Math.min(...a.pts.map((q) => from(q, b.pts)), ...b.pts.map((q) => from(q, a.pts)));
const gaps = [];
solid.forEach((a, i) => { gaps.push([Math.min(...a.pts.map(([x, z]) => Math.min(W / 2 - Math.abs(x), D / 2 - Math.abs(z)))), a.p.label ?? a.p.kind, "edge"]); for (const b of solid.slice(i + 1)) if (!a.p.joined || a.p.joined !== b.p.joined) gaps.push([gap(a, b), a.p.label ?? a.p.kind, b.p.label ?? b.p.kind, `${b.p.at}`]); });
gaps.sort((a, b) => a[0] - b[0]);
console.log(`needs ${NEED.toFixed(2)}. ${solid.length} standing things. Tightest:`); gaps.slice(0, 8).forEach((g) => console.log(g[0].toFixed(2), g[0] < NEED ? "TOO TIGHT" : "ok", g.slice(1).join(" - ")));
// Things to find and batteries must lie free
for (const [name, list] of [["hiding", level.hiding], ["battery", [...level.batteries.spots, level.batteries.first]]]) for (const [x, y, z] of list) { const n = Math.min(...solid.map((t) => from([x, z], t.pts))); if (y < 0.1 && n < 1) console.log(name, x, z, "is too close to something", n.toFixed(2)); if (Math.abs(x) > W / 2 - 1.2 || Math.abs(z) > D / 2 - 1.2) console.log(name, x, z, "is over the edge"); }
// Walkable floor on a fine grid: can a duck reach everything, and is there only one piece of floor?
const S = 0.25, nx = W / S, nz = D / S, free = new Float32Array(nx * nz), at = (i) => [(i % nx + 0.5) * S - W / 2, (Math.floor(i / nx) + 0.5) * S - D / 2];
for (let i = 0; i < free.length; i++) { const q = at(i); free[i] = Math.min(W / 2 - Math.abs(q[0]), D / 2 - Math.abs(q[1]), ...solid.map((t) => from(q, t.pts))); }
const cell = (x, z) => Math.floor((z + D / 2) / S) * nx + Math.floor((x + W / 2) / S), wide = NEED / 2 - S;
const route = (a, b) => { // the roomiest short way
  const cost = new Float64Array(free.length).fill(1e9), was = new Int32Array(free.length).fill(-1), A = cell(...a), B = cell(...b), heap = [[0, A]]; cost[A] = 0;
  while (heap.length) { let m = 0; const [c, i] = heap.shift(); if (i === B) break; if (c > cost[i]) continue; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const j = i + dx + dz * nx, x = i % nx + dx; if (x < 0 || x >= nx || j < 0 || j >= free.length || free[j] < DUCK / 2) continue; const n = c + Math.hypot(dx, dz) * (free[j] < wide ? 6 : 1); if (n < cost[j]) { cost[j] = n; was[j] = i; let lo = 0, hi = heap.length; while (lo < hi) { const mid = (lo + hi) >> 1; heap[mid][0] < n ? (lo = mid + 1) : (hi = mid); } heap.splice(lo, 0, [n, j]); } } }
  const out = []; for (let i = B; i >= 0; i = was[i]) out.unshift(at(i)); return out;
};
const seen = new Uint8Array(free.length), q = [cell(...level.spawn.at)]; seen[q[0]] = 1; let n = 0, all = free.filter((f) => f >= NEED / 2 - S).length;
while (q.length) { const i = q.pop(); if (free[i] >= NEED / 2 - S) n++; for (const j of [i - 1, i + 1, i - nx, i + nx]) if (j >= 0 && j < free.length && !seen[j] && free[j] >= NEED / 2 - S) { seen[j] = 1; q.push(j); } }
console.log(`wide floor in one piece: ${(n / all * 100).toFixed(1)}%`);
// The picture
const COL = { jugs: "#c98a5a", glass: "#7fc4c0", heat: "#e8a24a", specimens: "#d9726a", growth: "#a8c964", weigh: "#d8c46a", gloves: "#7fa8e0", high: "#e0e0f0" }, K = 16, X = (x) => ((x + W / 2) * K).toFixed(1), Z = (z) => ((z + D / 2) * K).toFixed(1), poly = (pts) => pts.map(([x, z]) => `${X(x)},${Z(z)}`).join(" ");
const o = [], text = (x, z, s, size = 13, color = "#f2efe6", extra = "") => o.push(`<text x="${X(x)}" y="${Z(z)}" font-size="${size}" fill="${color}" text-anchor="middle" dominant-baseline="middle" ${extra}>${s}</text>`);
o.push(`<rect width="${W * K}" height="${D * K}" rx="8" fill="#23282a"/>`);
for (let z = 0; z < nz; z++) for (let x = 0, a = -1; x <= nx; x++) { const ok = x < nx && free[z * nx + x] >= wide; if (ok && a < 0) a = x; if (!ok && a >= 0) { o.push(`<rect x="${a * S * K}" y="${z * S * K}" width="${(x - a) * S * K}" height="${S * K + 0.5}" fill="#355048"/>`); a = -1; } }
for (const t of things) { const { p } = t, c = COL[p.zone] ?? "#9aa09c"; if (t.pts && t.top > FLAT) continue; const a = (p.turn ?? 0) * rad, [w, , d] = [p.size[0], 0, p.size[2] ?? p.size[0]], pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [p.at[0] + i * w / 2 * Math.cos(a) + j * d / 2 * Math.sin(a), p.at[1] - i * w / 2 * Math.sin(a) + j * d / 2 * Math.cos(a)]); if (p.kind === "growth") o.push(`<ellipse cx="${X(p.at[0])}" cy="${Z(p.at[1])}" rx="${w / 2 * K}" ry="${d / 2 * K}" fill="${c}" opacity=".16"/>`); else o.push(`<polygon points="${poly(pts)}" fill="${c}" opacity=".22" stroke="${c}" stroke-dasharray="4 3"/>`); }
const line = (pts, color, w, dash = "") => o.push(`<polyline points="${poly(pts)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${dash}"/>`);
const thin = (pts) => pts.filter((_, i) => i % 6 === 0 || i === pts.length - 1), stop = [level.spawn.at, [-31, -1.4], [-17, -10], [0.6, -9.6], [13.6, -9.4], [28.4, -9.4], [36.6, -1], [27.4, 5.8], [13.8, 9], [-1, 10.4], [-14, 6.6], [-28, 9.6], level.spawn.at];
stop.slice(1).forEach((s, i) => line(thin(route(stop[i], s)), "#8fe0a8", 5));
for (const [a, b] of [[[-31, -1.4], [-14, 6.6]], [[0.6, -9.6], [-1, 10.4]], [[13.6, -9.4], [13.8, 9]], [[-17, -10], [-31, -18.8]], [[-31, -18.8], [28, -19]], [[28, -19], [39, -10]], [[39, -10], [36.6, -1]], [[36.6, -1], [36, 17.6]], [[36, 17.6], [-14, 18.6]], [[-14, 18.6], level.spawn.at], [[-31, -18.8], [-39, -6]], [[-39, -6], level.spawn.at]]) line(thin(route(a, b)), "#8fe0a8", 2.5, "7 6");
line(level.prints, "#c2503f", 3, "1 9");
for (const t of things) { if (!t.pts || t.top <= FLAT) continue; const c = COL[t.p.zone] ?? "#e8e4d8"; o.push(`<polygon points="${poly(t.pts)}" fill="${c}" opacity="${t.p.weight ? 0.55 : 1}" stroke="#14181a"/>`); }
for (const [x, , z] of level.hiding) o.push(`<circle cx="${X(x)}" cy="${Z(z)}" r="4" fill="none" stroke="#fff" opacity=".65"/>`);
for (const [x, , z] of [...level.batteries.spots, level.batteries.first]) o.push(`<rect x="${+X(x) - 3}" y="${+Z(z) - 5}" width="6" height="10" fill="#52ff9d"/>`);
for (const p of level.props) if (p.kind === "ruler") o.push(`<rect x="${X(p.at[0] - p.size[0] / 2)}" y="${Z(p.at[1] - p.size[2] / 2)}" width="${p.size[0] * K}" height="${p.size[2] * K}" fill="#c9cdd8" opacity=".75" stroke="#14181a"/>`);
for (const t of solid) if (t.p.label && !t.p.small) { const y = Math.max(...t.pts.map((q) => q[1])) + 0.75; text(t.p.at[0], y, t.p.label, 13, "#f2efe6", 'paint-order="stroke" stroke="#1a1f20" stroke-width="4"'); }
const mark = (x, z, s, c) => { o.push(`<circle cx="${X(x)}" cy="${Z(z)}" r="13" fill="${c}" stroke="#14181a" stroke-width="2"/>`); text(x, z + 0.05, s, 14, "#14181a", 'font-weight="700"'); };
mark(...level.spawn.at, "S", "#ffe9a8"); mark(level.exit.at[0] - 1.4, level.exit.at[1] + 0.2, "E", "#ff6a55");
const L = [["#8fe0a8", "main path"], ["#355048", "floor at least 2.5 ducks wide"], ["#c2503f", "the other duck's footprints "], ["#ffffff", "○ objects can hide here"], ["#52ff9d", "battery spot"], ["#ffe9a8", "S start"], ["#ff6a55", "E power switch"]];
let lx = 0; const legend = L.map(([c, s]) => { const g = `<g transform="translate(${lx},0)"><rect y="-9" width="14" height="14" rx="3" fill="${c}"/><text x="21" y="3" font-size="14" fill="#e8e4d8">${s}</text></g>`; lx += 48 + s.length * 7.4; return g; }).join("");
const zones = Object.entries(level.zones).map(([k, s], i) => `<g transform="translate(${i % 7 * 188},${26 + Math.floor(i / 7) * 24})"><rect y="-9" width="14" height="14" rx="3" fill="${COL[k]}"/><text x="21" y="3" font-size="14" fill="#e8e4d8">${s}</text></g>`).join("");
const out = process.argv[2] ?? "screenshots/lab-phase-4/map.svg";
writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 ${W * K + 48} ${D * K + 140}" font-family="Helvetica, Arial, sans-serif"><rect x="-24" y="-24" width="100%" height="100%" fill="#14181a"/>${o.join("")}<g transform="translate(0,${D * K + 34})">${legend}${zones}</g></svg>`);
console.log("drew", out);
