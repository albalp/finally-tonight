export interface WatchlistFilm {
  id: string;
  title: string;
  year: number;
  letterboxdUri: string;
  tmdbId: number;
  genres: string[];
  originCountries: string[]; // ISO 3166-1 production countries
  posterPath?: string | null; // TMDB poster path
}

export interface WatchlistImportStats {
  rows: number;
  valid: number;
  duplicates: number;
  invalidRows: number;
  unmatched: number;
}

export interface ProviderAvailability {
  tmdbId: number;
  country: string; // ISO 3166-1 country code
  flatrate: string[]; // subscription providers
  rent: string[];
  buy: string[];
}

export interface FilterResultItem extends WatchlistFilm {
  availableOn: string[]; // selected platforms offering the film
}
