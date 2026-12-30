import * as THREE from "three";
import { part } from "../core/slots.js";
import { life, alive } from "../render/alive.js";
import { maps } from "../render/skins.js";
import { glassLight, glassLook, LIGHT } from "./spill.js";
import { tag } from "./labels.js";
import { noShadow, shadowEgg, mat, place, turn, box, cyl, ball, donut, lathe, tube, paint, write, dice, HAND } from "./kit.js";

// Glass, what is in it, and the three specimen jars.
// The glass is a trick: it catches and mirrors the duck's light but does not really bend what is behind it. Real bending would draw the bench twice.
const PI = Math.PI, keep = (o, name) => { o.userData.keep = true; if (name) o.name = name; return o; };
export { life };
export const clear = () => { const m = glassLook(); m.uniforms.egg0.value = 0.22; m.side = THREE.DoubleSide; return m; };
export const pour = (m, order) => { m.material.userData.order = m.renderOrder = order; return m; }; // liquid is drawn before the glass around it

// Liquid: only as bright as the duck makes it. thick = how much of it you look through, top = a second colour floating on the first above split
export function fluid({ color, top = color, split = 9, dense = 0.35, thick = 4, shine = 1, specks = 1, clots = 0 }) {
  return new THREE.ShaderMaterial({
    uniforms: { ...glassLight, ...life, grime: maps.grime, fade: { value: 1 }, tint: { value: new THREE.Color(color) }, tint2: { value: new THREE.Color(top) }, how: { value: new THREE.Vector4(dense, thick, shine, specks) }, layer: { value: new THREE.Vector2(split, clots) } },
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: "varying vec3 vP, vN, vO; varying vec3 vI; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vO = position; vN = mat3(modelMatrix) * normal; vI = transpose(mat3(modelMatrix)) * (w.xyz - cameraPosition); gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `${LIGHT} uniform sampler2D grime; uniform vec3 tint, tint2; uniform vec4 how; uniform vec2 layer; uniform float t, room, fade; varying vec3 vP, vN, vO, vI;
      float rand(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
      void main(){
        vec3 V = normalize(cameraPosition - vP), N = normalize(vN), D = normalize(vI);
        float deep = how.y * max(dot(N, V), .08), cloudy = 0., seen = 0., lit = 0.;
        for (int i = 0; i < 4; i ++) { // look a little way in
          float s = (float(i) + .5) / 4. * deep * .55; vec3 q = vO + D * s, w = vP - V * s;
          lit += reachOf(length(lampAt - w)) * .25;
          cloudy += (texture2D(grime, q.xy * .07 + vec2(t * .004, -t * .006) + q.z * .11).r + texture2D(grime, q.zy * .19 - t * .003).r) * .125;
          vec3 c = q * 4.5 + vec3(sin(t * .13 + q.y), t * .05, cos(t * .11)) * 1.; vec3 id = floor(c); float r = rand(id);
          seen += step(.93, r) * smoothstep(.2 + r * .12, .05, length(fract(c) - .5)) * how.w;
        }
        float upper = smoothstep(-.12, .12, vO.y - layer.x + (cloudy - .5) * .5);
        vec3 body = mix(tint, tint2, upper);
        float clot = layer.y * smoothstep(.5, .62, texture2D(grime, vO.xz * .23 + vO.y * .17).r) * (1. - smoothstep(layer.x * .1, layer.x * .7, vO.y));
        body *= 1. - clot * .75;
        float a = 1. - exp(-how.x * deep * (.6 + cloudy)); a = clamp(a + clot * .4, 0., 1.);
        vec3 L = normalize(lampAt - vP); float wrap = .45 + .55 * max(dot(N, L), 0.), through = pow(max(dot(-V, L), 0.), 3.) * 1.5;
        vec3 c = body * lampColor * lit * (wrap + through) * (.55 + cloudy * .9) * how.z * .16 * a;
        c += body * room * .35 * a + body * .012 * a * how.z;
        c += (body * .6 + .25) * lampColor * lit * seen * .07;
        c += lampColor * reachOf(length(lampAt - vP)) * pow(max(dot(N, normalize(L + V)), 0.), 220.) * .5;
        gl_FragColor = vec4(min(c, vec3(4.)), a) * fade;
      }`,
  });
}
export const LIQUIDS = {
  blood: { color: "#5c0201", top: "#6e1508", dense: 2.6, thick: 4, shine: 1.1, specks: 0, clots: 1 }, green: { color: "#4d6a12", top: "#8a9a2a", dense: 0.75, thick: 3.4, shine: 1.1, specks: 1.4, clots: 0.6 },
  bruise: { color: "#3a1240", top: "#7a3a5c", dense: 1, thick: 3.4, shine: 1.2, specks: 1.2, clots: 0.8 }, bile: { color: "#8a7410", top: "#c0a83a", dense: 0.6, thick: 3, shine: 1.1, specks: 1.6, clots: 0.5 },
};

const steel = mat("#b5b8ba", 0.26, { metalness: 0.9, kind: "metal" }), brass = mat("#a9843a", 0.36, { metalness: 0.8, kind: "metal" }), cork = mat("#a87a48", 0.95, { kind: "clay" }), string = mat("#cdc4ae", 0.95, { kind: "cloth" }), wood = mat("#6e4426", 0.75, { kind: "card" });
const wetBlood = mat("#6a0504", 0.1, { clearcoat: 1, clearcoatRoughness: 0.05 }), rubber = mat("#7a3a2a", 0.85, { kind: "rubber" });
const skin = (rough = 0.35, kind = "flesh") => mat("#ffffff", rough, { vertexColors: true, kind });
// One sculpted piece, made as high as you ask, standing on y = 0
export function sculpt(name, high, look, wide = 1) {
  const g = part(name); if (!g) return new THREE.Group();
  g.computeBoundingBox(); const b = g.boundingBox, k = high / (b.max.y - b.min.y), m = new THREE.Mesh(g, look), out = new THREE.Group();
  if (!g.attributes.edge) g.setAttribute("edge", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
  m.scale.set(k * wide, k, k * wide); m.position.set(-(b.min.x + b.max.x) / 2 * k * wide, -b.min.y * k, -(b.min.z + b.max.z) / 2 * k * wide); m.userData.keep = true;
  return keep(out.add(m));
}

// An eyeball that looks towards +z. The picture is painted from the pupil outwards
const eyes = {};
export function eyeball(r, color = "#6b7d2c", sick = 1) {
  const map = eyes[color] ??= paint(512, 512, (c, w, h) => {
    const rnd = dice(color.length + color.charCodeAt(2)), row = (k) => k * h; // 0 = middle of the pupil, 1 = the back
    const g = c.createLinearGradient(0, 0, 0, h); for (const [at, col] of [[0, "#e9e0d2"], [0.3, "#efe6da"], [0.5, "#d9b9a6"], [0.75, "#a8483c"], [1, "#5a0d0c"]]) g.addColorStop(at, col); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.lineCap = "round";
    for (let i = 0; i < 60; i++) { let x = rnd() * w, y = h, a = 0; const thin = rnd(); c.strokeStyle = `rgba(${130 + rnd() * 50 | 0},8,10,${0.35 + rnd() * 0.5})`; c.beginPath(); c.moveTo(x, y); const end = row(0.24 + rnd() * 0.3); while (y > end) { a += (rnd() - 0.5) * 1.1; a *= 0.85; x += Math.sin(a) * 11; y -= 7; c.lineTo(x, y); } c.lineWidth = 1 + thin * 2.6; c.stroke(); }
    const iris = c.createLinearGradient(0, 0, 0, row(0.21)); iris.addColorStop(0.35, "#1a0f06"); iris.addColorStop(0.5, color); iris.addColorStop(0.85, color); iris.addColorStop(1, "#120d08"); c.fillStyle = iris; c.fillRect(0, 0, w, row(0.21));
    for (let i = 0; i < 260; i++) { const x = rnd() * w; c.strokeStyle = rnd() < 0.5 ? "rgba(255,235,160,.22)" : "rgba(10,5,0,.35)"; c.lineWidth = 1 + rnd(); c.beginPath(); c.moveTo(x, row(0.09)); c.lineTo(x + (rnd() - 0.5) * 10, row(0.13 + rnd() * 0.07)); c.stroke(); }
    const edge = c.createLinearGradient(0, row(0.19), 0, row(0.25)); edge.addColorStop(0, "rgba(20,14,10,.9)"); edge.addColorStop(1, "rgba(120,90,80,0)"); c.fillStyle = edge; c.fillRect(0, row(0.19), w, row(0.06));
    c.fillStyle = "#040202"; c.fillRect(0, 0, w, row(0.092));
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28).rotateX(PI / 2), mat("#ffffff", 0.16, { map, clearcoat: 1, clearcoatRoughness: 0.03 }));
  m.userData.keep = true;
  return keep(new THREE.Group().add(m), "eye");
}
export const standing = (r, h, y = 0.15) => new THREE.CylinderGeometry(r, r, h, 56).translate(0, y + h / 2, 0);
export const jars = {
  // Image 2: two eyes in a small corked bottle
  eyeJar([w, h], { art } = {}) {
    const r = w / 2, e = r * 0.74, a = eyeball(e, "#5f6f26"), b = eyeball(e * 1.03, "#8a2414"); // the green one on top, the red one below
    a.position.set(-0.12, h * 0.6, 0.02); b.position.set(0.12, h * 0.285, 0.05); a.userData.off = [0.5, -0.25]; b.userData.off = [-0.2, 0.1]; a.name = b.name = "look";
    const g = clear(), cap = lathe([[0, h * 0.86], [r * 0.7, h * 0.86], [r * 0.84, h * 0.985], [r * 0.82, h], [0, h]], cork);
    return [a, b, cap,
      pour(new THREE.Mesh(standing(r * 0.93, h * 0.1, 0.12), fluid({ ...LIQUIDS.blood, thick: 3 })), 2),
      pour(lathe([[0, 0.03], [r * 0.9, 0.03], [r, 0.14], [r, h * 0.7], [r * 0.95, h * 0.76], [r * 0.8, h * 0.79], [r * 0.8, h * 0.84], [r * 0.92, h * 0.85], [r * 0.92, h * 0.91], [r * 0.82, h * 0.92]], g), 3),
      turn(place(donut(r * 0.84, 0.035, string), 0, h * 0.815, 0), PI / 2), tube([[r * 0.6, h * 0.815, r * 0.6], [r * 0.9, h * 0.8, r * 0.9], [r * 1.02, h * 0.74, r * 1.02]], 0.03, string, 16), turn(place(tag("eye-jar", art), r * 0.98, h * 0.6, r * 1.04), -0.1, 0.75, 0.2),
      tube([[r * 0.1, h * 0.91, r * 0.86], [r * 0.13, h * 0.85, r * 0.95], [r * 0.12, h * 0.76, r * 0.97], [r * 0.13, h * 0.6, r * 1.02]], 0.11, wetBlood, 24), place(ball(0.17, wetBlood, 16), r * 0.13, h * 0.59, r * 1.0)];
  },
  // Image 3: one of your own
  duckJar([w, h], { art } = {}) {
    const r = w / 2, d = sculpt("duck", h * 0.58, skin(0.55, "eraser"), 1.08), g = clear();
    d.position.y = h * 0.17; d.name = "drift"; d.rotation.set(0.12, 0.35, -0.1);
    const ribs = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.93, h * 0.09, 72, 1).translate(0, h * 0.945, 0), brass), n = ribs.geometry.attributes.position; for (let i = 0; i < n.count; i++) { const a = Math.atan2(n.getZ(i), n.getX(i)), k = 1 + (Math.hypot(n.getX(i), n.getZ(i)) > r * 0.5 ? 0.018 * Math.sign(Math.sin(a * 36)) : 0); n.setX(i, n.getX(i) * k); n.setZ(i, n.getZ(i) * k); } ribs.geometry.computeVertexNormals();
    return [d, ribs, place(donut(r * 0.91, 0.07, brass).rotateX(PI / 2), 0, h * 0.99, 0), place(donut(r * 0.95, 0.06, brass).rotateX(PI / 2), 0, h * 0.9, 0),
      pour(new THREE.Mesh(standing(r * 0.92, h * 0.7, 0.18), fluid({ color: "#2fae1c", dense: 0.13, thick: 4, shine: 2.8, specks: 2 })), 2),
      pour(lathe([[0, 0.03], [r * 0.88, 0.03], [r, 0.3], [r, h * 0.72], [r * 0.94, h * 0.8], [r * 0.84, h * 0.86], [r * 0.84, h * 0.93]], g), 3),
      tube([[r * 0.7, h * 0.86, r * 0.52], [r * 0.86, h * 0.8, r * 0.64], [r * 0.88, h * 0.72, r * 0.64]], 0.03, string, 16), turn(place(tag("duck-jar", art, 1.25, 1.9), r * 0.86, h * 0.57, r * 0.66), -0.06, 0.92, 0.1)];
  },
};

const slime = (color, rough = 0.12) => mat(color, rough, { clearcoat: 1, clearcoatRoughness: 0.08, kind: "flesh" });
const thread = (seed, r, y0, y1, m) => { const d = dice(seed), x = (d() - 0.5) * r, z = (d() - 0.5) * r; return tube(Array.from({ length: 5 }, (_, i) => [x + (d() - 0.5) * r * 0.9, y0 + (y1 - y0) * i / 4, z + (d() - 0.5) * r * 0.9]), 0.04, m, 24); };
export const glassware = {
  // A flask with a skin growing on what is in it
  flask([w, h], { fill = "blood" } = {}) {
    const g = clear(), o = LIQUIDS[fill], a = h * 0.42, R = (y) => w * (0.47 - 0.33 * (y / h) / 0.72);
    return [pour(lathe([[0, 0.12], [w * 0.44, 0.12], [w * 0.455, 0.3], [R(a), a], [0, a]], fluid({ ...o, split: h * 0.34 })), 2), pour(lathe([[0, 0.04], [w * 0.45, 0.04], [w / 2, 0.28], [w * 0.15, h * 0.72], [w * 0.15, h * 0.95], [w * 0.2, h]], g), 3), ...(fill === "blood" ? [] : [membrane(R(a) * 0.98, a)])];
  },
  beaker([w, h], { fill = "green" } = {}) {
    const o = LIQUIDS[fill], a = h * 0.6, m = slime("#5a6a2c");
    return [thread(4, w * 0.6, 0.3, a, m), thread(9, w * 0.6, 0.3, a, m), pour(new THREE.Mesh(standing(w * 0.46, a - 0.12, 0.12), fluid({ ...o, split: a * 0.7 })), 2), pour(lathe([[0, 0.04], [w * 0.46, 0.04], [w / 2, 0.18], [w / 2, h * 0.97], [w * 0.55, h]], clear()), 3), membrane(w * 0.45, a)];
  },
  // A round one held above the burner. Its middle is at y = 0
  globe(w, neck, fill = "bruise") {
    const r = w / 2;
    return [pour(new THREE.Mesh(new THREE.SphereGeometry(r * 0.94, 40, 24, 0, PI * 2, 1.35, PI - 1.35), fluid({ ...LIQUIDS[fill], thick: w * 1.2, split: 0.1 })), 2), place(membrane(r * 0.9, 0), 0, r * 0.2, 0), pour(lathe([...Array.from({ length: 22 }, (_, i) => { const a = -PI / 2 + i / 21 * (PI - 0.3); return [Math.max(0, Math.cos(a) * r), Math.sin(a) * r]; }), [w * 0.14, r + 0.1], [w * 0.14, r + neck], [w * 0.18, r + neck + 0.05]], clear()), 3)];
  },
  flaskDown([w, l]) {
    const g = clear(), lying = new THREE.Group().add(pour(lathe([[0, 0.04], [w * 0.45, 0.04], [w / 2, 0.28], [w * 0.15, l * 0.72], [w * 0.15, l * 0.95], [w * 0.2, l]], g), 3));
    const pool = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), fluid({ ...LIQUIDS.blood, thick: 2 })); pool.scale.set(l * 0.3, w * 0.13, w * 0.33); // what is left in it
    return [turn(place(lying, -l / 2, w / 2, 0), 0, 0, -PI / 2 - 0.2), pour(place(pool, -l * 0.22, w * 0.14, 0), 2)];
  },
  // Image 4: a wooden rack. Some of what was in the tubes has grown out
  tubeRack([w, h, d]) {
    const at = (i) => -w / 2 + 1.15 + i * (w - 2.3) / 7, g = clear(), out = [place(box(w, 0.3, d, wood, 0.05), 0, 0.2, 0), ...[-1, 1].map((s) => place(box(0.35, h * 0.9, d, wood, 0.05), s * (w / 2 - 0.17), h * 0.45, 0)), ...[-1, 1].map((s) => place(box(w, 0.28, d * 0.27, wood, 0.05), 0, h * 0.68, s * d * 0.36)), place(box(w, 0.18, d * 0.5, wood, 0.04), 0, h * 0.68, 0)];
    const fills = ["blood", "bile", "blood", "green", "bruise", null, "blood", "green"], look = Object.fromEntries(Object.entries(LIQUIDS).map(([k, v]) => [k, fluid({ ...v, thick: 1.6, dense: v.dense * 1.6, split: 1.6 })]));
    fills.forEach((f, i) => { if (!f) return; const high = 0.9 + (i * 7 % 5) * 0.32; out.push(pour(place(new THREE.Mesh(new THREE.CapsuleGeometry(0.36, high, 6, 20), look[f]), at(i), 0.75 + high / 2, 0), 2), pour(place(lathe([[0, 0], [0.24, 0.07], [0.42, 0.42], [0.42, h - 0.4], [0.5, h - 0.34]], g), at(i), 0.36, 0), 3)); });
    // What grew out of three of them (art/lab/pods.py). pod = full of holes, soft = the same without holes, for "reduce trypophobia"
    const breathe = (n) => alive(mat("#ffffff", 0.24, { vertexColors: true, kind: "hatchSkin", clearcoat: 1, clearcoatRoughness: 0.1 }), "pod", { beat: { value: n * 2.1, type: "float" } }, "{ float k = sin(t * 1.15 + beat + position.y * 1.6) * .5 + sin(t * .7 + beat * 2. + position.x * 3.) * .5; transformed += objectNormal * k * .032 * smoothstep(-.4, .6, position.y); transformed.xz *= 1. + .02 * sin(t * 1.15 + beat); }");
    [[3, 1, 0.4], [4, 2, -0.3], [7, 3, 2.2]].forEach(([i, n, a]) => { for (const kind of ["pod", "soft"]) { const g = part(kind + n); if (!g) continue; if (!g.attributes.edge) g.setAttribute("edge", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); const m = turn(place(new THREE.Mesh(g, breathe(n)), at(i), h + 0.02, 0), 0, a, 0); m.name = kind; m.userData.keep = true; m.visible = kind === "pod"; out.push(noShadow(m)); if (kind === "pod") out.push(shadowEgg(at(i), h + 1.3, 0, [1, 1.1, 1])); } });
    { const g = clear(); out.push(pour(place(lathe([[0, 0], [0.24, 0.07], [0.42, 0.42], [0.42, h - 0.4], [0.5, h - 0.34]], g), at(3), 0.36, 0), 3)); }
    const ooze = mat("#b9a56a", 0.05, { clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.8 }); // slime, in strings that end in a drop
    for (const [i, x, long] of [[3, 0.3, 1.5], [3, -0.32, 0.9], [4, 0.5, 2.1], [4, -0.2, 1.2], [7, -0.35, 1.7], [7, 0.2, 0.8]]) { const z = 0.42 + Math.abs(x) * 0.2, y = h + 0.1; out.push(tube([[at(i) + x * 0.8, y + 0.15, z - 0.14], [at(i) + x, y - 0.2, z + 0.06], [at(i) + x, y - long, z + 0.05]], 0.035, ooze, 14)); const b = ball(0.085, ooze, 12); b.scale.y = 1.5; out.push(place(b, at(i) + x, y - long, z + 0.05)); }
    return [...out, turn(place(cyl(0.3, 0.38, 0.6, rubber), at(5), 0.66, d * 0.2), 1.3)];
  },
  petriDish([w, h]) { const g = clear(), r = w / 2; return [pour(lathe([[0, 0.05], [r * 0.98, 0.05], [r, 0.12], [r, h], [r * 0.965, h], [r * 0.965, 0.15]], g), 4), pour(turn(place(lathe([[0, 0.5], [r * 1.02, 0.5], [r * 1.04, 0.45], [r * 1.04, 0], [r * 1.02, 0]], g), r * 1.05, 0.85, -r * 0.95), 0.18, 0, -0.32), 4)]; }, // the lid was pushed off
};
function membrane(r, y) { // a skin on the liquid, with something pushing from below
  const g = new THREE.CircleGeometry(r, 40, 0, PI * 2).rotateX(-PI / 2), m = slime("#8a6a4a", 0.28), lumps = [place(new THREE.Mesh(g, m), 0, 0, 0)], d = dice(Math.round(r * 100));
  for (let i = 0; i < 7; i++) { const a = d() * 7, k = d() * r * 0.7, b = ball(r * (0.12 + d() * 0.16), m, 14); b.scale.y = 0.45; lumps.push(place(b, Math.cos(a) * k, 0, Math.sin(a) * k)); }
  return place(new THREE.Group().add(...lumps), 0, y, 0);
}
