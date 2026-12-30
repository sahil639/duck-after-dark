// Counts how much graphics memory pictures take. Open localhost:5180/?measure, then read window.pictureMemory()
const GL = WebGL2RenderingContext.prototype, size = new WeakMap(), all = new Set(), bound = new WeakMap(), wrap = (name, fn) => { const was = GL[name]; GL[name] = function (...a) { fn.call(this, ...a); return was.apply(this, a); }; };
const G = GL, BITS = { [G.RGBA8]: 32, [G.SRGB8_ALPHA8]: 32, [G.RGBA16F]: 64, [G.DEPTH_COMPONENT16]: 16, [G.DEPTH_COMPONENT24]: 32, [G.DEPTH24_STENCIL8]: 32, [G.DEPTH_COMPONENT32F]: 32, [G.R8]: 8, [G.RG8]: 16, [G.R16F]: 16, [G.RG16F]: 32, [G.R11F_G11F_B10F]: 32, [G.RGBA32F]: 128, 0x93b0: 8, 0x93d0: 8, 0x8e8c: 8, 0x8e8d: 8, 0x9278: 8, 0x9279: 8, 0x83f3: 8, 0x8c4f: 8, 0x9274: 4, 0x9275: 4, 0x83f0: 4, 0x83f1: 4 };
const cube = (t) => (t >= G.TEXTURE_CUBE_MAP_POSITIVE_X && t < G.TEXTURE_CUBE_MAP_POSITIVE_X + 6 ? G.TEXTURE_CUBE_MAP : t);
const now = (gl, t) => { const m = bound.get(gl); return m?.get(`${m.unit ?? 0}:${cube(t)}`); };
const put = (o, bytes) => { if (!o) return; size.set(o, bytes); all.add(o); };
wrap("activeTexture", function (u) { const m = bound.get(this) ?? new Map(); m.unit = u - G.TEXTURE0; bound.set(this, m); });
wrap("bindTexture", function (t, o) { const m = bound.get(this) ?? new Map(); m.set(`${m.unit ?? 0}:${t}`, o); bound.set(this, m); });
wrap("texStorage2D", function (t, levels, f, w, h) { put(now(this, t), w * h * (BITS[f] ?? 32) / 8 * (levels > 1 ? 1.333 : 1) * (t === G.TEXTURE_CUBE_MAP ? 6 : 1)); });
wrap("texStorage3D", function (t, levels, f, w, h, d) { put(now(this, t), w * h * d * (BITS[f] ?? 32) / 8); });
wrap("texImage2D", function (t, level, f, w, h) { if (level || typeof h !== "number" || arguments.length < 9) return; put(now(this, t), w * h * (BITS[f] ?? 32) / 8 * (cube(t) === G.TEXTURE_CUBE_MAP ? 6 : 1)); });
let buf = null;
wrap("bindRenderbuffer", (t, o) => { buf = o; });
wrap("renderbufferStorage", (t, f, w, h) => put(buf, w * h * (BITS[f] ?? 32) / 8));
wrap("renderbufferStorageMultisample", (t, n, f, w, h) => put(buf, w * h * n * (BITS[f] ?? 32) / 8));
for (const n of ["deleteTexture", "deleteRenderbuffer"]) wrap(n, (o) => all.delete(o));
window.pictureMemory = () => { let sum = 0; for (const o of all) sum += size.get(o); return { MB: Math.round(sum / 1048576), pictures: all.size, biggest: [...all].map((o) => +(size.get(o) / 1048576).toFixed(1)).sort((a, b) => b - a).slice(0, 14) }; };
