import type { HTMLAttributes, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'

type Tone = 'plain' | 'tint' | 'brand'

const tones: Record<Tone, string> = {
  plain: 'border border-line bg-white',
  tint: 'bg-brand-50',
  brand: 'bg-brand text-white',
}

interface CardProps extends HTMLAttributes<HTMLElement> {
  tone?: Tone
  as?: 'section' | 'div' | 'article'
}

export function Card({ tone = 'plain', as: Tag = 'section', className, ...props }: CardProps) {
  return <Tag className={cn('rounded-2xl p-5', tones[tone], className)} {...props} />
}

interface CardLabelProps {
  icon?: LucideIcon
  children: ReactNode
  className?: string
  /** Pour une carte de fond bleu. */
  light?: boolean
}

/** Petit libellé en tête de carte, en casse normale. */
export function CardLabel({ icon: Icon, children, className, light = false }: CardLabelProps) {
  return (
    <p className={cn('mb-3 flex items-center gap-2 text-[13px] font-bold', light ? 'text-brand-100' : 'text-mute', className)}>
      {Icon && <Icon className="size-4" aria-hidden />}
      {children}
    </p>
  )
}
