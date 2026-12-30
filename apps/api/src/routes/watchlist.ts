import { Hono } from "hono";
import { getWatchlist } from "../data/watchlist";
import { LetterboxdNotFoundError } from "../errors";

export const watchlistRouter = new Hono();

// GET /api/watchlist/:username
watchlistRouter.get("/:username", async (c) => {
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
