import * as THREE from "three";
import { syringe } from "./reward-items.js";

// The Adrenaline Syringe. Your light is gone, and then something goes into you. Its numbers are in config.rewards.syringe
const { lerp, smoothstep, clamp } = THREE.MathUtils;
export function createRescue(c, { scene, audio }) {
  const s = syringe(), g = new THREE.Group().add(s.root), pulse = document.querySelector(".pulse"), eye = new THREE.Vector3(), aim = new THREE.Vector3(), side = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0), way = new THREE.Vector3(), rest = new THREE.Vector3(), q = new THREE.Quaternion(), focus = new THREE.Vector3();
  s.root.position.copy(s.tip).negate(); g.scale.setScalar(c.size); g.visible = false; scene.add(g); // it turns around the point of its needle
  let on = false, t = 0, cues = new Set(), beatAt = [], since = 0, back = null; const IN = 0.92, WAKE = 1.62;
  const cue = (at, fn) => { if (t >= at && !cues.has(at)) { cues.add(at); fn(); } };
  const beat = (strong) => { pulse.style.setProperty("--k", strong); pulse.classList.remove("beat"); void pulse.offsetWidth; pulse.classList.add("beat"); audio.play("thump", { gain: 1.5 * strong, rate: 0.85, spread: 0 }); audio.play("thump", { gain: 1 * strong, rate: 0.72, delay: 0.17, spread: 0 }); };
  const api = {
    focus, get on() { return on; }, get t() { return t; },
    async ready(renderer, camera) { g.visible = true; await renderer.compileAsync(scene, camera).catch(() => {}); g.visible = on; },
    start(done) { on = true; t = 0; since = 0; beatAt = []; cues.clear(); back = done; s.set(1); g.visible = false; pulse.hidden = false; pulse.classList.remove("beat"); pulse.classList.add("flat"); audio.play("powerdown", { gain: 0.9 }); },
    stop() { on = false; g.visible = false; beatAt = []; pulse.hidden = true; pulse.classList.remove("beat", "flat"); },
    // The beats go on for a moment after you can move again
    after(dt) { if (!beatAt.length) return; since += dt; if (since > beatAt[0]) { beatAt.shift(); beat(beatAt.length ? 0.45 + beatAt.length * 0.12 : 0.4); if (!beatAt.length) setTimeout(() => { if (!on && !beatAt.length) pulse.hidden = true; }, 700); } },
    update(dt, { camera, lamp, calm, at, shake, duck }) { // returns true when you may move again
      t += dt; const view = Math.atan2(camera.position.x - at.x, camera.position.z - at.z), come = 1 - (1 - clamp((t - 0.4) / 0.42, 0, 1)) ** 3, stab = smoothstep(t, IN - 0.06, IN), press = smoothstep(t, 1.02, 1.5), off = clamp((t - WAKE - 0.05) / 0.6, 0, 1);
      side.set(Math.cos(view), 0, -Math.sin(view)); focus.copy(at).setY(at.y + 1.1);
      cue(0.4, () => audio.play("whoosh", { gain: 0.5, rate: 0.8 })); cue(IN, () => { audio.play("wet", { gain: 1.4, rate: 1.2 }); audio.play("click", { gain: 0.8, rate: 0.7 }); duck.bounce(-5); shake(0.35); }); cue(1.02, () => audio.play("hiss", { gain: 0.7, rate: 1.5 }));
      cue(WAKE, () => { back?.(); audio.play("warm", { gain: 0.6, rate: 1.3, spread: 0 }); audio.play("quack-1", { gain: 0.8, rate: 0.8, delay: 0.1 }); duck.bounce(9); duck.flap(); shake(calm ? 0 : 0.8); pulse.classList.remove("flat"); beat(1); beatAt = [0.62, 1.24, 1.9, 2.6, 3.4]; since = 0; });
      g.visible = t > 0.4 && off < 1; // from up on the right, needle first, into its chest. Then it is thrown away
      way.copy(side).multiplyScalar(0.9).add(eye.set(Math.sin(view) * 0.45, 0.62, Math.cos(view) * 0.45)).normalize(); const far = lerp(4.6, 1.75, come) - stab * 1.35 + off * 5;
      g.position.copy(at).add(eye.set(0, 1.05, 0)).addScaledVector(way, far); g.position.y -= off * off * 5 - off * 3.2; g.quaternion.setFromUnitVectors(down, eye.copy(way).negate()); if (off) g.rotateZ(off * 9); g.scale.setScalar(c.size * (1 - off * 0.35)); s.set(1 - press); 
      const k = smoothstep(t, 0, 0.7) * (1 - smoothstep(t, c.secs - 0.95, c.secs)); if (k > 0) { // closer, and lower
        rest.copy(camera.position); q.copy(camera.quaternion); aim.copy(at).add(eye.set(0, 1.35, 0)).addScaledVector(side, 0.8); camera.position.copy(at).add(eye.set(Math.sin(view) * 9.4, 6.4, Math.cos(view) * 9.4)); camera.lookAt(aim); const to = camera.position.clone(); q.slerp(camera.quaternion, k); camera.position.copy(rest).lerp(to, k); camera.quaternion.copy(q); camera.fov = lerp(camera.fov, 34, k); camera.updateProjectionMatrix(); }
      if (t < WAKE) { const glim = 0.1 * smoothstep(t, 0.4, 0.8) + 0.12 * stab + 0.5 * press ** 2 * (calm ? 1 : 0.8 + 0.2 * Math.sin(t * 44)); lamp.color.set("#ff3a4a"); lamp.position.copy(at).add(eye.set(0, 2.2, 0)).addScaledVector(side, 0.8).add(eye.set(Math.sin(view) * 1.6, 0, Math.cos(view) * 1.6)); lamp.distance = 15; lamp.intensity = c.glim * glim; }
      if (!calm) shake(0.12 * press * (t < WAKE ? 1 : 0));
      if (t >= c.secs) { on = false; g.visible = false; return true; }
      return false;
    },
  };
  return api;
}
