import * as THREE from "three";

// Slow specks that only show inside the duck's light.
export function createDust(count = 150) {
  const p = new Float32Array(count * 3).map(() => Math.random());
  const geo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(p, 3));
  const u = { t: { value: 0 }, duck: { value: new THREE.Vector3() }, reach: { value: 8 }, power: { value: 1 } };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float t, reach; uniform vec3 duck; varying float a;
      void main(){
        vec3 s = vec3(26., 9., 26.);
        vec3 p = position * s + vec3(sin(t*.21+position.y*40.), -t*.12, cos(t*.17+position.x*40.)) * .8;
        p = mod(p - duck + s*.5, s) - s*.5 + duck; p.y = mod(p.y, s.y);
        a = smoothstep(reach*.8, 1.5, distance(p, duck + vec3(0.,1.5,0.))) * (.35 + .65*fract(position.x*91.));
        vec4 m = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix*m; gl_PointSize = 95./-m.z;
      }`,
    fragmentShader: `uniform float power; varying float a; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(1.,.78,.48)*smoothstep(.5,.0,d)*a*power*.5, 1.); }`,
  }));
  points.frustumCulled = false;
  return { points, update(t, duck, reach, power) { u.t.value = t; u.duck.value.copy(duck); u.reach.value = reach; u.power.value = power; } };
}
