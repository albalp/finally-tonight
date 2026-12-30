import { WatchlistFilm } from "../types";
import { TtlCache } from "../lib/cache";
import { mapWithConcurrency } from "../lib/concurrency";
import { scrapeWatchlist } from "../lib/letterboxdScraper";
import { getMovieDetails, searchMovie } from "../lib/tmdb";

// Cuántas resoluciones contra TMDB corren en paralelo. Un watchlist puede
// tener cientos de películas; resolverlas todas a la vez satura TMDB y
// dispara rate limits en cascada. Con esto se procesan en lotes chicos.
const TMDB_RESOLVE_CONCURRENCY = 4;

// Reemplaza src/data/mockWatchlist.ts: el watchlist se scrapea de verdad de
// https://letterboxd.com/<username>/watchlist/ y cada título se resuelve
// contra TMDB para sacar tmdbId, genres y originCountries reales.
//
// Cache en memoria por username, TTL 12 min, para no rescrapear en cada
// request durante el uso local. No hay refresh automático en background: la
// entrada simplemente expira y se vuelve a scrapear la próxima vez que se pide.
const WATCHLIST_TTL_MS = 12 * 60 * 1000;
const watchlistCache = new TtlCache<WatchlistFilm[]>(WATCHLIST_TTL_MS);

async function resolveFilmAgainstTmdb(
  title: string,
  year: number | undefined,
  slug: string,
  index: number
): Promise<WatchlistFilm | undefined> {
  try {
    const searchResult = await searchMovie(title, year);
    if (!searchResult) {
      console.warn(`[tmdb] Sin match para "${title}"${year ? ` (${year})` : ""} — se excluye del resultado.`);
      return undefined;
    }

    const details = await getMovieDetails(searchResult.id);
    const resolvedYear = year ?? Number(searchResult.release_date?.slice(0, 4)) ?? 0;

    return {
      id: `wl-${index + 1}`,
      title,
      year: resolvedYear,
      letterboxdSlug: slug,
      tmdbId: searchResult.id,
      genres: details.genres.map((g) => g.name),
      originCountries: details.production_countries.map((c) => c.iso_3166_1),
      posterPath: searchResult.poster_path ?? null
    };
  } catch (err) {
    // No dejamos que un solo título problemático (ej. rate limit persistente)
    // tumbe la resolución de todo el watchlist: se loguea y se excluye, igual
    // que un "sin match".
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[tmdb] Error resolviendo "${title}"${year ? ` (${year})` : ""}: ${message} — se excluye del resultado.`);
    return undefined;
  }
}

export async function getWatchlist(username: string): Promise<WatchlistFilm[]> {
  const cached = watchlistCache.get(username);
  if (cached) return cached;

  const scrapedFilms = await scrapeWatchlist(username);

  const resolved = await mapWithConcurrency(scrapedFilms, TMDB_RESOLVE_CONCURRENCY, (film, index) =>
    resolveFilmAgainstTmdb(film.title, film.year, film.slug, index)
  );
  const films = resolved.filter((f): f is WatchlistFilm => f !== undefined);

  watchlistCache.set(username, films);
  return films;
}
