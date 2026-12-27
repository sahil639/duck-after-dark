import { checkScore, cleanName } from "./rules.js";

const DAY = 86_400_000;
const json = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } });
const TOP = "SELECT id, name, time_ms, batteries, quacks, assist FROM runs WHERE name IS NOT NULL ORDER BY time_ms, saved_at LIMIT 50";

const routes = {
  // The server notes when a run began, so a time can't be shorter than the clock allows.
  "POST /api/start": async (_, env, ctx) => {
    const id = crypto.randomUUID(), now = Date.now();
    await env.DB.prepare("INSERT INTO runs (id, started_at) VALUES (?, ?)").bind(id, now).run();
    if (Math.random() < 0.05) ctx.waitUntil(env.DB.prepare("DELETE FROM runs WHERE name IS NULL AND started_at < ?").bind(now - DAY).run());
    return json({ id });
  },

  "POST /api/score": async (request, env) => {
    const text = await request.text();
    if (text.length > 1000) return json({ error: "too big" }, 413);
    let body;
    try { body = JSON.parse(text); } catch { return json({ error: "bad request" }, 400); }
    const name = cleanName(body?.name);
    if (!name) return json({ error: "please pick another name", field: "name" }, 422);
    const row = typeof body.id === "string" && (await env.DB.prepare("SELECT started_at, name FROM runs WHERE id = ?").bind(body.id).first());
    if (!row) return json({ error: "unknown run" }, 404);
    if (row.name) return json({ error: "this run is already saved" }, 409);
    const wrong = checkScore(body, Date.now() - row.started_at);
    if (wrong) return json({ error: "that run does not add up" }, 422);
    // "name IS NULL" again, so two requests at once can't save twice
    const saved = await env.DB.prepare("UPDATE runs SET name = ?, time_ms = ?, batteries = ?, quacks = ?, assist = ?, saved_at = ? WHERE id = ? AND name IS NULL")
      .bind(name, body.time, body.batteries, body.quacks, body.assist ? 1 : 0, Date.now(), body.id).run();
    if (!saved.meta.changes) return json({ error: "this run is already saved" }, 409);
    const { ahead } = await env.DB.prepare("SELECT COUNT(*) AS ahead FROM runs WHERE name IS NOT NULL AND time_ms <= ? AND id != ?").bind(body.time, body.id).first();
    return json({ name, rank: ahead + 1 });
  },

  // Run ids stay private: they are only shown as a place in the list.
  "GET /api/scores": async (_, env) => {
    const { results } = await env.DB.prepare(TOP).all();
    return json({ scores: results.map(({ name, time_ms, batteries, quacks, assist }) => ({ name, time: time_ms, batteries, quacks, assist: !!assist })) });
  },
};
const LIMITS = { "POST /api/start": "START_LIMIT", "POST /api/score": "SAVE_LIMIT", "GET /api/scores": "READ_LIMIT" };

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), key = `${request.method} ${url.pathname}`;
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (!routes[key]) return json({ error: "not found" }, 404);
    const origin = request.headers.get("origin");
    if (request.method === "POST" && origin && origin !== url.origin && !/^http:\/\/localhost:\d+$/.test(origin)) return json({ error: "not allowed" }, 403);
    const visitor = request.headers.get("cf-connecting-ip") ?? "local";
    if (!(await env[LIMITS[key]].limit({ key: visitor })).success) return json({ error: "slow down a little" }, 429);
    try { return await routes[key](request, env, ctx); }
    catch (e) { console.error(key, e); return json({ error: "something broke" }, 500); }
  },
};
