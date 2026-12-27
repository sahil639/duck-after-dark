import * as THREE from "three";
import { Effect, BlendFunction } from "postprocessing";
import files from "virtual:slots";

// Colour grading with two looks: the normal one, and the one that creeps in when something hunts you.
// Drop your own public/luts/normal.cube or fear.cube to replace either. Otherwise they are made from config.grade.
const N = 32, clamp = (x) => Math.min(1, Math.max(0, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function mixLook({ shadows, highlights, tint, saturation, contrast, crush }) {
  const lo = rgb(shadows), hi = rgb(highlights), avg = (a) => (a[0] + a[1] + a[2]) / 3;
  return (c) => {
    const light = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, dark = (1 - smooth(0.05, 0.55, light)) * smooth(0, 0.12, light), warm = smooth(0.35, 0.9, light);
    return c.map((v, i) => {
      v = light + (v - light) * saturation;
      v += ((lo[i] - avg(lo)) * dark * 0.35 + (hi[i] - avg(hi)) * warm * 0.35) * tint; // black stays black
      v = 0.36 + (v - 0.36) * contrast;
      return clamp((v - crush) / (1 - crush));
    });
  };
}
function box(size, fill) {
  const data = new Uint8Array(size ** 3 * 4);
  for (let b = 0, i = 0; b < size; b++) for (let g = 0; g < size; g++) for (let r = 0; r < size; r++, i += 4) {
    const c = fill(r, g, b);
    for (let k = 0; k < 3; k++) data[i + k] = Math.round(c[k] * 255);
    data[i + 3] = 255;
  }
  const t = new THREE.Data3DTexture(data, size, size, size);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
async function look(name, recipe) {
  if (files.includes(`luts/${name}.cube`)) {
    const lines = (await (await fetch(`/luts/${name}.cube`)).text()).split("\n"), size = +lines.find((l) => l.startsWith("LUT_3D_SIZE")).split(/\s+/)[1];
    const v = lines.filter((l) => /^[-\d.]/.test(l.trim())).map((l) => l.trim().split(/\s+/).map(Number));
    return box(size, (r, g, b) => v[r + size * (g + size * b)].map(clamp));
  }
  const f = mixLook(recipe);
  return box(N, (r, g, b) => f([r / (N - 1), g / (N - 1), b / (N - 1)]));
}

class GradeEffect extends Effect {
  constructor(a, b) {
    super("GradeEffect", `
      uniform lowp sampler3D calmLook, fearLook; uniform float fear, amount;
      vec3 toScreen( vec3 c ) { return mix( c * 12.92, 1.055 * pow( max( c, 1e-5 ), vec3( 1. / 2.4 ) ) - .055, step( .0031308, c ) ); }
      vec3 toLight( vec3 c ) { return mix( c / 12.92, pow( ( c + .055 ) / 1.055, vec3( 2.4 ) ), step( .04045, c ) ); }
      vec3 look( sampler3D t, vec3 c ) { float n = float( textureSize( t, 0 ).x ); return texture( t, c * ( n - 1. ) / n + .5 / n ).rgb; }
      void mainImage( const in vec4 inputColor, const in vec2 uv, out vec4 outputColor ) {
        vec3 c = toScreen( clamp( inputColor.rgb, 0., 1. ) );
        outputColor = vec4( toLight( mix( c, mix( look( calmLook, c ), look( fearLook, c ), fear ), amount ) ), inputColor.a );
      }`, { blendFunction: BlendFunction.SRC, uniforms: new Map([["calmLook", new THREE.Uniform(a)], ["fearLook", new THREE.Uniform(b)], ["fear", new THREE.Uniform(0)], ["amount", new THREE.Uniform(1)]]) });
  }
}
export async function createGrade(grade) {
  const e = new GradeEffect(await look("normal", grade.normal), await look("fear", grade.fear)), u = e.uniforms;
  return {
    effect: e,
    set(fear) { u.get("fear").value = fear * grade.fearAmount; u.get("amount").value = grade.amount; },
    // For the designer sliders
    async rebuild() { u.get("calmLook").value = await look("normal", grade.normal); u.get("fearLook").value = await look("fear", grade.fear); },
  };
}
