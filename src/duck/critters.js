import * as THREE from "three";
import { config } from "../config.js";
import { woundSkin } from "./wound.js";
import { U, lampKit, mould, make } from "./night.js";

// The bunny, the panda and the capybara. Measured from Sahil's pictures (off, normal, bright), like the night light duck.
// Sizes are in picture pixels: x to its left, y up from the desk, z to the front. U turns them into the size of our world.
const { smoothstep: smooth, lerp, clamp, damp } = THREE.MathUtils;
const V = (x, y, z) => new THREE.Vector3(x, y, z), AROUND = 168;

/* ---------- Shapes ---------- */
// A row of the body, between the measured ones: [half width, front, back, how boxy the front is]
function row(rows, y) {
  let i = 1; while (i < rows.length - 1 && rows[i][0] > y) i++;
  const a = rows[i - 1], b = rows[i], t = clamp((a[0] - y) / (a[0] - b[0]), 0, 1);
  return [1, 2, 3].map((k) => Math.sqrt(lerp(a[k] ** 2, b[k] ** 2, t))).concat(lerp(a[4] ?? 2, b[4] ?? 2, t));
}
const capsule = (p, q, r, r2 = r) => { const d = q.clone().sub(p), l = d.lengthSq(), v = V(); return (x) => { const t = clamp(v.copy(x).sub(p).dot(d) / l, 0, 1); return v.copy(p).addScaledVector(d, t).distanceTo(x) - lerp(r, r2, t); }; };
const egg = (p, r) => { const v = V(); return (x) => { v.copy(x).sub(p).divide(r); const l = v.length(); return (l - 1) * Math.min(r.x, r.y, r.z) * (l > 1 ? 1 : 0.9); }; };
const both = (fn) => [-1, 1].map((s) => fn(s));

// The body and what grows out of it (arms, thighs, a snout), melted together like clay
function sculpt(rows, limbs) {
  const top = rows[0][0], ys = [], at = V();
  for (let i = 0; i <= 210; i++) { const t = i / 210; ys.push(top * (t < 0.25 ? 1 - 2.2 * t * t : t < 0.9 ? lerp(0.8625, 0.07, (t - 0.25) / 0.65) : 0.07 * (1 - (t - 0.9) / 0.1) ** 1.6)); }
  let r = ys.map((y) => row(rows, y));
  for (let n = 0; n < 10; n++) r = r.map((v, i) => (i < 6 || i > 205 ? v : v.map((x, k) => x * 0.5 + (r[i - 1][k] + r[i + 1][k]) * 0.25)));
  const ring = (y, [w, f, b, n], p, limb) => {
    for (let j = 0; j < AROUND; j++) {
      const a = (j / AROUND) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = s > 0 ? 2 / n : 1, x = Math.sign(c) * Math.abs(c) ** e * w, z = Math.sign(s) * Math.abs(s) ** e * (s > 0 ? f : b), far = Math.hypot(x, z) || 1e-3, dx = x / far, dz = z / far;
      let out = far, m = 0;
      if (y > 1.5 && y < top - 6) {
        out = far + 95;
        for (let k = 0; k < 40; k++) { // walks in from outside until it touches
          at.set(dx * out, y, dz * out);
          let d = (out - far) * 0.9; m = 0;
          for (const [shape, melt, mark = 1] of limbs) { const q = shape(at), h = clamp(0.5 + (0.5 * (d - q)) / melt, 0, 1); d = lerp(d, q, h) - melt * h * (1 - h); if (mark) m = lerp(m, mark, h); }
          if (d < 0.15) break;
          out -= Math.max(d * 0.8, 0.1);
          if (out < far) { out = far; m = 0; break; }
        }
      }
      p.push(dx * out * U, y * U, dz * out * U); limb?.push(m);
    }
  };
  const p = [], limb = [], idx = [];
  p.push(0, top * U, 0); limb.push(0);
  for (let i = 1; i < ys.length; i++) ring(ys[i], r[i], p, limb);
  for (let j = 0; j < AROUND; j++) idx.push(0, 1 + ((j + 1) % AROUND), 1 + j);
  for (let i = 0; i < ys.length - 2; i++) for (let j = 0; j < AROUND; j++) { const a = 1 + i * AROUND + j, b = 1 + i * AROUND + ((j + 1) % AROUND); idx.push(a, b, a + AROUND, b, b + AROUND, a + AROUND); }
  const last = 1 + (ys.length - 2) * AROUND, mid = p.length / 3;
  p.push(0, 0, 0); limb.push(0);
  for (let j = 0; j < AROUND; j++) idx.push(mid, last + j, last + ((j + 1) % AROUND));
  const g = make(p, idx);
  g.setAttribute("limb", new THREE.Float32BufferAttribute(limb, 1));
  // The same shape with 1 in 12 of the faces, for finding points on it quickly (the tooth holes)
  const few = [], ends = []; for (let i = 0; i < ys.length - 2; i += 3) ends.push(i); ends.push(ys.length - 2);
  for (let j = 0; j < AROUND; j += 4) { const n = (j + 4) % AROUND; few.push(0, 1 + n, 1 + j); for (let i = 1; i < ends.length; i++) { const u = 1 + ends[i - 1] * AROUND, v = 1 + ends[i] * AROUND; few.push(u + j, u + n, v + j, u + n, v + n, v + j); } }
  g.userData.coarse = new THREE.BufferGeometry().setAttribute("position", g.getAttribute("position")).setIndex(few);
  return {
    g,
    slice(y) { // the flat inside, once it is cut
      const q = [0, y * U, 0], uv = [0.5, 0.5], id = [];
      ring(y, row(rows, y), q);
      for (let j = 0; j < AROUND; j++) { const a = (j / AROUND) * Math.PI * 2; uv.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5); id.push(0, 1 + ((j + 1) % AROUND), 1 + j); }
      const s = make(q, id); s.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); return s;
    },
    front(x, y) { const [w, f, , n] = row(rows, y); return f * Math.max(0, 1 - (Math.abs(x) / w) ** n) ** (1 / n); }, // how far forward the skin is there
  };
}
// An ear with a hollow in front. It stands on its base, so it can wiggle. The hollow is marked, to give it its own colour.
function ear({ w, h, d, base = 1, hollow, wide = 0.62, high = 0.72 }) {
  const mark = [], g = mould((v) => {
    const { x, y, z } = v, k = lerp(base, 1, smooth(y, -1, 0.3)), dish = Math.exp(-(((x / wide) ** 2 + ((y - 0.04) / high) ** 2) ** 2));
    mark.push(z > 0 ? dish : 0);
    v.set(x * w * k, (y + 1) * h, z * d - (z > 0 ? dish * hollow : 0));
  }, 56, 48);
  g.setAttribute("limb", new THREE.Float32BufferAttribute(mark, 1));
  return g;
}

/* ---------- Colours: a = normal, b = bright, z = off. Screen colours, as in the pictures ---------- */
const skinPaint = (tan) => `if ((P.y - CUT) * side < 0.) discard;
  float d = clamp(past / 165., 0., 1.), rim = pow(1. - face, 2.5), w = up * .5 + .5, base = smoothstep(26., 3., P.y);
  a = mix(vec3(255., 239., 194.), vec3(241., 214., 153.), smoothstep(.3, 1., d)); a = mix(a, vec3(250., 235., 202.), smoothstep(210., 320., P.y) * .85);
  a = mix(a, vec3(243., 210., 138.), smoothstep(85., 15., P.y) * .8); a = mix(a, vec3(196., 148., 74.), base); a *= 1. - rim * vec3(.02, .05, .12);
  b = mix(vec3(255., 255., 251.), vec3(246., 229., 176.), smoothstep(.1, .95, d)); b = mix(b, vec3(252., 243., 212.), smoothstep(220., 330., P.y) * .8); b = mix(b, vec3(228., 190., 120.), base);
  z = mix(vec3(62., 48., 32.), vec3(184., 178., 163.), max(smoothstep(0., .5, w), .8 * smoothstep(20., 90., P.y))); z = mix(z, vec3(222., 218., 206.), smoothstep(.5, 1., w)); z *= vec3(1., .985, .95); z *= 1. - .14 * rim; z *= 1. - .3 * base;
  ${tan ? "z *= mix(vec3(.98, .945, .89), vec3(.94, .86, .73), smoothstep(320., 120., P.y)); a = mix(a, a * vec3(.99, .97, .92), smoothstep(260., 40., P.y));" : ""}`;
const limbPaint = `{ float m = smoothstep(.25, .95, vLimb); // arms and thighs are thicker, so less light gets through
  a = mix(a, mix(vec3(229., 203., 156.), vec3(250., 232., 192.), smoothstep(.3, .75, w)), m * .7); b = mix(b, mix(vec3(241., 221., 178.), vec3(254., 245., 217.), smoothstep(.3, .75, w)), m * .6); z *= 1. + .04 * m; }`;
const softPaint = `float w = up * .5 + .5; a = mix(vec3(212., 184., 142.), vec3(240., 223., 194.), smoothstep(.15, .9, w)); b = mix(vec3(214., 190., 152.), vec3(248., 236., 210.), smoothstep(.15, .9, w));
  z = mix(vec3(92., 82., 66.), vec3(196., 192., 179.), smoothstep(.1, .6, w)); z = mix(z, vec3(210., 206., 194.), smoothstep(.6, 1., w));`;
const tailPaint = (tan) => `float w = up * .5 + .5; a = mix(vec3(214., 184., 132.), vec3(238., 217., 174.), w); b = mix(vec3(238., 216., 172.), vec3(249., 236., 201.), w); z = mix(vec3(118., 106., 86.), vec3(206., 200., 184.), smoothstep(.1, .8, w))${tan ? " * vec3(.96, .9, .79)" : ""};`;
const blackPaint = `{ float w1 = up * .5 + .5, thin = smoothstep(.1, 1.1, past / 165.), sheen = pow(w1, 3.), edge = pow(1. - face, 3.);
  a = mix(vec3(33., 28., 22.), vec3(84., 76., 67.), sheen) + 10. * edge; b = mix(vec3(178., 156., 126.), vec3(88., 66., 45.), thin) * (.86 + .3 * w1) + 26. * edge; z = mix(vec3(22., 23., 19.), vec3(66., 66., 61.), sheen) + 8. * edge; }`;
const brownPaint = `{ float w1 = up * .5 + .5; a = mix(vec3(112., 64., 31.), vec3(178., 124., 86.), smoothstep(.2, .95, w1)); b = mix(vec3(136., 82., 45.), vec3(206., 154., 108.), smoothstep(.2, .95, w1)); z = mix(vec3(68., 38., 21.), vec3(152., 107., 81.), smoothstep(.2, .95, w1)); }`;
const eyePaint = (glint) => `vec3 h = normalize(normalize(vec3(-.4, .8, .7)) + V); float dot_ = pow(clamp(dot(N, h), 0., 1.), ${glint ? "60." : "9."}), glass = pow(1. - face, 3.);
  a = ${glint ? "vec3(16., 13., 8.) + vec3(170., 160., 140.) * dot_" : "vec3(48., 41., 33.) + vec3(38., 34., 28.) * dot_"} + 10. * glass; b = ${glint ? "vec3(150., 118., 78.) + vec3(70.) * dot_" : "vec3(168., 140., 100.) + vec3(40.) * dot_"}; z = ${glint ? "vec3(9., 10., 9.) + vec3(150.) * dot_" : "vec3(31., 31., 28.) + vec3(44.) * dot_"} + 8. * glass;`;
const blush = (x, y, zz, rx, ry, k) => `{ vec3 q = (vec3(abs(P.x), P.y, P.z) - vec3(${x.toFixed(1)}, ${y.toFixed(1)}, ${zz.toFixed(1)})) / vec3(${rx.toFixed(1)}, ${ry.toFixed(1)}, 24.); float m = exp(-pow(dot(q, q), 1.5)) * smoothstep(0., 30., P.z) * ${k.toFixed(2)};
  a = mix(a, vec3(238., 172., 134.), m); b = mix(b, vec3(250., 210., 170.), m * .45); z = mix(z, vec3(205., 138., 124.), m); }`;
const smile = (y, half, deep, wide, k) => `{ float x = abs(P.x), line = ${y.toFixed(1)} + ${deep.toFixed(1)} * pow((x - ${half.toFixed(1)}) / ${half.toFixed(1)}, 2.), m = smoothstep(${(wide + 1).toFixed(1)}, ${wide.toFixed(1)}, abs(P.y - line)) * smoothstep(${(half * 2 + 1).toFixed(1)}, ${(half * 2 - 1).toFixed(1)}, x) * step(0., P.z) * ${k.toFixed(2)};
  a = mix(a, vec3(66., 54., 42.), m); b = mix(b, vec3(170., 140., 100.), m); z = mix(z, vec3(38., 37., 33.), m); }`;
const toes = (gap) => `{ float t = exp(-pow((abs(P.x) - ${gap.toFixed(1)}) / 2.6, 2.)) * smoothstep(16., 32., P.z) * smoothstep(20., 8., P.y); a *= 1. - .1 * t; b *= 1. - .06 * t; z *= 1. - .12 * t; }`;

/* ---------- Putting one together ---------- */
function critter({ rows, limbs, cut, heart, size, paint, tan, build }) {
  const kit = lampKit({ heart, size }), { shared, upper, material } = kit, body = sculpt(rows, limbs);
  const root = new THREE.Group(), trunk = new THREE.Group(), head = new THREE.Group(), face = new THREE.Group(), cutAt = cut * U, neck = cutAt + 0.35;
  root.add(trunk); trunk.add(head.add(face)); head.position.y = neck; face.position.y = -neck;
  const add = (geo, mat, [x, y, z], parent = trunk) => { const m = new THREE.Mesh(geo, mat); m.position.set(x * U, y * U, z * U); parent.add(m); return m; };
  const low = { value: 0 }, high = { value: 1 }, skin = (side, set) => material(skinPaint(tan).replace("CUT", cut.toFixed(1)) + paint, { side }, set);
  const crown = add(body.g, skin(high, upper), [0, 0, 0], face);
  add(body.g, skin(low), [0, 0, 0]);
  const inside = woundSkin(), flat = body.slice(cut), caps = [add(flat, inside, [0, -0.4, 0]), add(flat, inside, [0, 0.4, 0], face)];
  const { eyes, tall, ears, feet, nose } = build({ kit, add, body, face, root, trunk, material: (p, on = false) => material(p, {}, on ? upper : shared), eye: (glint) => material(eyePaint(glint), { lit: kit.lit }, upper) });
  kit.air(trunk);
  const patch = kit.patch(), under = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  both((s) => { const m = add(under, patch, [s * 104, 2, 112], root); m.scale.set(62 * U, 1, 46 * U); });
  const earAt = ears.map((e) => e.rotation.z), feetAt = feet.map((f) => f.position.clone()), noseAt = nose.position.y;
  let flop = 0, flopV = 0;
  return {
    root, body: trunk, head, top: rows[0][0] * U, neck, cut: cutAt, low, crown, caps, inside,
    eyeLight(v) { kit.lit.value = v; },
    setGlow(level, isOff, tint, top = level) { kit.glow(level, isOff, tint, top, trunk, face, inside); },
    pose({ dt, beakOpen, shut, stride, phase, air, beat, step }) {
      eyes.forEach((e) => (e.scale.y = tall * U * Math.min(shut, 1.15)));
      nose.position.y = noseAt + beakOpen * 5 * U;
      // Ears follow a moment later
      const want = air * 0.3 + Math.abs(step) * 0.1 * stride + beakOpen * 0.18;
      flopV += ((want - flop) * 190 - flopV * 11) * dt; flop = clamp(flop + flopV * dt, -0.5, 0.6);
      ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.z = earAt[i] - s * (flop + beat * 0.25); e.rotation.x = -flop * 0.5; });
      feet.forEach((f, i) => {
        const a = phase + (i ? 0 : Math.PI);
        f.position.y = feetAt[i].y + Math.max(0, Math.sin(a)) * 0.2 * stride + air * 0.04;
        f.position.z = feetAt[i].z + (Math.cos(a) * 24 * stride - air * 26) * U;
        f.rotation.x = air * 0.5 - Math.max(0, Math.sin(a)) * 0.3 * stride;
      });
      patch.opacity = 0.75 * (1 - air) * (1 - Math.min(1, stride) * 0.4);
      return { lift: 0 };
    },
  };
}
const eyeBall = new THREE.SphereGeometry(1, 28, 20);
const eyePair = (add, face, mat, [x, y, z], [w, h, d], turn, roll = 0) => both((s) => { const e = add(eyeBall, mat, [s * x, y, z], face); e.scale.set(w * U, h * U, d * U); e.rotation.set(-0.06, s * turn, s * roll, "YXZ"); return e; });
const pawGeo = (w, h, d) => mould((v) => { v.set(v.x * w, v.y < 0 ? -Math.pow(-v.y, 0.75) * h * 0.62 : v.y * h * 1.12, v.z * d); }, 40, 28);

export const bunny = () => critter({
  cut: 178, heart: 175, size: [[111, 72, 244], [136, 82, 86]],
  rows: [[331, 0, 0, 0], [326, 42, 48, 30], [318, 66, 78, 48], [310, 79, 93, 58], [302, 89, 103, 67], [290, 99.5, 114, 78], [278, 107, 121, 86], [266, 113, 126, 92], [254, 118, 131, 96], [242, 122, 135, 100], [230, 125, 139, 102], [218, 127, 142, 104], [206, 127, 142, 105], [194, 125, 139, 108], [182, 122, 131, 111], [170, 122, 121, 116], [158, 125, 118, 122], [146, 131, 119, 128], [134, 136, 122, 132], [122, 140, 125, 136], [110, 143, 128, 138], [98, 146, 130, 139], [86, 147, 131, 139], [74, 147, 132, 138], [62, 146, 131, 136], [50, 143, 129, 133], [38, 138, 125, 129], [26, 130, 118, 121], [14, 115, 105, 107], [5, 88, 80, 82], [0, 62, 56, 58]],
  limbs: both((s) => [capsule(V(s * 98, 144, 65), V(s * 64, 109, 115), 28, 25), 9]).concat(both((s) => [capsule(V(s * 97, 56, 56), V(s * 96, 46, 92), 43, 38), 16])),
  paint: `${limbPaint} ${blush(84, 218, 106, 20, 14, 0.55)} { float x = abs(P.x), line = 210. + 6.5 * pow(max(0., 1. - x / 10.), 2.) + 1.5 * pow(x / 14., 4.), m = smoothstep(2.1, 1., abs(P.y - line)) * smoothstep(15., 13., x) * step(0., P.z); a = mix(a, vec3(66., 54., 42.), m); b = mix(b, vec3(170., 140., 100.), m); z = mix(z, vec3(38., 37., 33.), m); }
    { float m = smoothstep(2., 1., abs(P.x)) * step(216., P.y) * step(P.y, 228.) * step(0., P.z); a = mix(a, vec3(66., 54., 42.), m); b = mix(b, vec3(170., 140., 100.), m); z = mix(z, vec3(38., 37., 33.), m); }
    { float neck_ = exp(-pow((P.y - 178.) / 12., 2.)) * smoothstep(-20., 60., P.z); a = mix(a, vec3(236., 204., 140.), neck_ * .5); z *= 1. - .09 * neck_; }`,
  build({ add, body, face, root, trunk, material, eye }) {
    const soft = material(softPaint), paw = material(softPaint + toes(11)), earM = material(`${softPaint} float t = smoothstep(6., 50., P.y), in_ = smoothstep(.2, .8, vLimb);
      a = mix(vec3(244., 220., 172.), vec3(200., 181., 158.), t); a = mix(a, vec3(201., 172., 149.), in_ * .9); b = mix(vec3(250., 232., 190.), vec3(211., 194., 170.), t); b = mix(b, vec3(210., 182., 154.), in_ * .9); z = mix(vec3(150., 143., 130.), vec3(184., 177., 165.), smoothstep(.2, .7, w)); z = mix(z, vec3(178., 159., 146.), in_ * .9);`, true);
    const eyes = eyePair(add, face, eye(false), [55, 249, body.front(55, 249) - 1], [11, 16.5, 5], 0.4);
    const nose = add(mould((v) => { const { x, y, z } = v; v.set(x * 14.5 * (0.72 + 0.28 * y), y * 8.5, z * 7); }), eye(false), [0, 229, body.front(0, 229) + 2], face);
    const earG = ear({ w: 38, h: 78, d: 21, base: 0.76, hollow: 17 }), ears = both((s) => { const e = add(earG, earM, [s * 56, 296, 2], face); e.rotation.set(0, s * 0.12, -s * 0.17); return e; });
    add(mould((v) => { const l = 34 + 0.8 * Math.sin(v.x * 7 + 1) * Math.sin(v.y * 7) * Math.sin(v.z * 7 + 2); v.multiplyScalar(l); }), soft, [0, 76, -140]);
    const feet = both((s) => { const f = add(pawGeo(35, 25, 40), paw, [s * 97, 16, 106], root); f.rotation.y = s * 0.1; return f; });
    return { eyes, tall: 16.5, ears, feet, nose };
  },
});

export const panda = () => critter({
  cut: 186, heart: 178, size: [[124, 88, 247], [150, 104, 104]],
  rows: [[345, 0, 0, 0], [340, 42, 62, 34], [336, 56, 72, 44], [328, 73, 88, 62], [316, 91, 102, 79], [306, 102, 111, 88], [294, 112, 119, 99], [282, 120, 124, 107], [270, 126, 129, 113], [258, 132, 134, 118], [246, 136, 139, 122], [234, 139, 143, 126], [222, 141, 145, 129], [210, 142, 145, 134], [198, 142, 141, 138], [186, 143, 133, 143], [174, 145, 123, 148], [162, 149, 120, 153], [150, 154, 122, 156], [138, 159, 126, 159], [126, 162, 129, 161], [114, 164, 133, 162], [102, 165, 136, 162], [90, 166, 138, 162], [78, 166, 139, 160], [66, 165, 139, 157], [54, 161, 137, 153], [42, 156, 133, 147], [30, 146, 127, 138], [18, 133, 117, 125], [8, 110, 98, 104], [0, 74, 66, 70]],
  limbs: both((s) => [capsule(V(s * 122, 166, -14), V(s * 121, 143, 62), 28, 29), 12, 1]).concat(both((s) => [capsule(V(s * 121, 143, 62), V(s * 58, 116, 119), 29, 25), 9, 1]), [[egg(V(0, 217, 128), V(38, 20, 25)), 24, 0]]),
  paint: `{ vec2 q = vec2(abs(P.x), P.y) - vec2(62., 247.); q = mat2(.83, -.56, .56, .83) * q; q /= vec2(27.5, 36.); float patch_ = smoothstep(1.03, .99, length(q)) * step(0., P.z), wide = fwidth(P.y);
      float hi = 195. - .225 * P.z, lo = 158. - .17 * P.z, band = smoothstep(hi + 1., hi - 1., P.y) * smoothstep(lo - 1., lo + 1., P.y);
      ${blush(101, 211, 102, 17, 13, 0.62)} ${smile(213, 10, 6, 1, 0.45)}
      { float chin = exp(-pow((P.y - 178.) / 10., 2.)) * smoothstep(0., 60., P.z); a = mix(a, vec3(236., 204., 140.), chin * .5); z *= 1. - .1 * chin; }
      float dark_ = max(max(patch_, band), smoothstep(.45, .55, vLimb) * step(-80., P.z)); vec3 a0 = a, b0 = b, z0 = z; ${blackPaint}
      { vec2 k = vec2(abs(P.x) - 47., P.y - 113.); float dents = exp(-pow((k.y + k.x * .3 - 7.) / 1.6, 2.)) + exp(-pow((k.y + k.x * .3 + 6.) / 1.6, 2.)); dents *= smoothstep(12., 0., abs(k.x)) * smoothstep(110., 128., P.z); z *= 1. - .45 * dents; a *= 1. - .4 * dents; b *= 1. - .2 * dents; }
      a = mix(a0, a, dark_); b = mix(b0, b, dark_); z = mix(z0, z, dark_); }`,
  build({ add, body, face, root, material, eye }) {
    const black = material(blackPaint), earM = material(`${blackPaint} { float in_ = smoothstep(.3, .9, vLimb); a *= 1. - .3 * in_; z *= 1. - .3 * in_; b *= 1. - .12 * in_; }`, true);
    const sole = material(`${blackPaint} { float m = smoothstep(20., 18.5, length((P.xy - vec2(0., -11.)) * vec2(1., 1.08))); vec2 q = vec2(abs(P.x), P.y);
      m = max(m, smoothstep(8.4, 7., length((q - vec2(10., 24.)) * vec2(1.15, .9)))); m = max(m, smoothstep(8.2, 6.8, length((q - vec2(27., 11.)) * vec2(1.15, .9)))); m *= smoothstep(6., 12., P.z);
      a = mix(a, vec3(68., 61., 53.), m); b = mix(b, vec3(118., 96., 73.), m); z = mix(z, vec3(56., 56., 52.), m); }`);
    const eyes = eyePair(add, face, eye(true), [53, 248, body.front(53, 248) - 1], [11.5, 11.5, 7], 0.36);
    const nose = add(mould((v) => { const { x, y, z } = v; v.set(x * 15 * (0.8 + 0.2 * y), y * 8, z * 8); }), eye(false), [0, 235, 150], face);
    const earG = ear({ w: 35, h: 35, d: 17, base: 0.92, hollow: 14, wide: 0.66, high: 0.62 }), ears = both((s) => { const e = add(earG, earM, [s * 82, 288, 8], face); e.rotation.set(0, s * 0.35, -s * 0.42); return e; });
    add(mould((v) => v.multiplyScalar(30)), material(tailPaint()), [0, 48, -146]);
    const legG = mould((v) => { const t = v.z; v.set(v.x * 50, v.y * 48, t * 64); }, 40, 30), footG = mould((v) => { const { x, y, z } = v, bump = y > 0.2 ? 2.4 * Math.cos(Math.atan2(x, y) * 7) * Math.max(0, z + 0.2) : 0; v.set(x * 42 + x * bump, y * (45 + bump), Math.sign(z) * Math.abs(z) ** 0.75 * 21); }, 64, 48);
    const feet = both((s) => { const f = new THREE.Group(); f.position.set(s * 113 * U, 41 * U, 92 * U); f.rotation.y = s * 0.12; root.add(f); add(legG, black, [s * -5, 5, -6], f); add(footG, sole, [0, 0, 44], f).rotation.x = -0.06; return f; });
    return { eyes, tall: 11.5, ears, feet, nose };
  },
});

export const capybara = () => critter({
  cut: 172, heart: 188, size: [[121, 92, 242], [146, 110, 108]], tan: true,
  rows: [[345, 0, 0, 0], [341, 38, 40, 22], [334, 62, 70, 40], [326, 80, 98, 56], [314, 97, 126, 74], [302, 106, 143, 86, 2.1], [290, 113, 155, 96, 2.3], [278, 120, 165, 103, 2.5], [266, 125, 171, 109, 2.6], [254, 130, 174, 114, 2.7], [242, 133, 175, 119, 2.7], [230, 136, 175, 124, 2.7], [218, 137.5, 174, 128, 2.7], [206, 139.5, 170, 133, 2.6], [194, 142.5, 163, 138, 2.5], [182, 145.5, 151, 143, 2.3], [170, 149, 136, 148, 2.1], [158, 152.5, 127, 152], [146, 156, 124, 155], [134, 159, 125, 158], [122, 161, 128, 160], [110, 162, 131, 161], [98, 163, 133, 161], [86, 162, 134, 160], [74, 161, 135, 158], [62, 158, 134, 155], [50, 154, 133, 150], [38, 148, 129, 143], [26, 138, 122, 132], [14, 122, 108, 114], [6, 96, 84, 90], [0, 66, 58, 62]],
  limbs: both((s) => [capsule(V(s * 104, 141, 62), V(s * 67, 101, 116), 31, 27), 9]).concat(both((s) => [capsule(V(s * 103, 52, 54), V(s * 101, 40, 98), 44, 34), 17])),
  paint: `${limbPaint}
    { float chin = exp(-pow((P.y - 176.) / 13., 2.)) * smoothstep(20., 90., P.z); a = mix(a, vec3(228., 190., 122.), chin * .55); z *= 1. - .11 * chin; }
    { vec2 q = abs((P.xy - vec2(0., 231.)) / vec2(64., 52.)); float e = pow(pow(q.x, 3.) + pow(q.y, 3.), 1. / 3.), pad = smoothstep(1.012, .992, e) * smoothstep(60., 90., P.z), lip = smoothstep(.86, 1., e);
      vec3 a0 = a, b0 = b, z0 = z; ${brownPaint}
      float hi = smoothstep(180., 285., P.y); a = mix(vec3(119., 70., 37.), vec3(170., 114., 77.), hi); b = mix(vec3(138., 84., 46.), vec3(184., 130., 92.), hi); z = mix(vec3(74., 43., 26.), vec3(144., 99., 74.), hi);
      a *= 1. - .22 * lip * (1. - hi); z *= 1. - .3 * lip * (1. - hi); b *= 1. - .15 * lip * (1. - hi);
      vec2 g1 = vec2(abs(P.x), P.y) - vec2(0., 238.); float t = clamp(dot(g1, vec2(23., 18.)) / 853., 0., 1.), arm = length(g1 - vec2(23., 18.) * t), stem = length(vec2(P.x, P.y - clamp(P.y, 198., 238.))), cut_ = smoothstep(4.4, 2.2, min(arm, stem)), glow_ = smoothstep(6.4, 4.2, min(arm, stem)) - cut_;
      a = a * (1. - .3 * cut_) + 14. * glow_; b = b * (1. - .24 * cut_) + 12. * glow_; z = z * (1. - .42 * cut_) + 16. * glow_;
      a = mix(a0, a, pad); b = mix(b0, b, pad); z = mix(z0, z, pad); }`,
  build({ add, body, face, root, trunk, material, eye }) {
    const claws = (gap) => `${brownPaint} { float t = exp(-pow((abs(P.x) - ${gap}.) / 1.8, 2.)) * smoothstep(8., 18., P.z) * smoothstep(12., 2., P.y); a *= 1. - .2 * t; b *= 1. - .14 * t; z *= 1. - .24 * t; }`;
    const paw = material(claws(9)), hand = material(claws(6)), earM = material(`${brownPaint} { float in_ = smoothstep(.2, .9, vLimb); a *= 1. - .22 * in_; b *= 1. - .1 * in_; z *= 1. - .28 * in_; }`, true);
    const eyes = eyePair(add, face, eye(false), [112, 275, 82], [16, 8.5, 6], 1.12);
    const nose = new THREE.Group(); face.add(nose);
    const earG = ear({ w: 27, h: 31, d: 17, base: 0.85, hollow: 13, wide: 0.6, high: 0.62 }), ears = both((s) => { const e = add(earG, earM, [s * 81, 300, -4], face); e.rotation.set(0, s * 0.5, -s * 0.36); return e; });
    add(mould((v) => v.multiplyScalar(29)), material(tailPaint(true)), [0, 48, -148]);
    const handG = mould((v) => { v.set(v.x * (20 - 4 * v.y), v.y * 24, v.z * 18); }, 32, 24);
    both((s) => { const h = add(handG, hand, [s * 55, 90, 122], trunk); h.rotation.set(-0.35, s * 0.25, s * -0.85); });
    const feet = both((s) => { const f = add(pawGeo(28, 18, 28), paw, [s * 101, 11, 127], root); f.rotation.y = s * 0.1; return f; });
    return { eyes, tall: 7, ears, feet, nose };
  },
});
