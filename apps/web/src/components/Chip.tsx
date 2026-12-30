import { motion } from 'motion/react'

interface Props {
  label: string
  active: boolean
  onToggle: () => void
  tone?: 'accent' | 'violet'
}

const ACTIVE = {
  accent: 'border-accent bg-accent/20 text-accent-soft',
  violet: 'border-violet-soft/60 bg-violet/60 text-violet-soft',
}

export function Chip({ label, active, onToggle, tone = 'accent' }: Props) {
  return (
    <motion.button
      type="button"
      layout
      whileTap={{ scale: 0.94 }}
      onClick={onToggle}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1 text-sm transition-colors ${
        active ? ACTIVE[tone] : 'border-line bg-panel text-gray-400 hover:border-gray-500 hover:text-gray-200'
      }`}
    >
      {label}
    </motion.button>
  )
}
