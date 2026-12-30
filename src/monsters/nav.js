import * as THREE from "three";
import { RAPIER } from "../core/physics.js";

const CELL = 0.75, HIGH = 2.9, LOW = 1.45; // things lower than LOW can be climbed

// A live map of the desk, so monsters walk around things, even after you push them.
export function createNav(level, physics, duckBody) {
  const [w, d] = level.desk, W = Math.floor(w / CELL), H = Math.floor(d / CELL);
  const height = new Float32Array(W * H), blocked = new Uint8Array(W * H);
  const cx = (i) => (i % W + 0.5) * CELL - w / 2, cz = (i) => (Math.floor(i / W) + 0.5) * CELL - d / 2;
  const at = (x, z) => THREE.MathUtils.clamp(Math.floor((z + d / 2) / CELL), 0, H - 1) * W + THREE.MathUtils.clamp(Math.floor((x + w / 2) / CELL), 0, W - 1);
  const ray = new RAPIER.Ray({ x: 0, y: HIGH, z: 0 }, { x: 0, y: -1, z: 0 });
  const ignore = new Set();
  let cursor = 0;

  const near = (i, fn) => {
    const x = i % W, z = Math.floor(i / W);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++)
      if ((dx || dz) && x + dx >= 0 && x + dx < W && z + dz >= 0 && z + dz < H) fn(i + dz * W + dx, dx && dz ? 1.41 : 1);
  };
  const scan = (n) => {
    for (; n > 0; n--) {
      const i = cursor;
      cursor = (cursor + 1) % (W * H);
      ray.origin.x = cx(i); ray.origin.z = cz(i);
      const hit = physics.castRay(ray, 4, true, undefined, undefined, undefined, duckBody, (c) => !ignore.has(c.parent()?.handle));
      height[i] = hit ? HIGH - hit.timeOfImpact : 0;
      let tall = height[i] > LOW;
      near(i, (j, cost) => { if (cost === 1 && height[j] > LOW) tall = true; });
      blocked[i] = tall ? 1 : 0;
    }
  };

  const nav = {
    ignore,
    rescan() { cursor = 0; scan(W * H); scan(W * H); },
    update() { scan(Math.max(90, Math.round(W * H / 30))); },
    heightAt: (x, z) => Math.min(height[at(x, z)], LOW),
    free: (x, z) => Math.abs(x) < w / 2 - 1 && Math.abs(z) < d / 2 - 1 && !blocked[at(x, z)],
    // Steps from every place on the desk to the target.
    field(target, old) {
      const f = old ?? new Float32Array(W * H), queue = [at(target.x, target.z)];
      f.fill(Infinity);
      f[queue[0]] = 0;
      for (let q = 0; q < queue.length; q++) {
        const i = queue[q];
        near(i, (j, cost) => {
          const c = f[i] + cost + (blocked[j] ? 40 : 0); // squeezing past tall things is a last resort
          if (c < f[j] - 0.01) { f[j] = c; queue.push(j); }
        });
      }
      return f;
    },
    steer(f, from, target, out) {
      const i = at(from.x, from.z);
      let best = i;
      near(i, (j) => { if (f[j] < f[best]) best = j; });
      if (f[i] < 3 || best === i) out.set(target.x - from.x, 0, target.z - from.z);
      else {
        let two = best;
        near(best, (j) => { if (f[j] < f[two]) two = j; });
        out.set(cx(two) - from.x, 0, cz(two) - from.z);
      }
      return out.lengthSq() ? out.normalize() : out;
    },
    // A random open spot between min and max away from a point.
    spot(from, min, max, out = new THREE.Vector3()) {
      for (let k = 0; k < 60; k++) {
        const i = Math.floor(Math.random() * W * H), x = cx(i), z = cz(i), far = Math.hypot(x - from.x, z - from.z);
        if (far > min && far < max && nav.free(x, z) && height[i] < 0.2) return out.set(x, 0, z);
      }
      return null;
    },
  };
  return nav;
}
