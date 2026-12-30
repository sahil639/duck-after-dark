import * as THREE from "three";
import { surface } from "./surface.js";

// Things that breathe, crawl and drift. One clock and one duck for all of them (world/growth.js sets them)
export const life = { t: { value: 0 }, duck: { value: new THREE.Vector3() } };
// Adds movement to a normal material, on top of what render/surface.js does
export function alive(m, name, uniforms, vertex, fragment = "") {
  m.onBeforeCompile = function (s) {
    surface.call(this, s); Object.assign(s.uniforms, life, uniforms);
    const names = `uniform float t; uniform vec3 duck; ${Object.keys(uniforms).map((k) => `uniform ${uniforms[k].type} ${k};`).join(" ")} varying vec4 vLife;`;
    s.vertexShader = `${names}\n${s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\nvLife = vec4(0.);\n${vertex}`)}`;
    s.fragmentShader = `${names}\n${s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n${fragment}`)}`;
  };
  const key = m.customProgramCacheKey; m.customProgramCacheKey = function () { return `${name}${key.call(this)}`; };
  return m;
}
