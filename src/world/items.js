import * as THREE from "three";
import { mat, place, turn, box, cyl, ball, donut, lathe, sheet, tube, paint, bake, write, MONO } from "./kit.js";
import { model } from "../core/slots.js";
import * as art from "./art.js";

const gold = mat("#e0a93a", 0.24, { metalness: 0.85, kind: "metal" }), steel = mat("#c4c0b6", 0.3, { metalness: 0.85, kind: "metal" }), black = mat("#1a1a1d", 0.4, { kind: "plastic" });
const white = mat("#e8e2d4", 0.32, { kind: "plastic" }), red = mat("#b3261a", 0.45, { kind: "eraser" }), mint = mat("#3fae74", 0.5, { kind: "plastic" }), wood = mat("#7b4726", 0.5, { kind: "card" }), bone = mat("#efe3c2", 0.35, { kind: "tooth", clearcoat: 0.6, clearcoatRoughness: 0.15 });

const ink = (o) => { o.name = "ink"; o.userData.keep = true; return o; };

// The pool of things to find. Drop in public/models/item-<id>.glb to use your own.
export const POOL = [
  { id: "usb", name: "lost usb drive", make: () => [place(box(0.9, 0.38, 1.6, mint, 0.12), 0, 0.2, 0.2), place(box(0.62, 0.24, 0.7, steel, 0.03), 0, 0.2, -0.85), place(donut(0.17, 0.05, steel), 0, 0.2, 1.1)] },
  { id: "ring", name: "wedding ring", make: () => [turn(place(donut(0.55, 0.11, gold), 0, 0.13, 0), Math.PI / 2), turn(place(new THREE.Mesh(new THREE.OctahedronGeometry(0.24), mat("#dff4ff", 0.05, { emissive: "#6b8fa0", emissiveIntensity: 0.25 })), 0, 0.26, 0.62), 0.5)] },
  { id: "keys", name: "car keys", make: () => [turn(place(donut(0.5, 0.05, steel), 0, 0.08, -0.7), Math.PI / 2), place(box(0.85, 0.32, 1.25, black, 0.15), -0.4, 0.17, 0.3), place(box(0.24, 0.1, 1, steel, 0.03), -0.4, 0.17, 1.35), place(cyl(0.12, 0.12, 0.06, red), -0.4, 0.35, 0.1), turn(place(box(0.2, 0.07, 1.5, gold, 0.03), 0.42, 0.07, 0.35), 0, 0.35), turn(place(cyl(0.32, 0.32, 0.08, gold), 0.22, 0.07, -0.35), 0)] },
  { id: "polaroid", name: "polaroid", make: ({ photo }) => [place(box(1.6, 0.05, 1.92, white, 0.02), 0, 0.03, 0), place(sheet(1.6, 1.92, mat("#fff", 0.35, { map: photo, kind: "glass" })), 0, 0.062, 0)] },
  { id: "earbud", name: "left earbud", make: () => [place(ball(0.4, white), 0, 0.4, 0), turn(place(cyl(0.2, 0.25, 0.3, black), 0.32, 0.42, 0.12), 0, 0, -1.2), turn(place(cyl(0.15, 0.13, 1.1, white), -0.12, 0.24, 0.65), Math.PI / 2 - 0.15)] },
  { id: "stamp", name: "cursed stamp", cursed: true, make: () => [
    lathe([[0, 1.95], [0.3, 1.9], [0.42, 1.65], [0.3, 1.35], [0.17, 1.05], [0.2, 0.7], [0.55, 0.5], [0.55, 0.42], [0, 0.42]], wood), place(box(1.35, 0.32, 0.95, wood, 0.06), 0, 0.3, 0), place(box(1.25, 0.14, 0.85, red, 0.02), 0, 0.08, 0),
    ink(place(sheet(1.9, 1.3, mat("#fff", 0.9, { transparent: true, depthWrite: false, map: paint(380, 260, (c, w, h) => { c.strokeStyle = "#a01408"; c.lineWidth = 12; c.strokeRect(20, 20, w - 40, h - 40); write(c, "STAY", w / 2, h / 2 + 6, 120, "#a01408", MONO, "center", 800); }) })), 1.3, 0.05, 0.7))] },
  { id: "tooth", name: "somebody's tooth", make: () => [place(ball(0.42, bone), 0, 0.62, 0), ...[-1, 1].map((s) => place(ball(0.27, bone), s * 0.2, 0.82, 0)), ...[[-1, -1], [1, 1], [1, -1], [-1, 1]].map(([x, z]) => turn(place(cyl(0.17, 0.04, 0.6, bone), x * 0.2, 0.28, z * 0.16), z * 0.2, 0, -x * 0.2))] },
  { id: "watch", name: "stopped watch", make: () => [place(cyl(0.62, 0.62, 0.26, steel), 0, 0.16, 0), place(cyl(0.52, 0.52, 0.02, white), 0, 0.3, 0), place(box(0.05, 0.03, 0.42, black, 0.01), 0, 0.33, -0.2), place(box(0.3, 0.03, 0.07, black, 0.01), 0.15, 0.33, 0), place(box(0.6, 0.12, 1.1, wood, 0.05), 0, 0.09, 1), place(box(0.6, 0.12, 1.1, wood, 0.05), 0, 0.09, -1)] },
  { id: "crane", name: "paper crane", make: () => {
    const m = mat("#d9563c", 0.9, { side: THREE.DoubleSide, flatShading: true, kind: "note" }), g = new THREE.BufferGeometry();
    const P = { h: [0, 1.25, 1.15], n: [0, 0.35, 0.35], b: [0, 0, 0], k: [0, 0.62, 0], l: [-1.15, 1.1, -0.1], r: [1.15, 1.1, -0.1], t: [0, 1.15, -1.25], a: [0, 0.35, -0.35], s: [-0.24, 0.3, 0], e: [0.24, 0.3, 0], p: [0, 0.98, 1.5] };
    const tri = "n s b, n e b, a s b, a e b, n s k, n e k, a s k, a e k, k s l, a s l, n s l, k e r, a e r, n e r, h n s, h n e, t a s, t a e, h p n".split(", ").flatMap((t) => t.split(" ").flatMap((k) => P[k]));
    g.setAttribute("position", new THREE.Float32BufferAttribute(tri, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(tri.length / 3 * 2), 2));
    g.computeVertexNormals();
    return [place(new THREE.Mesh(g, m), 0, 0.02, 0)];
  } },
  { id: "pick", name: "guitar pick", make: () => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.75); s.quadraticCurveTo(0.35, -0.55, 0.7, 0.2); s.quadraticCurveTo(0.8, 0.62, 0, 0.62); s.quadraticCurveTo(-0.8, 0.62, -0.7, 0.2); s.quadraticCurveTo(-0.35, -0.55, 0, -0.75);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 14 });
    return [place(turn(new THREE.Mesh(g, mat("#e07a1f", 0.25, { kind: "plastic" })), -Math.PI / 2 + 0.12), 0, 0.12, 0)];
  } },
];

const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function createItems(level, c, world, extras) {
  const pool = level.pool ? level.pool(POOL) : POOL;
  const root = new THREE.Group(), v = new THREE.Vector3();
  const star = new THREE.SpriteMaterial({ blending: THREE.AdditiveBlending, depthWrite: false, color: "#fff0cc", map: paint(128, 128, (x) => {
    x.translate(64, 64);
    for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); const g = x.createLinearGradient(0, 0, 62, 0); g.addColorStop(0, "#fff"); g.addColorStop(1, "transparent"); x.fillStyle = g; x.beginPath(); x.moveTo(0, -5); x.lineTo(62, 0); x.lineTo(0, 5); x.fill(); }
  }) });
  const all = pool.map((def) => {
    const group = new THREE.Group(), yours = model(`item-${def.id}`, [1.8, 1.8, 1.8]);
    if (yours) group.add(yours); else bake(group.add(...def.make(extras)));
    group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    const glint = new THREE.Sprite(star.clone());
    const outer = new THREE.Group().add(group, glint);
    root.add(outer);
    return { ...def, outer, group, glint, spin: Math.random() * 6 };
  });
  let list = [], flying = [];

  const settle = (item, spot) => {
    item.spot = spot;
    item.perch = world.perch(spot);
    item.spin = Math.random() * 6;
    const mark = item.group.getObjectByName("ink");
    if (!mark) return;
    mark.visible = !item.perch.group && item.perch.point.y < 0.1; // ink only prints on the desk, never in mid air
    item.spin = Math.atan2(0.7, 1.3) - Math.atan2(-spot[2], -spot[0]); // and points inwards, never off the edge
  };
  const freeSpot = () => shuffle(level.hiding).find((s) => !list.some((i) => i.spot === s)) ?? level.hiding[0];

  return {
    root,
    get list() { return list; },
    reset() {
      all.forEach((i) => { i.outer.visible = false; i.spot = null; i.taken = false; });
      flying = [];
      list = shuffle(all).slice(0, level.pick);
      // Spread them out: take spots that are far from each other and from where you wake up.
      const chosen = [], start = level.spawn.at;
      for (const gap of [8, 5, 0]) for (const s of shuffle(level.hiding)) {
        if (chosen.length === list.length) break;
        if (!chosen.includes(s) && Math.hypot(s[0] - start[0], s[2] - start[1]) > gap && chosen.every((o) => Math.hypot(o[0] - s[0], o[2] - s[2]) > gap)) chosen.push(s);
      }
      list.forEach((item, i) => {
        settle(item, chosen[i]);
        item.outer.visible = true;
        item.outer.scale.setScalar(1);
      });
    },
    nearest(duck) {
      let best = null, d = c.reach;
      for (const i of list) {
        if (i.taken) continue;
        const p = i.outer.position, dist = Math.hypot(p.x - duck.x, p.z - duck.z);
        if (dist < d && Math.abs(p.y - duck.y) < 1.8) { best = i; d = dist; }
      }
      return best;
    },
    take(item) { item.taken = true; item.fly = 0; item.start = item.outer.position.clone(); flying.push(item); },
    update(dt, t, duck, light, shine = 1) {
      for (const i of list) {
        if (i.taken) continue;
        const { group, point } = i.perch;
        if (group && !group.visible) { settle(i, freeSpot()); continue; } // knocked off the desk
        v.copy(point);
        if (group) group.localToWorld(v);
        i.outer.position.copy(v);
        i.group.rotation.y = i.spin;
        // A quick sparkle, only where the duck's light reaches.
        const lit = THREE.MathUtils.clamp(1.4 - Math.hypot(v.x - duck.x, v.z - duck.z) / (light * 0.75 + 0.01), 0, 1);
        const beat = Math.max(0, Math.sin(t * 1.7 + i.spin * 3)) ** 14;
        i.glint.position.set(0.2, 1, 0.2);
        i.glint.scale.setScalar(0.01 + beat * lit * 2.2 * shine);
        i.glint.material.rotation = t * 0.6;
      }
      flying = flying.filter((i) => {
        i.fly += dt * 2.6;
        const k = Math.min(i.fly, 1), e = k * k;
        i.outer.position.lerpVectors(i.start, v.copy(duck).setY(duck.y + 1), e);
        i.outer.position.y += Math.sin(k * Math.PI) * 2.4;
        i.outer.scale.setScalar(1 - e * 0.9);
        i.group.rotation.y += dt * 16;
        if (k === 1) i.outer.visible = false;
        return k < 1;
      });
    },
  };
}
