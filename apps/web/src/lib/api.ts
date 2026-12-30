import { queryOptions } from '@tanstack/react-query'

export interface Film {
  id: string
  title: string
  year: number
  letterboxdSlug: string
  tmdbId: number
  genres: string[]
  originCountries: string[]
  posterPath?: string | null
  availableOn: string[]
}

export interface Filters {
  username: string
  country: string
  platforms: string[]
  genres: string[]
  originCountries: string[]
}

interface FilterResponse {
  username: string
  country: string
  total: number
  count: number
  films: Film[]
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? `Error ${res.status}`)
  return body as T
}

export const providersQuery = (country: string) =>
  queryOptions({
    queryKey: ['providers', country],
    queryFn: async () => (await getJson<{ platforms: string[] }>(`/api/providers?country=${country}`)).platforms,
  })

export const filterQuery = (f: Filters) =>
  queryOptions({
    queryKey: ['filter', f],
    queryFn: () => {
      const params = new URLSearchParams({ username: f.username, country: f.country })
      if (f.platforms.length) params.set('platforms', f.platforms.join(','))
      if (f.genres.length) params.set('genres', f.genres.join(','))
      if (f.originCountries.length) params.set('originCountries', f.originCountries.join(','))
      return getJson<FilterResponse>(`/api/filter?${params}`)
    },
  })

export const posterUrl = (path: string, size: 'w342' | 'w500' = 'w342') => `https://image.tmdb.org/t/p/${size}${path}`
export const letterboxdUrl = (slug: string) => `https://letterboxd.com/film/${slug}/`

export const COUNTRIES = [
  ['MX', 'México'], ['US', 'Estados Unidos'], ['ES', 'España'], ['AR', 'Argentina'], ['CO', 'Colombia'],
  ['CL', 'Chile'], ['PE', 'Perú'], ['BR', 'Brasil'], ['GB', 'Reino Unido'], ['FR', 'Francia'],
  ['DE', 'Alemania'], ['IT', 'Italia'], ['CA', 'Canadá'], ['JP', 'Japón'], ['KR', 'Corea del Sur'],
] as const

export const GENRES = [
  'Action', 'Adventure', 'Animation', 'Comedy', 'Crime', 'Documentary', 'Drama', 'Family', 'Fantasy',
  'History', 'Horror', 'Music', 'Mystery', 'Romance', 'Science Fiction', 'Thriller', 'War', 'Western',
]
