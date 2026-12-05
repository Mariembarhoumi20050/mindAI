import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ShieldCheck, Sparkles } from 'lucide-react'
import { cn } from '../../lib/cn'

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={cn('flex items-center gap-2.5 text-[19px] font-extrabold tracking-tight', className)}>
      <span className={cn('grid size-8 place-items-center rounded-[10px]', light ? 'bg-white text-brand' : 'bg-brand text-white')}>
        <Sparkles className="size-[18px]" aria-hidden />
      </span>
      MindAI
    </span>
  )
}

type IconTone = 'brand' | 'mint' | 'sun' | 'bloom'
const iconTones: Record<IconTone, string> = {
  brand: 'bg-brand-50 text-brand',
  mint: 'bg-mint-50 text-mint',
  sun: 'bg-sun-50 text-sun',
  bloom: 'bg-bloom-50 text-bloom',
}

export function IconBadge({ icon: Icon, tone = 'brand', className }: { icon: LucideIcon; tone?: IconTone; className?: string }) {
  return (
    <span className={cn('grid size-11 flex-none place-items-center rounded-xl', iconTones[tone], className)}>
      <Icon className="size-5" aria-hidden />
    </span>
  )
}

export function Chip({ children, className, active = false }: { children: ReactNode; className?: string; active?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-sm',
        active ? 'border-brand bg-brand-50 font-semibold text-brand' : 'border-line bg-white text-ink',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function ProgressBar({ value, tone = 'brand', className, label }: { value: number; tone?: 'brand' | 'mint' | 'white'; className?: string; label: string }) {
  const pct = Math.max(0, Math.min(100, value))
  const track = tone === 'white' ? 'bg-white/25' : 'bg-brand-50'
  const fill = tone === 'white' ? 'bg-white' : tone === 'mint' ? 'bg-mint' : 'bg-brand'
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('h-2 overflow-hidden rounded-full', track, className)}
    >
      <div className={cn('h-full rounded-full transition-[width] duration-300', fill)} style={{ width: `${pct}%` }} />
    </div>
  )
}

/** Rappel court : les résultats sont des indicateurs, pas un diagnostic. */
export function NotDiagnosis({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <p className={cn('flex items-center gap-1.5 text-[13px] text-mute', className)}>
      <ShieldCheck className="size-4 flex-none" aria-hidden />
      {children ?? 'Indicateurs déclaratifs, pas un diagnostic.'}
    </p>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[28px] leading-tight font-extrabold sm:text-[32px]">{title}</h1>
        {subtitle && <p className="mt-1 max-w-[68ch] text-mute">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

export function SampleNote({ className, children }: { className?: string; children?: ReactNode }) {
  return <p className={cn('text-[13px] text-mute', className)}>{children ?? 'Données fictives de démonstration.'}</p>
}

/** Rappel affiché tant que les questionnaires validés ne sont pas choisis. */
export function ExampleQuestionsNote({ className }: { className?: string }) {
  return (
    <SampleNote className={className}>
      Questions d’exemple, non validées scientifiquement : elles seront remplacées par des questionnaires validés.
    </SampleNote>
  )
}
