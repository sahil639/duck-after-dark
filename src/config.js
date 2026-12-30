// Every number you can tweak lives here. Save the file and the game reloads.
// 1 unit = about 4 cm. The duck is about 8 cm tall.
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
  // The doll who comes to help in the final fight. walk/run sizes are in picture pixels, she is 345 tall
  // radius = how far light reaches, power = how strong
  glow: {
    off:    { radius: 1,  power: 0,   body: 0 },
    normal: { radius: 11, power: 95,  body: 1.22 },
    bright: { radius: 38, power: 520, body: 1.7 },
    color: "#ffb26b", // full battery: warm yellow
    cold: "#b9d0a4",  // empty battery: sickly and cold
    coldFrom: 55,     // the colour starts to turn below this much battery
    falloff: 2,       // 2 = how real light fades
    height: 1.9,      // light height above the desk. Lower = longer shadows
    size: 0.55,       // how big the lamp is. Bigger = blurrier shadows, but always sharp where things touch the desk
    fade: 7,          // how fast modes blend
  },
  // The ducks you can pick in the start menu.
  ducks: {
    night: {                                    // the bunny, panda and capybara use these too
      color: "#ffd197", fade: 15,               // colour of the light on the desk, and how fast modes blend. 15 = about 0.2 seconds
      tall: 1.86,                               // height. The pictures were measured in pixels and scaled to this
      cut: 178,                                 // where the head comes off, in picture pixels from the desk
      power: { normal: 0.8, bright: 1 },        // strength of its light on the desk, 1 = full strength
      height: 1.6,                              // its lamp sits lower, so the pool of light hugs the body
      off: 1,                                   // how well you see it with its light off
      bloom: 0.05,                              // how much it blooms on top of its own halo
      foot: { lean: 0.5, turn: 0.5, roll: 0.42 }, // how it holds its feet when it sits
    },
  },
  // The battery is the duck's health. It holds 100.
  battery: {
    drain: { off: 0, normal: 1.1, bright: 5 }, // used per second in each mode
    sprintDrain: 2,   // extra per second while sprinting
    seekAt: 45,       // below this, an arrow points at the nearest battery
    lowAt: 25,        // starts to flicker below this
    dimmest: 0.55,    // light strength just before it runs out
  },
  pickup: {
    onDesk: 3,        // how many batteries are out at once
    respawn: 8,       // seconds until a new one appears
    reach: 1.7,       // how close you need to be
    boostTime: 2.5,   // seconds of extra speed
    boostSpeed: 1.45,
    flash: 650,       // size of the light burst
  },
  items: {
    reach: 2.3,       // how close you need to be to pick something up
  },
  // Blood on the desk. Where it lies is in the level file
  stains: {
    many: [26, 40],   // how many per run: fewest, most
    near: 0.7,        // share of them close to the monsters, the lamp and the books. The rest can be anywhere
    old: 0.45,        // share that is old and dry
    faint: 0.72,      // how thin the faintest ones are. 1 = all equally thick
  },
  finale: {
    drain: 1.7,       // once everything is found, the battery drains this many times faster
    switchReach: 3,   // how close to the lamp switch you need to be
  },
  // Boss levels: you take the last object, all lights die, and then it comes. Seconds
  nightfall: { secs: 4.8, dies: 1.1, breath: 1.7 }, // all of it, how long the lights take to go out, how loud it breathes
  // After the boss. walk = how fast you walk to the switch, lit = how long you see the desk before the last clip, lamp + room = how bright the desk lamp and the room get
  aftermath: { walk: 0.62, lit: 6.2, lamp: 190, room: 1.7 },
  // What you win. Saved on this computer, under your name. They all add up.
  // level = you get it at the end of that level, from = the first level where it works, icon = a drawing from ui/icons.js, color = its glow on the screen.
  // What it can do: radius (light, 1.15 = 15% further), drain (battery, 0.88 = 12% slower), speed (1.1 = 10% faster), revive (light in % you come back with), uses (how often per night).
  // A new one: add a block here, its name to the rewards list of that boss, and a model in game/reward-items.js
  rewards: {
    ember: { level: 1, from: 2, name: "Ember Heart", line: "Your light reaches 15% further, and your battery lasts longer.", icon: "emberHeart", color: "#ff8a3a", radius: 1.15, drain: 0.88 },
    syringe: { level: 2, from: 2, name: "Adrenaline Syringe", line: "Once per level: when your light dies, it brings you back with 30% light.", icon: "syringe", color: "#ff4a68", revive: 30, uses: 1, safe: 3, secs: 2.9, size: 0.95, glim: 90 }, // safe = seconds nothing can hurt you afterwards, secs = how long the scene is, size = of the syringe, glim = the red light in it
    skull: { night: { size: 0.5, y: 0, z: 0, tilt: -0.12 }, bunny: { size: 0.4, y: 0, z: 0.1, tilt: 0.1 }, panda: { size: 0.44, y: 0, z: 0, tilt: 0 }, capybara: { size: 0.42, y: 0, z: 0, tilt: 0 } }, // the hat, for each character
  },
  // The reward screen. spin = how fast it turns, high + size = of what you won, light = your own light there, fly = seconds until it is in you, wait = before you can take it
  // A new top 3 time. dark = seconds before the flare, secs = how long for #1, #2, #3, wait = before you can skip it, light = your light, flare = how much brighter at first, court = extra light on the ones who bow, shake = the camera
  triumph: { dark: 0.6, secs: [4, 3.4, 3.4], wait: 0.4, light: 58, flare: 3, court: 2.2, shake: 0.85 },
  prize: { spin: 0.9, high: 4.05, size: 1, light: 62, fly: 0.75, wait: 0.9 },
  // The beheading. Seconds, unless it says otherwise
  death: {
    gutter: 0.55,     // the light stutters out
    build: 0.75,      // silence, a breath behind you, the duck freezes
    slow: 0.4,        // slow motion as it is hit
    slowTo: 0.2,      // how slow. 0.2 = 20% speed
    rest: 1.75,       // when the light starts to leave the head, after the hit
    black: 2.75,      // when the screen goes black, after the hit
    hold: 0.8,        // black, before the score
    pierce: { rest: 1.9, black: 3.1 },  // the stapler takes longer
    eat: { rest: 3.1, black: 4.3 },     // and so does the Hatchling: it bites, chews, and backs away
    skipAfter: 1,     // from here you can skip it, once you have seen it before
    blood: 1,         // how much of it, 0 to 1
    bitten: 12,       // a monster that bit you this recently comes for you. Longer ago = the Hatchling comes
    light: 1.2,       // how bright the last scene is
    falloff: 1.2,     // lower = you see more of what is behind the duck
  },
  // bite = how much battery one hit takes
  stapler: { bite: 22, notices: 5, warning: 0.75, lunge: 6, fearsBright: 9, runs: 9, rest: 4, moveEvery: 16 },
  crawler: { bite: 24, wakes: 1.1, creep: 3, hunt: 4.8, chase: 7.4, finale: 1.1, givesUp: 5, fed: 9 }, // fed = seconds it ignores you after a bite
  postits: { bite: 9, count: 8, creep: 4.2, rush: 7.2, fearsBright: 13 },
  // Level 2. patience = seconds frozen before a glove starts to drum, drumLoud = how far the Leech hears that, burns = seconds of Bright Mode that chase it off, returns = seconds until it is back
  gloves: { bite: 12, size: 1.05, creep: 4.6, rush: 7.6, finale: 1.2, reach: 2.3, closeIn: 7, circle: 8, patience: 3, drumEvery: 1.5, drumLoud: 45, fearsBright: 14, burns: 0.9, flees: 11, returns: 7 },
  // drinks = battery per second while it holds on, hops = how many shake it off, holds = longest it can hold, fed = seconds it leaves you alone after, slows = how fast you still walk
  leech: { bite: 8, size: 1, creep: 3.4, hunt: 5.4, chase: 8.2, finale: 1.05, reach: 1.9, givesUp: 6, drinks: 7, hops: 3, holds: 4, fed: 10, slows: 0.65 },
  // The lab's own. They only move for now. sleeps = seconds it lies still
  gloveHand: { size: 0.85, speed: 6.2, sleeps: [14, 30], stops: [4, 8], curious: 0.45, shy: 3.4, // stops = places it visits, curious = how often it comes to look at you, shy = how near before it runs
    sees: 15, hunt: 6.6, finale: 1.1, hunts: 16, pounce: 4.8, warns: 0.5, leap: 5.6, grip: 2.1, rests: 1.4, lets: 1.5, // how it hunts: sees = from how far, hunts = seconds before it gives up, warns = seconds you get to step aside, grip = how near it must land, lets = seconds you may stand beside it while it sleeps
    bite: 6, drinks: 6, hops: 3, holds: 4, slows: 0.6, fed: 11, fears: 8, scared: 3.5, flees: 8.5 },              // what it does to you: bite + drinks per second, hops = to shake it off, fed / scared = seconds it then leaves you alone, fears = how near bright light must be
  acidJug: { near: 6.5, patience: 2.6, startle: 0.3, speed: 8, hunts: 8, reach: 4.6, bites: 2, gives: 15,     // near + patience = how close and how long before it wakes, startle = how much sooner when you take something or land beside it, reach = when it lunges, gives = how far you must get away
    bite: 20, warns: 0.45, fears: 9 },                                                       // warns = seconds you get to step aside, fears = how near bright light must be
  stitchedFrog: { size: 0.85, sleeps: [18, 36], hops: [5, 9], hop: 4.6, high: 1.7, rests: [0.5, 1.6], keeps: 3.4, notice: 6, stare: 3, // keeps = never lands closer to you than this unless it hunts, stare = seconds you can look before it moves
    bite: 18, leap: 7.5, reach: 2.5, warns: 0.5, leads: 0.35, close: 4.5, forgets: 5, sleepy: 0.6, fed: 12 },                                       // leap = from how far it jumps at you, reach = how near it must land, leads = how far ahead of you it aims, close = where it even hears you walk, forgets = seconds without a sound, sleepy = how well it hears while it lies there
  // Level 3. sees = from how far it notices you, warns = seconds of red eyes before it strikes, bite = what a hit costs, climbs = higher than this you are safe
  liveWire: { sees: 13, wakes: 1, speed: 5.5, finale: 1.12, climbs: 2.6, drains: 4.6, steals: 2.4, slows: 0.92,   // drains = from how near it takes your light, steals = how much a second
    reach: 5.6, warns: 1, locks: 0.42, leap: 6.4, grip: 1.35, bite: 10, rests: 1.5, again: 1.6,                                 // reach = when it strikes, locks = seconds before the strike when it stops aiming, leap = how far, rests = seconds before it moves again, again = seconds until the next strike
    cord: 46, winds: 1.9, pulls: 0.7, dead: 15 },                                                                 // cord = how long, winds = how much it must be wound up, pulls = seconds of pulling until the plug comes out, dead = seconds it then lies still
  magnet: { sees: 14, wakes: 0.9, speed: 4.1, finale: 1.25, climbs: 4.6, keeps: 5, reach: 13, warns: 1.1, locks: 0.35, fires: 0.7, again: 4.4, volleys: 3, naps: 12, // keeps = stays this far away, fires = seconds for the whole salvo, volleys / naps = after so many it lies down for so many seconds
    shot: 15, spread: 0.08, grip: 1.05, bite: 8, pulls: 15, drag: 26, iron: ["benchVise", "benchGrinder", "toolbox"], sticks: 5, stuck: 9, free: 5 }, // iron = what it sticks to, sticks = how near, stuck = for how long, free = seconds before it can stick again
  tin: { sees: 7, wakes: 0.9, speed: 4.7, finale: 1.2, climbs: 2.4, leash: 17, hunts: 15, wide: 1.5, reach: 4.6, warns: 1, grip: 1.75, bite: 9, rests: 1.4, drinks: 5, hops: 3, holds: 4, slows: 0.5, // leash = how far from its can, hunts = seconds before it goes home
    fears: 8, dries: 0.7, dry: 9, shut: 26, fed: 8 },                                                             // dries = seconds of bright light, dry / shut = seconds it is gone after that, or after you jump on the lid
  // The 8-bit eyes over the small monsters of level 3. Off: the pixel eye belongs to the bosses (ui/pixel-eye.js)
  eyes: { on: false, size: 3.6, small: 0.62, fps: 10, shows: 15, edge: 0.86, glow: 0.35 },                         // small = how big at the edge of the screen, shows = from how far you see them while nothing happens yet
  hazards: {
    acid: { drain: 11 },  // battery per second while you stand in it
    burner: { every: 7, warns: 1.1, burns: 2.2, reach: 3.6, bite: 14, light: 24, power: 260, shows: 13, gives: 30 }, // seconds of calm, warning and flare. shows = how far it lights things up, gives = how far away you are heard when it catches you
    glass: { speed: 8.5, near: 1.25, loud: 34 }, // it breaks when you run into it faster than this
  },
  // How far each noise travels to the Cord Crawler and the Leech
  noise: { quack: 24, sprint: 12, land: 8 },
  quack: { wait: 0.7, reach: 17, power: 200 }, // seconds between quacks, and its flash of light
  hurt: { safe: 1.3, push: 9 },                // seconds you cannot be hit again, and how far you get thrown
  // Pacing: [shortest, longest] seconds of each mood
  pace: { grace: 12, quiet: [16, 26], tension: [18, 28], peak: [11, 16] },
  // The Scare Director. Seconds, unless it says otherwise. [shortest, longest]
  scares: {
    first: 3,             // extra wait before the very first one
    gap: [10, 22],        // between scares. Passes faster when things are tense, and half as fast while you are hunted
    pace: [0.7, 1.5],     // how fast that time passes: calm, tense
    bigGap: [28, 60],     // between Hatchling scares
    bigFirst: [18, 45],   // before the first one
    bigMost: 5,           // at most this many per run
    bigBy: 60,            // if you have not met it by now, its turn comes next
    bigChance: 0.75,      // chance that it takes its turn when it can. Higher = you meet it more often
    bigBuild: [2.8, 4.4], // the quiet before it. You can already hear it breathe
    bigFrom: 0.3,         // how tense it must be for a big one, 0 to 1
    build: [2, 3.6],      // the quiet before it hits
    hold: 1.6,            // silence after the hit, before the music creeps back
    falseAlarm: 0.12,     // chance that it goes quiet and then nothing comes
    noRepeat: 2,          // a scare can't be one of the last this-many
    holdAt: 0.72,         // no scares while a monster is closer than this, 0 to 1
    fewer: 1.8,           // "fewer jumpscares" makes the wait this many times longer
    testBuild: 1.6,       // the quiet when you press F9
    tension: { monster: 0.5, battery: 0.2, calm: 0.35, calmFor: 45, dark: 0.3, darkFor: 9 }, // what makes it tense: a monster near, low battery, no scare for a while, light off for a while
    weights: { slam: 4, scuttle: 1.3, stare: 1.2, fall: 1, phone: 0.8, name: 0.8, blackout: 0.9, rattle: 1, face: 2, looming: 1.2, behind: 1.2, monitor: 0.8, reflection: 3, watcher: 1 }, // how often each one is picked. 0 = never
    flicker: 0.6,         // how far the light dips before a scare, 0 to 1
    blackout: 1,          // how long the light goes out by itself
    faceHold: 0.4,        // how long the face fills your light
    faceWait: 15,         // how long it waits in the dark for you to switch off and on again
    // It gets bolder with every object you find. [first object, last object]
    watchFar: [24, 15], loomFar: [8.6, 6.4], // how far away it stands
    bolder: 1.7, oftener: 1.6, // with everything found it stays this many times longer, and comes back this many times sooner
    loomTime: 2.4, behindTime: 4.6, reflectTime: 3.4, watchTime: 7, screenTime: 0.9, // how long each one lasts
    swallowAt: [8, 15],   // full-screen scare: battery between these. At most once per run
    swallowChance: 0.5,   // chance that it comes in a run where your battery gets that low. 0 = never
    ambush: [0.2, 3],     // the screaming ones give no warning at all. Just this random wait
    slamTime: 0.5,        // how long the face fills your screen
    slamShake: 0.9,       // how hard the camera shakes
    slamRest: 1,          // after it, seconds in which nothing can touch you and your battery waits
    oneTwo: 0.3,          // chance that a quiet scare is followed by the face, right when you relax
    lensTime: 2.6, lensEye: 0.8, // lab only, the eyepiece: seconds you are looked at, seconds of the eye
    wakeNear: 13, wakeTime: 5.5, wakeLook: 2.2, // lab only, the microscope on the bench opens its eyes: how near you must be, for how long, and how long the camera shows it
    fewerMost: 2,         // "fewer jumpscares": at most this many Hatchlings per run
    swallowTime: 0.85,    // how long it lasts
    swallowShake: 0.8,    // how hard the camera shakes
    swallowRest: 2,       // after it, seconds in which nothing can touch you and your battery waits
    fewerFull: 0.3,       // "fewer jumpscares" makes its chance this many times what it was
    scuttleTime: 1.35,    // how long it takes to run past
    stareTime: 2.6,       // how long the sticky note looks at you
    stepShake: 0.3,       // camera shake of a heavy step
  },
  // The Hatchling. The duck is 1.
  examiner: { glow: 2.2, eyes: 0.35, light: 210, reach: 30, faceLight: 150, breath: 0.8 }, // The Examiner of level 2. glow = its lamp, eyes = how much its eyes shine by themselves, light + reach = what its lamp does to the desk
  hatchling: {
    scale: 7,             // how many ducks tall
    glow: 1.35,           // how brightly its skin burns
    faceLight: 45,        // how hard your light hits its face when you switch it back on
    light: 60, reach: 34, // the light it throws on the desk, and how far
    smoke: 0.5,           // how thick, 0 to 1
    breath: 3,            // how loud it breathes
    // Phase 2 of the boss has its own body and human eyes
    burning: { glow: 3, fill: 0.09, flames: 0, eyes: { follow: 9, white: 7, back: 9, glow: 1.5 } }, // fill = how much its fire lights its own skull and skin, flames = how many lick at its back (0 = only smoke). eyes: how fast they follow you, how fast they roll up, how slowly they come back, how bright the white is
  },
  // Boss fights. Seconds and desk units, unless it says otherwise. One block per boss
  bosses: {
    hatchling: {
      phases: [
        // health = trap damage it can take. attacks = how often it picks each one. rest = wait between attacks [shortest, longest]. tempo = how fast the warnings run. speed = how fast it walks
        { health: 4, attacks: { slam: 3, bite: 2.5, stomp: 1.6 }, rest: [1.5, 2.5], tempo: 1, speed: 1 },
        // Phase 2. hurts = how much harder everything hits. stun and batteries replace the numbers further down. heat = colour of the health bar
        { health: 4, attacks: { slam: 3, bite: 1.4, feint: 2.2, stomp: 1.4, smoke: 1.7, rain: 1.7, summon: 1.2 }, rest: [1, 2], tempo: 1.08, speed: 1.15, hurts: 1.05, heat: 1.5, stun: { secs: 4.3, rest: 4.5 }, batteries: { most: 3, respawn: 7 } },
      ],
      // tell = the warning before it hits, strike = the hit itself, recover = how long it is open afterwards. damage = battery it takes. size = how wide.
      // from = how far you must be for it to pick this. locks = part of the warning after which it stops following you, 0 to 1
      attacks: {
        slam:  { tell: 1.15, strike: 0.16, recover: 1.1, damage: 18, size: 3.1, from: [0, 14], locks: 0.45, reach: 11.5 },
        bite:  { tell: 1.2, strike: 0.42, recover: 1.4, damage: 22, size: 3.1, from: [6, 24], locks: 0.5, reach: 19, goes: 9 },
        stomp: { tell: 1.25, strike: 0.16, recover: 1.2, damage: 12, size: 10.5, from: [0, 9.5] },
        // Only in phase 2. feint: fake = when the fake lunge comes, 0 to 1 of the warning
        feint: { tell: 2.2, strike: 0.4, recover: 1.5, damage: 20, size: 3.1, from: [6, 24], locks: 0.8, reach: 19, goes: 9, fake: 0.42 },
        smoke: { tell: 1.1, strike: 0.5, recover: 1.1, from: [0, 40] },
        rain:  { tell: 1.1, strike: 0.3, recover: 2.4, from: [0, 40] },
        summon: { tell: 1.2, strike: 0.3, recover: 1.3, from: [5, 40], count: [2, 3] },
      },
      // What those three leave on the desk
      hazards: {
        smoke: { size: 9.5, secs: 7, drain: 1.6, dims: 0.4 }, // drain = how much faster your battery goes in it, dims = how much of your light it swallows
        rain: { count: 13, every: 0.26, tell: 1.15, size: 2.1, around: 5, damage: 12 }, // tell = seconds the spot glows before the coal lands
        faces: { speed: 6.2, damage: 9, secs: 11, burns: 0.45, fears: 13 },            // burns = seconds of bright light that kills one, fears = how close that must be
      },
      speed: 3, near: 8.6, turnSpeed: 1.1, stepSpeed: 1.7, girth: 4.6, // walking, how close it comes, turning, how fast its feet move, how thick it is
      hurtFor: 1.7, downFor: 3.4, // how long it reels from a trap, and how long it takes to fall
      // Bright mode blinds it. reach = how close you must be, takes = how long the light must hit it, secs = how long it stays blind, rest = how long its eyes stay shut afterwards. That time only runs while you are not shining at it
      stun: { reach: 14, takes: 0.35, secs: 3.4, rest: 5 },
      slowTo: 0.55,        // how slow the fan makes it. 1 = not at all
      // damage, wait = seconds until it can be used again, miss = the same when it did nothing, reach = how close the boss must be, fuse = delay before it hits
      traps: {
        water:   { damage: 1.5, wait: 24, miss: 5, reach: 11, fuse: 0.34, pour: 8, splash: 9 },
        stapler: { damage: 1, wait: 15, miss: 3, reach: 11.5, fuse: 0.12 },
        fan:     { damage: 0.5, wait: 18, miss: 9, reach: 24, fuse: 0.6, slow: 6 },
        coffee:  { damage: 1, wait: 18, miss: 5, reach: 11, fuse: 0.34, pour: 6, splash: 9 },
        cables:  { damage: 1, wait: 17, miss: 5, reach: 6.5, fuse: 0.18, trips: 1.8 }, // trips = it falls and can't see for this long, even without your light
      },
      batteries: { onDesk: 3, respawn: 5 }, // how many lie around, and seconds until a new one
      drain: 1,            // how fast your battery drains here, against the rest of the level
      glow: { full: 1, empty: 0.4, stunned: 0.22 }, // its fire: healthy, almost beaten, blinded
      assist: { pace: 0.8, damage: 0.7, after: 3 }, // "Assist": how fast it is, how hard it hits, and after how many deaths in a row it is offered
      camera: { height: 26, distance: 33, fov: 37, lift: 4.2, look: 0.3, turnSpeed: 1.5, ease: 2.6, loose: 0.03 }, // look = how far it looks from you (0) to the boss (1)
    },
    // Level 2: the microscope. The same words as above
    examiner: {
      phases: [
        { health: 4, attacks: { drop: 2.8, beam: 2, stomp: 1.8 }, rest: [1.5, 2.5], tempo: 1, speed: 1 },
        { health: 4.5, attacks: { drop: 1.8, beam: 1.3, stomp: 1.1, bite: 2.8, sweep: 1.8, rain: 1.5, summon: 1.3 }, rest: [1, 2], tempo: 1.08, speed: 1.15, hurts: 1.05, heat: 1.5, stun: { secs: 4.3, rest: 4.5 }, batteries: { most: 3, respawn: 7 } },
      ],
      attacks: {
        drop:  { tell: 1.2, strike: 0.55, recover: 1.3, damage: 20, size: 4, from: [4, 18], locks: 0.6, reach: 14 },
        beam:  { tell: 1.5, strike: 0.65, recover: 1.1, damage: 16, size: 1.6, from: [6, 40], locks: 0.5, reach: 30 },
        stomp: { tell: 1.35, strike: 0.16, recover: 1.2, damage: 12, size: 10, from: [0, 9.5] },
        bite:  { tell: 1.2, strike: 0.42, recover: 1.4, damage: 22, size: 3, from: [5, 22], locks: 0.5, reach: 18, goes: 10 },
        sweep: { tell: 1.4, strike: 1.5, recover: 1.2, damage: 14, size: 1.6, from: [6, 26], locks: 0.7, reach: 30, turns: 1.9, over: 1.25 }, // turns = how far round it goes, over = how high you must hop
        rain:  { tell: 1.1, strike: 0.3, recover: 2.4, from: [0, 40] },
        summon: { tell: 1.2, strike: 0.3, recover: 1.3, from: [5, 40], count: [2, 3] },
      },
      hazards: {
        smoke: { size: 9.5, secs: 7, drain: 1.6, dims: 0.4 }, // it has no smoke, but the fight wants the numbers
        rain: { count: 13, every: 0.26, tell: 1.15, size: 2.1, around: 5, damage: 12 },
        faces: { speed: 6.4, damage: 9, secs: 11, burns: 0.45, fears: 13 }, // its loose eyes
      },
      speed: 3.2, near: 8, turnSpeed: 1.2, stepSpeed: 5, girth: 3.9, hurtFor: 1.7, downFor: 3.4,
      stun: { reach: 14, takes: 0.35, secs: 3.4, rest: 5 }, slowTo: 0.55,
      traps: {
        acid:    { damage: 1.5, wait: 24, miss: 5, reach: 11, fuse: 0.34, pour: 8, splash: 9 },
        spirit:  { damage: 1, wait: 18, miss: 5, reach: 11, fuse: 0.34, pour: 6, splash: 9 },
        shock:   { damage: 1.5, wait: 22, miss: 4, reach: 12, fuse: 0.16 },
        burner:  { damage: 1, wait: 18, miss: 5, reach: 11.5, fuse: 0.3 },
        hoses:   { damage: 1, wait: 17, miss: 5, reach: 6.5, fuse: 0.18, trips: 1.8 },
      },
      batteries: { onDesk: 3, respawn: 5 }, drain: 1,
      glow: { full: 1, empty: 0.5, stunned: 0.12 },
      assist: { pace: 0.8, damage: 0.7, after: 3 },
      camera: { height: 26, distance: 34, fov: 37, lift: 4.2, look: 0.3, turnSpeed: 1.5, ease: 2.6, loose: 0.03 },
    },
  },
  // The notebook on the lab bench, whose drawing comes alive. near = how close you must be, fps = drawings per second (low = shaky pen), pace = how fast the whole scene goes, through = how much light comes through the torn paper, clear = in the low shot, things further away than this are not drawn
  notebook: { on: true, near: 2.3, fps: 12, pace: 1, through: 0.16, clear: 17 },
  // Music made in code. levels = how loud, unease and danger = where they start and where they are full
  music: {
    levels: { base: 0.45, unease: 0.85, danger: 0.7, hatchling: 0.8, chase: 0.7, burning: 0.75, home: 0.75, drone: 0.5, hum: 0.05, room: 0.16 },
    unease: [0.22, 0.6],
    danger: [0.25, 0.7],
    fade: { in: { chase: 1, danger: 1.5, other: 2.6 }, out: 3, toSilence: 1, fromSilence: 3 }, // seconds
    sagBelow: 20,         // battery at which the music starts to go bad
    sag: 0.13,            // how much slower and lower it gets at empty
  },
  // volume here is the loudest the main slider can go. sfx, ambience and music are the loudness at the middle of their own sliders
  sound: {
    hit: 1, roar: 0.6,   // the jump hits, and the Hatchling's roar on top of them
    rest: 0.5,            // everything that is not a jump hit. Lower = the hits stand out more, 0 to 1
    under: 0,           // how much of everything else you still hear during a hit, 0 to 1
    push: 1.7,            // squeezes the hits against the ceiling. Higher = louder and harsher
    screams: [1, 2, 3, 4, 5, 6], // which jump-N.mp3 screams are used. Never the same twice in a row
    battery: 3, batteryGain: 0.8, // which battery-N.mp3 plays when you grab a battery, and how loud
    keys: 1,              // the soft click of keyboard keys under your feet
    volume: 1, echo: 0.5, sfx: 1, ambience: 1, music: 1, voice: 0.5,
    spikes: ["death-scream", "sting", "slash", "chop", "crunch", "boom", "tear", "static", "crackle", "zap", "stapler", "stomp", "thud"], gentle: 0.45, // turned down by "fewer jumpscares"
  },
  world: {
    gravity: 32,
    dust: 420,        // specks floating in the light, on Ultra. Lower levels show a share of it
  },
  // The room itself. Keep these tiny: the darkness is the game.
  room: {
    moon: 0.22,       // moonlight and standby glow, baked in Blender (see art/bake)
    corners: 1,       // baked dark corners and contact shadows, 0 to 1
    glint: 0.12,      // faint window reflection in metal, glass and glaze
  },
  look: {
    tone: "aces",     // "aces" = punchy film look, "agx" = softer and flatter
    exposure: { aces: 0.8, agx: 0.72, neutral: 1 },
    bloom: 0.35,
    bloomFrom: 0.72,  // only things brighter than this glow
    grain: 0.12,
    grainWeak: 0.14,  // extra grain when the battery is almost empty
    vignette: 0.62,
    scaredSplit: 0.0035, // colour split when scared
    hitSplit: 0.013, // colour split when the head comes off
    shake: 1,         // camera shake. 0 = none
  },
  // The camera lens. Focus is always on the duck.
  lens: {
    soft: 11,         // strongest blur, in thousandths of the screen height. 0 = everything sharp
    sharp: 0.06,      // how much around the duck stays fully sharp
    bite: 3.4,        // how quickly it goes soft outside of that
    death: 0.3,       // how much of the blur is left in the last scene, so you see what is behind you
    pull: 3.2,        // how fast the focus follows. Lower = lazier
    breathe: 1,       // slow drift of the focus, stronger when hunted. 0 = none
    streak: 0.7,      // motion blur on sprints and lunges only. 0 = none
  },
  // Fog, distance and dirt on the lens. The fog has no light of its own.
  air: {
    fog: 0.26,        // how thick
    top: 1.7,         // how high it reaches. The duck is about 2 tall
    light: 0.045,     // how much of the duck's light it catches
    away: 0.03,       // how fast far things fade
    cold: "#8fb4c8",  // colour of far things
    dirt: 0.1,        // smudges on the lens in Bright Mode
  },
  // Colour grading. Or drop your own public/luts/normal.cube and fear.cube.
  grade: {
    amount: 1,        // 0 = no grading
    fearAmount: 1,    // how far the fear look takes over in a chase
    normal: { shadows: "#0f6a70", highlights: "#ffb566", tint: 0.45, saturation: 1.02, contrast: 1.05, crush: 0.004 },
    fear:   { shadows: "#1d4a55", highlights: "#d9c9a8", tint: 0.4, saturation: 0.42, contrast: 1.18, crush: 0.03 },
  },
  clutter: 1,         // how much small mess lies around, 0 to 1
  spill: {
    mirror: 768,      // sharpness of the mirror picture (High and Ultra)
    shine: 0.2,       // how strongly the water mirrors
    wet: 0.5,         // how dark wet wood gets. Lower = darker
    caustics: 0.75,   // bright lines of light bent through the glass
  },
  // What everything is made of. Photos are in public/skins, all CC0 (see art/textures).
  materials: {
    dustColor: "#6b6258",
    desk: {
      tile: 24,        // how many units one photo of planks covers
      depth: 0.16,     // how deep the gaps and knots go (High and Ultra)
      bump: 1.1,
      color: [2.0, 2.15, 2.0], // brightens the photo: red, green, blue
      rough: [0.42, 0.95], // worn varnish, dry grain
      dust: 0.35, prints: 0.3,
    },
    // photo = which texture, size = units one photo covers, bump = how strong the relief is, rough + tone = how much the photo changes shine and colour
    // wear = rubbed edges, dust = on top of things, prints = fingerprints, scratches. soft = light bleeding through, rim = edge light
    kinds: {
      plastic: { photo: "plastic", size: 3, bump: 0.16, rough: 0.35, tone: 0.25, wear: 0.4, wearColor: "#fff2d8", dust: 0.4, prints: 0.45, scratches: 0.25 },
      cover:   { photo: "plastic", size: 2.2, bump: 0.1, rough: 0.35, tone: 0.3, dust: 0.3, prints: 0.6, scratches: 0.3 },
      pages:   { photo: "paper", size: 1.4, bump: 0.35, rough: 0.3, tone: 0.6, dust: 0.1 },
      mouse:   { photo: "plastic", size: 1.6, bump: 0.1, rough: 0.3, tone: 0.2, dust: 0.15, prints: 0.5, scratches: 0.25 },
      keys:    { photo: "plastic", size: 2.6, bump: 0.1, rough: 0.5, tone: 0.3, wear: 0.5, wearColor: "#fff2d8", dust: 0.2, prints: 0.9, scratches: 0.15 },
      glass:   { photo: "ceramic", size: 9, bump: 0, rough: 0.1, tone: 0, dust: 0.3, prints: 1, scratches: 0.3 },
      metal:   { photo: "metal", size: 3.2, bump: 0.14, rough: 0.7, tone: 0.5, wear: 0.4, wearColor: "#ffffff", dust: 0.25, prints: 0.6, scratches: 0.5 },
      brass:   { photo: "ceramic", size: 2.2, bump: 0.12, rough: 1, tone: 1, wear: 0.7, wearColor: "#f0cf80", wearMetal: 0.9, dust: 0.35, prints: 0.8, scratches: 0.6 }, // tarnished
      painted: { photo: "plastic", size: 4, bump: 0.12, rough: 0.3, tone: 0.2, wear: 1, wearColor: "#a8a29a", wearMetal: 0.8, dust: 0.4, prints: 0.5, scratches: 0.6 },
      ceramic: { photo: "ceramic", size: 4, bump: 0.02, rough: 0.3, tone: 0.2, wear: 0.15, wearColor: "#fff8ea", dust: 0.15, prints: 0.5, scratches: 0.2 },
      clay:    { photo: "paper", size: 2.4, bump: 1, rough: 0.4, tone: 0.6, wear: 0.3, wearColor: "#e2a184", dust: 0.8 },
      paper:   { photo: "paper", size: 2.6, bump: 0.4, rough: 0.2, tone: 0.3, wear: 0.2, wearColor: "#fff6e0", dust: 0.12 },
      tin:     { photo: "metal", size: 2.4, bump: 0.12, rough: 0.5, tone: 0.3, dust: 0.25, prints: 0.8, scratches: 0.7, worn: { rust: 0.28, hands: 0.6, pits: 0.3 } }, // a paint can
      skin:    { photo: "ceramic", size: 2, bump: 0.12, rough: 0.35, tone: 0.2, dust: 0.25, prints: 0.4, scratches: 0.2 }, // paint that dried
      lampcoat: { photo: "plastic", size: 3, bump: 0.12, rough: 0.4, tone: 0.25, dust: 0.3, prints: 0.9, scratches: 0.5, blotchColor: "#2c1308", worn: { chip: 0.035, rust: 0.4, hands: 0.75 } }, // enamel, mostly still there
      strap:   { photo: "leather", size: 1.6, bump: 0.7, rough: 0.4, tone: 0.5, wear: 0.3, wearColor: "#a5744a", dust: 0.2, worn: { size: 4, hands: 0.5 } },
      carton:  { photo: "card", size: 5, bump: 0.35, rough: 0.3, tone: 0.3, wear: 0.15, wearColor: "#e8cfa0", dust: 0.2 }, // the shipping box: most of it is painted
      card:    { photo: "card", size: 4, bump: 0.7, rough: 0.3, tone: 0.6, wear: 0.4, wearColor: "#e8cfa0", dust: 0.3 },
      cloth:   { photo: "fabric", size: 2.2, bump: 1.1, rough: 0.3, tone: 0.8, wear: 0.9, wearColor: "#e9d9bd", dust: 0.7 },
      rubber:  { photo: "rubber", size: 2.4, bump: 0.6, rough: 0.4, tone: 0.5, wear: 0.3, wearColor: "#6a6468", dust: 0.7, prints: 0.2 },
      pad:     { photo: "leather", size: 1.6, bump: 0.9, rough: 0.4, tone: 0.5, wear: 0.3, wearColor: "#6a6468", dust: 0.4 },
      eraser:  { photo: "rubber", size: 1.8, bump: 0.7, rough: 0.3, tone: 0.5, wear: 0.8, wearColor: "#6a5a58", dust: 0.3, soft: "#5a1a10" },
      leaf:    { photo: "leather", size: 1.2, bump: 0.6, rough: 0.5, tone: 0.8, dust: 0.5, soft: "#6a8a20" },
      crumb:   { photo: "leather", size: 0.5, bump: 1, rough: 0.3, tone: 0.8 },
      cookie:  { photo: "leather", size: 1.5, bump: 1.6, rough: 0.3, tone: 1, wear: 0.7, wearColor: "#e8c48a", soft: "#3a1c06" },
      // The garage: oil, rust and paint that has come off
      // worn: chip = how much paint is gone, under + primer = what shows then, rust = how much, hands = grease and fading, pits, size = units one map covers
      oiled:   { photo: "ground", size: 2.6, bump: 0.35, rough: 0.7, tone: 0.5, wear: 0.5, wearColor: "#e2e0d8", wearMetal: 0.95, dust: 0.12, prints: 0.8, scratches: 0.7, blotchColor: "#2a1207", worn: { rust: 0.13, hands: 0.6, pits: 0.5 } }, // ground steel
      chrome:  { photo: "ceramic", size: 3, bump: 0.03, rough: 0.5, tone: 0.2, wear: 0.3, wearColor: "#ffffff", wearMetal: 0.95, dust: 0.1, prints: 0.9, scratches: 0.6, blotchColor: "#2a1207", worn: { size: 3.4, rust: 0.05, hands: 0.3, pits: 0.9 } },
      satin:   { photo: "cast", size: 2, bump: 0.3, rough: 0.6, tone: 0.35, wear: 0.9, wearColor: "#f2f1ec", wearMetal: 0.95, dust: 0.1, prints: 0.6, scratches: 0.5, blotchColor: "#2a1207", worn: { size: 3.4, rust: 0.07, hands: 0.4, pits: 0.5 } }, // the pebbly chrome of a wrench
      forged:  { photo: "cast", size: 2.2, bump: 0.45, rough: 0.7, tone: 0.5, wear: 0.9, wearColor: "#b9b8b2", wearMetal: 0.95, dust: 0.15, prints: 0.6, scratches: 0.5, blotchColor: "#241006", worn: { size: 4, rust: 0.15, hands: 0.5, pits: 0.7 } },
      rusted:  { photo: "cast", size: 2.4, bump: 0.8, rough: 0.9, tone: 0.7, wear: 0.4, wearColor: "#8f8577", wearMetal: 0.8, dust: 0.2, prints: 0.2, scratches: 0.4, blotchColor: "#32160a", worn: { size: 4, rust: 0.8, hands: 0.5, pits: 1 } },
      toolpaint: { photo: "plastic", size: 3, bump: 0.2, rough: 0.4, tone: 0.3, wear: 0, dust: 0.25, prints: 0.8, scratches: 0.7, blotchColor: "#2c1308", worn: { chip: 0.1, rust: 0.45, hands: 0.6 } }, // sheet steel
      castpaint: { photo: "cast", size: 3, bump: 0.42, rough: 0.4, tone: 0.3, wear: 0, dust: 0.25, prints: 0.7, scratches: 0.4, blotchColor: "#2c1308", worn: { chip: 0.13, rust: 0.4, hands: 0.6, under: "#565856" } }, // thick paint over cast iron
      casing:  { photo: "cast", size: 1.1, bump: 0.2, rough: 0.45, tone: 0.2, wear: 0.3, wearColor: "#8f897c", dust: 0.3, prints: 0.9, scratches: 0.35, worn: { size: 6, hands: 0.75, pits: 0.35 } }, // moulded plastic
      dipped:  { photo: "ceramic", size: 1.6, bump: 0.05, rough: 0.5, tone: 0.3, wear: 0.15, wearColor: "#8d7f78", dust: 0.15, prints: 0.8, scratches: 0.4, worn: { size: 3, hands: 0.7, pits: 0.6 } }, // the soft skin on pliers
      resinRed:    { photo: "ceramic", size: 2, bump: 0.04, rough: 0.4, tone: 0.2, dust: 0.1, prints: 0.9, scratches: 0.5, soft: "#a01408", worn: { size: 4, hands: 0.4, pits: 0.4 } }, // see-through screwdriver handles
      resinYellow: { photo: "ceramic", size: 2, bump: 0.04, rough: 0.4, tone: 0.2, dust: 0.1, prints: 0.9, scratches: 0.5, soft: "#b06a08", worn: { size: 4, hands: 0.4, pits: 0.4 } },
      resinBlue:   { photo: "ceramic", size: 2, bump: 0.04, rough: 0.4, tone: 0.2, dust: 0.1, prints: 0.9, scratches: 0.5, soft: "#0c3a80", worn: { size: 4, hands: 0.4, pits: 0.4 } },
      pressed: { photo: "paper", size: 2.2, bump: 0.7, rough: 0.35, tone: 0.5, dust: 0.1, prints: 0.4, worn: { size: 13, hands: 0.55 } }, // hardboard, the wall
      grip:    { photo: "rubber", size: 1.5, bump: 1, rough: 0.5, tone: 0.6, wear: 0.7, wearColor: "#6d6a66", dust: 0.45, prints: 0.6, worn: { size: 3.4, hands: 0.7, pits: 0.4 } },
      timber:  { photo: "card", size: 3.4, bump: 0.2, rough: 0.35, tone: 0.3, wear: 0.5, wearColor: "#cfae7c", dust: 0.3, prints: 0.3, scratches: 0.3, worn: { size: 7, hands: 0.6, pits: 0.4 } },
      rag:     { photo: "fabric", size: 1.3, bump: 1.5, rough: 0.3, tone: 0.9, wear: 0.3, wearColor: "#cbb99a", dust: 0.1, worn: { size: 5, hands: 0.8 } },
      // Monsters
      castiron: { photo: "plastic", size: 2.6, bump: 0.4, rough: 0.5, tone: 0.5, wear: 0.9, wearColor: "#6e5a4a", wearMetal: 0.5, dust: 0.25, scratches: 0.7, blotchColor: "#5a2c14", blotch: 0.8 }, // The Examiner: black paint, with rust coming through
      oldbrass: { photo: "ceramic", size: 2, bump: 0.16, rough: 1, tone: 1, wear: 0.9, wearColor: "#e8c67c", wearMetal: 0.95, dust: 0.2, prints: 0.6, scratches: 0.9, blotchColor: "#33220f", blotch: 0.75 },
      cord:    { photo: "rubber", size: 1.4, bump: 0.9, rough: 0.5, tone: 0.8, dust: 0.9, prints: 0.3, rim: "#7f98a8", rimPower: 0.05 },
      pins:    { photo: "metal", size: 1.2, bump: 0.4, rough: 0.8, tone: 0.7, scratches: 0.8, rim: "#9fb4c0", rimPower: 0.05 },
      flesh:   { photo: "leather", size: 0.8, bump: 1.1, rough: 0.5, tone: 1, soft: "#c01808", rim: "#ff8a70", rimPower: 0.07 },
      tooth:   { photo: "ceramic", size: 0.7, bump: 0.1, rough: 0.5, tone: 0.9, soft: "#8a4a18", rim: "#ffd9b0", rimPower: 0.04 },
      hatchSkin: { photo: "leather", size: 1.5, bump: 0.45, rough: 0.35, tone: 0.45, soft: "#b02a12", rim: "#ff7048", rimPower: 0.05 },
      hatchBone: { photo: "ceramic", size: 2.4, bump: 0.35, rough: 0.4, tone: 0.7, prints: 0, scratches: 0.5, soft: "#4a2410", rim: "#ffcfa0", rimPower: 0.03 },
      note:    { photo: "paper", size: 1.8, bump: 0.45, rough: 0.2, tone: 0.35, soft: "#7a4a14", rim: "#c8b890", rimPower: 0.03 },
    },
    duck: { bump: 0.35, mottle: 0.18, wax: 0.32, thin: 0.35, rim: 0.3 }, // skin relief, uneven glow, waxy shine, brighter thin parts, soft edge
  },
  // The lab bench of level 2: dark marble
  bench: {
    reflect: 8,        // how strongly the marble mirrors things. 0 = not at all. Only High and Ultra, see gloss below
    tile: 22, bump: 0.3, // units one picture of marble covers, how deep veins and pits are
    rough: [0.12, 0.5],  // polished, worn
    dirt: 0.55,          // grime and dust that break up the mirror
    chips: 1,            // how damaged the edges are. 0 = like new
    // What got out of the petri dish
    growth: {
      breathe: 0.55, creep: 0.6, glow: 0.05, // how much it swells, how far its edges crawl, how bright it is in the dark
      strands: 13, swimmers: 34, bubbles: 60, // how many of each
      spit: 0.3, every: [5, 11],             // share of bubbles that spit, seconds between the big jets
      eyes: [[-1.5, 0.9, 0.5], [1.4, -1.3, 0.36], [5.6, 1.6, 0.55], [-3.4, 4.6, 0.42], [4.4, 4.7, 0.36]], wake: 9, // x, z from the middle of the dish, size. wake = how close you are when they open
    },
    scale: { duck: 86.4, settle: 1.5, unit: "g", pan: [5.4, 1.2, 5.6] }, // what the duck weighs, and how many seconds the digits need to calm down
    drip: { grow: [2.2, 4.6], wait: [0.4, 1.8] },  // the blood under the microscope: seconds a drop takes to swell, and seconds of nothing in between
    flame: { on: true, color: "#6f9dff", power: 26, reach: 13, flicker: 0.35 }, // the weak gas flame. on: false = unlit
  },
  // Picture quality. Picked by itself for each computer, or by the player in Settings.
  // pixels = sharpness limit, shadow = shadow picture size, blockers + taps = shadow smoothness (blockers 0 = simple soft shadows), smooth = edge smoothing, bake = moonlight picture size
  // wood = desk photo size, sides = how carefully photos wrap around shapes (1 or 2), deep = steps for real depth in the desk (0 = off), coat = wet and glazed shine, clutter = share of the small mess, mirror = real reflections in the spilled water, gloss = size of the reflection picture in the marble (0.5 = half, 0 = off)
  // lens = blur samples (0 = no lens blur and no motion blur), fog = steps through the fog, dust = share of the floating dust, hatch = Hatchling picture size, smoke = puffs around it
  quality: {
    low:    { stains: 2048, pixels: 1,    shadow: 512,  blockers: 0,  taps: 5,  smooth: 2, bake: 1024, wood: 1024, sides: 1, deep: 0, coat: 0, clutter: 0.45, mirror: 0, lens: 0, fog: 2, dust: 0.25, hatch: 1024, smoke: 20, gloss: 0 },
    medium: { stains: 2048, pixels: 1,    shadow: 1024, blockers: 0,  taps: 9,  smooth: 4, bake: 1024, wood: 1024, sides: 1, deep: 0, coat: 1, clutter: 0.75, mirror: 0, lens: 10, fog: 3, dust: 0.45, hatch: 2048, smoke: 34, gloss: 0 },
    high:   { stains: 3072, pixels: 1.25, shadow: 1024, blockers: 7,  taps: 11, smooth: 4, bake: 2048, wood: 2048, sides: 2, deep: 8, coat: 1, clutter: 1, mirror: 1, lens: 18, fog: 4, dust: 0.75, hatch: 2048, smoke: 52, gloss: 0.4 },
    ultra:  { stains: 4096, pixels: 2,    shadow: 2048, blockers: 12, taps: 28, smooth: 4, bake: 2048, wood: 2048, sides: 2, deep: 18, coat: 1, clutter: 1, mirror: 1, lens: 22, fog: 5, dust: 1, hatch: 3520, smoke: 72, gloss: 0.5 },
    ultraFrom: 400,   // benchmark score a graphics chip needs for Ultra
  },
};
