import { Link } from 'react-router-dom'
import { ChevronRight, ClipboardList, Clock, History, Lock } from 'lucide-react'
import { ButtonLink } from '../components/ui/Button'
import { Card, CardLabel } from '../components/ui/Card'
import { ExampleQuestionsNote, NotDiagnosis, PageHeader } from '../components/ui/misc'
import { DimensionBars } from '../components/DimensionBars'
import { DIMENSIONS } from '../lib/dimensions'
import { api } from '../lib/api'
import { useLoad } from '../lib/useLoad'
import { formatDate } from '../lib/format'

export function MindProfilePage() {
  const { data: assessments, error, loading } = useLoad(() => api.assessments())
  const latest = assessments?.[0]

  return (
    <div className="grid animate-rise gap-5">
      <PageHeader
        title="MindProfile"
        subtitle="Une auto-évaluation pour mieux te connaître. Tes réponses donnent des indicateurs, jamais un diagnostic."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card tone="brand" className="grid content-start gap-4 p-6">
          <CardLabel icon={ClipboardList} light className="mb-0">
            Nouvelle auto-évaluation
          </CardLabel>
          <h2 className="text-2xl font-extrabold">Quatre dimensions, une question à la fois</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {Object.values(DIMENSIONS).map((d) => (
              <li key={d.label} className="rounded-xl bg-white/10 px-3.5 py-2.5 text-[15px] font-semibold">
                {d.label}
              </li>
            ))}
          </ul>
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-brand-100">
            <span className="flex items-center gap-1.5">
              <Clock className="size-4" aria-hidden />
              Quelques minutes
            </span>
            <span className="flex items-center gap-1.5">
              <Lock className="size-4" aria-hidden />
              Réponses privées
            </span>
          </p>
          <div>
            <ButtonLink to="/app/mindprofile/evaluation" variant="light">
              Commencer
              <ChevronRight className="size-[18px]" aria-hidden />
            </ButtonLink>
          </div>
        </Card>

        <Card>
          {loading ? (
            <p role="status" className="text-mute">
              Chargement…
            </p>
          ) : error ? (
            <p role="alert" className="text-bloom">
              {error}
            </p>
          ) : latest ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <CardLabel>Dernier résultat · {formatDate(latest.completedAt)}</CardLabel>
                <Link to={`/app/mindprofile/resultats/${latest.id}`} className="text-sm font-semibold whitespace-nowrap text-brand hover:underline">
                  Voir le détail
                </Link>
              </div>
              <DimensionBars results={latest.results} />
              <NotDiagnosis className="mt-3" />
            </>
          ) : (
            <>
              <CardLabel>Ton premier résultat</CardLabel>
              <p className="text-[15px] text-mute">Tu n’as pas encore fait d’auto-évaluation. Tes indicateurs apparaîtront ici.</p>
            </>
          )}
        </Card>
      </div>

      {assessments && assessments.length > 0 && (
        <Card>
          <CardLabel icon={History}>Historique de tes évaluations</CardLabel>
          <ul className="divide-y divide-line">
            {assessments.map((a) => (
              <li key={a.id}>
                <Link to={`/app/mindprofile/resultats/${a.id}`} className="-mx-2 flex items-center gap-4 rounded-xl px-2 py-3.5 hover:bg-canvas">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{formatDate(a.completedAt)}</span>
                    <span className="block truncate text-sm text-mute">
                      {a.results.map((r) => `${DIMENSIONS[r.dimension].short} : ${r.level.toLowerCase()}`).join(' · ')}
                    </span>
                  </span>
                  <ChevronRight className="size-5 flex-none text-mute" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[13px] text-mute">Tu peux supprimer ton historique à tout moment depuis les paramètres.</p>
        </Card>
      )}
      <ExampleQuestionsNote />
    </div>
  )
}
