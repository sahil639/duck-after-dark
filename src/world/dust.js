import * as THREE from "three";
import { lensLook, SOFTNESS } from "../render/lens.js";

// Slow specks that only show inside the duck's light. The ones out of focus turn into soft discs, like in a macro photo.
export function createDust(count = 150) {
  const p = new Float32Array(count * 3).map(() => Math.random());
  const geo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(p, 3));
  const u = { ...lensLook, t: { value: 0 }, tall: { value: 1080 }, duck: { value: new THREE.Vector3() }, tint: { value: new THREE.Color("#ffc77a") }, reach: { value: 8 }, power: { value: 1 }, stir: { value: 0 } };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float t, reach, tall, stir; uniform vec3 duck; varying float a, big; ${SOFTNESS}
      void main(){
        vec3 s = vec3(26., 9., 26.);
        float id = fract(position.x*91. + position.z*37.);
        vec3 p = position * s + vec3(sin(t*.21+position.y*40.) + sin(t*.53+id*30.)*.35, -t*(.06+id*.12), cos(t*.17+position.x*40.)) * .8;
        p = mod(p - duck + s*.5, s) - s*.5 + duck; p.y = mod(p.y, s.y);
        vec3 off = p - duck - vec3(0.,.8,0.); float near = length(off);
        p += off / max(near, .1) * exp(-near*.7) * stir * 1.6; p.y += exp(-near*.6) * stir * .7; // running stirs it up
        a = smoothstep(reach*.85, 1.5, distance(p, duck + vec3(0.,1.5,0.))) * (.3 + .7*id) * (.65 + .35*sin(t*(.6+id) + id*50.));
        vec4 m = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix*m;
        float px = (.022 + .04*id*id*id) * projectionMatrix[1][1] * tall * .5 / -m.z, size = px*1.6 + abs(blurAt(-m.z))*2.2;
        big = smoothstep(4., 12., size); a *= mix(1., clamp(px*px*2.6/(size*size), .012, 1.), big) * smoothstep(3., 7., -m.z);
        gl_PointSize = max(size, 2.);
      }`,
    fragmentShader: `uniform float power; uniform vec3 tint; varying float a, big; void main(){ float d = length(gl_PointCoord-.5)*2.; float k = mix(smoothstep(1.,.0,d), smoothstep(1.,.45,d)*.75, big)*a*power*.55; gl_FragColor = vec4(tint*k, k*.3); }`,
  }));
  points.material.blending = THREE.CustomBlending;
  points.material.blendSrc = points.material.blendDst = points.material.blendSrcAlpha = points.material.blendDstAlpha = THREE.OneFactor;
  points.frustumCulled = false;
  points.onBeforeRender = (r) => { u.tall.value = r.getRenderTarget()?.height ?? r.domElement.height; };
  return {
    points,
    share(k) { geo.setDrawRange(0, Math.round(count * k)); },
    update(t, duck, reach, power, stir = 0) { u.t.value = t; u.duck.value.copy(duck); u.reach.value = reach; u.power.value = power; u.stir.value = stir; },
  };
}
