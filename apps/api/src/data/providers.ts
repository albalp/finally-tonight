import { ProviderAvailability } from "../types";
import { TtlCache } from "../lib/cache";
import { getRegionProviders, getWatchProviders } from "../lib/tmdb";

// Reemplaza src/data/mockProviders.ts: la disponibilidad por plataforma sale
// del endpoint oficial de TMDB (alimentado por JustWatch).
//
// Estos datos casi no cambian en el corto plazo, así que el TTL de cache es
// más largo que el del watchlist (6h). Igual que en watchlist.ts, no hay
// ningún refresh automático en background: solo se re-consulta cuando expira
// y alguien vuelve a pedirlo.
const PROVIDER_TTL_MS = 6 * 60 * 60 * 1000;
const availabilityCache = new TtlCache<ProviderAvailability>(PROVIDER_TTL_MS);
const regionProvidersCache = new TtlCache<string[]>(PROVIDER_TTL_MS);

function cacheKey(tmdbId: number, country: string): string {
  return `${tmdbId}:${country}`;
}

export async function findAvailability(tmdbId: number, country: string): Promise<ProviderAvailability | undefined> {
  const cached = availabilityCache.get(cacheKey(tmdbId, country));
  if (cached) return cached;

  const response = await getWatchProviders(tmdbId);
  const forCountry = response.results[country];

  const availability: ProviderAvailability = {
    tmdbId,
    country,
    flatrate: forCountry?.flatrate?.map((p) => p.provider_name) ?? [],
    rent: forCountry?.rent?.map((p) => p.provider_name) ?? [],
    buy: forCountry?.buy?.map((p) => p.provider_name) ?? []
  };

  availabilityCache.set(cacheKey(tmdbId, country), availability);
  return availability;
}

// Lista todas las plataformas de streaming (flatrate) disponibles en un país,
// sin depender de un watchlist en particular. Usa GET /watch/providers/movie
// de TMDB, que devuelve el catálogo completo de proveedores por región.
export async function listPlatformsForCountry(country: string): Promise<string[]> {
  const cached = regionProvidersCache.get(country);
  if (cached) return cached;

  const providers = await getRegionProviders(country);
  const platforms = providers.map((p) => p.provider_name);

  regionProvidersCache.set(country, platforms);
  return platforms;
}
