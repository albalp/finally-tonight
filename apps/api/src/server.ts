import { Hono } from "hono";
import { cors } from "hono/cors";
import { watchlistRouter } from "./routes/watchlist";
import { providersRouter } from "./routes/providers";
import { filterRouter } from "./routes/filter";

const app = new Hono();

app.use("*", cors());

app.get("/", (c) =>
  c.json({
    name: "finally-tonight-api (Bun + Hono)",
    endpoints: [
      "POST /api/filter",
      "GET /api/providers?country=MX",
      "GET /api/watchlist/:username (experimental; requiere ENABLE_LETTERBOXD_SCRAPER=true)",
      "GET /api/filter (experimental; requiere ENABLE_LETTERBOXD_SCRAPER=true)"
    ]
  })
);

app.route("/api/watchlist", watchlistRouter);
app.route("/api/providers", providersRouter);
app.route("/api/filter", filterRouter);

// Return JSON instead of dropping the connection on unexpected errors.
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: err.message || "Error interno" }, 500);
});

export default {
  port: process.env.PORT ? Number(process.env.PORT) : 3000,
  fetch: app.fetch,
  // Large CSV imports can exceed Bun's 10s default; 255s is Bun's maximum.
  idleTimeout: 255
};
