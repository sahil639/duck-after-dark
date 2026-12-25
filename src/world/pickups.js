import * as THREE from "three";

export function createPickups(level, c, world) {
  const root = new THREE.Group(), at = new THREE.Vector3();
  const shell = new THREE.MeshStandardMaterial({ color: "#3a3a3a", roughness: 0.4 });
  const tip = new THREE.MeshStandardMaterial({ color: "#999", roughness: 0.3 });
  const glow = new THREE.MeshBasicMaterial();
  const parts = [
    [new THREE.CylinderGeometry(0.36, 0.36, 1.1, 28), shell, 0],
    [new THREE.CylinderGeometry(0.375, 0.375, 0.24, 28), glow, 0.18],
    [new THREE.CylinderGeometry(0.15, 0.15, 0.14, 20), tip, 0.62],
  ];
  const make = () => {
    const g = new THREE.Group();
    for (const [geo, mat, y] of parts) {
      const m = new THREE.Mesh(geo, mat);
      m.position.y = y;
      g.add(m);
    }
    root.add(g);
    return { group: g, spot: null, wait: 0 };
  };
  const { first, spots } = level.batteries;
  const items = Array.from({ length: c.onDesk }, make);

  const show = (item, spot) => { item.spot = spot; item.perch = world.perch(spot); item.group.visible = true; item.age = 0; };
  const free = () => {
    const open = spots.filter((s) => !items.some((i) => i.spot === s || i.last === s));
    return open[Math.floor(Math.random() * open.length)];
  };
  const reset = () => {
    items.forEach((i) => { i.spot = i.last = null; });
    items.forEach((i, n) => show(i, n ? free() : first));
  };
  reset();

  return {
    root, items, reset,
    update(dt, t, duckPos) {
      glow.color.set("#52ff9d").multiplyScalar(0.55 + 0.35 * Math.sin(t * 3));
      let picked = false;
      for (const i of items) {
        if (!i.spot) {
          i.wait -= dt;
          if (i.wait <= 0) show(i, free());
          continue;
        }
        const { group, point } = i.perch;
        if (group && !group.visible) { i.last = i.spot; show(i, free()); continue; } // it fell off the desk
        i.age += dt;
        at.copy(point);
        if (group) group.localToWorld(at);
        const { x, y, z } = at, k = Math.min(1, i.age * 3);
        i.group.position.set(x, y + 0.95 + Math.sin(t * 2.4 + x) * 0.12, z);
        i.group.rotation.set(0.3, t * 1.6, 0.25);
        i.group.scale.setScalar(k);
        if (Math.hypot(duckPos.x - x, duckPos.z - z) < c.reach && Math.abs(duckPos.y - y) < 1.6) {
          i.last = i.spot;
          i.spot = null;
          i.wait = c.respawn;
          i.group.visible = false;
          picked = true;
        }
      }
      return picked;
    },
  };
}
