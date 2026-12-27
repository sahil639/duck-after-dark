import * as THREE from "three";

// Moonlight and soft shadows, calculated once in Blender (see art/bake) and laid over everything that never moves.
// If you move or add still props, run the bake again. Anything that does not match is skipped, never drawn wrong.
export function stillMeshes(world) {
  const out = [];
  world.root.updateMatrixWorld(true);
  for (const g of world.still) g.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material.isMeshStandardMaterial) out.push(o); });
  return out;
}
export const corners = (o) => (o.geometry.index ?? o.geometry.attributes.position).count;

const picture = async (url, colour) => {
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.flipY = false;
  t.channel = 1;
  t.anisotropy = 4;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export async function createLightmap(world, { moon, corners: depth }) {
  let info, uv;
  try {
    [info, uv] = await Promise.all([fetch("/light/desk.json").then((r) => r.json()), fetch("/light/desk-uv.bin").then((r) => r.arrayBuffer()).then((b) => new Uint16Array(b))]);
  } catch { return { load() {}, tune() {} }; }
  const own = new Set(world.props.flatMap((p) => (p.mats ? [...p.mats.values()] : []))), copies = new Map(), mats = new Set(), seen = new Set();
  let at = 0;
  stillMeshes(world).forEach((o, i) => {
    const n = info.corners[i], start = at;
    at += n ?? 0;
    if (n !== corners(o)) return console.warn("The baked light is out of date for part", i, "- run the bake again (art/bake)");
    if (o.geometry.index) o.geometry = o.geometry.toNonIndexed();
    else if (seen.has(o.geometry)) o.geometry = o.geometry.clone();
    seen.add(o.geometry);
    o.geometry.setAttribute("uv1", new THREE.BufferAttribute(uv.subarray(start * 2, (start + n) * 2), 2, true));
    if (!own.has(o.material)) {
      if (!copies.has(o.material)) { const m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile; copies.set(o.material, m); }
      o.material = copies.get(o.material);
    }
    mats.add(o.material);
  });
  const tune = (k, ao) => { for (const m of mats) { m.lightMapIntensity = info.scale * Math.PI * k; m.aoMapIntensity = ao; } };
  tune(moon, depth);
  let size = 0;
  return {
    tune,
    // Small version first. The sharp one is only fetched for High and Ultra.
    async load(want) {
      if (want === size) return;
      size = want;
      const [light, ao] = await Promise.all([picture(`/light/desk-${want}.webp`, true), picture("/light/desk-ao.webp")]);
      for (const m of mats) { const fresh = !m.lightMap; m.lightMap = light; m.aoMap = ao; if (fresh) m.needsUpdate = true; }
    },
    ambient: { url: "/light/ambient.webp", scale: info.ambientScale * Math.PI },
  };
}
