import { ProviderAvailability } from "../types";
import { TtlCache } from "../lib/cache";
import { getRegionProviders, getWatchProviders } from "../lib/tmdb";

// Provider data changes slowly, so cache it longer than watchlist data.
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

export async function listPlatformsForCountry(country: string): Promise<string[]> {
  const cached = regionProvidersCache.get(country);
  if (cached) return cached;

  const providers = await getRegionProviders(country);
  const platforms = providers.map((p) => p.provider_name);

  regionProvidersCache.set(country, platforms);
  return platforms;
}
