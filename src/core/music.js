// Background music, all made in code. Six layers that fade in and out with how tense the game is.
const TAU = Math.PI * 2, rnd = () => Math.random() * 2 - 1, RATE = 22050;
const soft = (k) => { let y = 0; return (x) => (y += (x - y) * k); };
const clamp = (v) => Math.min(1, Math.max(0, v)), step = (v, a, b) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const saw = (f, t, n) => { let s = 0; for (let i = 1; i <= n; i++) s += Math.sin(TAU * f * i * t) / i; return s; }; // a bowed string is close to this

// [seconds, wave at time t, does it repeat]
const PARTS = {
  floor: () => { const f = soft(0.012), g = soft(0.004); return [12, (t) => Math.sin(TAU * 41 * t) * 0.34 + Math.sin(TAU * 43.5 * t) * 0.3 + Math.sin(TAU * 61.5 * t) * 0.12 * Math.sin(TAU * t / 12) + f(rnd()) * 2.2 + g(rnd()) * 3, true]; },
  hum: () => { const f = soft(0.3); return [4, (t) => Math.sin(TAU * 50 * t) * 0.3 + Math.sin(TAU * 100 * t) * 0.42 + Math.sin(TAU * 150 * t) * 0.1 + Math.sin(TAU * 300 * t) * 0.06 + f(rnd()) * 0.05 * (Math.sin(TAU * 100 * t) > 0.6), true]; },
  room: () => { const a = soft(0.05), b = soft(0.008); return [7, (t) => (a(rnd()) - b(rnd())) * 1.6 * (0.8 + 0.2 * Math.sin(TAU * t / 7)), true]; },
  // Played one note at a time
  box: () => [2.6, (t) => (Math.sin(TAU * 880 * t) * Math.exp(-t * 2.6) + Math.sin(TAU * 880 * 2.92 * t) * 0.32 * Math.exp(-t * 7) + Math.sin(TAU * 880 * 5.18 * t) * 0.16 * Math.exp(-t * 15) + rnd() * 0.12 * Math.exp(-t * 260)) * 0.6],
  piano: () => { const f = soft(0.2); return [5, (t) => { let s = 0; for (let i = 1; i < 11; i++) s += Math.sin(TAU * 110 * i * Math.sqrt(1 + 0.0009 * i * i) * t) * Math.exp(-t * (0.7 + i * 0.42)) / (i ** 1.15); return s * 0.5 * Math.min(1, t * 400) + f(rnd()) * 0.5 * Math.exp(-t * 60); }]; },
  strings: () => { const f = soft(0.16); return [3.2, (t) => { const k = (t % 0.4) / 0.4, hit = Math.floor(t / 0.4) % 4 === 0 ? 1 : 0.62; return f(saw(55, t, 9) + saw(58.125, t, 8) + saw(55.3125 * 1.5, t, 6) * 0.5) * hit * Math.min(1, k * 14) * (1 - k) ** 1.3 * 0.7; }, true]; },
  deep: () => [8, (t) => { // a slow pulse too low to sing, and a choir that holds one bad chord
    const pulse = Math.sin(TAU * 33 * t) * (0.25 + 0.75 * Math.sin(Math.PI * ((t / 2) % 1)) ** 2) * 0.75;
    let choir = 0;
    for (const [f, d] of [[87, 0.4], [92.25, 0.9], [130.5, 1.7]]) for (let i = 2; i < 13; i++) { const h = f * i, ah = Math.exp(-(((h - 620) / 210) ** 2)) + 0.6 * Math.exp(-(((h - 1050) / 200) ** 2)) + 0.1; choir += Math.sin(TAU * h * t + Math.sin(TAU * 5 * t + d) * 0.028 * i) * ah / i; }
    return pulse + choir * 0.3 * (0.65 + 0.35 * Math.sin(TAU * t / 8));
  }, true],
  shriek: () => { const f = soft(0.5); return [4, (t) => { let s = 0; for (const [h, r] of [[932, 5], [988, 6], [1397, 7], [1480, 5.5], [2093, 8]]) s += Math.sin(TAU * h * t + Math.sin(TAU * r * t) * 2.2); return (s * 0.13 + f(rnd()) * 0.12) * (0.4 + 0.6 * Math.abs(Math.sin(TAU * 4.5 * t))); }, true]; },
  // The burning choir: the bad chord, screamed, torn and out of breath
  burning: () => { const f = soft(0.3); return [6, (t) => {
    let choir = 0;
    for (const [h, d] of [[116.5, 0.4], [123.5, 1.1], [174.7, 0.2], [185, 1.9]]) for (let i = 2; i < 12; i++) { const w = h * i, ah = Math.exp(-(((w - 760) / 240) ** 2)) + 0.8 * Math.exp(-(((w - 1240) / 260) ** 2)) + 0.12; choir += Math.sin(TAU * Math.round(w * 6) / 6 * t + Math.sin(TAU * 5.5 * t + d) * 0.05 * i) * ah / i; }
    return Math.tanh(choir * 2.6 * (0.55 + 0.45 * Math.sin(Math.PI * ((t / 1.5) % 1)) ** 2)) * 0.42 + f(rnd()) * 0.12;
  }, true]; },
  clang: () => [0.9, (t) => ([311, 487, 733, 1163, 1709].reduce((s, h, i) => s + Math.sin(TAU * h * t) * Math.exp(-t * (6 + i * 3)), 0) * 0.3 + rnd() * 0.5 * Math.exp(-t * 60))],
  drum: () => { const f = soft(0.3); return [0.5, (t) => Math.sin(TAU * (48 * t + 1.6 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 9) + f(rnd()) * 0.8 * Math.exp(-t * 40)]; },
  dirt: () => [5, () => (Math.random() < 0.0009 ? rnd() * 1.6 : 0) + rnd() * 0.012, true], // an old record
};
// The tune, in half steps above the box's own note. null = nothing. It never quite resolves.
const TUNE = [0, null, 3, null, -1, null, null, 7, null, 6, null, null, 0, null, -5, null, 3, null, 2, null, null, null, -1, null, 0, null, null, null, null, null, null, null];
const LOW = [0, -4, 1, -6], BEAT = [1, 0, 0.5, 1, 0, 0.6, 0.8, 1, 0, 0.7, 0.4, 0, 1, 0.8]; // a beat of seven, so you can never settle in

export function createMusic(c, audio) {
  const { ctx } = audio, out = audio.bus("music"), room = audio.bus("ambience"), buffers = new Map();
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  // Everything goes through a wobbly old tape machine. With a full battery it does nothing.
  const tone = ctx.createBiquadFilter(), clean = gain(1), crushed = gain(0), crush = ctx.createWaveShaper(), all = gain(1);
  tone.type = "lowpass"; tone.frequency.value = 18000;
  crush.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.round(((i / 512) - 1) * 9) / 9);
  all.connect(tone);
  tone.connect(clean).connect(out.dry);
  tone.connect(crush).connect(crushed).connect(out.dry);
  tone.connect(gain(0.45, out.send));
  const levels = { base: 0, unease: 0, danger: 0, hatchling: 0, chase: 0, burning: 0 }, layers = Object.fromEntries(Object.keys(levels).map((k) => [k, gain(0, all)]));
  const thin = gain(1, room.dry), loops = new Map();
  const home = gain(0, out.dry); home.connect(out.send); // the tune, once you are safe. Nothing bends it
  let rate = 1, solo = null, silence = 0, air = 0, noteAt = 0, noteI = 0, lowAt = 0, lowI = 0, beatAt = 0, beatI = 0, clock = 0, sinceHeart = 0;

  // Making the waves takes a moment, so it happens one by one while you read the title screen.
  const todo = Object.keys(PARTS);
  const make = () => {
    const name = todo.shift();
    if (!name) return;
    const [secs, fn, repeats] = PARTS[name](), n = Math.floor(secs * RATE), over = repeats ? Math.floor(RATE * 0.12) : 0, b = ctx.createBuffer(1, n, RATE), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = fn(i / RATE);
    for (let i = 0; i < over; i++) { const k = i / over; d[i] = d[i] * k + fn((n + i) / RATE) * (1 - k); } // so the end melts into the start
    buffers.set(name, b);
    setTimeout(make, 30);
  };
  setTimeout(make, 200);

  const loop = (name, to, at) => {
    if (loops.has(name) || !buffers.has(name)) return;
    const s = ctx.createBufferSource();
    s.buffer = buffers.get(name); s.loop = true;
    if (at) { const p = new PannerNode(ctx, { panningModel: "HRTF", distanceModel: "inverse", refDistance: 5, rolloffFactor: 1, positionX: at[0], positionY: at[1], positionZ: at[2] }); s.connect(p).connect(to); }
    else s.connect(to);
    s.start();
    loops.set(name, s);
  };
  const note = (name, layer, when, half, vol) => {
    const b = buffers.get(name);
    if (!b || ctx.state !== "running") return;
    const s = ctx.createBufferSource(), g = gain(vol, layers[layer]);
    s.buffer = b;
    s.playbackRate.value = 2 ** (half / 12) * rate;
    s.connect(g);
    s.start(when);
    s.onended = () => g.disconnect();
  };
  const mix = { floor: gain(c.levels.drone, layers.base), hum: gain(c.levels.hum, thin), room: gain(c.levels.room, thin), strings: gain(0.55, layers.danger), deep: gain(0.9, layers.hatchling), shriek: gain(0.2, layers.chase), burning: gain(0.8, layers.burning), dirt: gain(0, out.dry) };

  // The lamp is on. The little tune comes back, slow and in tune, and for once it finds its last note
  const END = [[0, 0], [1, 4], [2, 7], [3, 12], [4.5, 11], [5.5, 7], [6.5, 9], [7.5, 5], [9, 4], [10, 7], [11, 2], [12.5, 0], [12.5, 4], [12.5, 7], [12.5, 12]], DEEP = [[0, -12], [4.5, -5], [7.5, -7], [11, -5], [12.5, -12]];
  let ending = [];
  return {
    // on = play it from the start, off = fade it out
    resolve(on) {
      const t = ctx.currentTime; home.gain.cancelScheduledValues(t);
      if (!on) { home.gain.setTargetAtTime(0, t, 0.25); for (const s of ending) try { s.stop(t + 1.2); } catch { /* already over */ } ending = []; return; }
      home.gain.setValueAtTime(c.levels.home, t);
      const add = (name, at, half, vol) => { const b = buffers.get(name); if (!b || ctx.state !== "running") return; const s = ctx.createBufferSource(), g = gain(vol, home); s.buffer = b; s.playbackRate.value = 2 ** (half / 12); s.connect(g); s.start(t + 1.1 + at * 0.46); s.onended = () => g.disconnect(); ending.push(s); };
      for (const [at, n] of END) add("box", at, n - 9, 0.34);
      for (const [at, n] of DEEP) add("piano", at, n + 3 + 12, 0.4);
    },
    levels,
    get ready() { return !todo.length; },
    get rate() { return rate; },
    set solo(v) { solo = v || null; }, // hear one layer on its own
    // now: { on (0 to 1), tension, danger, chase, hatchling, silent, weak (0 to 1, how empty the battery is) }
    update(dt, now) {
      clock += dt;
      const f = c.fade, go = (v, to, up, down) => (to > v ? Math.min(to, v + dt / up) : Math.max(to, v - dt / down));
      silence = go(silence, now.silent && !solo ? 1 : 0, f.toSilence, f.fromSilence);
      const want = { base: now.on, unease: now.on * step(now.tension, ...c.unease), danger: now.on * step(now.danger, ...c.danger), hatchling: now.on * now.hatchling, chase: now.on * now.chase, burning: now.on * (now.burning ?? 0) };
      if (now.chase) want.unease = 0;
      for (const k in levels) {
        levels[k] = go(levels[k], solo ? +(solo === k) : want[k], f.in[k] ?? f.in.other, f.out);
        layers[k].gain.setTargetAtTime(levels[k] * levels[k] * (1 - silence) ** 2 * c.levels[k], ctx.currentTime, 0.04);
      }
      air = go(air, now.on * (1 - 0.8 * silence), 1.5, 1);
      thin.gain.setTargetAtTime(air, ctx.currentTime, 0.05);

      // A dying battery drags the tape
      const w = now.weak;
      rate = 1 - w * (c.sag + 0.018 * Math.sin(clock * 2.3) + 0.012 * Math.sin(clock * 7.1));
      tone.frequency.setTargetAtTime(18000 * (0.075 ** w), ctx.currentTime, 0.2);
      crushed.gain.setTargetAtTime(w * 0.5, ctx.currentTime, 0.2);
      clean.gain.setTargetAtTime(1 - w * 0.45, ctx.currentTime, 0.2);
      mix.dirt.gain.setTargetAtTime(w * 0.5 * (1 - silence) * now.on, ctx.currentTime, 0.2);

      if (ctx.state !== "running") return;
      loop("floor", mix.floor); loop("hum", mix.hum, [-1, 0.5, -8]); loop("room", mix.room); loop("strings", mix.strings); loop("dirt", mix.dirt);
      if (levels.hatchling > 0) loop("deep", mix.deep);
      if (levels.chase > 0) loop("shriek", mix.shriek);
      if (levels.burning > 0) loop("burning", mix.burning);
      for (const k of ["floor", "strings", "deep", "shriek", "burning"]) loops.get(k)?.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.05);

      const t = ctx.currentTime, soon = t + 0.15;
      noteAt = Math.max(noteAt, t); lowAt = Math.max(lowAt, t); beatAt = Math.max(beatAt, t);
      if (levels.unease > 0.02) {
        while (noteAt < soon) {
          const n = TUNE[noteI++ % TUNE.length], bar = (noteI % TUNE.length) / TUNE.length;
          if (n !== null && Math.random() > 0.12) note("box", "unease", noteAt, n - 5 + rnd() * 0.22 - (Math.random() < 0.12 ? 0.6 : 0), 0.3 + Math.random() * 0.12);
          noteAt += (0.36 + bar ** 3 * 0.5) / rate; // winds down at the end of the tune, like a real one
        }
        while (lowAt < soon) {
          const n = LOW[lowI++ % LOW.length];
          note("piano", "unease", lowAt, n - 12, 0.5);
          if (Math.random() < 0.55) note("piano", "unease", lowAt + 0.05 + Math.random() * 0.3, n + (Math.random() < 0.5 ? 1 : 6) + 0.35, 0.22); // a key that is out of tune
          lowAt += 4.6 + Math.random() * 3.4;
        }
      }
      if (levels.chase > 0.02) while (beatAt < soon) {
        const b = BEAT[beatI++ % BEAT.length];
        if (b) note("drum", "chase", beatAt, b === 1 ? 0 : 5 + rnd(), b * 0.95);
        if (b === 1 && Math.random() < 0.6) note("clang", "chase", beatAt, rnd() * 4, 0.3);
        if (beatI % BEAT.length === 1) for (const h of [13, 19, 20]) note("piano", "chase", beatAt, h, 0.4);
        beatAt += 0.19 / rate;
      }
      // Your heart and your breath are part of the danger layer
      sinceHeart -= dt;
      const pulse = solo === "danger" ? 0.7 : now.pulse * (1 - silence);
      if (pulse > 0.12 && sinceHeart < 0) {
        audio.play("thump", { gain: 0.25 + pulse * 0.75, spread: 0.02, echo: 0, bus: "music" });
        audio.play("thump", { gain: 0.15 + pulse * 0.5, rate: 0.85, delay: 0.17, spread: 0.02, echo: 0, bus: "music" });
        sinceHeart = 1.15 - pulse * 0.7;
      }
    },
  };
}
