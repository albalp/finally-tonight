import { Hono } from "hono";
import { getWatchlist, getWatchlistFromCsv } from "../data/watchlist";
import { findAvailability } from "../data/providers";
import { LetterboxdNotFoundError } from "../errors";
import { mapWithConcurrency } from "../lib/concurrency";
import { ENABLE_LETTERBOXD_SCRAPER } from "../lib/env";
import { MAX_WATCHLIST_CSV_BYTES, WatchlistCsvValidationError } from "../lib/letterboxdCsv";
import { FilterResultItem } from "../types";

export const filterRouter = new Hono();

const AVAILABILITY_CONCURRENCY = 4;

class BadRequestError extends Error {}

function parseList(value: string | undefined): string[] | undefined {
  if (!value || value.trim() === "") return undefined;
  return value.split(",").map((v) => v.trim());
}

function parseJsonList(value: unknown, field: string): string[] | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new BadRequestError(`El campo '${field}' debe ser un arreglo de texto.`);
  }
  if (value.length > 50) {
    throw new BadRequestError(`El campo '${field}' admite un máximo de 50 valores.`);
  }
  const cleaned = value.map((item) => item.trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned : undefined;
}

function parseCountry(value: unknown): string {
  if (value === undefined || value === null || value === "") return "MX";
  if (typeof value !== "string" || !/^[A-Za-z]{2}$/.test(value)) {
    throw new BadRequestError("El campo 'country' debe ser un código ISO 3166-1 de dos letras.");
  }
  return value.toUpperCase();
}

async function applyAvailabilityFilters(
  films: Awaited<ReturnType<typeof getWatchlistFromCsv>>["films"],
  country: string,
  platforms: string[] | undefined
): Promise<FilterResultItem[]> {
  const resolved = await mapWithConcurrency(films, AVAILABILITY_CONCURRENCY, async (film) => {
    const availability = await findAvailability(film.tmdbId, country);
    const availableOn = availability?.flatrate ?? [];

    if (platforms) {
      const match = availableOn.filter((p) => platforms.includes(p));
      if (match.length === 0) return undefined;
      return { ...film, availableOn: match };
    }

    return { ...film, availableOn };
  });

  return resolved.filter((film): film is FilterResultItem => film !== undefined);
}

filterRouter.post("/", async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "El cuerpo de la petición debe ser JSON válido." }, 400);
  }

  try {
    if (!body || typeof body !== "object") throw new BadRequestError("El cuerpo de la petición debe ser un objeto JSON.");

    const input = body as Record<string, unknown>;
    if (typeof input.csv !== "string" || input.csv.trim() === "") {
      throw new BadRequestError("Falta el contenido CSV del watchlist.");
    }
    if (new Blob([input.csv]).size > MAX_WATCHLIST_CSV_BYTES) {
      throw new BadRequestError("El archivo supera el máximo permitido de 2 MB.");
    }

    const country = parseCountry(input.country);
    const platforms = parseJsonList(input.platforms, "platforms");
    const genres = parseJsonList(input.genres, "genres");
    const originCountries = parseJsonList(input.originCountries, "originCountries")?.map((code) => code.toUpperCase());

    const imported = await getWatchlistFromCsv(input.csv);
    const candidates = imported.films.filter((film) => {
      if (genres && !genres.some((g) => film.genres.includes(g))) return false;
      if (originCountries && !originCountries.some((oc) => film.originCountries.includes(oc))) return false;
      return true;
    });
    const results = await applyAvailabilityFilters(candidates, country, platforms);

    return c.json({
      country,
      filtersApplied: { platforms, genres, originCountries },
      importStats: imported.stats,
      total: imported.films.length,
      count: results.length,
      films: results
    });
  } catch (err) {
    if (err instanceof BadRequestError || err instanceof WatchlistCsvValidationError) {
      return c.json({ error: err.message }, 400);
    }
    throw err;
  }
});

filterRouter.get("/", async (c) => {
  if (!ENABLE_LETTERBOXD_SCRAPER) {
    return c.json(
      { error: "El modo experimental de scraping está desactivado. Usa POST /api/filter con watchlist.csv." },
      403
    );
  }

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

  const candidates = films.filter((film) => {
    if (genres && !genres.some((g) => film.genres.includes(g))) return false;
    if (originCountries && !originCountries.some((oc) => film.originCountries.includes(oc))) return false;
    return true;
  });
  const results = await applyAvailabilityFilters(candidates, country, platforms);

  return c.json({
    username,
    country,
    filtersApplied: { platforms, genres, originCountries },
    total: films.length,
    count: results.length,
    films: results
  });
});
