const between = ([a, b]) => a + Math.random() * (b - a);

// Decides when the monsters come and when they leave you alone. quiet, then tension, then peak, then quiet again.
// The jumpy moments in between are in scares.js.
export function createDirector(c, { pack }) {
  let stage = "quiet", left = 0, called = false, age = 0;
  const enter = (s) => { stage = s; left = between(c[s]); called = false; if (s === "quiet") pack.dismiss(); };
  return {
    get stage() { return stage; },
    get awake() { return age > c.grace; },
    reset() { age = 0; enter("quiet"); left = c.grace + 4; },
    // Every object you take wakes the desk a little more.
    found(n) {
      age = Math.max(age, c.grace);
      if (stage === "quiet") enter(n >= 3 ? "peak" : "tension");
      else if (stage === "tension") { if (n >= 3) enter("peak"); else called = false; }
    },
    hurt() { if (stage === "peak") left = Math.min(left, 3); }, // you paid for it, so it lets go sooner
    step(dt, x, run) {
      age += dt;
      left -= dt;
      if (run.finale) { if (stage !== "peak") enter("peak"); left = 9; }
      if (left <= 0) enter({ quiet: "tension", tension: "peak", peak: "quiet" }[stage]);
      if (stage !== "quiet" && !called) {
        called = true;
        const n = stage === "tension" ? 2 + Math.floor(run.found.size / 2) : 4 + run.found.size;
        pack.call(run.finale ? 8 : n - pack.out, x.duck.pos);
      }
      if (stage === "peak" && !run.finale && left % 5 < dt) x.noises.push({ x: x.duck.pos.x + (Math.random() - 0.5) * 9, z: x.duck.pos.z + (Math.random() - 0.5) * 9, loud: 40 }); // a hint for the one that hunts by sound
    },
  };
}
