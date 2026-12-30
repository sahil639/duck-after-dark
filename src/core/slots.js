import * as THREE from "three";
import files from "virtual:slots";

// Your art goes in public/models/<name>.glb and public/textures/<name>.png.
// If a file is there it is used, otherwise the built-in version is.
const find = (dir, name) => files.find((f) => f.replace(/\.\w+$/, "") === `${dir}/${name}`);

export async function image(name) {
  const file = find("textures", name);
  if (!file) return null;
  const img = new Image();
  img.src = `/${file}`;
  await img.decode();
  return img;
}

const models = new Map(), LATER = ["models/hatchling.glb", "models/hatchling-burning.glb"]; // big ones with bones are fetched by whoever needs them
export async function rigged(name) {
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  return new GLTFLoader().loadAsync(`/models/${name}.glb`);
}
export async function loadModels(parts = []) { // parts = sculpted pieces this level needs
  const glbs = files.filter((f) => f.startsWith("models/") && f.endsWith(".glb") && !LATER.includes(f) && (!f.includes("/specimen-") || parts.includes(f.slice(16, -4))));
  if (!glbs.length) return;
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const loader = new GLTFLoader();
  await Promise.all(glbs.map(async (f) => models.set(f.slice(7, -4), (await loader.loadAsync(`/${f}`)).scene)));
}

// One sculpted piece (art/lab/specimens.py): only its shape
export const part = (name) => { let g = null; models.get(`specimen-${name}`)?.traverse((o) => { g ??= o.isMesh ? o.geometry : null; }); return g; };

// A model with its bones, as it is in the file. There is only one of each
export const whole = (name) => models.get(name) ?? null;

// Returns your model, resized to fit and standing on the ground, or null.
export function model(name, size) {
  const src = models.get(name);
  if (!src) return null;
  const inner = src.clone(true), box = new THREE.Box3().setFromObject(inner), s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const k = Math.min(size[0] / s.x, size[1] / s.y, (size[2] ?? size[0]) / s.z);
  inner.position.sub(new THREE.Vector3(c.x, box.min.y, c.z));
  const g = new THREE.Group().add(inner);
  g.scale.setScalar(k);
  return g;
}
