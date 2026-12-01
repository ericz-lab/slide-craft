// The app's server: the page and its API on the port ai-space gives it, loopback only.
// Bun only, no dependencies to install: `space app build` packs these files as they are.
import page from "./public/index.html";
import { handleApiRequest } from "./src/api.ts";
import { SlideStore } from "./src/db.ts";

const store = new SlideStore();
const port = Number(process.env.PORT) || 8710;

const server = Bun.serve({
  hostname: "127.0.0.1",
  port,
  // Bun closes a request idle for 10 s by default; a stream or a model call can be quiet longer.
  idleTimeout: 255,
  // Without this Bun serves the page in development mode, whose hot-reload socket stays open while
  // the page is; the Space counts that as use and refuses to upgrade or stop the app.
  development: false,
  routes: {
    "/": page,
    "/healthz": new Response("ok"),
  },
  async fetch(req) {
    const apiRes = await handleApiRequest(req, { store });
    if (apiRes) return apiRes;
    return new Response("Not found", { status: 404 });
  },
});

const shutdown = () => {
  try { server.stop(); } catch { /* ignore */ }
  try { store.close(); } catch { /* ignore */ }
  process.exit(0);
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

console.log(`slide-craft listening on http://127.0.0.1:${port}`);
