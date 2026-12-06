import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ShieldCheck } from 'lucide-react'
import { cn } from '../../lib/cn'

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={cn('flex items-center gap-2.5 text-[19px] font-extrabold tracking-tight', className)}>
      <span
        className={cn(
          'grid size-9 place-items-center overflow-hidden rounded-xl',
          light ? 'bg-white' : 'bg-linear-to-br from-brand to-sea shadow-[0_6px_14px_-6px_rgb(31_95_174/0.6)]',
        )}
      >
        {/* Soleil levant sur la mer */}
        <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
          <circle cx="16" cy="17" r="7" fill="#ffd36b" />
          <path d="M3 20c4-2.5 7.5-2.5 11 0s7.5 2.5 11 0 4-1.5 4-1.5V32H3z" fill={light ? '#2b86d1' : '#ffffff'} opacity=".95" />
          <path d="M3 25c4-2 7.5-2 11 0s7.5 2 11 0 4-1.2 4-1.2V32H3z" fill={light ? '#1f5fae' : '#dbe8f7'} />
        </svg>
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
