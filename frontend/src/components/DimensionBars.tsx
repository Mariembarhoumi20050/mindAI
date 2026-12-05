import type { DimensionResult } from '../types'
import { DIMENSIONS } from '../lib/dimensions'
import { cn } from '../lib/cn'

const levelTone: Record<DimensionResult['level'], string> = {
  Faible: 'text-mute',
  Modéré: 'text-brand',
  Élevé: 'text-sun',
}

/**
 * Barres horizontales des indicateurs. Les scores sont fournis par le serveur
 * (calcul Python) : ce composant se contente de les afficher.
 */
export function DimensionBars({ results, compact = false }: { results: DimensionResult[]; compact?: boolean }) {
  return (
    <ul className="grid gap-1">
      {results.map((r) => (
        <li key={r.dimension} className={cn('grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_4.5rem] items-center gap-3 text-sm', compact ? 'py-1.5' : 'py-2.5')}>
          <span className="truncate font-medium">{compact ? DIMENSIONS[r.dimension].short : DIMENSIONS[r.dimension].label}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-brand-50" aria-hidden>
            <span
              className={cn('block h-full rounded-full', r.dimension === 'motivation' || r.dimension === 'organisation' ? 'bg-mint' : 'bg-brand')}
              style={{ width: `${r.score}%` }}
            />
          </span>
          <span className={cn('text-right font-semibold whitespace-nowrap', levelTone[r.level])}>
            {r.level}
            <span className="sr-only">, score {r.score} sur 100</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
