// Talks to the leaderboard. The game never waits for it and never breaks without it.
async function call(path, body) {
  const r = await fetch(`/api/${path}`, { method: body ? "POST" : "GET", headers: body && { "content-type": "application/json" }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(8000) });
  const data = await r.json().catch(() => null);
  if (!r.ok || !data) throw Object.assign(new Error(data?.error ?? "can't reach the leaderboard"), { field: data?.field, status: r.status });
  return data;
}
const plain = (e) => { throw e.status ? e : new Error("can't reach the leaderboard"); };
export const api = {
  start: () => call("start", {}).then((r) => r.id).catch(() => null),
  save: (score) => call("score", score).catch(plain),
  scores: () => call("scores").then((r) => r.scores).catch(plain),
};
