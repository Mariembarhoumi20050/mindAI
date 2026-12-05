import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ShieldCheck, X } from 'lucide-react'
import { Button, ButtonLink } from '../components/ui/Button'
import { ProgressBar } from '../components/ui/misc'
import { api, ApiError } from '../lib/api'
import { useLoad } from '../lib/useLoad'
import { cn } from '../lib/cn'

/**
 * Passation du questionnaire. Le frontend ne calcule AUCUN score : il envoie
 * les réponses brutes à l'API, qui calcule les indicateurs en Python.
 */
export function QuestionnairePage() {
  const navigate = useNavigate()
  const { data: started, error: loadError, loading } = useLoad(() => api.startAssessment())
  const flat = useMemo(
    () =>
      (started?.questionnaires ?? []).flatMap((q) =>
        q.questions.map((question) => ({ ...question, section: q.title, labels: q.scaleLabels ?? [], min: q.scaleMin ?? 0 })),
      ),
    [started],
  )
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [showError, setShowError] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  if (loading) {
    return (
      <p role="status" className="py-20 text-center text-mute">
        Préparation du questionnaire…
      </p>
    )
  }
  if (loadError || !started || flat.length === 0) {
    return (
      <div className="mx-auto grid max-w-[720px] gap-4 py-10">
        <h1 className="text-2xl font-extrabold">Questionnaire indisponible</h1>
        <p className="text-mute">{loadError ?? 'Aucun questionnaire n’est disponible pour le moment.'}</p>
        <div>
          <ButtonLink to="/app/mindprofile" variant="secondary">
            Retour à MindProfile
          </ButtonLink>
        </div>
      </div>
    )
  }

  const current = flat[index]
  const answered = Object.keys(answers).length
  const isLast = index === flat.length - 1
  const selected = answers[current.id]

  function choose(value: number) {
    setAnswers((a) => ({ ...a, [current.id]: value }))
    setShowError(false)
  }

  async function finish() {
    if (!started) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      await api.saveResponses(started.id, answers)
      const result = await api.submitAssessment(started.id)
      navigate(`/app/mindprofile/resultats/${result.id}`, { state: { justCompleted: true } })
    } catch (e) {
      setSubmitError(e instanceof ApiError ? e.message : 'Une erreur est survenue. Tes réponses sont conservées : réessaie.')
      setSubmitting(false)
    }
  }

  function next() {
    if (selected === undefined) {
      setShowError(true)
      return
    }
    if (isLast) {
      void finish()
      return
    }
    setIndex((i) => i + 1)
  }

  return (
    <div className="mx-auto grid max-w-[720px] animate-rise gap-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-mute">{current.section}</p>
        <Link to="/app/mindprofile" className="flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-mute hover:bg-white">
          <X className="size-4" aria-hidden />
          Quitter
        </Link>
      </div>

      <div>
        <div className="mb-2 flex justify-between text-sm font-semibold text-mute">
          <span>
            Question {index + 1} sur {flat.length}
          </span>
          <span className="tabular-nums">{Math.round((answered / flat.length) * 100)} %</span>
        </div>
        <ProgressBar value={(answered / flat.length) * 100} tone="mint" label="Progression du questionnaire" />
      </div>

      <section key={current.id} className="animate-rise rounded-2xl border border-line bg-white p-5 sm:p-8">
        <h1 id="question" className="text-[22px] leading-snug font-bold sm:text-2xl">
          {current.text}
        </h1>
        <div role="radiogroup" aria-labelledby="question" aria-describedby={showError ? 'q-error' : undefined} className="mt-6 grid gap-2.5">
          {current.labels.map((label, i) => {
            const value = current.min + i
            const on = selected === value
            return (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => choose(value)}
                className={cn(
                  'flex min-h-13 items-center gap-3.5 rounded-xl border px-4 text-left text-[15px] transition-colors',
                  on ? 'border-brand bg-brand-50 font-bold text-brand' : 'border-line bg-white hover:border-brand-200',
                )}
              >
                <span className={cn('size-5 flex-none rounded-full border-2', on ? 'border-[6px] border-brand' : 'border-line')} aria-hidden />
                {label}
              </button>
            )
          })}
        </div>
        {showError && (
          <p id="q-error" role="alert" className="mt-3 text-sm font-medium text-bloom">
            Choisis une réponse pour continuer.
          </p>
        )}
        {submitError && (
          <p role="alert" className="mt-3 text-sm font-medium text-bloom">
            {submitError}
          </p>
        )}
      </section>

      <div className="flex justify-between gap-3">
        <Button variant="secondary" onClick={() => setIndex((i) => i - 1)} disabled={index === 0 || submitting}>
          <ChevronLeft className="size-[18px]" aria-hidden />
          Précédente
        </Button>
        <Button onClick={next} disabled={submitting}>
          {isLast ? (submitting ? 'Calcul…' : 'Voir mes résultats') : 'Suivante'}
          <ChevronRight className="size-[18px]" aria-hidden />
        </Button>
      </div>

      <p className="flex items-center justify-center gap-1.5 text-center text-[13px] text-mute">
        <ShieldCheck className="size-4 flex-none" aria-hidden />
        Questions d’exemple, non validées scientifiquement. Tes réponses restent privées.
      </p>
    </div>
  )
}
