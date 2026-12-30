import { getTmdbApiKey } from "./env";
import { sleep } from "./cache";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const MAX_RETRIES = 3;

// Adds the API key and retries 429 responses with limited backoff.
async function tmdbFetch(path: string, params: Record<string, string> = {}): Promise<any> {
  const apiKey = getTmdbApiKey();
  const url = new URL(`${TMDB_BASE_URL}${path}`);
  url.searchParams.set("api_key", apiKey);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  let lastError: unknown;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const res = await fetch(url);

    if (res.status === 429) {
      const retryAfterHeader = res.headers.get("Retry-After");
      const retryAfterMs = retryAfterHeader ? Number(retryAfterHeader) * 1000 : (attempt + 1) * 1000;
      if (attempt === MAX_RETRIES) {
        throw new Error(`TMDB rate limit (429) persistente en ${path}, se agotaron los reintentos.`);
      }
      console.warn(`[tmdb] 429 rate limited en ${path}, reintentando en ${retryAfterMs}ms (intento ${attempt + 1}/${MAX_RETRIES})`);
      await sleep(retryAfterMs);
      continue;
    }

    if (!res.ok) {
      throw new Error(`TMDB respondió ${res.status} en ${path}`);
    }

    return res.json();
  }

  throw lastError ?? new Error(`No se pudo completar la request a TMDB: ${path}`);
}

export interface TmdbSearchResult {
  id: number;
  title: string;
  release_date?: string;
  poster_path?: string | null;
}

export interface TmdbMovieDetails {
  id: number;
  genres: { id: number; name: string }[];
  production_countries: { iso_3166_1: string; name: string }[];
}

export interface TmdbWatchProvidersResponse {
  id: number;
  results: Record<
    string,
    {
      link?: string;
      flatrate?: { provider_name: string }[];
      rent?: { provider_name: string }[];
      buy?: { provider_name: string }[];
    }
  >;
}

export interface TmdbRegionProvider {
  provider_id: number;
  provider_name: string;
}

// Prefer an exact release-year match when available.
export async function searchMovie(title: string, year?: number): Promise<TmdbSearchResult | undefined> {
  const data = await tmdbFetch("/search/movie", {
    query: title,
    ...(year ? { year: String(year) } : {}),
    include_adult: "false",
    language: "en-US"
  });

  const results: TmdbSearchResult[] = data.results ?? [];
  if (results.length === 0) return undefined;

  if (year) {
    const exactYearMatch = results.find((r) => r.release_date?.startsWith(String(year)));
    if (exactYearMatch) return exactYearMatch;
  }

  return results[0];
}

export async function getMovieDetails(tmdbId: number): Promise<TmdbMovieDetails> {
  return tmdbFetch(`/movie/${tmdbId}`, { language: "en-US" });
}

export async function getWatchProviders(tmdbId: number): Promise<TmdbWatchProvidersResponse> {
  return tmdbFetch(`/movie/${tmdbId}/watch/providers`);
}

export async function getRegionProviders(country: string): Promise<TmdbRegionProvider[]> {
  const data = await tmdbFetch("/watch/providers/movie", { watch_region: country });
  return data.results ?? [];
}
