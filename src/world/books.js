import * as THREE from "three";
import { mat, edged, place, box, dice } from "./kit.js";
import { BOOKS, coverMaps, pages } from "./covers.js";

// Mass-market paperbacks, 17.5 x 10 cm: worn, bent at the corners, a page torn out here and there.
const V = THREE.Vector3;
// A bent sheet. at(u, v) gives the place, uv(u, v) which part of the picture goes there.
function sheet(nx, ny, at, uv = (u, v) => [u, v]) {
  const p = [], t = [], idx = [], q = new V();
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { at(i / nx, j / ny, q); p.push(q.x, q.y, q.z); t.push(...uv(i / nx, j / ny)); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(t, 2)); g.setIndex(idx); g.computeVertexNormals();
  return edged(g, () => 0);
}
const paperSides = () => mat("#c9b487", 0.95, { kind: "pages" });

// Lies on its back: the spine is on the left (-x), the top of the cover points away (-z)
export function paperback([w, h, d], { id, covers = {}, under }) {
  const b = BOOKS[id], r = dice(id.length * 77), { map, relief } = coverMaps(id, covers[id]);
  const print = mat("#fff", 0.42, { map, bumpMap: relief, bumpScale: 3, kind: "cover", side: THREE.DoubleSide }), plain = mat(b.spine, 0.45, { kind: "cover" }), inside = mat("#cdbb92", 0.9, { kind: "paper", side: THREE.DoubleSide });
  const ear = 0.35 + r() * 0.5, up = (0.1 + r() * 0.16) * (under ? 0.1 : 1), low = 0.2 + r() * 0.35, warp = (0.015 + r() * 0.03) * (under ? 0.3 : 1), far = r() < 0.5 ? 1 : -1;
  // The front cover lifts at the far corner, a little at the other, and never lies quite flat
  const rise = (x, z) => { const a = Math.max(0, (x - w / 2 + ear + (far * z - d / 2 + ear)) / ear), c = Math.max(0, (x - w / 2 + low + (-far * z - d / 2 + low)) / low); return a * a * up + c * c * up * 0.4 + warp * Math.max(0, x / w + 0.5) ** 2; };
  const cover = (lift) => sheet(18, 26, (u, v, q) => { const x = -w / 2 + 0.03 + u * (w - 0.03), z = (v - 0.5) * d; q.set(x, h + rise(x, z) + lift, z); }, (u, v) => [0.125 + u * 0.875, 1 - v]);
  const back = sheet(10, 24, (u, v, q) => { const a = u * Math.PI; q.set(-w / 2 + 0.03 - Math.sin(a) * 0.045, h * (1 - Math.cos(a)) / 2, (v - 0.5) * d); }, (u, v) => [u * 0.125, 1 - v]);
  const out = [
    new THREE.Mesh(cover(0), print), new THREE.Mesh(cover(-0.012), inside), new THREE.Mesh(back, print),
    place(box(w - 0.03, 0.03, d, plain, 0.012), 0.015, 0.016, 0),
    place(box(w - 0.12, h - 0.045, d - 0.07, paperSides(), 0.03), -0.02, h / 2, 0),
  ];
  return out;
}

// Open on its back, face up. Between the two pages is what is left of the one somebody tore out.
export function openBook([w, h, d]) {
  const cover = mat("#241018", 0.5, { kind: "cover" }), sides = paperSides(), half = w / 2, out = [];
  const lie = (x, more = 0) => { const k = Math.min(1, x / half); return h * (0.16 + 0.84 * Math.min(1, k * 5) ** 0.6 * (1 - 0.62 * k * k)) + more; }; // pages bulge next to the fold
  for (const s of [-1, 1]) {
    const thick = s < 0 ? 1 : 0.8, curl = (u, v) => (s > 0 ? Math.max(0, u + v - 1.72) ** 2 * 4.5 : Math.max(0, u + (1 - v) - 1.8) ** 2 * 4);
    const face = sheet(26, 16, (u, v, q) => { const x = u * (half - 0.08); q.set(s * x, 0.03 + lie(x) * thick + curl(u, v), (v - 0.5) * (d - 0.08) * s); }, (u, v) => (s > 0 ? [u, 1 - v] : [1 - u, v]));
    out.push(new THREE.Mesh(face, mat("#fff", 0.95, { map: pages(s < 0), kind: "paper", side: THREE.DoubleSide })));
    // The edges of the paper, all the way round
    const ring = [[0, -1], [1, -1], [1, 1], [0, 1]];
    for (let e = 0; e < 3; e++) out.push(new THREE.Mesh(sheet(20, 3, (u, v, q) => { const a = ring[e], b = ring[e + 1], x = (a[0] + (b[0] - a[0]) * u) * (half - 0.09), z = (a[1] + (b[1] - a[1]) * u) * (d / 2 - 0.045); q.set(s * x, 0.03 + (lie(x) * thick - 0.012) * v, z * -s); }), Object.assign(sides, { side: THREE.DoubleSide })));
    out.push(place(box(half - 0.02, 0.03, d, cover, 0.012), s * half / 2, 0.016, 0));
  }
  // The torn stub: a ragged strip that stands up from the fold
  const r = dice(31), rag = Array.from({ length: 41 }, (_, i) => 0.16 + r() * 0.13 + Math.sin(i * 0.45) * 0.05 + (i > 28 ? (i - 28) * 0.022 : 0));
  out.push(new THREE.Mesh(sheet(5, 40, (u, v, q) => { const l = rag[Math.round(v * 40)] * u; q.set(0.03 + l * 0.75, 0.06 + h * 0.3 + l * (1.15 - u * 0.35), (v - 0.5) * (d - 0.12)); }, (u, v) => [u * 0.15, 1 - v]), mat("#e2d2a8", 0.95, { kind: "paper", side: THREE.DoubleSide })));
  return out;
}
