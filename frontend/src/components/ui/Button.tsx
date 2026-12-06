import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { cn } from '../../lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'light' | 'danger'
type Size = 'md' | 'sm' | 'icon'

const variants: Record<Variant, string> = {
  primary: 'bg-brand text-white shadow-[0_6px_16px_-6px_rgb(31_95_174/0.55)] hover:bg-brand-600 active:bg-brand-deep',
  secondary: 'border border-line bg-white text-ink hover:border-brand-200 hover:bg-brand-50',
  ghost: 'text-brand hover:bg-brand-50',
  light: 'bg-white text-brand shadow-[0_6px_16px_-8px_rgb(14_58_112/0.45)] hover:bg-brand-50',
  danger: 'border border-line bg-white text-bloom hover:border-bloom/40 hover:bg-bloom-50',
}

const sizes: Record<Size, string> = {
  md: 'min-h-11 px-5 text-[15px]',
  sm: 'min-h-9 px-3.5 text-sm',
  icon: 'size-11 justify-center',
}

export function buttonClasses(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn(
    'inline-flex items-center gap-2 whitespace-nowrap rounded-full font-semibold transition-[background-color,border-color,transform] duration-150 active:scale-[0.98]',
    'disabled:cursor-not-allowed disabled:opacity-50',
    variants[variant],
    sizes[size],
    className,
  )
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  children: ReactNode
}

export function Button({ variant, size, className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />
}

interface ButtonLinkProps extends LinkProps {
  variant?: Variant
  size?: Size
}

export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClasses(variant, size, className as string)} {...props} />
}
