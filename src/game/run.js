// One attempt at the level. Phases: title, intro (asleep), play, dying, dead, won. After a boss: home (you walk to the switch), won, tale (the last clip), won.
export function createRun() {
  const r = {
    phase: "title", since: 0, time: 0, batteries: 0, quacks: 0, found: new Set(), list: [],
    get left() { return r.list.length - r.found.size; },
    get finale() { return r.list.length > 0 && r.left === 0; },
    to(phase) { r.phase = phase; r.since = 0; },
    reset(list) { r.list = list; r.found = new Set(); r.time = r.batteries = r.quacks = 0; r.boss = undefined; r.told = false; r.to("play"); },
  };
  return r;
}
export const clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
