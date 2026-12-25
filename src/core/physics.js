import RAPIER from "@dimforge/rapier3d-compat";

export { RAPIER };
export const STEP = 1 / 60;

// Who touches whom: props ignore the invisible desk-edge walls, the duck does not.
export const GROUP = { prop: 0x0001ffff, duck: 0x0003ffff, wall: 0x00020002 };

export async function createPhysics(gravity) {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -gravity, z: 0 });
  world.timestep = STEP;
  return world;
}
