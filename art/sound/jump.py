# Makes six screams, the roar and six battery sounds. python3 art/sound/jump.py <your sound> public/audio
# Screams have no build-up: sample one is already at full force. All are pushed to the same loudness.
import os, site, subprocess, sys
sys.path.append(site.getusersitepackages())
import numpy as np
R, SLICE, TAU = 44100, 0.4, 2 * np.pi
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); rng = np.random.default_rng(13)
raw = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(R), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
start = max(0, int(np.argmax(np.abs(raw) > 0.12 * np.abs(raw).max())) - 60); cut = raw[start:start + int(SLICE * R)].copy()
cut[-1500:] *= np.linspace(1, 0, 1500); cut /= np.abs(cut).max()

T = lambda s: np.arange(int(s * R)) / R
norm = lambda x: x / np.abs(x).max()
noise = lambda n: rng.standard_normal(n)
wave = lambda f: np.sin(TAU * np.cumsum(f) / R)
saw = lambda f: (np.cumsum(f) / R % 1) * 2 - 1
def pitch(x, p): return np.interp(np.arange(0, len(x) - 1, p), np.arange(len(x)), x)
def band(x, lo=0, hi=1e9):
    f = np.fft.rfftfreq(len(x) * 2, 1 / R); k = 1 / (1 + (f / hi) ** 6) * (1 - 1 / (1 + (f / max(lo, 1e-6)) ** 6) if lo else 1); return np.fft.irfft(np.fft.rfft(x, len(x) * 2) * k)[:len(x)]
def fit(x, n): return np.pad(x[:n], (0, max(0, n - len(x))))
def loop(x, n): y = np.concatenate([x, x[::-1]]); return np.tile(y, n // len(y) + 1)[:n]
def room(x, secs, k):
    n = int(secs * R); ir = noise(n) * np.exp(-np.arange(n) / n * 6); ir /= np.sqrt((ir ** 2).sum()); m = len(x) + n
    y = fit(x, m) + np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m) * k; y[-3000:] *= np.linspace(1, 0, 3000); return y
def dense(x, drive):  # squash the peaks flat, so the whole hit sits at the ceiling
    for _ in range(2): x = np.tanh(norm(x) * drive)
    return norm(x)

def bang(n, f=92): t = np.arange(n) / R; return np.tanh(3 * wave(36 + f * np.exp(-t * 20))) * np.exp(-t * 4) + band(noise(n), 0, 3500) * np.exp(-t * 45) * 1.6
def shriek(n, f0, f1, rough):  # a throat: a buzzing voice, shaken fast, through a wide open mouth
    t = np.arange(n) / R; f = (f0 + (f1 - f0) * np.minimum(1, t * 9)) * (1 - 0.18 * t) * (1 + 0.03 * wave(np.full(n, 9.0)) + 0.012 * band(noise(n), 0, 60) * 12)
    v = saw(f) + 0.7 * saw(f * 1.017) + 0.5 * saw(f * 0.51); v = band(v, 900, 1700) + 1.3 * band(v, 2300, 4300) + 0.5 * band(noise(n), 2000, 7000)
    return norm(v * (0.55 + 0.45 * wave(np.full(n, float(rough)))))
def scream(kind, secs, fall):
    n = int(secs * R); t = T(secs)[:n]
    if kind == "yours":  v = loop(cut, n) + 0.8 * loop(pitch(cut, 2.0), n) + 0.6 * band(np.tanh(9 * loop(pitch(cut, 3.1), n)), 1500, 6000)
    if kind == "throat": v = shriek(n, 620, 1150, 74) + 0.5 * shriek(n, 480, 820, 53)
    if kind == "strings": v = norm(sum(saw(np.full(n, h * 1.0) * (1 + 0.006 * np.sin(TAU * 7 * t + i))) for i, h in enumerate([1245, 1319, 1397, 1760, 1865, 2637]))) * (0.7 + 0.3 * np.abs(wave(np.full(n, 6.5)))) + 0.12 * band(noise(n), 2500, 7000)
    if kind == "metal":  b = 1 + 0.05 * wave(np.full(n, 13.0)); v = norm(sum(np.sin(TAU * np.cumsum(h * b * (1 + 0.1 * np.exp(-t * 6))) / R + 3 * wave(np.full(n, h * 0.37))) for h in [873, 1391, 2117, 2953, 3671])) + 0.12 * band(noise(n), 2500, 8000)
    if kind == "slam":   v = shriek(n, 900, 1500, 88) * 0.8 + band(noise(n), 200, 2500) * np.exp(-t * 7) * 1.4 + 0.5 * loop(pitch(cut, 1.4), n)
    if kind == "signal": g = np.repeat(rng.random(n // 1300 + 1) > 0.18, 1300)[:n]; v = np.sign(wave(np.repeat(rng.choice([740, 988, 1480, 1976, 2960], n // 900 + 1), 900)[:n] * 1.0)) * 0.7 * g + band(noise(n), 1200, 8000) * 0.9
    k = np.exp(-np.maximum(0, t - fall) * 7)
    x = dense(band(v, 250, 9000) , 1.9) * 0.8 + norm(bang(n)) * (1.5 if kind == "slam" else 0.85)
    y = room(dense(x, 1.7) * k, 0.6, 0.1)
    return y[int(np.argmax(np.abs(y) > 0.25)):]          # starts on the hit itself

def roar(secs=1.9):
    n = int(secs * R); t = T(secs)[:n]; a = loop(pitch(cut, 0.27), n); b = loop(pitch(cut, 0.19), n); w = wave(27 - 7 * t / secs + 3 * np.sin(t * 19))
    g = 0.55 + 0.45 * np.sign(w) * np.abs(w) ** 0.5; air = band(noise(n), 180, 1100) * 0.5
    x = np.tanh(3.2 * (norm(a) * g + norm(b) * 0.7 + air * g * 0.55 + wave(46 - 14 * t / secs) * 0.6))
    return room(band(x, 28, 2600) * np.minimum(1, t * 25) * np.exp(-t * 1.1) * np.minimum(1, (secs - t) * 4), 1.1, 0.3)

def battery(kind):
    def z(secs): n = int(secs * R); return n, T(secs)[:n]
    ding = lambda t, at, f, d: np.where(t > at, np.sin(TAU * f * (t - at)) * np.exp(-np.maximum(0, t - at) * d), 0)
    if kind == 1:  # jump leads: two fat sparks, then the current holds
        n, t = z(0.9); s = sum(np.where(t > a, np.exp(-np.maximum(0, t - a) * 28), 0) for a in (0, 0.13)); return room(band(noise(n), 1500, 9000) * s * 0.35 + saw(np.full(n, 100.0)) * band(noise(n), 0, 90) * 4 * s + wave(np.full(n, 100.0)) * 0.5 * np.minimum(1, np.maximum(0, t - 0.13) * 40) * np.exp(-t * 3.5) + wave(np.full(n, 58.0)) * np.exp(-t * 11), 0.3, 0.1)
    if kind == 2:  # generator: coughs once, then spins up
        n, t = z(1.3); f = 38 + 190 * np.clip((t - 0.2) / 0.8, 0, 1) ** 1.6; e = np.where(t < 0.16, np.exp(-t * 14), np.clip((t - 0.2) * 3, 0, 1)) * np.clip((1.3 - t) * 4, 0, 1); return room(band(saw(f) + 0.6 * saw(f * 2.01) + 0.4 * noise(n), 40, 1900) * e, 0.4, 0.15)
    if kind == 3:  # heart: two beats and a gasp
        n, t = z(1.25); b = sum(np.where(t > a, np.sin(TAU * (50 * (t - a) + 1.3 * (1 - np.exp(-np.maximum(0, t - a) * 30)))) * np.exp(-np.maximum(0, t - a) * 14) * g, 0) for a, g in ((0, 1), (0.2, 0.75))); return room(np.tanh(2 * b) + band(noise(n), 700, 3800) * np.clip((t - 0.38) / 0.5, 0, 1) ** 2 * np.clip((0.95 - t) * 14, 0, 1) * 0.3, 0.4, 0.12)
    if kind == 4:  # music box: four small notes, one of them wrong
        n, t = z(1.5); return room(sum(ding(t, i * 0.11, f, 5) + 0.35 * ding(t, i * 0.11, f * 3.01, 12) for i, f in enumerate([1047, 1319, 1568, 2217])), 0.7, 0.2)
    if kind == 5:  # old bulb: click, tick of glass, warm hum
        n, t = z(1.2); return room(noise(n) * np.exp(-t * 160) * 0.8 + ding(t, 0.05, 3520, 30) * 0.4 + ding(t, 0.12, 4186, 26) * 0.35 + sum(wave(np.full(n, h * 1.0)) * g for h, g in ((120, 0.6), (240, 0.35), (360, 0.2))) * np.clip((t - 0.1) * 6, 0, 1) * np.exp(-np.maximum(0, t - 0.35) * 4), 0.3, 0.12)
    n, t = z(1.15); c = np.zeros(n)  # 6, wind-up toy: the key turns, faster and faster, then ping
    at, d = 0.0, 0.1
    while at < 0.62: q = np.maximum(0, t - at); c += np.where(t >= at, (noise(n) * 0.5 + np.sin(TAU * (1500 + 1400 * at) * q)) * np.exp(-q * 150), 0); at += d; d *= 0.87
    return room(c * 0.7 + ding(t, 0.68, 1865, 7) * 0.8 + ding(t, 0.68, 2794, 9) * 0.4, 0.4, 0.12)

def loud(x):  # rough loudness as ears hear it: weighted to 1 to 5 kHz, loudest 0.3 s
    y = band(x, 60) + 1.0 * band(x, 1500); w = int(0.3 * R); s = np.convolve(y ** 2, np.ones(w) / w, "valid" if len(y) > w else "same"); return 10 * np.log10(s.max())
def save(name, x, db):
    p = 10 ** (db / 20); subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(R), "-ac", "1", "-i", "-", "-b:a", "160k" if "jump" in name else "112k", f"{out}/{name}.mp3"], input=(norm(x) * p).astype(np.float32).tobytes(), check=True)
    i = int(np.argmax(np.abs(x) > 0.7 * np.abs(x).max())); print(f"{name:10} {len(x) / R:.2f}s  full force after {i / R * 1000:.0f} ms  loudness {loud(norm(x) * p):.1f}")
KINDS = [("yours", 1.1, 0.55), ("throat", 1.4, 0.8), ("strings", 1.2, 0.6), ("metal", 1.3, 0.7), ("slam", 1.0, 0.45), ("signal", 1.0, 0.6)]
for i, k in enumerate(KINDS): save(f"jump-{i + 1}", scream(*k), -1.5)
save("roar", roar(), -1)
b = [norm(battery(i + 1)) for i in range(6)]; quiet = min(loud(x) for x in b)
for i, x in enumerate(b): save(f"battery-{i + 1}", x, -1 + max(-12, (quiet - loud(x)) * 0.8))
