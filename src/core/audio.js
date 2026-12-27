import * as THREE from "three";

const FILES = ["quack-1", "quack-2", "whisper", "whisper-far", "giggle-1", "giggle-2", "stapler", "stapler-click", "paper-1", "paper-2", "wet", "tear", ...[1, 2, 3, 4, 5, 6].map((n) => `battery-${n}`)];
const TAU = Math.PI * 2, rnd = () => Math.random() * 2 - 1;
const soft = (k) => { let y = 0; return (x) => (y += (x - y) * k); }; // smooths noise: lower = darker

// Sounds made in code. Each gives [seconds, function that returns the wave at time t].
const MADE = {
  thump: () => [0.35, (t) => Math.sin(TAU * (52 * t + 1.4 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 13)],
  breath: () => { const a = soft(0.16), b = soft(0.5); return [2.4, (t) => { const n = b(rnd()) - a(rnd()) * 0.4, i = Math.sin(Math.PI * Math.min(1, t / 0.9)) ** 2, o = t > 1.05 ? Math.sin(Math.PI * Math.min(1, (t - 1.05) / 1.3)) ** 1.5 : 0; return n * (i * 0.5 + o * 0.75); }]; },
  zap: () => { let p = 0; return [0.75, (t) => { p += (160 + 2600 * Math.min(1, t * 3.2) ** 2) / 44100; const saw = (p % 1) * 2 - 1; return (saw * 0.45 + rnd() * 0.5 * (Math.sin(t * 190) > 0.2)) * Math.exp(-t * 5) + Math.sin(TAU * 70 * t) * Math.exp(-t * 9); }]; },
  chime: () => [0.9, (t) => [660, 990, 1485].reduce((s, f, i) => s + (t > i * 0.055 ? Math.sin(TAU * f * t) * Math.exp(-(t - i * 0.055) * 7) : 0), 0) * 0.3],
  bump: () => { const f = soft(0.12); return [0.22, (t) => f(rnd()) * 2.4 * Math.exp(-t * 34) + Math.sin(TAU * 128 * t) * Math.exp(-t * 28) * 0.8]; },
  thud: () => { const f = soft(0.05); return [0.5, (t) => f(rnd()) * 4 * Math.exp(-t * 16) + Math.sin(TAU * (68 - 30 * t) * t) * Math.exp(-t * 10)]; },
  clack: () => [0.09, (t) => rnd() * Math.exp(-t * 130) * 0.8 + Math.sin(TAU * 1900 * t) * Math.exp(-t * 95) * 0.25 + (t > 0.045 ? rnd() * Math.exp(-(t - 0.045) * 190) * 0.4 : 0)],
  switch: () => [0.16, (t) => (rnd() * 0.6 + Math.sin(TAU * 420 * t)) * Math.exp(-t * 70) + (t > 0.06 ? rnd() * Math.exp(-(t - 0.06) * 120) * 0.6 : 0)],
  step: () => { const f = soft(0.22); return [0.07, (t) => f(rnd()) * 1.8 * Math.sin(Math.PI * Math.min(1, t / 0.07)) ** 0.6 * Math.exp(-t * 40)]; },
  key: () => { const f = soft(0.3), g = soft(0.6); return [0.09, (t) => f(rnd()) * 1.5 * Math.exp(-t * 85) + Math.sin(TAU * 235 * t) * 0.4 * Math.exp(-t * 60) + (t > 0.012 ? g(rnd()) * 0.5 * Math.exp(-(t - 0.012) * 260) : 0)]; }, // a soft, worn keyboard key
  whoosh: () => { const f = soft(0.3); return [0.26, (t) => f(rnd()) * Math.sin(Math.PI * t / 0.26) ** 2]; },
  slash: () => { const f = soft(0.75); return [0.5, (t) => f(rnd()) * Math.exp(-(((t - 0.09) / 0.045) ** 2)) + (Math.sin(TAU * 3100 * t) + Math.sin(TAU * 4630 * t)) * 0.16 * (t > 0.09 ? Math.exp(-(t - 0.09) * 9) : 0)]; },
  crackle: () => [0.25, (t) => (Math.random() < 0.02 ? rnd() * 3 : 0) + Math.sign(Math.sin(TAU * 100 * t)) * 0.1 * Math.exp(-t * 9)],
  buzz: () => [0.55, (t) => Math.sign(Math.sin(TAU * 148 * t)) * 0.4 * (0.75 + 0.25 * Math.sin(TAU * 31 * t)) * Math.min(1, (0.55 - t) * 30)],
  static: () => { const f = soft(0.6); return [1.3, (t) => f(rnd()) * (0.4 + 0.6 * (Math.sin(t * 61) > 0)) * Math.exp(-t * 1.4)]; },
  click: () => { const f = soft(0.45); return [0.06, (t) => (f(rnd()) + Math.sin(TAU * (1500 - 15000 * t) * t)) * Math.exp(-t * 95)]; }, // wet tongue click
  scrape: () => { const a = soft(0.55), b = soft(0.2); let g = 0; return [2, (t) => { if (Math.random() < 0.004) g = 1; g *= 0.9985; return (a(rnd()) - b(rnd())) * (0.35 + g * 0.9) * (0.7 + 0.3 * Math.sin(TAU * 9 * t)); }]; },
  // Sounds of the death scene
  gasp: () => { const a = soft(0.12), b = soft(0.45); return [0.5, (t) => { const n = rnd(); return (b(n) - a(n) * 0.7) * 2 * Math.min(1, t / 0.4) ** 1.6 * (t < 0.42 ? 1 : Math.exp(-(t - 0.42) * 90)) * (0.85 + 0.15 * Math.sin(TAU * 27 * t)); }]; }, // a sharp breath in
  chop: () => { const f = soft(0.7), g = soft(0.16); return [0.55, (t) => f(rnd()) * 1.3 * Math.exp(-(((t - 0.035) / 0.022) ** 2)) + g(rnd()) * 3.2 * Math.exp(-Math.max(0, t - 0.04) * 13) * (t > 0.03) * (0.55 + 0.45 * Math.sin(TAU * (38 - 30 * t) * t)) + Math.sin(TAU * (95 - 80 * t) * t) * 0.7 * Math.exp(-t * 15)]; }, // a blade through something wet
  crunch: () => { const hits = Array.from({ length: 24 }, () => [Math.random() ** 1.3 * 0.3, 260 + Math.random() * 1500, 0.4 + Math.random() * 0.8]), f = soft(0.5); return [0.5, (t) => hits.reduce((s, [at, h, g]) => { const d = t - at; return d < 0 || d > 0.05 ? s : s + (f(rnd()) * 1.6 + Math.sin(TAU * h * d) * 0.5) * g * Math.exp(-d * 130); }, 0) + Math.sin(TAU * 74 * t) * Math.exp(-t * 18) * 0.6]; },
  gurgle: () => { const pops = Array.from({ length: 52 }, () => [Math.random() ** 0.9 * 1.25, 110 + Math.random() * 330, 0.3 + Math.random() * 0.7]), f = soft(0.1); return [1.5, (t) => (pops.reduce((s, [at, h, g]) => { const d = t - at; return d < 0 || d > 0.09 ? s : s + Math.sin(TAU * h * d * (1 + d * 8)) * g * Math.exp(-d * 42); }, 0) * 0.5 + f(rnd()) * 1.4 * (0.5 + 0.5 * Math.sin(TAU * 13 * t + 3 * Math.sin(t * 21)))) * Math.min(1, t * 20) * Math.exp(-t * 1.7)]; },
  boom: () => { const f = soft(0.025); return [2.6, (t) => Math.sin(TAU * (31 * t + 1.5 * (1 - Math.exp(-t * 9)))) * 1.1 * Math.exp(-t * 2.3) + f(rnd()) * 4 * Math.exp(-t * 6) + Math.sin(TAU * (62 * t + 1.1 * (1 - Math.exp(-t * 18)))) * 0.6 * Math.exp(-t * 6)]; },
  // Sounds of the boss fight. Each attack has its own warning
  growl: () => { const w = soft(0.02), f = soft(0.12); let p = 0; return [1.2, (t) => { p += (46 + 62 * t * t + w(rnd()) * 260) / 44100; const s = (p % 1) * 2 - 1; return (s ** 3 * 1.1 + f(rnd()) * 1.1 * (0.6 + 0.4 * Math.sin(TAU * 27 * t))) * Math.min(1, t * 5) * Math.min(1, (1.2 - t) * 9) * (0.45 + 0.55 * t); }]; }, // a claw goes up
  inhale: () => { const a = soft(0.1), b = soft(0.5); return [1.25, (t) => { const n = rnd(), k = t / 1.25; return (b(n) - a(n) * 0.8) * 2.2 * k ** 1.5 * Math.min(1, (1.25 - t) * 14) * (0.8 + 0.2 * Math.sin(TAU * (18 + 30 * k) * t)); }]; }, // it is about to bite
  rumble: () => { const a = soft(0.012), b = soft(0.05); return [1.5, (t) => (a(rnd()) * 9 + b(rnd()) * 1.6 + Math.sin(TAU * 34 * t) * 0.35) * Math.min(1, t * 1.1) * Math.min(1, (1.5 - t) * 7) * (0.75 + 0.25 * Math.sin(TAU * 13 * t))]; }, // it is about to stomp
  hiss: () => { const a = soft(0.8), b = soft(0.3); return [2.2, (t) => { const n = rnd(); return (a(n) - b(n) * 0.7) * 1.7 * Math.min(1, t * 40) * (Math.exp(-t * 1.7) + 0.7 * Math.exp(-t * 9)) * (0.8 + 0.2 * Math.sin(t * 90 + Math.sin(t * 37) * 4)); }]; }, // water on embers
  splash: () => { const a = soft(0.45), b = soft(0.12), pops = Array.from({ length: 30 }, () => [0.05 + Math.random() ** 1.4 * 0.7, 380 + Math.random() * 1100, Math.random()]); return [1, (t) => (a(rnd()) - b(rnd()) * 0.4) * 1.5 * Math.min(1, t * 60) * Math.exp(-t * 7) + pops.reduce((s, [at, h, g]) => { const d = t - at; return d < 0 || d > 0.06 ? s : s + Math.sin(TAU * h * d * (1 + d * 8)) * Math.exp(-d * 60) * g * 0.4; }, 0)]; },
  wind: () => { const a = soft(0.1), b = soft(0.03); return [2, (t) => (a(rnd()) * 1.5 + b(rnd()) * 2) * 0.8 + Math.sin(TAU * 96 * t) * 0.08]; }, // the fan. Loops
  "shriek-short": () => { const f = soft(0.5), w = soft(0.01); let p = 0, r = 0; return [1.1, (t) => { const h = (620 + 420 * Math.sin(Math.PI * Math.min(1, t * 1.6)) - 260 * t + w(rnd()) * 2400); p += h / 44100; r += h * 1.49 / 44100; const s = Math.sin(TAU * p + 2.2 * Math.sin(TAU * r)); return (Math.tanh(s * 2.2) * 0.5 + f(rnd()) * 0.55) * Math.min(1, t * 30) * Math.exp(-t * 2.7) * (0.75 + 0.25 * Math.sin(TAU * 46 * t)); }]; }, // it is hurt
  crack: () => { const hits = Array.from({ length: 16 }, (_, i) => [i ? Math.random() ** 2 * 0.4 : 0, 180 + Math.random() * 900, i ? 0.3 + Math.random() * 0.5 : 1.3]), f = soft(0.6); return [0.8, (t) => hits.reduce((s, [at, h, g]) => { const d = t - at; return d < 0 || d > 0.12 ? s : s + (f(rnd()) * 1.7 * Math.exp(-d * 170) + Math.sin(TAU * h * d * (1 - d * 3)) * 0.8 * Math.exp(-d * 55)) * g; }, 0) + Math.sin(TAU * 58 * t) * Math.exp(-t * 12) * 0.6]; }, // a very thick shell
  fire: () => { const a = soft(0.06), b = soft(0.4); let v = 0; return [4, (t) => { if (Math.random() < 0.0009) v = 0.5 + Math.random() * 1.2; v *= 0.985; return a(rnd()) * 2.6 * (0.8 + 0.2 * Math.sin(TAU * 3 * t / 4)) + b(rnd()) * (0.12 + v); }]; }, // flames. Loops
  // Everything electric gives up: a hum that sinks, and three clicks
  powerdown: () => { let p = 0; const f = soft(0.3); return [2.6, (t) => { p += (118 * Math.exp(-t * 1.5) + 14) / 44100; const hum = Math.tanh((Math.sin(TAU * p) + 0.5 * Math.sin(TAU * p * 2) + 0.3 * Math.sin(TAU * p * 5)) * 1.6) * Math.min(1, t * 40) * Math.exp(-t * 1.3); const click = [0, 0.34, 0.8].reduce((s, at) => { const d = t - at; return d < 0 ? s : s + f(rnd()) * 3 * Math.exp(-d * 130); }, 0); return hum * 0.55 + click; }]; },
  // Its last scream: it starts huge, tears, and gets smaller and higher until there is no air left
  "death-scream": () => { const f = soft(0.5), w = soft(0.006); let p = 0, r = 0, l = 0; return [3.1, (t) => { const k = t / 3.1, h = 470 + 260 * Math.sin(Math.PI * Math.min(1, t * 1.2)) + 620 * k * k + w(rnd()) * (2600 + 3000 * k); p += h / 44100; r += h * 1.5 / 44100; l += (150 - 70 * k) / 44100; const s = Math.sin(TAU * p + (2.8 - 1.6 * k) * Math.sin(TAU * r)), low = Math.tanh(Math.sin(TAU * l) * 3) * (1 - k) ** 2; return (Math.tanh(s * 2.6) * 0.5 + low * 0.45 + f(rnd()) * (0.4 + 0.5 * k)) * Math.min(1, t * 25) * (1 - k) ** 0.8 * (0.6 + 0.4 * Math.sin(TAU * (11 + 9 * k) * t)); }]; },
  ash: () => { const a = soft(0.25), b = soft(0.7); let v = 0; return [2.2, (t) => { if (Math.random() < 0.012 * Math.exp(-t * 1.6)) v = 0.4 + Math.random(); v *= 0.985; return a(rnd()) * 2.2 * Math.min(1, t * 30) * Math.exp(-t * 2.4) + b(rnd()) * v * 0.7 * Math.exp(-t); }]; }, // something falls apart into dust
  crayon: () => { const a = soft(0.55), b = soft(0.1); return [0.75, (t) => { const s = Math.abs(Math.sin(TAU * 3.1 * t)) ** 0.6; return (a(rnd()) - b(rnd())) * 1.3 * s * (0.6 + 0.4 * Math.sin(TAU * 74 * t)) * Math.min(1, t * 20) * Math.min(1, (0.75 - t) * 12); }]; }, // wax on paper
  flare: () => { const a = soft(0.05), b = soft(0.25); return [1.8, (t) => (a(rnd()) * 6 + b(rnd()) * 1.2) * Math.min(1, t * 14) * Math.exp(-t * 2.6) + Math.sin(TAU * (64 * t - 12 * t * t)) * 0.7 * Math.exp(-t * 4)]; }, // something catches fire at once
  // Sounds of the scares
  scuttle: () => { const f = soft(0.5); let e = 0, next = 0; return [1.3, (t) => { if (t > next) { e = 0.5 + Math.random() * 0.5; next = t + 0.016 + Math.random() * 0.022; } e *= 0.9965; return (f(rnd()) * 1.5 + Math.sin(TAU * 2300 * t) * 0.3) * e * Math.min(1, t * 12) * Math.min(1, (1.3 - t) * 5); }]; }, // many hard little feet
  stomp: () => { const a = soft(0.02), b = soft(0.12); return [1.7, (t) => Math.sin(TAU * (27 * t + 1.1 * (1 - Math.exp(-t * 11)))) * Math.exp(-t * 3.4) + Math.sin(TAU * (52 * t + 1.6 * (1 - Math.exp(-t * 20)))) * 0.7 * Math.exp(-t * 6) + a(rnd()) * 3.4 * Math.exp(-t * 5) + b(rnd()) * 0.9 * Math.exp(-t * 26)]; },
  rattle: () => { const hits = Array.from({ length: 26 }, () => [Math.random() ** 1.7 * 0.8, 1800 + Math.random() * 4200, 0.3 + Math.random() * 0.7]); return [1.1, (t) => hits.reduce((s, [at, f, g]) => { const d = t - at; return d < 0 || d > 0.1 ? s : s + (Math.sin(TAU * f * d) * 0.5 + rnd() * 0.3) * g * Math.exp(-d * 70) * (1 - at * 0.8); }, 0)]; },
  beast: () => { // a slow, wet breath from something with very big lungs. In, a click in the throat, out.
    const a = soft(0.05), b = soft(0.16), w = soft(0.02); let p = 0; const bubbles = Array.from({ length: 34 }, () => [Math.random() ** 0.8 * 5.6, 90 + Math.random() * 260, 0.3 + Math.random() * 0.7]);
    return [6.4, (t) => { const i = t < 2.4 ? Math.sin(Math.PI * t / 2.4) ** 1.6 : 0, o = t > 2.8 && t < 6 ? Math.sin(Math.PI * ((t - 2.8) / 3.2) ** 0.7) ** 1.3 : 0, n = rnd(); p += (31 + 9 * o + w(rnd()) * 60) / 44100;
      const throat = (((p % 1) * 2 - 1) ** 3) * o * 0.55, air = (b(n) - a(n) * 0.5) * (i * 0.9 + o * 1.3), wet = bubbles.reduce((s, [at, f, g]) => { const d = t - at; return d < 0 || d > 0.08 ? s : s + Math.sin(TAU * f * d * (1 + d * 9)) * g * Math.exp(-d * 55); }, 0) * (i + o) * 0.3;
      return throat + air + wet; }]; },
  creak: () => { const f = soft(0.35); let p = 0, v = 0; return [1.9, (t) => { const h = 38 + 75 * Math.sin(Math.PI * t / 1.9) ** 2 + 22 * Math.sin(t * 13); p += h * (1 + rnd() * 0.25) / 44100; if (p > 1) { p -= 1; v = 0.6 + Math.random() * 0.4; } v *= 0.992; return f(v * Math.sin(TAU * 640 * t) + v * 0.6 * Math.sin(TAU * 1130 * t) + rnd() * v * 0.5) * Math.sin(Math.PI * t / 1.9) ** 0.7 * 1.6; }]; }, // old wood under weight
  sting: () => { const f = soft(0.5); return [1.6, (t) => ([311, 329, 466, 494, 932, 987].reduce((s, h) => s + Math.sin(TAU * h * t * (1 + 0.004 * Math.sin(t * 38))), 0) * 0.13 + f(rnd()) * 0.35 * Math.exp(-t * 9)) * Math.min(1, t * 90) * Math.exp(-t * 2.6)]; },
  warm: () => [6, (t) => [110, 165, 220, 277].reduce((s, h, i) => s + Math.sin(TAU * h * t + i) * (0.22 - i * 0.03), 0) * Math.min(1, t * 0.8) * Math.min(1, (6 - t) * 0.4)],
};

export function createAudio(c) {
  const ctx = new AudioContext(), buffers = new Map(), pos = new THREE.Vector3(), fwd = new THREE.Vector3();
  const master = ctx.createGain(), squash = ctx.createDynamicsCompressor(), world = ctx.createGain(), room = ctx.createConvolver(), wet = ctx.createGain();
  let muted = false, held = false, volume = c.volume;
  master.gain.value = volume;
  const final = ctx.createGain(), hitOut = ctx.createGain(); // the screams have their own way out. The sliders turn them down too, just less
  hitOut.gain.value = Math.sqrt(volume);
  const loudness = () => { master.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.05); hitOut.gain.setTargetAtTime(muted ? 0 : Math.sqrt(volume), ctx.currentTime, 0.05); };
  wet.gain.value = c.echo;
  room.connect(wet).connect(world);
  // Jump hits skip the squash, so they really are louder, and push everything else down while they ring.
  const under = ctx.createGain(), hits = ctx.createGain(), cap = new DynamicsCompressorNode(ctx, { threshold: -2, knee: 0, ratio: 20, attack: 0.001, release: 0.08 });
  hits.connect(cap).connect(hitOut).connect(final);
  world.connect(under).connect(squash);
  let lastHit = 0;
  // Three volume sliders: sfx, ambience and music. Each has a straight path and one through the big empty room.
  const buses = Object.fromEntries(["sfx", "ambience", "music"].map((k) => { const dry = ctx.createGain(), send = ctx.createGain(); dry.connect(world); send.connect(room); return [k, { dry, send, level: 1 }]; }));
  let gentle = false;
  const rest = ctx.createGain();
  rest.gain.value = c.rest;
  squash.connect(rest).connect(master).connect(final).connect(ctx.destination);

  const fill = (secs, fn) => {
    const n = Math.floor(secs * ctx.sampleRate), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = fn(i / ctx.sampleRate);
    return b;
  };
  for (const [name, make] of Object.entries(MADE)) buffers.set(name, fill(...make()));
  { // a large empty room at night
    const b = ctx.createBuffer(2, ctx.sampleRate * 2.2, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch), f = soft(0.35); for (let i = 0; i < d.length; i++) d[i] = f(rnd()) * (1 - i / d.length) ** 3.5; }
    room.buffer = b;
  }
  for (const f of FILES) fetch(`/audio/${f}.mp3`).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a)).then((b) => buffers.set(f, b)).catch(() => console.warn(`sound missing: ${f}`));

  const backwards = (name) => {
    const key = `${name}<`, src = buffers.get(name);
    if (!buffers.has(key) && src) {
      const b = ctx.createBuffer(1, src.length, src.sampleRate);
      b.getChannelData(0).set(Float32Array.from(src.getChannelData(0)).reverse());
      buffers.set(key, b);
    }
    return key;
  };

  const api = {
    ctx, buffers, out: final,
    onSound: null, // called for each sound, used by the subtitles
    unlock() { if (!held && ctx.state !== "running") ctx.resume().catch(() => {}); },
    hold(on) { held = on; if (on) { api.unspeak(); ctx.suspend(); } else api.unlock(); }, // freeze every sound while paused
    setVolume(v) { volume = c.volume * v; muted = false; loudness(); },
    mute() { muted = !muted; loudness(); return muted; },
    hush(on, secs = 0.1) { world.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, secs); },
    bus: (name) => buses[name],
    setBus(name, v) { const b = buses[name]; b.level = c[name] * v; for (const n of [b.dry, b.send]) n.gain.setTargetAtTime(b.level, ctx.currentTime, 0.05); if (name === "sfx") hits.gain.setTargetAtTime(Math.sqrt(b.level) * c.push, ctx.currentTime, 0.05); },
    load: (...names) => Promise.all(names.map((f) => fetch(`/audio/${f}.mp3`).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a)).then((b) => buffers.set(f, b)).catch(() => console.warn(`sound missing: ${f}`)))),
    soften(on) { gentle = on; }, // the "fewer jumpscares" setting: no sudden loud spikes
    // A computer voice, only ones that live on this computer, so your name is never sent anywhere.
    speak(words, at) {
      const say = window.speechSynthesis, voices = say?.getVoices().filter((v) => v.localService) ?? [];
      api.onSound?.("name", at);
      if (!voices.length || muted || ctx.state !== "running") return;
      const u = new SpeechSynthesisUtterance(words), whisper = voices.find((v) => v.name.startsWith("Whisper"));
      u.voice = whisper ?? voices.find((v) => v.lang.startsWith("en")) ?? voices[0];
      u.rate = whisper ? 0.55 : 0.5; u.pitch = whisper ? 0.7 : 0.1;
      u.volume = Math.min(1, volume * buses.sfx.level * c.voice);
      say.speak(u);
    },
    unspeak() { window.speechSynthesis?.cancel(); },
    // at: a place in the world (leave out for sounds inside your head). rate: speed and pitch.
    play(name, { at, gain = 1, rate = 1, reverse, loop, echo = 0.5, dark, spread = 0.06, delay = 0, bus = "sfx", loud } = {}) {
      const buffer = buffers.get(reverse ? backwards(name) : name);
      if (!loop && gain > 0.15) api.onSound?.(name, at);
      if (!buffer || (ctx.state !== "running" && !loop)) return null;
      if (gentle && c.spikes.includes(name)) { gain *= c.gentle; dark ??= 1600; }
      const src = ctx.createBufferSource(), vol = ctx.createGain(), { dry, send } = buses[bus];
      src.buffer = buffer;
      src.loop = !!loop;
      src.playbackRate.value = rate * (1 + rnd() * spread);
      vol.gain.value = gain;
      let node = src.connect(vol);
      if (dark) { const f = ctx.createBiquadFilter(); f.frequency.value = dark; node = node.connect(f); }
      let pan;
      if (at) {
        pan = new PannerNode(ctx, { panningModel: "HRTF", distanceModel: "inverse", refDistance: 4, rolloffFactor: 1.5, positionX: at.x, positionY: at.y, positionZ: at.z });
        node = node.connect(pan);
      }
      node.connect(loud ? hits : dry); // loud: past the squash, like the jump hits
      if (echo) { const e = ctx.createGain(); e.gain.value = echo; node.connect(e).connect(send); }
      src.start(ctx.currentTime + delay);
      src.onended = () => { node.disconnect(); };
      return {
        set(g, r, p) {
          vol.gain.setTargetAtTime(g, ctx.currentTime, 0.08);
          if (r) src.playbackRate.setTargetAtTime(r, ctx.currentTime, 0.1);
          if (p && pan) { pan.positionX.value = p.x; pan.positionY.value = p.y; pan.positionZ.value = p.z; }
        },
        stop() { src.stop(); },
      };
    },
    // One of the jump hits, at full force at once, never the same twice in a row.
    // roar: add the Hatchling's throat, coming from `at`.
    hit({ gain = 1, roar = 0, at } = {}) {
      if (ctx.state !== "running") return null;
      const have = c.screams.filter((n) => buffers.has(`jump-${n}`)), all = have.length > 1 ? have.filter((n) => n !== lastHit) : have, n = all[Math.floor(Math.random() * all.length)], now = ctx.currentTime, live = [];
      const add = (name, when, vol, rate, place) => {
        const s = ctx.createBufferSource(), g = ctx.createGain();
        s.buffer = buffers.get(name); s.playbackRate.value = rate;
        if (gentle) { g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol * c.gentle * 0.5, when + 0.7); } // "fewer jumpscares": no spike, it only rises
        else g.gain.value = vol;
        let end = s.connect(g);
        if (gentle) end = end.connect(new BiquadFilterNode(ctx, { frequency: 700 }));
        if (place) end = end.connect(new PannerNode(ctx, { panningModel: "HRTF", distanceModel: "inverse", refDistance: 12, rolloffFactor: 0.6, positionX: place.x, positionY: place.y, positionZ: place.z }));
        end.connect(hits);
        s.start(when);
        s.onended = () => end.disconnect();
        live.push(s);
      };
      if (n) { lastHit = n; add(`jump-${n}`, now, gain * c.hit, 0.96 + Math.random() * 0.08); api.onSound?.("jump", at); }
      else api.play("sting", { gain, rate: 0.55, echo: 0.8 }); // no file: the old made-up one
      if (roar && buffers.has("roar")) { add("roar", now, roar * c.roar, 0.92 + Math.random() * 0.16, at); api.onSound?.("roar", at); }
      if (!gentle) { under.gain.cancelScheduledValues(now); under.gain.setValueAtTime(c.under, now); under.gain.setTargetAtTime(1, now + 1.3, 0.6); }
      return { stop() { for (const s of live) try { s.stop(); } catch { /* already over */ } under.gain.cancelScheduledValues(0); under.gain.setTargetAtTime(1, ctx.currentTime, 0.1); } };
    },
    // A sound that keeps going; call set() each frame. Starts by itself once loaded.
    loop(name, opts) {
      let h = null;
      return { set(g, r, p) { if (!h && g > 0.001) h = api.play(name, { ...opts, at: p, gain: 0, loop: true, spread: 0 }); h?.set(g, r, p); if (g > 0.12) api.onSound?.(name, p); } };
    },
    // Words for where a sound is, as you see it on screen
    side(at) {
      const x = at.x - pos.x, z = at.z - pos.z, far = Math.hypot(x, z);
      if (far < 2) return "";
      const across = (x * -fwd.z + z * fwd.x) / far, ahead = (x * fwd.x + z * fwd.z) / far;
      return Math.abs(across) > 0.6 ? (across > 0 ? ", right" : ", left") : ahead > 0 ? ", ahead" : ", behind";
    },
    // Ears sit on the duck and face the way the camera looks, so left on screen is left in your headphones.
    listen(duck, camera) {
      const l = ctx.listener;
      camera.getWorldDirection(fwd).setY(0).normalize();
      pos.copy(duck).setY(duck.y + 1.2);
      if (l.positionX) {
        l.positionX.value = pos.x; l.positionY.value = pos.y; l.positionZ.value = pos.z;
        l.forwardX.value = fwd.x; l.forwardY.value = 0; l.forwardZ.value = fwd.z;
      } else { l.setPosition(pos.x, pos.y, pos.z); l.setOrientation(fwd.x, 0, fwd.z, 0, 1, 0); }
    },
  };
  return api;
}
