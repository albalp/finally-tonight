// Lee la configuración desde variables de entorno (Bun carga .env automáticamente).
// Nunca hardcodees la API key en el código: siempre debe venir de Bun.env.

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

// User-Agent identificable para el scraping de Letterboxd, según buenas prácticas
// de scraping respetuoso. Personaliza el contacto si vas a correr esto seguido.
export const SCRAPER_USER_AGENT =
  Bun.env.SCRAPER_USER_AGENT ??
  "finally-tonight/1.0 (proyecto personal; contacto: configura-SCRAPER_USER_AGENT)";

// Delay mínimo entre requests de scraping a Letterboxd, en ms.
export const SCRAPER_DELAY_MS = Bun.env.SCRAPER_DELAY_MS ? Number(Bun.env.SCRAPER_DELAY_MS) : 600;
