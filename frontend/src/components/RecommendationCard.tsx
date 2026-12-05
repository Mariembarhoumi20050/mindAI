import { useState } from 'react'
import {
  Brain,
  CalendarCheck,
  CalendarDays,
  Clock,
  LayoutGrid,
  ListChecks,
  Moon,
  PenLine,
  Target,
  ThumbsDown,
  ThumbsUp,
  Timer,
  Trophy,
  Users,
  Wind,
  ZapOff,
  type LucideIcon,
} from 'lucide-react'
import type { Feedback, Recommendation } from '../types'
import { cn } from '../lib/cn'
import { IconBadge } from './ui/misc'

// Icône par code de conseil (catalogue MindCoach du backend)
const icons: Record<string, { icon: LucideIcon; tone: 'brand' | 'mint' | 'sun' | 'bloom' }> = {
  pomodoro: { icon: Timer, tone: 'sun' },
  'decouper-tache': { icon: ListChecks, tone: 'brand' },
  'reduire-distractions': { icon: ZapOff, tone: 'sun' },
  'respiration-4-6': { icon: Wind, tone: 'brand' },
  'ecrire-inquietudes': { icon: PenLine, tone: 'brand' },
  'sommeil-revisions': { icon: Moon, tone: 'brand' },
  'relier-objectifs': { icon: Target, tone: 'mint' },
  'petites-victoires': { icon: Trophy, tone: 'mint' },
  'etudier-a-plusieurs': { icon: Users, tone: 'mint' },
  'planning-hebdo': { icon: CalendarDays, tone: 'mint' },
  'matrice-priorites': { icon: LayoutGrid, tone: 'bloom' },
  'revue-dimanche': { icon: CalendarCheck, tone: 'bloom' },
}

interface Props {
  reco: Recommendation
  expanded?: boolean
  /** Enregistre l'avis ; en cas d'échec (promesse rejetée), le bouton revient à l'état précédent. */
  onFeedback?: (id: string, value: Feedback) => Promise<void> | void
}

export function RecommendationCard({ reco, expanded = false, onFeedback }: Props) {
  const [feedback, setFeedback] = useState<Feedback>(reco.feedback)
  const [failed, setFailed] = useState(false)
  const { icon, tone } = icons[reco.code ?? reco.id] ?? { icon: Brain, tone: 'brand' as const }

  async function give(value: Exclude<Feedback, null>) {
    const previous = feedback
    const next = feedback === value ? null : value
    setFeedback(next)
    setFailed(false)
    try {
      await onFeedback?.(reco.id, next)
    } catch {
      setFeedback(previous)
      setFailed(true)
    }
  }

  return (
    <article className="flex gap-4">
      <IconBadge icon={icon} tone={tone} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="text-lg font-bold">{reco.title}</h3>
          <span className="flex items-center gap-1 text-[13px] whitespace-nowrap text-mute">
            <Clock className="size-3.5" aria-hidden />
            {reco.durationMin} min
          </span>
        </div>
        <p className="mt-1 text-[15px] text-mute">{reco.summary}</p>

        {expanded && (
          <>
            <ol className="mt-3 grid gap-1.5 text-[15px]">
              {reco.steps.map((s, i) => (
                <li key={s} className="flex gap-2.5">
                  <span className="grid size-6 flex-none place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
            <p className="mt-3 text-[13px] text-mute">
              Proposé car :{' '}
              {reco.reason === 'En lien avec tes objectifs' ? 'en lien avec tes objectifs.' : `${reco.reason.toLowerCase()} dans ta dernière auto-évaluation.`}
            </p>
          </>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={`Ce conseil t’a-t-il été utile : ${reco.title}`}>
          <FeedbackButton active={feedback === 'useful'} onClick={() => void give('useful')} icon={ThumbsUp} label="Utile" activeClass="border-mint bg-mint-50 text-mint" />
          <FeedbackButton
            active={feedback === 'not_useful'}
            onClick={() => void give('not_useful')}
            icon={ThumbsDown}
            label="Pas pour moi"
            activeClass="border-mute/40 bg-canvas text-ink"
          />
          {feedback && !failed && <span className="text-[13px] text-mute">Merci, c’est noté.</span>}
          {failed && (
            <span role="alert" className="text-[13px] text-bloom">
              Ton avis n’a pas pu être enregistré. Réessaie.
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

function FeedbackButton({
  active,
  onClick,
  icon: Icon,
  label,
  activeClass,
}: {
  active: boolean
  onClick: () => void
  icon: LucideIcon
  label: string
  activeClass: string
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors',
        active ? activeClass : 'border-line bg-white text-ink hover:border-brand-200',
      )}
    >
      <Icon className="size-4" aria-hidden />
      {label}
    </button>
  )
}
