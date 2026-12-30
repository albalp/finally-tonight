import { useQuery } from '@tanstack/react-query'
import { Loader2, Search } from 'lucide-react'
import { useDeferredValue, useState, type SubmitEventHandler } from 'react'
import { COUNTRIES, GENRES, providersQuery, type Filters } from '../lib/api'
import { Chip } from './Chip'

interface Props {
  value: Filters
  onChange: (next: Filters) => void
  onSubmit: () => void
  loading: boolean
}

const toggle = (list: string[], item: string) =>
  list.includes(item) ? list.filter((i) => i !== item) : [...list, item]

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold tracking-widest text-gray-500 uppercase">{title}</h3>
      {children}
    </section>
  )
}

export function FilterPanel({ value, onChange, onSubmit, loading }: Props) {
  const providers = useQuery(providersQuery(value.country))
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search).toLowerCase()

  const visiblePlatforms = (providers.data ?? [])
    .filter((p) => p.toLowerCase().includes(deferredSearch) || value.platforms.includes(p))
    .toSorted((a, b) => Number(value.platforms.includes(b)) - Number(value.platforms.includes(a)))
    .slice(0, deferredSearch ? 60 : 24)

  const set = <K extends keyof Filters>(key: K, v: Filters[K]) => onChange({ ...value, [key]: v })

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault()
    if (value.username.trim()) onSubmit()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-line bg-panel/60 p-5 ">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <div className="flex items-center rounded-xl border border-line bg-ink px-3 focus-within:border-accent">
          <span className="text-gray-500">letterboxd.com/</span>
          <input
            value={value.username}
            onChange={(e) => set('username', e.target.value.trim())}
            placeholder="tu_usuario"
            autoFocus
            className="w-full bg-transparent py-3 outline-none placeholder:text-gray-600"
          />
        </div>
        <select
          value={value.country}
          onChange={(e) => onChange({ ...value, country: e.target.value, platforms: [] })}
          aria-label="País de streaming"
          className="rounded-xl border border-line bg-ink px-3 py-3 outline-none focus:border-accent"
        >
          {COUNTRIES.map(([code, name]) => (
            <option key={code} value={code}>{name}</option>
          ))}
        </select>
        <button
          type="submit"
          disabled={loading || !value.username}
          className="flex items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 font-semibold text-white transition hover:bg-indigo disabled:opacity-40"
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
          Filtrar
        </button>
      </div>

      <Section title={`Mis plataformas${value.platforms.length ? ` · ${value.platforms.length}` : ''}`}>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar plataforma…"
          className="w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <div className="flex flex-wrap gap-2">
          {providers.isPending && <span className="text-sm text-gray-500">Cargando plataformas…</span>}
          {providers.isError && <span className="text-sm text-red-400">{providers.error.message}</span>}
          {visiblePlatforms.map((p) => (
            <Chip key={p} label={p} active={value.platforms.includes(p)} onToggle={() => set('platforms', toggle(value.platforms, p))} />
          ))}
        </div>
      </Section>

      <Section title="Géneros">
        <div className="flex flex-wrap gap-2">
          {GENRES.map((g) => (
            <Chip key={g} tone="violet" label={g} active={value.genres.includes(g)} onToggle={() => set('genres', toggle(value.genres, g))} />
          ))}
        </div>
      </Section>

      <Section title="País de origen">
        <div className="flex flex-wrap gap-2">
          {COUNTRIES.map(([code, name]) => (
            <Chip
              key={code}
              label={name}
              active={value.originCountries.includes(code)}
              onToggle={() => set('originCountries', toggle(value.originCountries, code))}
            />
          ))}
        </div>
      </Section>
    </form>
  )
}
