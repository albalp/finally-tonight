import { Hono } from "hono";
import { getWatchlist } from "../data/watchlist";
import { LetterboxdNotFoundError } from "../errors";
import { ENABLE_LETTERBOXD_SCRAPER } from "../lib/env";

export const watchlistRouter = new Hono();

watchlistRouter.get("/:username", async (c) => {
  if (!ENABLE_LETTERBOXD_SCRAPER) {
    return c.json(
      { error: "El modo experimental de scraping está desactivado. Importa watchlist.csv desde la aplicación web." },
      403
    );
  }

  const username = c.req.param("username").toLowerCase();

  try {
    const films = await getWatchlist(username);
    return c.json({ username, count: films.length, films });
  } catch (err) {
    if (err instanceof LetterboxdNotFoundError) {
      return c.json({ error: err.message }, 404);
    }
    throw err;
  }
});
