import { Hono } from "hono";
import { getWatchlist } from "../data/watchlist";
import { findAvailability } from "../data/providers";
import { LetterboxdNotFoundError } from "../errors";
import { FilterResultItem } from "../types";

export const filterRouter = new Hono();

function parseList(value: string | undefined): string[] | undefined {
  if (!value || value.trim() === "") return undefined;
  return value.split(",").map((v) => v.trim());
}

// GET /api/filter?username=alba&country=MX&platforms=Netflix,Max&genres=Fantasy&originCountries=MX
filterRouter.get("/", async (c) => {
  const username = c.req.query("username")?.toLowerCase();
  const country = c.req.query("country") || "MX";
  const platforms = parseList(c.req.query("platforms"));
  const genres = parseList(c.req.query("genres"));
  const originCountries = parseList(c.req.query("originCountries"));

  if (!username) {
    return c.json({ error: "Falta el parámetro 'username'" }, 400);
  }

  let films;
  try {
    films = await getWatchlist(username);
  } catch (err) {
    if (err instanceof LetterboxdNotFoundError) {
      return c.json({ error: err.message }, 404);
    }
    throw err;
  }

  const results: FilterResultItem[] = [];

  for (const film of films) {
    if (genres && !genres.some((g) => film.genres.includes(g))) continue;
    if (originCountries && !originCountries.some((oc) => film.originCountries.includes(oc))) continue;

    const availability = await findAvailability(film.tmdbId, country);
    const availableOn = availability?.flatrate ?? [];

    if (platforms) {
      const match = availableOn.filter((p) => platforms.includes(p));
      if (match.length === 0) continue;
      results.push({ ...film, availableOn: match });
    } else {
      results.push({ ...film, availableOn });
    }
  }

  return c.json({
    username,
    country,
    filtersApplied: { platforms, genres, originCountries },
    total: films.length,
    count: results.length,
    films: results
  });
});
