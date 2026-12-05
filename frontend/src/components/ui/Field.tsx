import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: ReactNode
  error?: string
}

export function Field({ label, hint, error, className, id, ...props }: FieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
  return (
    <div className={cn('grid gap-1.5', className)}>
      <label htmlFor={inputId} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'min-h-12 rounded-xl border bg-white px-3.5 text-base text-ink transition-colors placeholder:text-mute/70',
          'focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none',
          error ? 'border-bloom' : 'border-line',
        )}
        {...props}
      />
      {error ? (
        <p id={`${inputId}-error`} className="text-[13px] font-medium text-bloom">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${inputId}-hint`} className="text-[13px] text-mute">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
