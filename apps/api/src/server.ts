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
      "GET /api/watchlist/:username",
      "GET /api/providers?country=MX",
      "GET /api/filter?username=alba&country=MX&platforms=Netflix,Max&genres=Fantasy"
    ]
  })
);

app.route("/api/watchlist", watchlistRouter);
app.route("/api/providers", providersRouter);
app.route("/api/filter", filterRouter);

// Manejador de errores genérico: sin esto, un throw inesperado (ej. falta
// TMDB_API_KEY, o Letterboxd/TMDB caídos) corta la conexión en vez de
// responder con un JSON de error legible.
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: err.message || "Error interno" }, 500);
});

// Bun detecta este export por default y levanta el servidor solo con él,
// no se necesita app.listen() ni un adaptador extra.
export default {
  port: process.env.PORT ? Number(process.env.PORT) : 3000,
  fetch: app.fetch,
  // Default de Bun es 10s de idle timeout por request. Resolver un watchlist
  // grande contra TMDB (con concurrencia limitada a propósito, ver
  // src/data/watchlist.ts) puede tardar más que eso. 255s es el máximo que
  // permite Bun.serve.
  idleTimeout: 255
};
