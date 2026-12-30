import { queryOptions } from '@tanstack/react-query'

export interface Film {
  id: string
  title: string
  year: number
  letterboxdUri: string
  tmdbId: number
  genres: string[]
  originCountries: string[]
  posterPath?: string | null
  availableOn: string[]
}

export interface Filters {
  country: string
  platforms: string[]
  genres: string[]
  originCountries: string[]
}

export interface ImportStats {
  rows: number
  valid: number
  duplicates: number
  invalidRows: number
  unmatched: number
}

interface FilterResponse {
  country: string
  importStats: ImportStats
  total: number
  count: number
  films: Film[]
}

export const MAX_WATCHLIST_FILE_SIZE = 2 * 1024 * 1024

async function parseResponse<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? `Error ${res.status}`)
  return body as T
}

async function getJson<T>(url: string): Promise<T> {
  return parseResponse<T>(await fetch(url))
}

export async function filterWatchlist(file: File, filters: Filters): Promise<FilterResponse> {
  if (!file.name.toLowerCase().endsWith('.csv')) {
    throw new Error('Selecciona el archivo watchlist.csv exportado desde Letterboxd.')
  }
  if (file.size === 0) {
    throw new Error('El archivo CSV está vacío.')
  }
  if (file.size > MAX_WATCHLIST_FILE_SIZE) {
    throw new Error('El archivo supera el máximo permitido de 2 MB.')
  }

  const csv = await file.text()
  const res = await fetch('/api/filter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ csv, ...filters }),
  })
  return parseResponse<FilterResponse>(res)
}

export const providersQuery = (country: string) =>
  queryOptions({
    queryKey: ['providers', country],
    queryFn: async () => (await getJson<{ platforms: string[] }>(`/api/providers?country=${country}`)).platforms,
  })

export const posterUrl = (path: string, size: 'w342' | 'w500' = 'w342') => `https://image.tmdb.org/t/p/${size}${path}`

export const COUNTRIES = [
  ['MX', 'México'], ['US', 'Estados Unidos'], ['ES', 'España'], ['AR', 'Argentina'], ['CO', 'Colombia'],
  ['CL', 'Chile'], ['PE', 'Perú'], ['BR', 'Brasil'], ['GB', 'Reino Unido'], ['FR', 'Francia'],
  ['DE', 'Alemania'], ['IT', 'Italia'], ['CA', 'Canadá'], ['JP', 'Japón'], ['KR', 'Corea del Sur'],
] as const

export const GENRES = [
  'Action', 'Adventure', 'Animation', 'Comedy', 'Crime', 'Documentary', 'Drama', 'Family', 'Fantasy',
  'History', 'Horror', 'Music', 'Mystery', 'Romance', 'Science Fiction', 'Thriller', 'War', 'Western',
]
