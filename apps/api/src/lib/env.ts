// TMDB_API_KEY must come from the environment; never hardcode it.
export function getTmdbApiKey(): string {
  const key = Bun.env.TMDB_API_KEY;
  if (!key) {
    throw new Error(
      "Falta la variable de entorno TMDB_API_KEY. Copia .env.example a .env y agrega tu API key de TMDB " +
        "(https://www.themoviedb.org/settings/api)."
    );
  }
  return key;
}

export const SCRAPER_USER_AGENT =
  Bun.env.SCRAPER_USER_AGENT ??
  "finally-tonight/1.0 (proyecto personal; contacto: configura-SCRAPER_USER_AGENT)";

export const SCRAPER_DELAY_MS = Bun.env.SCRAPER_DELAY_MS ? Number(Bun.env.SCRAPER_DELAY_MS) : 600;

export const ENABLE_LETTERBOXD_SCRAPER = Bun.env.ENABLE_LETTERBOXD_SCRAPER === "true";
