// Every number you can tweak lives here. Save the file and the game reloads.
// 1 unit = roughly one keyboard key.
export const config = {
  camera: {
    fov: 28,          // lower = flatter and more toy-like
    distance: 25,     // how far back
    height: 43,       // tilt in degrees. 90 = straight down, 30 = low
    turn: 36,         // degrees around the desk
    follow: 4.5,      // higher = sticks tighter to the duck
    lookAhead: 1.6,   // how far it peeks ahead when moving
  },
  duck: {
    speed: 6.5,
    sprint: 1.65,     // sprint is this many times faster
    accel: 6.5,       // higher = snappier start
    brake: 4.5,       // lower = slides more when you let go
    airControl: 0.45, // steering while in the air, 0 to 1
    hop: 12,          // jump strength
    flap: 10.5,       // second flap in mid-air
    weight: 4,
    turnSpeed: 10,
    waddle: 0.17,     // side to side rock
    stepRate: 2.0,    // steps per unit travelled
  },
  // radius = how far light reaches, power = how strong
  glow: {
    off:    { radius: 1,  power: 0,   body: 0 },
    normal: { radius: 11, power: 21,  body: 1 },
    bright: { radius: 38, power: 85, body: 1.3 },
    color: "#ffb26b",
    falloff: 1.2,     // higher = hotter near the duck, darker far away
    height: 1.9,      // light height above the desk. Lower = longer shadows
    softness: 5,      // shadow blur
    fade: 7,          // how fast modes blend
  },
  // The battery is the duck's health. It holds 100.
  battery: {
    drain: { off: 0, normal: 1.1, bright: 5 }, // used per second in each mode
    sprintDrain: 2,   // extra per second while sprinting
    lowAt: 25,        // starts to flicker below this
    dimmest: 0.55,    // light strength just before it runs out
  },
  pickup: {
    onDesk: 3,        // how many batteries are out at once
    respawn: 8,       // seconds until a new one appears
    reach: 1.7,       // how close you need to be
    boostTime: 2.5,   // seconds of extra speed
    boostSpeed: 1.45,
    flash: 170,       // size of the light burst
  },
  items: {
    reach: 2.3,       // how close you need to be to pick something up
  },
  finale: {
    drain: 1.7,       // once everything is found, the battery drains this many times faster
    switchReach: 3,   // how close to the lamp switch you need to be
  },
  death: {
    silence: 1.5,     // seconds of pure dark and no sound before the last scene
  },
  // bite = how much battery one hit takes
  stapler: { bite: 22, notices: 5, warning: 0.75, lunge: 6, fearsBright: 9, runs: 9, rest: 4, moveEvery: 16 },
  crawler: { bite: 24, wakes: 1.1, creep: 3, hunt: 4.8, chase: 7.4, finale: 1.1, givesUp: 5, fed: 9 }, // fed = seconds it ignores you after a bite
  postits: { bite: 9, count: 8, creep: 4.2, rush: 7.2, fearsBright: 13 },
  // How far each noise travels to the Cord Crawler
  noise: { quack: 24, sprint: 12, land: 8 },
  quack: { wait: 0.7, reach: 17, power: 46 }, // seconds between quacks, and its flash of light
  hurt: { safe: 1.3, push: 9 },                // seconds you cannot be hit again, and how far you get thrown
  // Pacing: [shortest, longest] seconds of each mood
  pace: { grace: 12, quiet: [16, 26], tension: [18, 28], peak: [11, 16] },
  sound: { volume: 1, echo: 0.5 }, // volume here is the loudest the slider can go
  world: {
    gravity: 32,
    dust: 150,        // specks floating in the light
  },
  look: {
    bloom: 0.35,
    grain: 0.12,
    vignette: 0.62,
    scaredSplit: 0.0035, // colour split when scared
    shake: 1,         // camera shake. 0 = none
  },
};
