import { readdirSync } from "node:fs";
import { defineConfig } from "vite";

// Lists the files dropped into public/models, public/textures and public/luts, so new art is picked up with no code changes.
const ID = "virtual:slots", dirs = ["models", "textures", "luts"];
const list = () => dirs.flatMap((d) => {
  try { return readdirSync(`public/${d}`, { recursive: true }).map((f) => `${d}/${String(f).replaceAll("\\", "/")}`).filter((f) => /\.(glb|png|jpg|webp|cube)$/.test(f)); }
  catch { return []; }
});

export default defineConfig({
  server: { proxy: { "/api": "http://localhost:5181" } }, // the leaderboard, started with: npm run server
  build: { chunkSizeWarningLimit: 6000 },
  plugins: [{
    name: "slots",
    resolveId: (id) => (id === ID ? "\0" + ID : null),
    load: (id) => (id === "\0" + ID ? `export default ${JSON.stringify(list())}` : null),
    configureServer(server) {
      const refresh = (f) => {
        if (!/public\/(models|textures|luts)\//.test(f)) return;
        const m = server.moduleGraph.getModuleById("\0" + ID);
        if (m) server.moduleGraph.invalidateModule(m);
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.on("add", refresh).on("unlink", refresh).on("change", refresh);
    },
  }],
});
