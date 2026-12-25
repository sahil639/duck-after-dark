import * as THREE from "three";

const FILES = ["quack-1", "quack-2", "whisper", "whisper-far", "giggle-1", "giggle-2", "stapler", "stapler-click", "paper-1", "paper-2", "wet", "tear"];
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
  whoosh: () => { const f = soft(0.3); return [0.26, (t) => f(rnd()) * Math.sin(Math.PI * t / 0.26) ** 2]; },
  slash: () => { const f = soft(0.75); return [0.5, (t) => f(rnd()) * Math.exp(-(((t - 0.09) / 0.045) ** 2)) + (Math.sin(TAU * 3100 * t) + Math.sin(TAU * 4630 * t)) * 0.16 * (t > 0.09 ? Math.exp(-(t - 0.09) * 9) : 0)]; },
  crackle: () => [0.25, (t) => (Math.random() < 0.02 ? rnd() * 3 : 0) + Math.sign(Math.sin(TAU * 100 * t)) * 0.1 * Math.exp(-t * 9)],
  buzz: () => [0.55, (t) => Math.sign(Math.sin(TAU * 148 * t)) * 0.4 * (0.75 + 0.25 * Math.sin(TAU * 31 * t)) * Math.min(1, (0.55 - t) * 30)],
  static: () => { const f = soft(0.6); return [1.3, (t) => f(rnd()) * (0.4 + 0.6 * (Math.sin(t * 61) > 0)) * Math.exp(-t * 1.4)]; },
  click: () => { const f = soft(0.45); return [0.06, (t) => (f(rnd()) + Math.sin(TAU * (1500 - 15000 * t) * t)) * Math.exp(-t * 95)]; }, // wet tongue click
  scrape: () => { const a = soft(0.55), b = soft(0.2); let g = 0; return [2, (t) => { if (Math.random() < 0.004) g = 1; g *= 0.9985; return (a(rnd()) - b(rnd())) * (0.35 + g * 0.9) * (0.7 + 0.3 * Math.sin(TAU * 9 * t)); }]; },
  drone: () => { const f = soft(0.012); return [8, (t) => Math.sin(TAU * 41 * t) * 0.35 + Math.sin(TAU * 43.5 * t) * 0.3 + Math.sin(TAU * 61.5 * t) * 0.1 * Math.sin(TAU * 0.125 * t) + f(rnd()) * 3]; },
  sting: () => { const f = soft(0.5); return [1.6, (t) => ([311, 329, 466, 494, 932, 987].reduce((s, h) => s + Math.sin(TAU * h * t * (1 + 0.004 * Math.sin(t * 38))), 0) * 0.13 + f(rnd()) * 0.35 * Math.exp(-t * 9)) * Math.min(1, t * 90) * Math.exp(-t * 2.6)]; },
  warm: () => [6, (t) => [110, 165, 220, 277].reduce((s, h, i) => s + Math.sin(TAU * h * t + i) * (0.22 - i * 0.03), 0) * Math.min(1, t * 0.8) * Math.min(1, (6 - t) * 0.4)],
};

export function createAudio(c) {
  const ctx = new AudioContext(), buffers = new Map(), pos = new THREE.Vector3(), fwd = new THREE.Vector3();
  const master = ctx.createGain(), squash = ctx.createDynamicsCompressor(), dry = ctx.createGain(), room = ctx.createConvolver(), wet = ctx.createGain();
  let muted = false, held = false, volume = c.volume;
  master.gain.value = volume;
  const loudness = () => master.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.05);
  wet.gain.value = c.echo;
  dry.connect(squash);
  room.connect(wet).connect(squash);
  squash.connect(master).connect(ctx.destination);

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
    ctx, buffers,
    onSound: null, // called for each sound, used by the subtitles
    unlock() { if (!held && ctx.state !== "running") ctx.resume().catch(() => {}); },
    hold(on) { held = on; if (on) ctx.suspend(); else api.unlock(); }, // freeze every sound while paused
    setVolume(v) { volume = c.volume * v; muted = false; loudness(); },
    mute() { muted = !muted; loudness(); return muted; },
    hush(on, secs = 0.1) { dry.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, secs); wet.gain.setTargetAtTime(on ? 0 : c.echo, ctx.currentTime, secs); },
    // at: a place in the world (leave out for sounds inside your head). rate: speed and pitch.
    play(name, { at, gain = 1, rate = 1, reverse, loop, echo = 0.5, dark, spread = 0.06, delay = 0 } = {}) {
      const buffer = buffers.get(reverse ? backwards(name) : name);
      if (!loop && gain > 0.15) api.onSound?.(name, at);
      if (!buffer || (ctx.state !== "running" && !loop)) return null;
      const src = ctx.createBufferSource(), vol = ctx.createGain();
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
      node.connect(dry);
      if (echo) { const e = ctx.createGain(); e.gain.value = echo; node.connect(e).connect(room); }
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
