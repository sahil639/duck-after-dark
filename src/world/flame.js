import * as THREE from "three";

// A weak gas flame on the burner. Only a little light, it does not hurt. Numbers in config.bench.flame, place in the level file
export function createFlame(c, { at, height }, scene) {
  const root = new THREE.Group(), glow = new THREE.PointLight(c.color, c.power, c.reach, 1.5);
  const cone = (color, r, h, o) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18, 1, true).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); root.add(m); return m; };
  const outer = cone("#3c62ff", 0.34, 1.5, 0.45), inner = cone("#a9d0ff", 0.17, 0.7, 0.8);
  root.position.set(at[0], height, at[1]);
  glow.position.y = 1; glow.layers.enable(1);
  root.add(glow);
  scene.add(root);
  return {
    root, home: height,
    draw(t, calm) {
      const gasp = calm ? 0 : Math.max(0, Math.sin(t * 0.9) + Math.sin(t * 2.3) - 1.2), k = 1 - c.flicker * (calm ? 0 : 0.3 + 0.2 * Math.sin(t * 23) + 0.2 * Math.sin(t * 37)) - gasp * 0.6; // now and then it nearly goes out
      outer.scale.set(0.9 + k * 0.1, k, 0.9 + k * 0.1); inner.scale.setScalar(0.6 + k * 0.4);
      outer.rotation.z = calm ? 0 : Math.sin(t * 5) * 0.05;
      glow.intensity = c.power * k;
    },
  };
}
