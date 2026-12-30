import * as THREE from "three";
import { mat, cyl, place } from "../world/kit.js";
import { createSparks } from "../boss/sparks.js";
import { rewardItem } from "./reward-items.js";
import { icon } from "../ui/icons.js";

// The reward screen, after the win screen. What you won turns above your duck, in your own light. You take it, and it goes into you.
// Everything it says comes from config.rewards. Its own numbers are in config.prize
const AT = new THREE.Vector3(260, 0, 70), $ = (s) => document.querySelector(s), { lerp, smoothstep, clamp } = THREE.MathUtils;
export function createPrize(c, { scene, audio, duck }) {
  const root = new THREE.Group(), sparks = createSparks(260), items = new Map(), el = $(".prize"), take = $(".prize .take"), after = $(".prize .after"), badge = $(".prize .badge-icon"), eye = new THREE.Vector3(), aim = new THREE.Vector3(), chest = new THREE.Vector3(), from = new THREE.Vector3();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffb45a", transparent: true, depthWrite: false, toneMapped: false })); ring.visible = false;
  const floor = place(cyl(26, 26, 1, mat("#54402f", 0.5, { kind: "card" }), 72), 0, -0.5, 0); floor.receiveShadow = true;
  root.add(floor, ring); root.position.copy(AT); root.visible = false; sparks.mesh.visible = false; scene.add(root, sparks.mesh);
  let on = false, t = 0, got = -1, id = null, item = null, spin = 0, hit = false, onTake = null;
  const get = (name) => { if (!items.has(name)) { const o = rewardItem(name); o.root.visible = false; root.add(o.root); items.set(name, o); } return items.get(name); };
  const grab = () => { if (!on || got >= 0 || t < c.wait) return; got = t; hit = false; onTake?.(); take.hidden = true; from.copy(item.root.position); audio.play("whoosh", { gain: 0.7, rate: 1.3 }); };
  take.addEventListener("click", grab);
  const api = {
    stand: AT.clone(), turn: 0, focus: AT.clone().setY(2.6),
    get on() { return on; }, get taken() { return got >= 0; }, get t() { return t; }, grab,
    async ready(name, renderer, camera) { const o = get(name); root.visible = o.root.visible = sparks.mesh.visible = true; await renderer.compileAsync(scene, camera).catch(() => {}); root.visible = sparks.mesh.visible = on; o.root.visible = on && item === o; },
    // r = the block in config.rewards. fresh = you did not have it yet
    start(name, r, { fresh, lead, taken }) {
      if (item) item.root.visible = false;
      id = name; item = get(name); item.root.visible = true; item.root.scale.setScalar(0.001); on = root.visible = sparks.mesh.visible = true; sparks.clear(); t = spin = 0; got = -1; onTake = taken; ring.visible = false;
      $(".prize .lead").textContent = lead; $(".prize h2").textContent = r.name; $(".prize .what").textContent = r.line; $(".prize .note-line").textContent = fresh ? "" : "you already have this one"; badge.replaceChildren(icon(r.icon));
      el.style.setProperty("--tint", r.color); el.classList.remove("took"); el.hidden = false; take.hidden = false; after.hidden = true; take.focus({ preventScroll: true });
      audio.play("inhale", { gain: 0.6, rate: 0.7 }); audio.play("chime", { gain: 0.3, rate: 0.6, delay: 0.5, spread: 0 });
    },
    stop() { if (!on) return; on = root.visible = sparks.mesh.visible = false; el.hidden = true; if (item) item.root.visible = false; },
    update(dt, { camera, lamp, calm, shake }) {
      t += dt; const g = item.root, k = got < 0 ? 0 : t - got, fly = smoothstep(k, 0.18, c.fly), came = 1 - (1 - clamp((t - 0.35) / 0.8, 0, 1)) ** 3;
      spin += dt * (c.spin + (got >= 0 ? 26 * smoothstep(k, 0, 0.45) : 0) + 7 * (1 - came)); item.tick(t);
      chest.set(0, 1, 0.35); g.rotation.y = spin; g.visible = fly < 1;
      if (got < 0) { g.position.set(0, c.high + Math.sin(t * 1.4) * 0.09 - 0.8 * (1 - came), 0.25); g.scale.setScalar(Math.max(0.001, c.size * came)); }
      else { g.position.lerpVectors(from, chest, fly * fly); g.position.y += Math.sin(Math.min(1, k / c.fly) * Math.PI) * 0.75; g.position.z += Math.sin(fly * Math.PI) * 0.9; g.scale.setScalar(c.size * lerp(1 + 0.16 * Math.sin(Math.min(1, k / 0.18) * Math.PI), 0.12, fly)); }
      if (got < 0 && Math.random() < dt * 9) sparks.burst("ember", { x: AT.x, y: c.high, z: AT.z }, 1, { aim: [0, 1.2, 0], wide: 1, size: 0.09, life: 1.6, area: 0.8 });
      if (got >= 0 && fly >= 1 && !hit) {
        hit = true; duck.bounce(8); duck.flap(); shake(calm ? 0 : 0.5); sparks.burst("ember", { x: AT.x, y: 1.1, z: AT.z + 0.4 }, calm ? 40 : 130, { aim: [0, 6, 1], wide: 9, size: 0.17, life: 1.3, area: 0.5 });
        audio.play("thump", { gain: 1.6 }); audio.play("warm", { gain: 0.5, spread: 0 }); audio.play("chime", { gain: 0.5, rate: 1.2, delay: 0.08, spread: 0 }); audio.play("quack-1", { gain: 0.6, rate: 1.15, delay: 0.25 });
        el.classList.add("took"); after.hidden = false; after.querySelector("button:not([hidden])").focus({ preventScroll: true });
      }
      const s = hit ? k - c.fly : -1; ring.visible = s >= 0 && s < 0.9; if (ring.visible) { ring.position.set(0, 0.04, 0); ring.scale.setScalar(0.8 + 8 * (1 - (1 - s / 0.9) ** 3)); ring.material.opacity = (1 - s / 0.9) * (calm ? 0.25 : 0.8); }
      sparks.draw(dt);
      const burst = s >= 0 ? Math.exp(-s * 2.6) * (calm ? 0.35 : 1) : 0, near = smoothstep(k, 0, 0.6) * (1 - smoothstep(k, 1.2, 2.6));
      aim.copy(AT).add(eye.set(0, 1.25, 0)); camera.position.copy(AT).add(eye.set(Math.sin(t * 0.22) * 0.7, 2.9 - near * 0.4, 13.8 - near * 1.8)); camera.lookAt(aim); camera.fov = 34; camera.updateProjectionMatrix();
      api.turn = Math.sin(t * 0.5) * 0.12;
      lamp.position.copy(AT).add(eye.set(0.9, 3, 3.6)); lamp.distance = 22; lamp.intensity = c.light * smoothstep(t, 0, 0.9) * (1 + burst * 2.2); api.focus.copy(AT).add(eye.set(0, hit ? 1.2 : 2.9, 0.3));
      return burst;
    },
  };
  return api;
}
