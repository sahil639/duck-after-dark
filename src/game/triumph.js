import * as THREE from "three";
import { mat, cyl, place } from "../world/kit.js";
import { createSparks } from "../boss/sparks.js";
import { skull } from "../boss/remains.js";
import { examinerBody } from "../boss/examiner-body.js";
import { jug } from "../world/jug.js";
import { rigged } from "../core/slots.js";

// A new top 3 time: the room goes dark, your light flares, your place appears. For number 1, the things that hunted you come out of the dark and bow.
// Its numbers are in config.triumph. "Less flashing": the light only fades up, nothing shakes.
const AT = new THREE.Vector3(260, 0, -110), $ = (s) => document.querySelector(s), { lerp, smoothstep, clamp } = THREE.MathUtils;
const LINES = ["the fastest escape of all", "second fastest of all", "third fastest of all"];
export function createTriumph(c, { scene, audio, duck }) {
  const root = new THREE.Group(), court = new THREE.Group(), sparks = createSparks(420), el = $(".rank"), eye = new THREE.Vector3(), guests = []; let on = false, t = 0, rank = 1, hit = false, over = null, loading = null;
  const floor = place(cyl(40, 40, 1, mat("#3d3026", 0.55, { kind: "card" }), 72), 0, -0.5, 0); floor.receiveShadow = true;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffb45a", transparent: true, depthWrite: false, toneMapped: false })); ring.position.y = 0.04;
  root.add(floor, ring, court); root.position.copy(AT); root.visible = sparks.mesh.visible = false; scene.add(root, sparks.mesh);
  // Puts someone in the court, as tall as you say, with its feet on the ground. bow(k) moves it, k = 0 to 1
  const invite = (thing, tall, [x, y, z], turn, bow) => {
    const box = new THREE.Box3().setFromObject(thing), s = tall / (box.max.y - box.min.y), inner = new THREE.Group().add(thing), outer = new THREE.Group().add(inner);
    thing.position.y -= box.min.y; inner.scale.setScalar(s); outer.position.set(x, y, z); outer.rotation.y = turn; outer.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    court.add(outer); guests.push({ outer, inner, y, z, bow: bow ?? ((k) => { inner.rotation.x = k * 0.5; }) });
  };
  async function fill() {
    const bones = skull(); invite(bones, 5.4, [-7.4, 3.5, -9.5], 0.55, (k, i) => { i.rotation.x = -0.12 + k * 0.42; i.position.y = -k * 1.5; });
    const scope = examinerBody(); invite(scope.root, 10.5, [7.2, 0, -9.5], -0.42, (k, i) => { scope.head.rotation.x = k * 0.55; i.rotation.x = k * 0.1; });
    const [top, bottom] = jug([3.4, 4.6]), j = new THREE.Group().add(bottom, top); invite(j, 4, [-10.4, 0, -7], 0.6, (k, i) => { top.rotation.x = k * 0.34; top.position.z = k * 0.5; i.rotation.x = k * 0.16; });
    const skin = mat("#ffffff", 0.3, { vertexColors: true, kind: "hatchSkin", clearcoat: 0.6, clearcoatRoughness: 0.16 });
    for (const [name, tall, at, turn] of [["hand", 2.6, [-4, 0, -4.6], 0.6], ["frog", 1.8, [4.7, 0, -5], -0.6]]) {
      const src = await rigged(`specimen-${name}`).then((g) => g.scene).catch(() => null); if (!src) continue; // no such file: it stays away
      src.traverse((o) => { if (!o.isMesh) return; o.material = skin; const g = o.geometry; if (!g.attributes.edge) g.setAttribute("edge", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); });
      invite(src, tall, at, turn, (k, i) => { i.rotation.x = k * 0.38; });
    }
  }
  const api = {
    stand: AT.clone(), turn: 0, focus: AT.clone().setY(1.6), secs: 0,
    get on() { return on; }, get t() { return t; }, get canSkip() { return on && t > c.wait; }, get guests() { return guests.length; },
    // Builds the court and shows it to the graphics card once, while you type your name, so nothing hitches later
    ready(renderer, camera) { return (loading ??= fill().then(async () => { root.visible = court.visible = sparks.mesh.visible = true; await renderer.compileAsync(scene, camera).catch(() => {}); if (!on) root.visible = sparks.mesh.visible = false; })); },
    start(place, { name, time, done }) {
      rank = clamp(place, 1, 3); over = done; on = root.visible = sparks.mesh.visible = true; t = 0; hit = false; sparks.clear(); court.visible = false; ring.visible = false; api.secs = c.secs[rank - 1];
      el.dataset.rank = rank; el.querySelector("b").textContent = `#${rank}`; el.querySelector("p").textContent = LINES[rank - 1]; el.querySelector("small").textContent = `${name}  ${time}`; el.className = "rank"; el.hidden = false;
      audio.play("powerdown", { gain: 0.7, echo: 0.6 }); audio.play("inhale", { gain: 0.6, rate: 0.8 });
    },
    skip() { if (api.canSkip) api.end(); },
    end() { const f = over; api.stop(); f?.(); },
    stop() { if (!on) return; on = root.visible = sparks.mesh.visible = false; el.hidden = true; over = null; },
    update(dt, { camera, lamp, calm, shake }) {
      t += dt; const s = t - c.dark;
      if (s >= 0 && !hit) {
        hit = true; el.classList.add("in"); duck.bounce(9); duck.flap(); shake(calm ? 0 : c.shake);
        sparks.burst("ember", { x: AT.x, y: 1.2, z: AT.z + 0.3 }, calm ? 40 : [240, 170, 120][rank - 1], { aim: [0, 7.5, 1], wide: 11, size: 0.19, life: 1.7, area: 0.5 });
        audio.play("thump", { gain: 1.8 }); audio.play("warm", { gain: 0.55, spread: 0 }); audio.play("chime", { gain: 0.55, rate: [1.2, 1.05, 0.95][rank - 1], delay: 0.1, spread: 0 }); audio.play("quack-1", { gain: 0.7, rate: 1.15, delay: 0.35 });
      }
      if (hit && Math.random() < dt * (calm ? 6 : 26)) sparks.burst("ember", { x: AT.x + (Math.random() - 0.5) * 14, y: 0.2, z: AT.z - 2 }, 1, { aim: [0, 3.4, 0], wide: 1, size: 0.12, life: 2.4, area: 0.8 });
      const come = rank === 1 && guests.length ? smoothstep(s, 0.35, 1.15) : 0, bow = smoothstep(s, 1.05, 1.95) - 0.12 * smoothstep(s, 1.95, 2.3); court.visible = come > 0;
      if (court.visible) for (const [i, g] of guests.entries()) { const k = smoothstep(bow, i * 0.03, 0.88 + i * 0.03); g.outer.position.z = g.z - 7 * (1 - come); g.bow(k, g.inner); }
      const gone = s / 0.9; ring.visible = gone >= 0 && gone < 1; if (ring.visible) { ring.scale.setScalar(0.8 + 13 * (1 - (1 - gone) ** 3)); ring.material.opacity = (1 - gone) * (calm ? 0.2 : 0.8); }
      sparks.draw(dt);
      const flare = s < 0 ? 0 : calm ? smoothstep(s, 0, 1.2) : 1 + c.flare * Math.exp(-s * 3.2), leave = 1 - smoothstep(t, api.secs - 0.4, api.secs), push = smoothstep(s, 0, 3);
      camera.position.copy(AT).add(eye.set(Math.sin(t * 0.5) * 0.4, 2.7, 15.4 - push * 1.3)); camera.lookAt(eye.copy(AT).setY(3.6)); camera.fov = 36; 
      api.turn = Math.sin(t * 0.8) * 0.1;
      lamp.position.copy(AT).add(eye.set(0.6, 3.4, 3.4)); lamp.distance = lerp(20, 44, come); lamp.intensity = c.light * (0.04 + flare) * leave * (1 + come * c.court);
      el.style.opacity = leave.toFixed(2);
      if (t >= api.secs) api.end();
      return flare;
    },
  };
  return api;
}
