import { Clapperboard } from 'lucide-react'
import { motion } from 'motion/react'
import { letterboxdUrl, posterUrl, type Film } from '../lib/api'

export function FilmCard({ film }: { film: Film }) {
  return (
    <motion.a
      layout
      href={letterboxdUrl(film.letterboxdSlug)}
      target="_blank"
      rel="noreferrer"
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -6 }}
      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      className="group relative block aspect-[2/3] overflow-hidden rounded-xl border border-line bg-plum shadow-lg shadow-black/40"
    >
      {film.posterPath ? (
        <img
          src={posterUrl(film.posterPath)}
          alt={`Póster de ${film.title}`}
          loading="lazy"
          className="size-full object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-2 p-4 text-center text-gray-500">
          <Clapperboard className="size-8" />
          <span className="text-sm">{film.title}</span>
        </div>
      )}

      <div className="absolute inset-0 flex flex-col justify-end gap-2 bg-wine/90 p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
        <div>
          <p className="leading-tight font-semibold text-white">{film.title}</p>
          <p className="text-xs text-gray-400">{film.year || '—'} · {film.genres.slice(0, 2).join(', ')}</p>
        </div>
        {film.availableOn.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {film.availableOn.map((p) => (
              <span key={p} className="rounded-md bg-violet px-1.5 py-0.5 text-[11px] font-medium text-violet-soft">{p}</span>
            ))}
          </div>
        )}
      </div>
    </motion.a>
  )
}
