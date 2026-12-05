import { Link } from 'react-router-dom'
import { HeartHandshake, Phone } from 'lucide-react'
import { cn } from '../lib/cn'

/** Encart d'orientation vers une aide humaine, affiché par MindBot si besoin. */
export function HelpCard({ className }: { className?: string }) {
  return (
    <div role="alert" className={cn('rounded-2xl border border-bloom/25 bg-bloom-50 p-5', className)}>
      <p className="flex items-center gap-2 font-bold text-bloom">
        <HeartHandshake className="size-5" aria-hidden />
        Tu n’as pas à traverser ça seul·e
      </p>
      <p className="mt-2 text-[15px]">
        Ce que tu décris est important, et une personne peut t’aider mieux que moi. Parle dès maintenant à quelqu’un de confiance ou à un professionnel.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href="tel:190" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-bloom px-4 font-semibold text-white">
          <Phone className="size-4" aria-hidden />
          SAMU : 190
        </a>
        <Link to="/app/aide" className="inline-flex min-h-11 items-center rounded-xl border border-bloom/30 bg-white px-4 font-semibold text-bloom">
          Voir toutes les ressources d’aide
        </Link>
      </div>
    </div>
  )
}
