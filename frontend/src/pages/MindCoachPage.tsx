import { useState, type FormEvent, type ReactNode } from 'react'
import { ClipboardList, Plus, Target, X } from 'lucide-react'
import { Button, ButtonLink } from '../components/ui/Button'
import { Card, CardLabel } from '../components/ui/Card'
import { PageHeader } from '../components/ui/misc'
import { RecommendationCard } from '../components/RecommendationCard'
import type { DimensionCode, Feedback } from '../types'
import { DIMENSIONS } from '../lib/dimensions'
import { api, ApiError } from '../lib/api'
import { useLoad } from '../lib/useLoad'
import { cn } from '../lib/cn'

type Filter = 'all' | DimensionCode

const MAX_GOALS = 5

export function MindCoachPage() {
  const recos = useLoad(() => api.recommendations())
  const goalsState = useLoad(() => api.goals())
  const [filter, setFilter] = useState<Filter>('all')
  const [goalDraft, setGoalDraft] = useState('')
  const [goalError, setGoalError] = useState<string | null>(null)
  const [savingGoals, setSavingGoals] = useState(false)

  const list = recos.data ?? []
  const goals = goalsState.data ?? []
  const dims = Array.from(new Set(list.map((r) => r.dimension)))
  const shown = filter === 'all' ? list : list.filter((r) => r.dimension === filter)

  async function saveGoals(next: string[]) {
    setSavingGoals(true)
    setGoalError(null)
    try {
      goalsState.setData(await api.saveGoals(next))
      // Les objectifs comptent dans le choix des conseils : on les recalcule
      // (409 = pas encore d'évaluation, rien à recalculer)
      try {
        recos.setData(await api.regenerateRecommendations())
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 409)) throw e
      }
      return true
    } catch (e) {
      setGoalError(e instanceof ApiError ? e.message : 'Une erreur est survenue. Réessaie.')
      return false
    } finally {
      setSavingGoals(false)
    }
  }

  async function addGoal(e: FormEvent) {
    e.preventDefault()
    const g = goalDraft.trim()
    if (!g || goals.some((x) => x.toLowerCase() === g.toLowerCase()) || goals.length >= MAX_GOALS) return
    if (await saveGoals([...goals, g])) setGoalDraft('')
  }

  async function feedback(id: string, value: Feedback) {
    await api.sendFeedback(id, value)
  }

  return (
    <div className="grid animate-rise gap-5">
      <PageHeader
        title="MindCoach"
        subtitle="Des techniques simples, choisies à partir de ta dernière auto-évaluation et de tes objectifs. Dis-nous ce qui t’aide pour affiner les suivantes."
      />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid gap-4">
          {recos.loading ? (
            <p role="status" className="text-mute">
              Chargement de tes conseils…
            </p>
          ) : recos.error ? (
            <p role="alert" className="text-bloom">
              {recos.error}
            </p>
          ) : list.length === 0 ? (
            <Card className="grid justify-items-start gap-3 p-6">
              <CardLabel icon={ClipboardList}>Pas encore de conseils</CardLabel>
              <p className="text-[15px] text-mute">
                Les conseils sont choisis à partir de ton auto-évaluation. Fais-la en quelques minutes pour recevoir des techniques adaptées.
              </p>
              <ButtonLink to="/app/mindprofile/evaluation">Faire mon auto-évaluation</ButtonLink>
            </Card>
          ) : (
            <>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par dimension">
                <FilterChip active={filter === 'all'} onClick={() => setFilter('all')}>
                  Tous ({list.length})
                </FilterChip>
                {dims.map((d) => (
                  <FilterChip key={d} active={filter === d} onClick={() => setFilter(d)}>
                    {DIMENSIONS[d].short}
                  </FilterChip>
                ))}
              </div>
              <ul className="grid gap-4">
                {shown.map((r) => (
                  <li key={r.id}>
                    <Card as="div" className="p-5 sm:p-6">
                      <RecommendationCard reco={r} expanded onFeedback={feedback} />
                    </Card>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <aside className="grid gap-4 lg:sticky lg:top-8">
          <Card>
            <CardLabel icon={Target}>Tes objectifs</CardLabel>
            {goals.length === 0 && !goalsState.loading && <p className="text-[15px] text-mute">Ajoute un ou deux objectifs pour personnaliser tes conseils.</p>}
            <ul className="grid gap-2">
              {goals.map((g) => (
                <li key={g} className="flex items-start gap-2 rounded-xl bg-canvas py-2 pr-1 pl-3 text-[15px]">
                  <span className="flex-1 py-1">{g}</span>
                  <button
                    type="button"
                    disabled={savingGoals}
                    onClick={() => void saveGoals(goals.filter((x) => x !== g))}
                    className="grid size-8 flex-none place-items-center rounded-lg text-mute hover:bg-white hover:text-bloom"
                    aria-label={`Retirer l’objectif : ${g}`}
                  >
                    <X className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
            <form onSubmit={(e) => void addGoal(e)} className="mt-3 flex gap-2">
              <label htmlFor="goal-input" className="sr-only">
                Nouvel objectif
              </label>
              <input
                id="goal-input"
                value={goalDraft}
                onChange={(e) => setGoalDraft(e.target.value)}
                maxLength={120}
                placeholder="Ajouter un objectif"
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-line px-3 text-base focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none"
              />
              <Button type="submit" size="icon" aria-label="Ajouter l’objectif" disabled={!goalDraft.trim() || goals.length >= MAX_GOALS || savingGoals}>
                <Plus className="size-5" />
              </Button>
            </form>
            {goalError && (
              <p role="alert" className="mt-2 text-[13px] font-medium text-bloom">
                {goalError}
              </p>
            )}
            <p className="mt-2 text-[13px] text-mute">{MAX_GOALS} objectifs maximum. Ils restent privés.</p>
          </Card>
          <Card tone="tint">
            <p className="text-[15px]">
              <span className="font-bold">Comment sont choisis ces conseils ?</span> Des règles fixes associent tes indicateurs et tes objectifs à des techniques
              simples. Un conseil marqué « Pas pour moi » ne te sera plus proposé lors de tes prochaines évaluations (tu peux changer d’avis ici).
            </p>
          </Card>
        </aside>
      </div>
    </div>
  )
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'min-h-10 rounded-full border px-4 text-sm font-semibold transition-colors',
        active ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:border-brand-200',
      )}
    >
      {children}
    </button>
  )
}
