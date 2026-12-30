import { createHash } from "node:crypto";
import { WatchlistFilm, WatchlistImportStats } from "../types";
import { TtlCache } from "../lib/cache";
import { mapWithConcurrency } from "../lib/concurrency";
import { parseWatchlistCsv, WatchlistCsvEntry } from "../lib/letterboxdCsv";
import { scrapeWatchlist } from "../lib/letterboxdScraper";
import { getMovieDetails, searchMovie } from "../lib/tmdb";

// Limit concurrency so large imports do not trigger TMDB rate limits.
const TMDB_RESOLVE_CONCURRENCY = 4;

// Passive in-memory cache for expensive watchlist resolutions.
const WATCHLIST_TTL_MS = 12 * 60 * 1000;
const watchlistCache = new TtlCache<WatchlistFilm[]>(WATCHLIST_TTL_MS);
const importedWatchlistCache = new TtlCache<ImportedWatchlist>(WATCHLIST_TTL_MS);

export interface ImportedWatchlist {
  films: WatchlistFilm[];
  stats: WatchlistImportStats;
}

async function resolveFilmAgainstTmdb(
  title: string,
  year: number | undefined,
  uri: string,
  index: number
): Promise<WatchlistFilm | undefined> {
  try {
    const searchResult = await searchMovie(title, year);
    if (!searchResult) {
      console.warn(`[tmdb] Sin match para "${title}"${year ? ` (${year})` : ""} — se excluye del resultado.`);
      return undefined;
    }

    const details = await getMovieDetails(searchResult.id);
    const searchYear = Number(searchResult.release_date?.slice(0, 4));
    const resolvedYear = year ?? (Number.isFinite(searchYear) ? searchYear : 0);

    return {
      id: `wl-${index + 1}`,
      title,
      year: resolvedYear,
      letterboxdUri: uri,
      tmdbId: searchResult.id,
      genres: details.genres.map((g) => g.name),
      originCountries: details.production_countries.map((c) => c.iso_3166_1),
      posterPath: searchResult.poster_path ?? null
    };
  } catch (err) {
    // A problematic title should not fail the whole import.
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[tmdb] Error resolviendo "${title}"${year ? ` (${year})` : ""}: ${message} — se excluye del resultado.`);
    return undefined;
  }
}

async function resolveEntries(entries: WatchlistCsvEntry[]): Promise<{ films: WatchlistFilm[]; unmatched: number }> {
  const resolved = await mapWithConcurrency(entries, TMDB_RESOLVE_CONCURRENCY, (film, index) =>
    resolveFilmAgainstTmdb(film.title, film.year, film.uri, index)
  );
  const films = resolved.filter((f): f is WatchlistFilm => f !== undefined);
  return { films, unmatched: entries.length - films.length };
}

export async function getWatchlist(username: string): Promise<WatchlistFilm[]> {
  const cached = watchlistCache.get(username);
  if (cached) return cached;

  const scrapedFilms = await scrapeWatchlist(username);
  const entries = scrapedFilms.map((film) => ({
    title: film.title,
    year: film.year,
    uri: `https://letterboxd.com/film/${film.slug}/`
  }));
  const { films } = await resolveEntries(entries);

  watchlistCache.set(username, films);
  return films;
}

export async function getWatchlistFromCsv(csvText: string): Promise<ImportedWatchlist> {
  const cacheKey = createHash("sha256").update(csvText).digest("hex");
  const cached = importedWatchlistCache.get(cacheKey);
  if (cached) return cached;

  const parsed = parseWatchlistCsv(csvText);
  const { films, unmatched } = await resolveEntries(parsed.entries);
  const imported = {
    films,
    stats: {
      rows: parsed.totalRows,
      valid: parsed.entries.length,
      duplicates: parsed.duplicates,
      invalidRows: parsed.invalidRows,
      unmatched
    }
  };

  importedWatchlistCache.set(cacheKey, imported);
  return imported;
}
