export interface WatchlistFilm {
  id: string;
  title: string;
  year: number;
  letterboxdSlug: string;
  tmdbId: number;
  genres: string[];
  originCountries: string[]; // países de producción, ej: ["MX", "US"]
  posterPath?: string | null; // ruta TMDB del póster, ej: "/abc.jpg"
}

// Disponibilidad de una película en un país específico:
// qué proveedores la tienen y bajo qué tipo (suscripción, renta, compra)
export interface ProviderAvailability {
  tmdbId: number;
  country: string; // ISO 3166-1, ej: "MX"
  flatrate: string[]; // incluida en suscripción, ej: ["Netflix", "Max"]
  rent: string[];
  buy: string[];
}

export interface FilterQuery {
  username: string;
  country: string;
  platforms?: string[]; // plataformas a las que el user tiene membresía
  genres?: string[];
  originCountries?: string[];
}

export interface FilterResultItem extends WatchlistFilm {
  availableOn: string[]; // subconjunto de "platforms" donde sí está en flatrate
}
