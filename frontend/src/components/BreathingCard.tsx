import { useEffect, useState } from 'react'
import { Wind } from 'lucide-react'
import { Button } from './ui/Button'
import { Card, CardLabel } from './ui/Card'

/** Pause respiration guidée : inspire 4 s, expire 6 s (cycle de 10 s, animation CSS `breathe`). */
export function BreathingCard() {
  const [running, setRunning] = useState(false)
  const [phase, setPhase] = useState<'in' | 'out'>('in')

  useEffect(() => {
    if (!running) return
    setPhase('in')
    let t: ReturnType<typeof setTimeout>
    const cycle = (p: 'in' | 'out') => {
      setPhase(p)
      t = setTimeout(() => cycle(p === 'in' ? 'out' : 'in'), p === 'in' ? 4000 : 6000)
    }
    cycle('in')
    return () => clearTimeout(t)
  }, [running])

  return (
    <Card tone="tint" className="flex flex-col">
      <CardLabel icon={Wind}>Une pause pour respirer</CardLabel>
      <div className="flex flex-1 items-center gap-5">
        <div className="relative grid size-28 flex-none place-items-center" aria-hidden>
          <span className="absolute inset-0 rounded-full bg-white/70" />
          <span
            className={running ? 'absolute inset-2 animate-breathe rounded-full bg-linear-to-br from-sea/70 to-mint/70' : 'absolute inset-2 scale-[0.62] rounded-full bg-linear-to-br from-sea/50 to-mint/50'}
          />
          <span className="relative text-sm font-bold text-brand-deep">{running ? (phase === 'in' ? 'Inspire' : 'Expire') : '4 · 6'}</span>
        </div>
        <div className="min-w-0">
          <p className="text-[15px]">
            Inspire 4 secondes, expire 6 secondes. Quelques cycles suffisent pour relâcher la pression.
          </p>
          <Button variant={running ? 'secondary' : 'primary'} size="sm" className="mt-3" onClick={() => setRunning((r) => !r)}>
            {running ? 'Arrêter' : 'Commencer'}
          </Button>
          <p className="sr-only" aria-live="polite">
            {running ? (phase === 'in' ? 'Inspire' : 'Expire') : ''}
          </p>
        </div>
      </div>
    </Card>
  )
}
