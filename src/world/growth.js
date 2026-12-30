import * as THREE from "three";
import { config } from "../config.js";
import { maps } from "../render/skins.js";
import { alive } from "../render/alive.js";
import { glassLight } from "./spill.js";
import { life, eyeball } from "./vessels.js";
import { dice, mat } from "./kit.js";

// What got out of the petri dish (image 4). It breathes, creeps, bubbles, spits, swims, and looks at you.
// The colonies are painted once on two small pictures. All movement happens in the shader. Numbers in config.bench.growth.
const TAU = Math.PI * 2, W = 24, D = 18, PW = 640, PH = 480;
const v = new THREE.Vector3(), o = new THREE.Object3D();
const COL = { teal: ["#c9c8ac", "#2f7a80", "#143a44", "#6fa8a0", "#b8a878"], sky: ["#cfc8ac", "#54888c", "#a8b8a4", "#1f4c56", "#7aa49c"], pink: ["#c98a90", "#a8586a", "#d0a49c", "#8a3a4c"], gold: ["#a87a24", "#c49a3c", "#7a4a10", "#b8903a"], mould: ["#6f8f7a", "#a9b896", "#4a6a60", "#c0c6a4"], magenta: ["#a8305c", "#c4607c", "#5a1030", "#cf9aa4"] };

function colonies(rnd) {
  const list = [], names = ["teal", "mould", "sky", "pink", "gold", "mould", "teal", "magenta"];
  for (let i = 0; i < 15; i++) { const a = rnd() * TAU, k = Math.sqrt(rnd()) * 2.7; list.push({ x: Math.cos(a) * k, z: Math.sin(a) * k, r: 0.35 + rnd() * 0.75, kind: names[i % 8], p: rnd() }); } // in the dish
  for (let i = 0; i < 46; i++) { const a = i * 2.4 + rnd(), far = rnd() ** 1.3, k = 3.7 + far * 6.6; list.push({ x: Math.cos(a) * k * 1.08, z: Math.sin(a) * k * 0.78, r: (0.35 + rnd() ** 2 * 1.5) * (1.15 - far * 0.5), kind: names[Math.floor(rnd() * 8)], p: rnd() }); }
  return list;
}
function bakeMap(list, rnd) {
  const a = new Uint8Array(PW * PH * 4), b = new Uint8Array(PW * PH * 4), rgb = Object.fromEntries(Object.entries(COL).map(([k, l]) => [k, l.map((h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; })]));
  const grid = Array.from({ length: 4096 }, rnd), noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, w = y - j, s = u * u * (3 - 2 * u), q = w * w * (3 - 2 * w), g = (m, n) => grid[((m & 63) + (n & 63) * 64)]; return (g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - q) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * q; }, fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1 + 9, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 7) * 0.2;
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) {
    const x = (i / PW - 0.5) * W, z = (j / PH - 0.5) * D, n = (j * PW + i) * 4, f = fbm(x * 0.9 + 20, z * 0.9 + 20), g = fbm(x * 3 + 40, z * 3 + 3), R = Math.hypot(x, z), an = Math.atan2(z, x);
    // Slime that ran out in fingers
    const reach = 4.1 + 3.6 * fbm(Math.cos(an) * 2.2 + 30, Math.sin(an) * 2.2 + 30) + Math.sin(an * 9 + f * 6) * 0.8, slime = R < 3.45 ? 1 : Math.max(0, Math.min(1, (reach - R) * 0.9 + (f - 0.5) * 2.2));
    let cr = 120 + g * 90, cg = 58 + g * 62, cb = 8 + g * 14, cover = slime * 0.95, high = slime * (0.12 + g * 0.16), phase = f, best = -1, ring = 0, kind = 0;
    for (const c of list) {
      const dx = x - c.x, dz = z - c.z; if (Math.abs(dx) > c.r * 1.5 || Math.abs(dz) > c.r * 1.5) continue;
      const d = Math.hypot(dx, dz) / c.r * (0.84 + f * 0.34 + (c.kind === "teal" || c.kind === "sky" ? 0 : (g - 0.5) * 0.5)); if (d >= 1 || 1 - d < best * 0.6) continue;
      best = 1 - d; const pal = rgb[c.kind], lumpy = c.kind === "pink" || c.kind === "magenta" || c.kind === "gold";
      const at = lumpy ? g * 3.99 % pal.length : Math.min(pal.length - 1.001, d * pal.length), q = Math.floor(at), h = pal[q], e = pal[(q + 1) % pal.length], m = lumpy ? 0.3 : Math.max(0, (at - q - 0.7) / 0.3);
      const dim = 0.72 + g * 0.5; cr = (h[0] + (e[0] - h[0]) * m) * dim; cg = (h[1] + (e[1] - h[1]) * m) * dim; cb = (h[2] + (e[2] - h[2]) * m) * dim;
      cover = Math.max(cover, Math.min(1, best * 5)); high = Math.sqrt(best) * (lumpy ? 0.35 + g * 0.75 : 0.38 + 0.12 * Math.sin(d * 18)) * Math.min(1.1, c.r); phase = c.p; ring = d; kind = lumpy ? 1 : 0.5;
    }
    a[n] = Math.min(255, cr); a[n + 1] = Math.min(255, cg); a[n + 2] = Math.min(255, cb); a[n + 3] = cover * 255; b[n] = Math.min(255, high * 230); b[n + 1] = phase * 255; b[n + 2] = ring * 255; b[n + 3] = kind * 255;
  }
  return [a, b].map((data, i) => { const t = new THREE.DataTexture(data, PW, PH); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (!i) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; });
}

export function createGrowth(c, level, scene, puddles = []) {
  const dish = level.props.find((p) => p.kind === "petriDish"), [X, Z] = dish.at, root = new THREE.Group(), rnd = dice(77), list = colonies(rnd), [tone, shape] = bakeMap(list, rnd);
  scene.add(root);
  // The notebook lies in the middle of all this. It grows up to the paper, never through it
  const bk = level.props.find((p) => p.kind === "fieldBook"), ba = (bk?.turn ?? 0) * Math.PI / 180, bc = Math.cos(ba), bs = Math.sin(ba), bw = bk ? bk.size[0] / 2 + 0.1 : -1, bd = bk ? bk.size[2] / 2 + 0.1 : -1, [bx, bz] = bk?.at ?? [0, 0];
  const onBook = (x, z, more = 0) => Math.abs((x - bx) * bc - (z - bz) * bs) < bw + more && Math.abs((x - bx) * bs + (z - bz) * bc) < bd + more;
  const U = { tone: { value: tone, type: "sampler2D" }, form: { value: shape, type: "sampler2D" }, middle: { value: new THREE.Vector2(X, Z), type: "vec2" }, breath: { value: c.breathe, type: "float" }, creep: { value: c.creep, type: "float" }, faint: { value: c.glow, type: "float" }, book: { value: new THREE.Vector4(bx, bz, bw, bd), type: "vec4" }, bookTurn: { value: new THREE.Vector2(bc, bs), type: "vec2" }, fuzz: { ...maps.grime, value: null, type: "sampler2D" } };
  Object.defineProperty(U.fuzz, "value", { get: () => maps.grime.value });
  // How high it stands at a spot. It swells and sinks, and flattens itself where the duck walks
  const HIGH = `vec4 cellAt = vec4(0.);
    float swell(vec2 at){ vec2 uv = (at - middle) / vec2(${W}., ${D}.) + .5; vec4 s = textureLod(form, uv, 1.); float beat = sin(t * (.9 + s.g * 1.3) + s.g * 40.); beat = beat * .5 + .5; beat *= beat;
      float near = distance(at, duck.xz) + duck.y * 2.; float shy = smoothstep(.5, 2.6, near), alarm = 1. - smoothstep(2., 6., near);
      cellAt = s; return s.r * (1. - breath * .5 + breath * beat * (1. + alarm)) * (.12 + .88 * shy) + s.r * sin(t * 3. + at.x * 5. + at.y * 4.) * .04; }`;
  const skin = alive(mat("#ffffff", 0.42, { transparent: true, clearcoat: 0.8, clearcoatRoughness: 0.18 }), "growth", U, `
    { vec2 at = (modelMatrix * vec4(position, 1.)).xz; float h = swell(at), e = .09; objectNormal = normalize(vec3(h - swell(at + vec2(e, 0.)), e * .8, h - swell(at + vec2(0., e)))); swell(at); vLife = vec4(h, cellAt.g, cellAt.b, cellAt.a); transformed.y += h * .62; vNormal = normalize(normalMatrix * objectNormal); }`, `
    { vec2 uv = (vDesk.xz - middle) / vec2(${W}., ${D}.) + .5; vec4 col = texture2D(tone, uv); vec2 q = vDesk.xz; float fz = texture2D(fuzz, q * .42).r, fine = texture2D(fuzz, q.yx * 1.7 + .3).r;
      float wave = sin(vLife.z * 26. - t * 1.5 + vLife.y * 30.) * .5 + .5, inDish = 1. - smoothstep(3.3, 3.42, length(q - middle));
      float edge = .42 + creep * .2 * sin(t * .11 + vLife.y * 20.) + (fz - .5) * .7 + (fine - .5) * .35;
      float solid = max(smoothstep(edge - .07, edge + .1, col.a), inDish); if (solid < .02) discard;
      vec2 off = q - book.xy; if (abs(off.x * bookTurn.x - off.y * bookTurn.y) < book.z && abs(off.x * bookTurn.y + off.y * bookTurn.x) < book.w) discard;
      diffuseColor.rgb = col.rgb * (.62 + fine * .8) * mix(1., .8 + wave * .45, step(.2, vLife.w));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .93, .8), smoothstep(.62, .75, fine) * .35 * step(.2, vLife.w)); // fuzz
      diffuseColor.a = solid; vLifeGlow = col.rgb * faint * (.25 + wave * step(.2, vLife.w)) * (.6 + .4 * sin(t * 1.1 + vLife.y * 30.)); }`);
  { const was = skin.onBeforeCompile; skin.onBeforeCompile = function (s) { was.call(this, s); s.vertexShader = s.vertexShader.replace("void main() {", `${HIGH}\nvoid main() {`); s.fragmentShader = s.fragmentShader.replace("void main() {", "vec3 vLifeGlow = vec3(0.);\nvoid main() {").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vLifeGlow;").replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(.16, .75, step(.2, vLife.w));"); }; }
  const flat = new THREE.PlaneGeometry(W, D, 150, 112).rotateX(-Math.PI / 2), puck = new THREE.RingGeometry(0.01, 3.36, 90, 34).rotateX(-Math.PI / 2);
  { // leave out what is under the dish
    const p = flat.attributes.position, keep = []; const ix = flat.index.array; for (let i = 0; i < ix.length; i += 3) if (Math.hypot(p.getX(ix[i]), p.getZ(ix[i])) > 3.3) keep.push(ix[i], ix[i + 1], ix[i + 2]); flat.setIndex(keep);
  }
  for (const [g, y] of [[flat, 0.012], [puck, 0.46]]) { const m = new THREE.Mesh(g, skin); m.position.set(X, y, Z); m.receiveShadow = true; m.renderOrder = 2; root.add(m); }

  // Strands that reach out of the dish and feel around
  const arms = [...Array.from({ length: c.strands }, (_, i) => { const a = i / c.strands * TAU + rnd() * 0.4; return [X + Math.cos(a) * 3.35, 0.95, Z + Math.sin(a) * 3.35, a, 0.9 + rnd() * 1.6, 0.35]; })];
  const strand = new THREE.CylinderGeometry(0.02, 0.1, 1, 8, 18).translate(0, 0.5, 0);
  const reach = new THREE.InstancedMesh(strand, alive(mat("#ffffff", 0.2, { clearcoat: 1, clearcoatRoughness: 0.1 }), "strand", {}, "float id = float(gl_InstanceID), k = position.y; transformed.x += sin(t * 1.3 + id * 2.1 + k * 4.) * .34 * k * k; transformed.z += cos(t * .9 + id * 1.7 + k * 3.2) * .34 * k * k; transformed.xz *= 1. + .3 * sin(k * 21. - t * 2.4 + id) * (1. - k);"), arms.length), hue = ["#8fb8a0", "#c9b070", "#b85a6a", "#5f9f9a", "#d0c8a8"], tint = new THREE.Color();
  arms.forEach(([x, y, z, a, long, up], i) => { o.position.set(x, y, z); o.rotation.set(0, -a, -Math.PI / 2 + up, "YXZ"); o.scale.set(1, long, 1); o.updateMatrix(); reach.setMatrixAt(i, o.matrix); reach.setColorAt(i, tint.set(hue[i % 5])); });
  reach.castShadow = reach.receiveShadow = true; reach.frustumCulled = false; root.add(reach);

  // Small swimmers
  const swim = Array.from({ length: c.swimmers }, (_, i) => ({ in: i < c.swimmers * 0.6, a: rnd() * TAU, r: rnd(), s: 0.25 + rnd() * 0.5, p: rnd() * 9, big: 0.6 + rnd() * 0.8 })), body = new THREE.CapsuleGeometry(0.075, 0.42, 5, 10).rotateX(Math.PI / 2);
  const worms = new THREE.InstancedMesh(body, alive(mat("#ffffff", 0.15, { clearcoat: 1, clearcoatRoughness: 0.05 }), "worm", {}, "float id = float(gl_InstanceID); transformed.x += sin(position.z * 11. - t * 9. + id) * .055; transformed.xy *= 1. + .28 * sin(t * 3.1 + id * 1.9);"), swim.length);
  swim.forEach((_, i) => worms.setColorAt(i, tint.set(["#e8d8b0", "#d86a8a", "#c8e0c0", "#b02a2a"][i % 4]))); worms.frustumCulled = false; root.add(worms);

  // Eyes that opened in the colonies. They wait until you are close
  const lidSkin = mat("#8a5a50", 0.3, { kind: "flesh", clearcoat: 1, clearcoatRoughness: 0.1 }), eyes = c.eyes.map(([x, z, r], i) => {
    const g = new THREE.Group(), ball = eyeball(r, i % 2 ? "#a8841c" : "#7a1a14"), lids = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r * 1.09, 26, 12, 0, TAU, 0, Math.PI / 2), lidSkin); m.userData.s = s; m.castShadow = true; g.add(m); return m; });
    g.position.set(X + x, Math.hypot(x, z) < 3.3 ? 0.62 : 0.12, Z + z); g.rotation.set(-0.75, Math.PI / 5, 0, "YXZ"); g.add(ball); root.add(g); return { g, ball, lids, r, open: 0, blink: i * 1.3 };
  });

  // Bubbles: they swell, tremble and burst. Some spit
  const spots = [...list.filter((_, i) => i % 3 === 0).map((q) => ({ x: X + q.x, z: Z + q.z, y: Math.hypot(q.x, q.z) < 3.3 ? 0.55 : 0.05, r: 0.5, tone: 0 })), ...Array.from({ length: 16 }, () => { const a = rnd() * TAU, k = rnd() * 2.9; return { x: X + Math.cos(a) * k, z: Z + Math.sin(a) * k, y: 0.55, r: 0.7, tone: 0 }; }), ...puddles.filter((p) => p.bubbles).flatMap((p) => Array.from({ length: p.bubbles }, () => { const a = rnd() * TAU, k = Math.sqrt(rnd()) * p.r * 0.8; return { x: p.at[0] + Math.cos(a) * k, z: p.at[1] + Math.sin(a) * k, y: 0.04, r: 0.45, tone: { blood: 1, acid: 2, bruise: 3, amber: 0 }[p.color] ?? 0 }; }))];
  const TONES = ["#d89a2c", "#8a0f0a", "#9ab82c", "#6a2a7a"], bubbles = spots.filter((s) => !onBook(s.x, s.z, 0.5)).slice(0, c.bubbles).map((s) => ({ s, age: rnd() * 3, life: 1.4 + rnd() * 3, big: s.r * (0.25 + rnd() * 0.75) }));
  const film = (color) => mat(color, 0.06, { transparent: true, opacity: 0.62, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.02 });
  const foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 11, 7), film("#ffffff"), bubbles.length), drops = Array.from({ length: 90 }, () => ({ on: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0.05 })), spray = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), mat("#ffffff", 0.1, { clearcoat: 1 }), drops.length);
  for (const m of [foam, spray]) { m.frustumCulled = false; m.renderOrder = 3; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(m); }
  bubbles.forEach((b, i) => foam.setColorAt(i, tint.set(TONES[b.s.tone]))); drops.forEach((_, i) => spray.setColorAt(i, tint.set(TONES[0])));
  let next = 0, burst = 2; const hide = new THREE.Matrix4().makeScale(0, 0, 0);
  const spit = (x, y, z, n, up, tone) => { for (let i = 0; i < n; i++) { const d = drops[next], a = Math.random() * TAU, k = 0.5 + Math.random() * up * 0.28; d.on = 1; d.p.set(x, y, z); d.v.set(Math.cos(a) * k, up * (0.55 + Math.random() * 0.6), Math.sin(a) * k); d.r = 0.03 + Math.random() ** 2 * 0.1; spray.setColorAt(next, tint.set(TONES[tone])); next = (next + 1) % drops.length; } spray.instanceColor.needsUpdate = true; };

  const watchers = [], drifters = []; // the eyes and bodies in the jars (world/vessels.js) are moved here too
  return {
    root, tall: [reach, ...eyes.map((e) => e.g)], onPop: null, // a hook for sounds later: (place, size, spat)
    adopt(props) { for (const p of props) p.group.traverse((q) => { if (q.name === "look") watchers.push(q); if (q.name === "drift") drifters.push({ q, y: q.position.y, r: q.rotation.y, x: q.rotation.x }); }); },
    step(dt, time, duck, lamp, room, calm) {
      life.t.value = time; life.duck.value.copy(duck);
      glassLight.lampAt.value.copy(lamp.position); glassLight.lampColor.value.copy(lamp.color).multiplyScalar(lamp.intensity); glassLight.lampFar.value = Math.max(lamp.distance, 0.01); glassLight.room.value = room;
      swim.forEach((s, i) => { const q = time * s.s * 0.35 + s.p, R = s.in ? 0.5 + s.r * 2.4 : 4 + s.r * 3.4, a = s.a + q * 0.5 + Math.sin(q * 1.7) * 0.8, k = R * (0.8 + 0.2 * Math.sin(q * 2.3)); o.position.set(X + Math.cos(a) * k, s.in ? 0.66 : 0.2, Z + Math.sin(a) * k * (s.in ? 1 : 0.75)); o.rotation.set(0, -a + Math.sin(q * 1.7) * 0.9, 0); o.scale.setScalar(onBook(o.position.x, o.position.z, 0.25) ? 0 : s.big); o.updateMatrix(); worms.setMatrixAt(i, o.matrix); });
      worms.instanceMatrix.needsUpdate = true;
      bubbles.forEach((b, i) => {
        b.age += dt; const k = b.age / b.life;
        if (k >= 1) { if (b.big > 0.22) { const spat = Math.random() < c.spit; spit(b.s.x, b.s.y + b.big, b.s.z, spat ? 8 : 4, spat ? 7 : 3.2, b.s.tone); this.onPop?.(b.s, b.big, spat); } b.age = -Math.random() * 1.6; b.life = 1.2 + Math.random() * 2.8; b.big = b.s.r * (0.2 + Math.random() * 0.8); }
        if (k <= 0) return foam.setMatrixAt(i, hide);
        const s = b.big * (1 - (1 - k) ** 2) * (1 + 0.05 * Math.sin(time * 31 + i) * k), wide = 1 + 0.1 * Math.sin(time * 6 + i); o.position.set(b.s.x, b.s.y + s * 0.35, b.s.z); o.rotation.set(0, 0, 0); o.scale.set(s * wide, s * (0.95 + 0.12 * k) / wide, s * wide); o.updateMatrix(); foam.setMatrixAt(i, o.matrix);
      });
      foam.instanceMatrix.needsUpdate = true;
      if ((burst -= dt) < 0) { burst = c.every[0] + Math.random() * (c.every[1] - c.every[0]); const a = Math.random() * TAU, k = Math.random() * 2; spit(X + Math.cos(a) * k, 0.7, Z + Math.sin(a) * k, 20, 11, 0); this.onPop?.({ x: X, y: 1, z: Z }, 1, true); } // now and then a whole jet
      drops.forEach((d, i) => { if (!d.on) return spray.setMatrixAt(i, hide); d.v.y -= 20 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < 0.05) d.on = 0; o.position.copy(d.p); o.rotation.set(0, 0, 0); o.scale.set(d.r, d.r * (1 + Math.min(1.5, Math.abs(d.v.y) * 0.12)), d.r); o.updateMatrix(); spray.setMatrixAt(i, d.on ? o.matrix : hide); });
      spray.instanceMatrix.needsUpdate = true;
      const face = (q, off = [0, 0], most = 1) => { q.parent.worldToLocal(v.copy(duck).setY(duck.y + 1)).sub(q.position); const y = THREE.MathUtils.clamp(Math.atan2(v.x, v.z), -most, most), x = THREE.MathUtils.clamp(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.6, 0.6), k = 1 - Math.exp(-3 * dt); q.rotation.y += (y + off[0] * 0.3 - q.rotation.y) * k; q.rotation.x += (x + off[1] * 0.3 - q.rotation.x) * k; };
      for (const e of eyes) { const far = Math.hypot(duck.x - e.g.position.x, duck.z - e.g.position.z); e.blink -= dt; if (e.blink < -0.14) e.blink = 1.5 + Math.random() * 4; const want = far < c.wake ? (e.blink < 0 ? 0.1 : far < 3.2 ? 1.25 : 0.95) : 0.05; e.open += (want - e.open) * (1 - Math.exp(-(e.blink < 0 ? 30 : 5) * dt)); e.lids.forEach((l) => l.rotation.x = l.userData.s < 0 ? -e.open * 0.9 : Math.PI + e.open * 0.7); face(e.ball, [0, 0], 0.8); e.g.scale.setScalar(1 + 0.05 * Math.sin(time * 1.6 + e.r * 40)); }
      for (const q of watchers) face(q, q.userData.off, 1.5); // the ones in the bottle never look away
      for (const d of drifters) { const s = d.r * 9; d.q.position.y = d.y + Math.sin(time * 0.5 + s) * 0.07; d.q.rotation.y = d.r + Math.sin(time * 0.21 + s) * 0.22; d.q.rotation.x = d.x + Math.sin(time * 0.33 + s) * 0.04; }
    },
  };
}
