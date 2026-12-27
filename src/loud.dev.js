// Test helper. Plays sounds for real and measures how loud each one comes out of the speakers.
export async function loud(g, tests, secs = 1.3) {
  const { ctx } = g.audio, ear = new AnalyserNode(ctx, { fftSize: 4096 }), d = new Float32Array(4096), out = {};
  g.audio.out.connect(ear);
  for (const [name, fn] of Object.entries(tests)) {
    fn();
    let peak = 0, best = 0;
    const end = performance.now() + secs * 1000;
    while (performance.now() < end) {
      await new Promise((r) => setTimeout(r, 25));
      ear.getFloatTimeDomainData(d);
      let s = 0; for (const v of d) { s += v * v; peak = Math.max(peak, Math.abs(v)); }
      best = Math.max(best, Math.sqrt(s / d.length));
    }
    out[name] = [+(20 * Math.log10(peak + 1e-6)).toFixed(1), +(20 * Math.log10(best + 1e-6)).toFixed(1)]; // peak, loudest 0.1 s
  }
  g.audio.out.disconnect(ear);
  return out;
}
