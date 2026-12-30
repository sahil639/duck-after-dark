import * as THREE from "three";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { config } from "../config.js";

// Photo textures (see art/textures). Each material on the desk has a "kind" from config.materials.
// Every picture holds: R,G = tiny bumps, B = roughness, A = light and dark patches.
const flat = (r, g, b, a) => {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1);
  t.needsUpdate = true;
  return t;
};
const slot = (...c) => ({ value: flat(...c) }), MID = [128, 128, 128, 128];
export const maps = { grime: slot(128, 0, 0, 0), deskColor: slot(107, 61, 36, 255), deskDepth: slot(128, 128, 255, 128) };
for (const k of new Set(Object.values(config.materials.kinds).map((m) => m.photo))) maps[k] ??= slot(...MID);
maps.wear = slot(0, 0, 160, 0); // chips, rust, hands, pits: art/textures/garage.py
const GARAGE = ["cast", "ground", "wear"]; // only fetched for the workbench

let loader, deskSize = 0;
const get = async (name, colour) => {
  const t = await loader.loadAsync(`/skins/${name}.ktx2`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = name.startsWith("desk") ? 8 : 4;
  return t;
};
export const photo = (name, colour) => get(name, colour);
const fill = (key, t) => { maps[key].value.dispose(); maps[key].value = t; };

// Everything small, once.
export function loadSkins(renderer, garage) {
  loader = new KTX2Loader().setTranscoderPath("/basis/").detectSupport(renderer);
  return Promise.all(Object.keys(maps).filter((k) => !k.startsWith("desk") && (garage || !GARAGE.includes(k))).map(async (k) => fill(k, await get(k))));
}
// The desk itself. The sharp version is only fetched for High and Ultra.
export async function loadDesk(size) {
  if (size === deskSize) return;
  deskSize = size;
  const [c, d] = await Promise.all([get(`desk-color-${size}`, true), get(`desk-depth-${size}`)]);
  if (size !== deskSize) { c.dispose(); d.dispose(); return; } // changed again while loading
  fill("deskColor", c);
  fill("deskDepth", d);
}

// The numbers of one material, as its shader wants them
export function uniformsFor(name) {
  const k = config.materials.kinds[name], c = (hex) => ({ value: new THREE.Color(hex) }), v = (...n) => ({ value: new THREE.Vector4(...n) });
  return {
    skinMap: maps[k.photo], grimeMap: maps.grime,
    skinA: v(1 / k.size, k.bump, k.rough, k.tone), skinB: v(k.wear ?? 0, k.dust ?? 0, k.prints ?? 0, k.scratches ?? 0),
    wearColor: c(k.wearColor ?? "#ffffff"), wearMetal: { value: k.wearMetal ?? 0 }, dustColor: c(config.materials.dustColor),
    softColor: c(k.soft ?? "#000000"), rimColor: c(k.rim ?? "#000000"), rimPower: { value: k.rimPower ?? 0 },
    ...(k.worn ? { wearMap: maps.wear, skinC: v(1 / (k.worn.size ?? 5), k.worn.chip ?? 0, k.worn.rust ?? 0, k.worn.hands ?? 0), underColor: c(k.worn.under ?? "#6d6f6e"), primerColor: c(k.worn.primer ?? "#4a4640"), pitted: { value: k.worn.pits ?? 0 } } : {}),
    blotchColor: c(k.blotchColor ?? "#000000"), blotch: { value: k.blotch ?? 0 },
  };
}
