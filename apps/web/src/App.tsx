import { useQuery } from '@tanstack/react-query'
import { AlertCircle, Film as FilmIcon, Popcorn } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { FilmCard } from './components/FilmCard'
import { FilterPanel } from './components/FilterPanel'
import { filterQuery, type Filters } from './lib/api'
import { useLocalStorage } from './lib/useLocalStorage'

const INITIAL: Filters = { username: '', country: 'MX', platforms: [], genres: [], originCountries: [] }

function Skeletons() {
  return Array.from({ length: 12 }, (_, i) => (
    <div key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-panel" style={{ animationDelay: `${i * 80}ms` }} />
  ))
}

export default function App() {
  const [filters, setFilters] = useLocalStorage<Filters>('filters', INITIAL)
  const [submitted, setSubmitted] = useState<Filters | null>(null)

  const result = useQuery({
    ...filterQuery(submitted ?? filters),
    enabled: submitted !== null,
  })

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <header className="space-y-2 text-center">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 rounded-full border border-violet-soft/30 bg-plum px-3 py-1 text-xs text-gray-400"
        >
          <Popcorn className="size-3.5 text-violet-soft" /> Tu watchlist × tus plataformas
        </motion.div>
        <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          FinallyTonight
        </h1>
        <p className="text-gray-400">Decide qué ver hoy filtrando tu watchlist por las plataformas que realmente tienes.</p>
      </header>

      <FilterPanel
        value={filters}
        onChange={setFilters}
        onSubmit={() => setSubmitted(filters)}
        loading={result.isFetching}
      />

      <section aria-live="polite">
        {result.isError && (
          <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
            <AlertCircle className="size-5 shrink-0" /> {result.error.message}
          </div>
        )}

        {result.isFetching && (
          <>
            <p className="mb-4 text-sm text-gray-500">Leyendo tu watchlist… la primera vez puede tardar un poco.</p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              <Skeletons />
            </div>
          </>
        )}

        {result.isSuccess && !result.isFetching && (
          result.data.films.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-gray-500">
              <FilmIcon className="size-10" />
              {result.data.total === 0
                ? `El watchlist de ${result.data.username} está vacío en Letterboxd.`
                : 'Ninguna película cumple esos filtros. Prueba con menos.'}
            </div>
          ) : (
            <>
              <p className="mb-4 text-sm text-gray-400">
                <span className="font-semibold text-accent-soft">{result.data.count}</span> películas para ver ahora
              </p>
              <motion.div layout className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                <AnimatePresence mode="popLayout">
                  {result.data.films.map((film) => (
                    <FilmCard key={film.id} film={film} />
                  ))}
                </AnimatePresence>
              </motion.div>
            </>
          )
        )}
      </section>
    </main>
  )
}
