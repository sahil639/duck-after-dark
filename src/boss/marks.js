import * as THREE from "three";

// Warnings on the desk that show where an attack will land. They fill up, and when they are full, it hits.
const SHAPES = { circle: 0, strip: 1, ring: 2 };
export function createMarks(most = 6) {
  const root = new THREE.Group(), pool = [];
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  for (let i = 0; i < most; i++) {
    const m = new THREE.ShaderMaterial({
      uniforms: { shape: { value: 0 }, k: { value: 0 }, t: { value: 0 }, show: { value: 0 }, size: { value: new THREE.Vector2(1, 1) }, tint: { value: new THREE.Color("#ff4a12") } },
      transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: "varying vec2 q; void main() { q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `uniform float shape, k, t, show; uniform vec2 size; uniform vec3 tint; varying vec2 q;
        void main() {
          vec2 p = q * size; float edge, fill, inside; // edge: distance to the outline, in desk units
          if (shape > .5 && shape < 1.5) { vec2 d = abs(p) - size; edge = -max(d.x, d.y); fill = step(-q.y, k * 2. - 1.); }
          else { float r = length(p); edge = size.x - r; fill = step(r, size.x * k); }
          inside = smoothstep(0., .06, edge);
          float rim = inside * smoothstep(.34, .1, edge), soft = inside * smoothstep(2.2, 0., edge) * .22;
          float beat = .8 + .2 * sin(t * (8. + 14. * k));
          float front = shape > .5 && shape < 1.5 ? abs(-q.y - (k * 2. - 1.)) * size.y : abs(length(p) - size.x * k);
          float line = inside * smoothstep(.3, .05, front) * step(.02, k);
          vec3 lit = tint * (rim * 1.5 * beat + soft + fill * inside * (.1 + .22 * k) + line * .9);
          float shade = inside * (.35 + .35 * k); // the shadow of what is coming
          gl_FragColor = vec4(lit * show, shade * show);
        }`,
    });
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.y = 0.05; mesh.visible = false; mesh.renderOrder = 2; mesh.frustumCulled = false;
    root.add(mesh);
    pool.push({ mesh, u: m.uniforms, want: 0, busy: false });
  }
  return {
    root,
    // shape: circle and ring take a radius, strip takes [half width, half length] and points along `turn`
    put(shape, { x, z }, size, { turn = 0, colour = "#ff4a12" } = {}) {
      const p = pool.find((o) => !o.busy) ?? pool[0], [w, d] = Array.isArray(size) ? size : [size, size];
      p.busy = true; p.want = 1;
      p.u.shape.value = SHAPES[shape]; p.u.k.value = 0; p.u.show.value = 0; p.u.size.value.set(w, d); p.u.tint.value.set(colour);
      p.mesh.scale.set(w * 2, 1, d * 2); p.mesh.visible = true;
      const api = {
        at(to, spin = turn) { p.mesh.position.set(to.x, 0.05, to.z); p.mesh.rotation.y = spin; return api; },
        fill(k) { p.u.k.value = k; return api; },
        off() { p.want = 0; },
      };
      return api.at({ x, z });
    },
    clear() { for (const p of pool) { p.want = p.u.show.value = 0; p.busy = p.mesh.visible = false; } },
    draw(dt, t) {
      for (const p of pool) {
        if (!p.busy) continue;
        p.u.t.value = t;
        p.u.show.value = THREE.MathUtils.damp(p.u.show.value, p.want, p.want ? 14 : 9, dt);
        if (!p.want && p.u.show.value < 0.02) p.busy = p.mesh.visible = false;
      }
    },
  };
}
