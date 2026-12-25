import * as THREE from "three";
import { paint } from "../world/kit.js";

const smooth = THREE.MathUtils.smoothstep;

const CUT = 1.0, NECK = 1.35; // where the head comes off, and the point it spins around

// Body shape traced from the header video: domed head, wide low belly, dip under the beak.
function shape(g) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const wide = 1.02 - 0.14 * smooth(y, -0.3, 0.8) + 0.09 * smooth(-y, 0, 0.7);
    x *= wide;
    z *= wide;
    if (z > 0) z += (0.1 * Math.exp(-(((y + 0.35) / 0.35) ** 2)) - 0.07 * Math.exp(-(((y - 0.12) / 0.2) ** 2))) * z;
    else z *= 1 + 0.1 * smooth(-y, -0.4, 0.5);
    y = y < 0 ? -0.8 * Math.pow(-y, 0.8) : y * 0.98;
    p.setXYZ(i, x, y + 0.8, z);
  }
  g.computeVertexNormals();
  return g;
}
// The flat face inside the duck, once it is cut
function capGeometry() {
  const y = (CUT - 0.8) / 0.98, r = Math.sqrt(1 - y * y);
  return shape(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2).translate(0, y, 0));
}

function footGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.24);
  s.bezierCurveTo(0.12, -0.12, 0.3, 0.02, 0.26, 0.17);
  s.bezierCurveTo(0.22, 0.3, 0.05, 0.28, 0, 0.17);
  s.bezierCurveTo(-0.05, 0.28, -0.22, 0.3, -0.26, 0.17);
  s.bezierCurveTo(-0.3, 0.02, -0.12, -0.12, 0, -0.24);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 16 });
  return g.rotateX(Math.PI / 2).translate(0, 0.1, 0);
}

// Rind, wax, and the hot part in the middle
const insideArt = () => paint(256, 256, (c) => {
  c.fillStyle = "#e0561a"; c.fillRect(0, 0, 256, 256);
  for (const [r, col, rough] of [[116, "#ffb061", 3], [92, "#c92f0c", 7], [80, "#ff7a2c", 6], [46, "#ffe6b0", 5], [20, "#ffffff", 2]]) {
    c.fillStyle = col; c.beginPath();
    for (let i = 0; i <= 40; i++) { const a = (i % 40) / 40 * Math.PI * 2, k = r + Math.sin(a * 7 + r) * rough + Math.sin(a * 13) * rough * 0.4; c.lineTo(128 + Math.cos(a) * k, 128 + Math.sin(a) * k); }
    c.fill();
  }
});

export function createDuck() {
  const glow = { value: 1 }, off = { value: 0 };

  // Lamp skin: warm white in the middle, peach at the edges. When off, only a faint rim shows.
  const skin = (core, edge, side = { value: 0 }) => new THREE.ShaderMaterial({
    uniforms: { glow, off, side, core: { value: new THREE.Color(core) }, edge: { value: new THREE.Color(edge) } },
    vertexShader: `varying vec3 vN, vV; varying float vY;
      void main(){ vec4 m = modelViewMatrix * vec4(position,1.); vN = normalMatrix*normal; vV = -m.xyz; vY = position.y; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `uniform float glow, off, side; uniform vec3 core, edge; varying vec3 vN, vV; varying float vY;
      void main(){
        if ((vY - 1.0) * side < 0.) discard;
        float f = clamp(dot(normalize(vN), normalize(vV)), 0., 1.);
        vec3 lit = mix(edge, core, smoothstep(.0, .75, f)) * glow;
        vec3 rim = vec3(.10, .13, .19) * pow(1. - f, 2.5) * off;
        gl_FragColor = vec4(lit + rim, 1.);
      }`,
  });
  const orange = skin("#f5691a", "#a82400");
  const black = new THREE.MeshStandardMaterial({ color: "#050505", roughness: 0.15 });
  const glint = new THREE.MeshBasicMaterial({ color: "#fff3d6" });

  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const add = (geo, mat, pos, scale = [1, 1, 1], parent = body) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.scale.set(...scale);
    parent.add(m);
    return m;
  };
  const ball = new THREE.SphereGeometry(1, 28, 20);

  // Two halves of one shape. They only come apart in the death scene.
  const whole = shape(new THREE.SphereGeometry(1, 64, 48)), low = { value: 0 }, high = { value: 1 };
  const head = new THREE.Group(), face = new THREE.Group();
  body.add(head.add(face));
  head.position.y = NECK;
  face.position.y = -NECK;
  add(whole, skin("#ffe3a6", "#f2933a", low), [0, 0, 0]);
  const crown = add(whole, skin("#ffe3a6", "#f2933a", high), [0, 0, 0], [1, 1, 1], face);
  const inside = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: insideArt() });
  const caps = [add(capGeometry(), inside, [0, -0.002, 0]), add(capGeometry(), inside, [0, 0.002, 0], [1, 1, 1], face)];
  crown.visible = false;
  caps.forEach((c) => (c.visible = false));
  const wingSkin = skin("#ffc970", "#e87f28");
  const wings = [-1, 1].map((s) => {
    const w = add(ball, wingSkin, [s * 1.0, 0.98, 0.02], [0.13, 0.2, 0.17]);
    w.rotation.z = s * 0.55;
    return w;
  });
  add(ball, wingSkin, [0, 0.72, -1.17], [0.14, 0.13, 0.17]);
  const eyes = [];

  for (const s of [-1, 1]) {
    const e = add(ball, black, [s * 0.36, 1.25, 0.77], [0.095, 0.11, 0.06], face);
    e.rotation.set(-0.45, s * 0.42, 0);
    eyes.push(e, add(ball, glint, [s * 0.36 + 0.03, 1.31, 0.815], [0.022, 0.022, 0.022], face));
  }
  const beak = [add(ball, orange, [0, 1.115, 0.93], [0.23, 0.055, 0.17], face), add(ball, orange, [0, 1.07, 0.9], [0.18, 0.05, 0.13], face)];

  const footGeo = footGeometry();
  const feet = [-1, 1].map((s) => {
    const f = add(footGeo, orange, [s * 0.42, 0, 0.8], [1, 1, 1], root);
    f.rotation.y = s * 0.2;
    return f;
  });

  const { damp } = THREE.MathUtils;
  let phase = 0, stride = 0, air = 0, pitch = 0, roll = 0, squash = 0, squashV = 0, flapT = 0, beakOpen = 0, sad = 0, bored = 0, blink = 2, slumped = 0;
  return {
    root, head,
    get phase() { return phase; },
    setGlow(level, isOff) {
      glow.value = level;
      off.value = isOff;
      glint.color.set("#fff3d6").multiplyScalar(0.12 + level);
      inside.color.setScalar(level * 1.5);
    },
    // Positive stretches tall (hop), negative squashes flat (landing).
    bounce(v) { squashV += v; },
    flap() { flapT = 1; },
    quack() { beakOpen = 1; squashV += 3; },
    hurt() { sad = 1; beakOpen = 1; squashV -= 7; },
    split(on) {
      (on ? root : body).add(head); // once cut, it no longer follows the body
      low.value = on ? -1 : 0;
      crown.visible = on;
      caps.forEach((c) => (c.visible = on));
      head.position.set(0, NECK, 0);
      head.rotation.set(0, 0, 0);
      slumped = 0;
    },
    slump(k) { slumped = k; },
    // fear: 0 calm to 1 terrified
    animate(dt, t, m, c, fear = 0) {
      const k = Math.min(m.speed / c.speed, 1.5);
      stride = damp(stride, m.grounded ? Math.min(k, 1.2) : 0, 10, dt);
      air = damp(air, m.grounded ? 0 : 1, 14, dt);
      phase += (m.grounded ? m.speed : 3) * c.stepRate * dt;
      flapT = Math.max(0, flapT - dt * 2.5);
      // Lean into speed changes and turns, so weight shows.
      pitch = damp(pitch, THREE.MathUtils.clamp(m.push * 0.013, -0.3, 0.3) + 0.06 * k * (1 - air) - m.vy * 0.018 * air, 9, dt);
      roll = damp(roll, THREE.MathUtils.clamp(-m.side * 0.012, -0.28, 0.28), 9, dt);
      squashV += (-squash * 260 - squashV * 15) * dt;
      squash = THREE.MathUtils.clamp(squash + squashV * dt, -0.35, 0.3);

      const s = Math.sin(phase), breathe = Math.sin(t * (2.2 + fear * 7)) * (0.012 + fear * 0.01);
      const shiver = Math.sin(t * 62) * 0.035 * fear * (1 - stride * 0.6);
      sad = Math.max(0, sad - dt * 0.9);
      // Left alone, it looks around. Then it looks around again.
      bored = m.speed > 0.4 || !m.grounded ? 0 : bored + dt;
      const look = Math.max(0, Math.sin((bored - 3) * 0.8)) * (bored > 3 ? 1 : 0), turnTo = Math.sign(Math.sin((bored - 3) * 0.4));
      body.rotation.set(pitch + sad * 0.28 + slumped * 0.5, Math.cos(phase) * 0.09 * stride + look * turnTo * 0.5 + shiver, s * c.waddle * stride + roll + shiver + look * 0.07 + slumped * 0.22);
      beakOpen = damp(beakOpen, 0, 7, dt);
      beak[0].position.y = 1.115 + beakOpen * 0.05;
      beak[1].position.y = 1.07 - beakOpen * 0.12;
      beak[1].scale.y = 0.05 + beakOpen * 0.03;
      blink -= dt;
      if (blink < -0.12) blink = (fear > 0.5 ? 0.6 : 2) + Math.random() * 3;
      const shut = blink < 0 ? 0.1 : 1 + fear * 0.25;
      eyes.forEach((e, i) => (e.scale.y = (i % 2 ? 0.022 : 0.11) * shut));
      body.position.y = 0.08 + Math.abs(s) * 0.09 * stride;
      const tall = 1 + breathe * 1.6 + squash, wide = 1 / Math.sqrt(tall);
      body.scale.set(wide, tall, wide);
      feet.forEach((f, i) => {
        const a = phase + (i ? 0 : Math.PI);
        f.position.y = Math.max(0, Math.sin(a)) * 0.24 * stride + air * 0.05;
        f.position.z = 0.8 - stride * 0.25 + Math.cos(a) * 0.24 * stride - air * 0.35;
        f.rotation.x = air * 0.7;
      });
      const beat = Math.sin(t * 42) * 0.55 * Math.max(flapT, air * 0.45);
      wings.forEach((w, i) => {
        w.rotation.z = (i ? 1 : -1) * (0.55 + (0.25 + Math.abs(s) * 0.35) * stride + air * 0.7 + beat);
        w.scale.y = 0.2 * (1 + air * 0.6);
      });
    },
  };
}
