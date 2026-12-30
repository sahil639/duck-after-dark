import * as THREE from "three";
import { RAPIER, GROUP } from "../core/physics.js";
import { paint, write, MONO } from "./kit.js";

// The last boss arena, in plain grey blocks: only to try how big it is and where things go. F10 turns it on and off (development only).
// Everything in the middle is swept away. Yellow = traps, red = the boss as big as it will be, blue = batteries. The plan: references/garage/PLAN.md
const PLAN = {
  boss: { at: [-6, 0], size: [9, 15, 7] },
  traps: [["paint thinner", [-17, 14], [2.6, 3.6, 2.6]], ["extension cord", [2, 16.5], [7, 0.6, 3]], ["vise", [-34.4, 14], [3, 0.4, 5]], ["bench grinder", [-18, -14.6], [7, 0.4, 3]], ["soldering iron", [14, 4], [4, 1.2, 4]]],
  cover: [[-19.5, -3, 4, 3.4, 2.4], [9.6, -7, 5, 2.6, 2.4], [8, 11.6, 3, 3, 3], [-9, 18.6, 6, 2.2, 1.8]], steps: [[-23.4, 6, 3, 1.6, 6], [-23.4, 1.6, 3, 3.2, 3]], // steps: up here the Ember Heart hop just reaches its eye in phase 3
  batteries: [[-22, 18], [15, 19], [14.6, -9.4], [-23, -9.6], [0, 9.6]],
};
export function createGreybox({ from, to, stays }, { scene, physics, world, nav, beasts }) {
  const root = new THREE.Group(), body = physics.createRigidBody(RAPIER.RigidBodyDesc.fixed()), look = (c, o = 1) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, transparent: o < 1, opacity: o }), grey = look("#74777a"), yellow = look("#b98b1e"), red = look("#8a2a22", 0.8), blue = look("#2a5a8a"), w = to[0] - from[0], d = to[1] - from[1], cx = (from[0] + to[0]) / 2, cz = (from[1] + to[1]) / 2, solids = []; let on = false;
  const word = (text, x, y, z, size = 7) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: paint(512, 96, (c, W, H) => { c.clearRect(0, 0, W, H); write(c, text, W / 2, H / 2, 46, "#ffffff", MONO, "center", 700); }), depthTest: false, transparent: true })); s.position.set(x, y, z); s.scale.set(size, size * 96 / 512, 1); root.add(s); };
  const block = ([x, z], [a, h, b], m, solid = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, h, b), m); o.position.set(x, h / 2, z); o.castShadow = o.receiveShadow = true; root.add(o); if (solid) solids.push(physics.createCollider(RAPIER.ColliderDesc.cuboid(a / 2, h / 2, b / 2).setTranslation(x, h / 2, z).setFriction(0.5).setCollisionGroups(GROUP.prop), body)); return o; };
  const map = paint(1024, 1024, (c, W, H) => { c.fillStyle = "#3a3d40"; c.fillRect(0, 0, W, H); c.strokeStyle = "#8d9297"; for (let i = 0; i <= 16; i++) { c.lineWidth = i % 4 ? 1.5 : 5; c.strokeRect(-9, -9, i * 64 + 9, H + 18); c.strokeRect(-9, -9, W + 18, i * 64 + 9); } }); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(w / 16, d / 16);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 1 })); floor.position.set(cx, 0.05, cz); floor.receiveShadow = true; root.add(floor);
  for (const [x, z, a, b] of [[cx, from[1], w, 0.5], [cx, to[1], w, 0.5], [from[0], cz, 0.5, d], [to[0], cz, 0.5, d]]) block([x, z], [a, 0.5, b], grey, false);
  for (const [x, z, a, h, b] of [...PLAN.cover, ...PLAN.steps]) block([x, z], [a, h, b], grey);
  for (const [name, at, size] of PLAN.traps) { block(at, size, yellow, size[1] > 1); word(name, at[0], size[1] + 1.4, at[1]); }
  { const { at: [x, z], size: [a, h, b] } = PLAN.boss; block([x, z], [a, h * 0.55, b], red, false); const head = block([x, z], [a * 0.62, h * 0.34, b * 0.7], red, false); head.position.y = h * 0.72; const bill = block([x, z + b * 0.6], [a * 0.4, h * 0.1, b * 0.5], red, false); bill.position.y = h * 0.68; word("NUMBER ONE", x, h + 1.4, z, 11); }
  for (const p of PLAN.batteries) block(p, [0.8, 1.3, 0.8], blue, false);
  solids.forEach((c) => c.setEnabled(false)); root.visible = false; scene.add(root);
  const inside = (p) => p.x > from[0] && p.x < to[0] && p.z > from[1] && p.z < to[1];
  return {
    get on() { return on; }, size: [w, d],
    toggle(v = !on) {
      on = v; root.visible = on; solids.forEach((c) => c.setEnabled(on));
      for (const p of world.props) if (inside(p.home.pos) && !stays.includes(p.kind)) { p.body.setEnabled(!on); p.group.visible = !on; }
      for (const c of world.cables) if (inside(c.position) && c.position.z > -20) c.visible = !on;
      for (const b of beasts) { if (on) b.reset(); b.root.visible = !on; } nav.rescan(); return on;
    },
  };
}
