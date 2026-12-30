import * as THREE from "three";
import { config } from "../config.js";
import { woundSkin } from "./wound.js";

// The night light duck. Every number here was measured from Sahil's three pictures (off, normal, super bright).
// Sizes are in picture pixels: the duck is 343 pixels tall there. U turns them into the size of our world.
const c = config.ducks.night;
export const U = c.tall / 343; // every character shares this scale
const { smoothstep: smooth, lerp } = THREE.MathUtils;

// Outline from the top down: [height, half width, front, back without the tail]
const OUTLINE = [
  [341.5, 0, 0, 0], [334, 54, 54, 48], [326, 72.5, 72, 66], [318, 86.5, 85, 79], [310, 97, 94, 90], [302, 104.5, 102, 97], [294, 112.5, 109, 104], [286, 118, 114, 110], [278, 123, 118, 115], [270, 127.5, 122, 119],
  [262, 130.5, 125, 123], [246, 137, 129, 128], [230, 141.5, 133, 132], [214, 146.5, 136, 136.5], [198, 151.5, 138.5, 141], [182, 156.5, 142, 146], [166, 161, 147, 152], [150, 164, 151, 157], [134, 166.5, 154, 161],
  [118, 168, 155.5, 163], [102, 168, 156, 162], [86, 165.5, 155, 159], [70, 161, 152, 153], [54, 154.5, 147, 147], [38, 143.5, 138, 137], [22, 124, 120, 117], [12, 105, 103, 100], [5, 86, 84, 82], [1.5, 70, 68, 67], [0, 62, 60, 60],
];
const TAIL = [[166, 0], [150, 1], [138, 5], [130, 14], [125, 21], [118, 25], [102, 25.5], [94, 23], [78, 19], [62, 15], [46, 10], [30, 4], [18, 0]];
// Between the rows. Squares are mixed, not lengths, so the top stays perfectly round.
const at = (rows, y, k) => { let i = 1; while (i < rows.length - 1 && rows[i][0] > y) i++; const a = rows[i - 1], b = rows[i], t = THREE.MathUtils.clamp((a[0] - y) / (a[0] - b[0]), 0, 1); return [a[k], b[k], t]; };
const width = (y, k) => { const [a, b, t] = at(OUTLINE, y, k); return Math.sqrt(lerp(a * a, b * b, t)); };
function rows() { // evened out, so there are no flat bands
  const ys = []; for (let i = 0; i <= 90; i++) { const t = i / 90; ys.push(341.5 * (t < 0.25 ? 1 - 2.2 * t * t : lerp(0.8625, 0, (t - 0.25) / 0.75))); }
  let r = ys.map((y) => [y, width(y, 1), width(y, 2), width(y, 3), (() => { const [a, b, t] = at(TAIL, y, 1); return y > 166 || y < 18 ? 0 : lerp(a, b, t); })()]);
  for (let n = 0; n < 10; n++) r = r.map((v, i) => (i < 7 || i > 87 ? v : v.map((x, k) => (k && (k < 4 || n < 3) ? x * 0.5 + (r[i - 1][k] + r[i + 1][k]) * 0.25 : x))));
  return r;
}
const AROUND = 112;
function ring(out, [y, w, f, b, tail]) {
  for (let j = 0; j < AROUND; j++) {
    const a = (j / AROUND) * Math.PI * 2, x = Math.cos(a) * w, s = Math.sin(a), bump = s < 0 ? tail * Math.exp(-(Math.abs(x / lerp(80, 45, smooth(y, 10, 95))) ** 2.8)) : 0;
    out.push(x * U, y * U, (s * (s > 0 ? f : b) - bump) * U);
  }
}
function body() {
  const p = [], idx = [], all = rows().slice(1);
  p.push(0, 341.5 * U, 0);
  all.forEach((r) => ring(p, r));
  for (let j = 0; j < AROUND; j++) idx.push(0, 1 + ((j + 1) % AROUND), 1 + j);
  for (let i = 0; i < all.length - 1; i++) for (let j = 0; j < AROUND; j++) { const a = 1 + i * AROUND + j, b = 1 + i * AROUND + ((j + 1) % AROUND), d = a + AROUND, e = b + AROUND; idx.push(a, b, d, b, e, d); }
  const last = 1 + (all.length - 1) * AROUND, mid = p.length / 3;
  p.push(0, 0, 0);
  for (let j = 0; j < AROUND; j++) idx.push(mid, last + j, last + ((j + 1) % AROUND));
  return make(p, idx);
}
export function make(p, idx) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function slice(y) { // the flat inside, once it is cut
  const r = rows().reduce((a, b) => (Math.abs(b[0] - y) < Math.abs(a[0] - y) ? b : a)), p = [], uv = [0.5, 0.5], idx = [];
  p.push(0, y * U, 0); ring(p, r);
  for (let j = 0; j < AROUND; j++) { const a = (j / AROUND) * Math.PI * 2; uv.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5); idx.push(0, 1 + ((j + 1) % AROUND), 1 + j); }
  const g = make(p, idx); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); return g;
}

// Moves the points of a ball
export const mould = (fn, w = 48, h = 32) => { const g = new THREE.SphereGeometry(1, w, h), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { fn(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x * U, v.y * U, v.z * U); } g.computeVertexNormals(); return g; };
const beakTop = () => mould((v) => { // a wide bill with a soft hump in the middle, tip turned up a little
  const { x, y, z } = v, side = Math.abs(x), front = Math.max(0, z);
  v.set(Math.sign(x) * side ** 0.88 * 40 * (1 - 0.08 * front), (y > 0 ? y * (9 + 12 * Math.exp(-((x / 0.5) ** 4)) * (1 - front * 0.45)) : y * 11) - side ** 2.4 * 1.5 + front ** 2 * 3, Math.sign(z) * Math.abs(z) ** 0.72 * 32);
});
const beakLow = () => mould((v) => { const { x, y, z } = v, front = Math.max(0, z); v.set(Math.sign(x) * Math.abs(x) ** 0.85 * 37 * (1 - 0.1 * front), y * (y < 0 ? 16 : 5) * (1 - front * 0.3) + front, Math.sign(z) * Math.abs(z) ** 0.75 * 28); });
const wing = () => mould((v) => { const { x, y, z } = v, k = 0.74 + 0.26 * y; v.set(x * 31 * k, y * 43, z * 34 * (0.95 - 0.1 * y)); }); // an egg, fatter at the bottom seen from the side
function heart() {
  const s = new THREE.Shape(), k = 27.5;
  s.moveTo(0, -40); s.bezierCurveTo(12, -36, k + 1, -14, k + 2, 9); s.bezierCurveTo(k + 3, 33, 8, 38, 0, 16);
  s.bezierCurveTo(-8, 38, -k - 3, 33, -k - 2, 9); s.bezierCurveTo(-k - 1, -14, -12, -36, 0, -40);
  const g = new THREE.ExtrudeGeometry(s, { depth: 7, bevelSize: 6.5, bevelThickness: 7, bevelSegments: 7, curveSegments: 26 });
  return smoothed(g.translate(0, 0, -3.5).scale(U, U, U));
}
function smoothed(g) { // joins the pieces, so light rolls over the edge
  const p = g.attributes.position, seen = new Map(), pts = [], idx = [];
  for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map((n) => Math.round(n * 5e4)).join(); if (!seen.has(key)) { seen.set(key, pts.length / 3); pts.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(seen.get(key)); }
  return make(pts, idx);
}

/* ---------- Colours ----------
   The pictures say which colour each spot has on screen. Our picture goes through a film look first, so that look is undone here.
   That way the screen shows the measured colour. Everything the game does to the light (flicker, weak battery) comes on top. */
const G = config.grade.normal, n = (x) => Number(x).toFixed(5), tone = (hex) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), m = (v[0] + v[1] + v[2]) / 3; return `vec3(${v.map((x) => n(x - m)).join()})`; };
const FILM = `
  const mat3 iIn = mat3(1.76474, -.14703, -.03634, -.67578, 1.16025, -.16244, -.08896, -.01322, 1.19877);
  const mat3 iOut = mat3(.64304, .05927, .00596, .31119, .93144, .06393, .04578, .00930, .93012);
  vec3 graded(vec3 k){ // the same sum as in grade.js
    float l = dot(k, vec3(.3, .59, .11)), dark = (1. - smoothstep(.05, .55, l)) * smoothstep(0., .12, l), warm = smoothstep(.35, .9, l);
    vec3 v = l + (k - l) * ${n(G.saturation)}; v += (${tone(G.shadows)} * dark + ${tone(G.highlights)} * warm) * ${n(0.35 * G.tint)};
    v = .36 + (v - .36) * ${n(G.contrast)}; return clamp((v - ${n(G.crush)}) / ${n(1 - G.crush)}, 0., 1.);
  }
  vec3 film(vec3 s){ // screen colour in 0 to 255, back to light
    s = clamp(s / 255., 0., .992); vec3 k = s; for (int i = 0; i < 4; i++) k = clamp(k + s - graded(k), 0., 1.); // undo the colour grade
    k = clamp(k, 0., .99); vec3 t = iOut * mix(k / 12.92, pow((k + .055) / 1.055, vec3(2.4)), step(.04045, k)), A = 1. - .983729 * t, B = .0245786 - .432951 * t, C = -(.000090537 + .238081 * t);
    return max(iIn * ((-B + sqrt(B * B - 4. * A * C)) / (2. * A)), 0.) * ${(0.6 / config.look.exposure.aces).toFixed(4)};
  }`;
const VERT = `attribute float limb; varying float vLimb; varying vec3 vN, vV, vP, vW, vHeart; void main(){ vLimb = limb; vec4 m = modelViewMatrix * vec4(position,1.); vN = normalMatrix * normal; vW = mat3(modelMatrix) * normal; vV = -m.xyz; vP = position;
  vHeart = (viewMatrix * vec4(HEART, 1.)).xyz; gl_Position = projectionMatrix * m; }`;

// What every glowing character is made of: its light, its skins, and the light that hangs in the air around it.
// size: ovals that together make its outline, each [half width, half height, middle]. heart: how high the lamp sits inside. All in picture pixels.
export function lampKit({ heart = 178, size = [[165, 170, 173]] } = {}) {
  const shared = { on: { value: 1 }, bright: { value: 0 }, off: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, heart: { value: new THREE.Vector3() } }, upper = { ...shared, on: { value: 1 }, heart: { value: new THREE.Vector3() } }, lit = { value: 0 }; // the head has its own light, once it is off
  const material = (paint, extra = {}, set = shared) => new THREE.ShaderMaterial({
    uniforms: { ...set, ...extra },
    vertexShader: `uniform vec3 heart;\n${VERT.replace("HEART", "heart")}`,
    fragmentShader: `uniform float on, bright, off; uniform vec3 tint; ${Object.keys(extra).map((k) => `uniform float ${k};`).join("")} varying float vLimb; varying vec3 vN, vV, vP, vW, vHeart; ${FILM}
      vec3 a, b, z; // screen colours: normal, bright, off
      void main(){
        vec3 N = normalize(vN), V = normalize(vV), P = vP / ${U.toFixed(6)};
        float up = normalize(vW).y, face = clamp(dot(N, V), 0., 1.), past = length(cross(-V, vHeart)) / ${U.toFixed(6)}; // how far this line of sight passes from the lamp inside
        ${paint}
        vec3 light = mix(film(a), film(b), bright) * on * tint${extra.lit ? " + vec3(1.6, .62, .16) * lit * (.3 + .7 * face)" : ""};
        gl_FragColor = vec4(light + film(z) * off, 1. + ${c.bloom.toFixed(2)} * min(on, 1.2));
      }`,
  });
  const kit = {
    shared, upper, lit, material,
    air(trunk) {
  // The light that hangs in the air: a soft halo, and rays and specks in super bright
  const RAYS = [[-92, 5, 0.4], [-58, 4.5, 0.85], [-22, 5, 0.95], [2, 4, 0.55], [17, 1.3, 0.55], [27.5, 3, 1], [60, 3.6, 1.1], [91, 5, 0.6], [-122, 5, 0.6], [121, 5, 0.6], [-152, 6, 0.45], [150, 6, 0.45], [176, 5, 0.45]];
  const SPECKS = [[-29, 197, 1], [36, 180, 0.55], [122, 155, 1], [-190, -20, 0.8], [185, -20, 0.7], [-214, -69, 0.6], [214, -67, 0.6], [-203, -157, 0.25], [198, -157, 0.25]];
  const air = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: shared, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `uniform vec3 heart; varying vec2 q; void main(){ q = position.xy * 700.; vec4 m = viewMatrix * vec4(heart, 1.); m.xy += position.xy * ${(700 * U).toFixed(4)}; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float on, bright; uniform vec3 tint; varying vec2 q; ${FILM}
      void main(){
        // Distance to the body's outline, near enough
        float r = length(q), out_ = 999.; ${size.map(([w, h, y]) => `out_ = min(out_, max(0., (length((q - vec2(0., ${(y - heart).toFixed(1)})) / vec2(${w.toFixed(1)}, ${h.toFixed(1)})) - 1.) * ${w.toFixed(1)}));`).join(" ")} float ang = degrees(atan(q.x, q.y));
        float rays = 0.;
        ${RAYS.map(([a, w, s]) => `{ float k = abs(ang - (${a.toFixed(1)})); k = min(k, 360. - k); rays += ${s.toFixed(2)} * exp(-pow(k / ${w.toFixed(1)}, 1.6)); }`).join("\n")}
        rays *= smoothstep(20., 120., r) * smoothstep(320., 170., r);
        float specks = 0.;
        ${SPECKS.map(([x, y, s]) => `{ vec2 k = q - vec2(${x.toFixed(1)}, ${y.toFixed(1)}); specks += ${s.toFixed(2)} * exp(-dot(k, k) / 1.6); }`).join("\n")}
        float edge = smoothstep(349., 260., r), inside_ = smoothstep(190., 130., r);
        vec3 soft = vec3(50., 36., 17.) * exp(-out_ / 19.);
        vec3 haze = vec3(90., 62., 28.) * exp(-out_ / 44.);
        vec3 beams = mix(vec3(105., 78., 42.), vec3(185., 182., 172.), inside_) * rays + vec3(230., 200., 150.) * specks;
        /*WHAT*/
        gl_FragColor = vec4((film(light * edge) - film(vec3(0.))) * on * tint, 0.);
      }`,
  }));
  const halo = new THREE.Mesh(air.geometry, air.material.clone()); // behind the body, so it hugs the outline
  halo.material.uniforms = shared; halo.material.depthTest = true; halo.material.fragmentShader = air.material.fragmentShader.replace("/*WHAT*/", "vec3 light = mix(soft, haze, bright);");
  air.material.fragmentShader = air.material.fragmentShader.replace("/*WHAT*/", "vec3 light = beams * bright;");
  for (const m of [halo, air]) { m.frustumCulled = false; m.renderOrder = 5; trunk.add(m); }
    },
    patch() {
  const patch = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  patch.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("void main() {", "varying vec2 q; void main() { q = position.xz;"); s.fragmentShader = s.fragmentShader.replace("void main() {", "varying vec2 q; void main() {").replace("#include <opaque_fragment>", "diffuseColor.a *= pow(max(0., 1. - length(q)), 1.6);\n#include <opaque_fragment>"); };
      return patch;
    },
    // level: body light. top: the head's own light, once it is off
    glow(level, isOff, tint, top, trunk, face, inside) {
      const { normal, bright } = config.glow;
      shared.bright.value = smooth(level, normal.body, bright.body);
      shared.on.value = Math.min(level / normal.body, 1) + Math.max(0, level - bright.body) * 0.5;
      upper.on.value = top === level ? shared.on.value : Math.min(top / normal.body, 1);
      shared.off.value = isOff * c.off;
      if (tint) shared.tint.value.copy(tint);
      trunk.updateWorldMatrix(true, false);
      shared.heart.value.set(0, heart * U, 0).applyMatrix4(trunk.matrixWorld);
      face.updateWorldMatrix(true, false);
      upper.heart.value.set(0, heart * U, 0).applyMatrix4(face.matrixWorld);
      inside.emissiveIntensity = Math.max(level, top) * 0.3;
    },
  };
  return kit;
}
export function nightDuck() {
  const kit = lampKit(), { shared, upper, lit, material } = kit;
  const skinPaint = (cut) => `${cut ? `if ((P.y - ${c.cut.toFixed(1)}) * side < 0.) discard;` : ""}
        float d = clamp(past / 165., 0., 1.), base = smoothstep(30., 8., P.y), rim = pow(1. - face, 2.5);
        a = mix(vec3(255., 242., 207.), vec3(246., 228., 184.), smoothstep(.1, 1., d));
        a = mix(a, vec3(243., 224., 170.), smoothstep(80., 15., P.y) * .8);
        a = mix(a, vec3(218., 180., 110.), base); a *= 1. - rim * vec3(.015, .03, .08);
        b = mix(vec3(255., 255., 250.), vec3(254., 242., 200.), smoothstep(.08, .95, d));
        b = mix(b, vec3(243., 207., 139.), base);
        float w = up * .5 + .5;
        z = mix(vec3(40., 34., 22.), vec3(114., 108., 89.), min(w * 2., 1.)); z = mix(z, vec3(172., 167., 150.), max(w * 2. - 1., 0.));
        z *= 1. + .16 * N.x - .10 * rim; z *= 1. - .3 * smoothstep(16., 0., P.y);`;
  const spots = ` // soft shade under the beak, and a little orange where the legs go in
        float beak = exp(-dot((P - vec3(0., 196., 140.)) / vec3(34., 17., 40.), (P - vec3(0., 196., 140.)) / vec3(34., 17., 40.)));
        vec3 q = (vec3(abs(P.x), P.yz) - vec3(98., 34., 92.)) / vec3(30., 30., 40.); float leg = exp(-dot(q, q));
        a *= 1. - beak * vec3(.02, .06, .14) - leg * vec3(.03, .12, .26); b *= 1. - leg * vec3(.01, .07, .18); z *= 1. - beak * vec3(.26, .27, .30) - leg * vec3(.22, .36, .48);
        vec2 q2 = (P.xy - vec2(0., 98.)) / vec2(44., 33.); float rump = exp(-dot(q2, q2) * .85) * smoothstep(-100., -150., P.z) * face; a *= 1. - rump * vec3(.08, .15, .25); b *= 1. - rump * vec3(.02, .10, .20); z *= 1. - rump * .1;
        vec3 r = (vec3(abs(P.x), P.yz) - vec3(156., 176., 0.)) / vec3(30., 34., 34.); float arm = exp(-dot(r, r)); a *= 1. - arm * vec3(.03, .06, .11); z *= 1. - arm * .16;`;
  const low = { value: 0 }, high = { value: 1 };
  const skin = (side, set) => material(skinPaint(true) + spots, { side }, set);
  const softPaint = `float d = clamp(past / 190., 0., 1.), in_ = smoothstep(.1, .8, face) * smoothstep(-26., 24., P.y), w = up * .5 + .5;
        a = mix(vec3(246., 226., 182.), vec3(221., 194., 149.), in_ * .95); a = mix(a, vec3(236., 214., 172.), smoothstep(.35, 1., w) * .5);
        b = mix(vec3(254., 240., 200.), vec3(240., 219., 180.), in_);
        z = mix(vec3(58., 52., 38.), vec3(112., 106., 88.), smoothstep(.05, .6, w)); z = mix(z, vec3(156., 150., 132.), smoothstep(.6, 1., w)); z *= 1. + .14 * N.x;`;
  const billPaint = (top) => `float w = up * .5 + .5, lip = ${top ? "smoothstep(-1., -8., P.y)" : "smoothstep(-6., 1., P.y)"} * smoothstep(-5., 12., P.z); // the smile line
        a = mix(vec3(196., 108., 32.), vec3(214., 137., 50.), smoothstep(.3, .95, w)); a = mix(a, vec3(202., 108., 30.), smoothstep(.35, .0, w)); a *= 1. - pow(1. - face, 3.) * .12;
        b = mix(vec3(236., 184., 104.), vec3(243., 201., 138.), smoothstep(.3, .95, w)); b = mix(b, vec3(252., 226., 178.), smoothstep(.35, .0, w));
        z = mix(vec3(70., 30., 5.), vec3(176., 118., 30.), smoothstep(.2, 1., w)); z *= 1. + .12 * N.x; a *= 1. - lip * vec3(.12, .26, .3); b *= 1. - lip * vec3(.03, .1, .2); z *= 1. - lip * .4;`;
  const footPaint = `float w = up * .5 + .5, top = smoothstep(.55, .95, w), sole = smoothstep(.15, .7, face);
        a = mix(vec3(205., 112., 38.), vec3(141., 51., 12.), sole * (1. - top)); b = mix(vec3(236., 142., 52.), vec3(160., 60., 13.), sole * (1. - top));
        z = mix(vec3(56., 19., 2.), vec3(150., 88., 18.), top); z *= 1. + .2 * N.x;`;
  const eyePaint = `vec3 h = normalize(normalize(vec3(-.45, .75, .6)) + V); float dot_ = pow(clamp(dot(N, h), 0., 1.), 14.), glass = pow(1. - face, 3.);
        a = vec3(20., 17., 12.) + vec3(16., 14., 12.) * dot_ - 8. * glass; b = vec3(92., 62., 28.) + vec3(12.) * dot_; z = vec3(9., 11., 10.) + vec3(26., 27., 27.) * dot_ * .7 + 5. * glass;`;
  const eyeM = material(eyePaint, { lit }, upper), billM = material(billPaint(true), {}, upper), jawM = material(billPaint(false), {}, upper), footM = material(footPaint), wingM = material(softPaint);

  const root = new THREE.Group(), trunk = new THREE.Group(), head = new THREE.Group(), face = new THREE.Group(), cutAt = c.cut * U, neck = cutAt + 0.35;
  const add = (geo, mat, [x, y, z], parent = trunk) => { const m = new THREE.Mesh(geo, mat); m.position.set(x * U, y * U, z * U); parent.add(m); return m; };
  root.add(trunk); trunk.add(head.add(face)); head.position.y = neck; face.position.y = -neck;
  const whole = body(), crown = add(whole, skin(high, upper), [0, 0, 0], face);
  add(whole, skin(low), [0, 0, 0]);
  const inside = woundSkin(), flat = slice(c.cut), caps = [add(flat, inside, [0, -0.4, 0]), add(flat, inside, [0, 0.4, 0], face)];
  const eyeG = new THREE.SphereGeometry(1, 28, 20), eyes = [-1, 1].map((s) => { const e = add(eyeG, eyeM, [s * 63, 238, 114], face); e.scale.set(15.2 * U, 16.2 * U, 8 * U); e.rotation.set(-0.16, s * 0.5, 0, "YXZ"); return e; });
  const bill = [add(beakTop(), billM, [0, 222, 133], face), add(beakLow(), jawM, [0, 218, 133], face)];
  const wingG = wing(), wings = [-1, 1].map((s) => add(wingG, wingM, [s * 154, 191, 0]));
  const heartG = heart(), stemG = new THREE.CapsuleGeometry(10.5 * U, 40 * U, 6, 16).rotateX(Math.PI / 2);
  const feet = [-1, 1].map((s) => { const f = new THREE.Group(); root.add(f); f.add(new THREE.Mesh(heartG, footM)); const stem = add(stemG, footM, [s * -104, 35, 100], root); stem.position.x = s * 104 * U; stem.rotation.y = s * 0.55; f.userData.stem = stem; return f; });

  kit.air(trunk);
  // A soft dark patch where the feet touch the desk
  const patch = kit.patch();
  const under = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const patches = [-1, 1].map((s) => { const m = add(under, patch, [s * 142, 2, 140], root); m.scale.set(62 * U, 1, 30 * U); m.rotation.y = s * 0.5; return m; });

  const up = new THREE.Euler();
  let walk = 0, wasShut = 1;
  return {
    root, body: trunk, head, top: 341.5 * U, neck, cut: cutAt, low, crown, caps, inside,
    eyeLight(v) { lit.value = v; },
    setGlow(level, isOff, tint, top = level) {
      kit.glow(level, isOff, tint, top, trunk, face, inside);
    },
    pose({ dt, beakOpen, shut, stride, phase, air: fly, beat, step }) {
      bill[0].position.y = (222 + beakOpen * 9) * U; bill[1].position.y = (218 - beakOpen * 19) * U; bill[1].rotation.x = beakOpen * 0.3;
      eyes.forEach((e) => (e.scale.y = 16.2 * U * shut));
      wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.z = -s * (0.46 + (0.12 + Math.abs(step) * 0.25) * stride + fly * 0.7 + beat); });
      // Sitting down it shows its soles, like in the pictures. To walk, it puts them flat on the desk.
      walk = THREE.MathUtils.damp(walk, Math.min(1, stride * 2.5), 12, dt);
      feet.forEach((f, i) => {
        const s = i ? 1 : -1, a = phase + (i ? 0 : Math.PI);
        up.set(lerp(c.foot.lean, 1.5, walk), lerp(s * c.foot.turn, s * 0.2, walk), lerp(-s * c.foot.roll, Math.PI, walk), "YXZ");
        f.rotation.copy(up);
        f.position.set(s * lerp(130, 78, walk) * U, lerp(43, 13, walk) * U + Math.max(0, Math.sin(a)) * 0.24 * stride + fly * 0.05, (lerp(131, 82, walk) + (Math.cos(a) * 44 - 6) * stride) * U - fly * 0.1);
        f.userData.stem.visible = walk < 0.6;
        f.userData.stem.scale.z = Math.max(0.01, 1 - walk * 1.6);
      });
      patch.opacity = 0.75 * (1 - walk) * (1 - fly);
      return { lift: walk * 0.12 };
    },
  };
}
// The bare shapes, for the ones on the workbench that were never finished
export const nightShapes = () => ({ body: body(), beakTop: beakTop(), beakLow: beakLow(), wing: wing(), heart: heart() });
