// The duck's charge. Light is health: at zero, it is over.
export function createBattery(c, pickup) {
  const b = {
    charge: 100, boost: 0, flash: 0, out: false,
    reset() { b.charge = 100; b.boost = b.flash = 0; b.out = false; },
    refill() { b.charge = 100; b.boost = pickup.boostTime; b.flash = 1; },
    step(dt, mode, sprinting, extra = 1) {
      if (b.out) return;
      b.boost = Math.max(0, b.boost - dt);
      b.flash *= Math.exp(-4.5 * dt);
      if (!b.boost) b.charge -= (c.drain[mode] + (sprinting ? c.sprintDrain : 0)) * extra * dt;
      if (b.charge <= 0) { b.charge = 0; b.out = true; }
    },
    hit(n) { if (!b.boost) b.charge = Math.max(0, b.charge - n); },
    get low() { return b.charge < c.lowAt; },
    get strength() { return c.dimmest + (1 - c.dimmest) * Math.min(1, b.charge / 60); },
  };
  return b;
}
