import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Lightbulb, TrendingDown, TrendingUp } from 'lucide-react'
import { CartesianGrid, Legend, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ButtonLink } from '../components/ui/Button'
import { Card, CardLabel } from '../components/ui/Card'
import { ExampleQuestionsNote, NotDiagnosis } from '../components/ui/misc'
import { DimensionBars } from '../components/DimensionBars'
import { DIMENSIONS } from '../lib/dimensions'
import { api } from '../lib/api'
import { useLoad } from '../lib/useLoad'
import { formatDate, formatShortDate } from '../lib/format'

const C = { brand: '#1f5fae', mint: '#2f9e7a', sun: '#c97a12', bloom: '#d6336c', line: '#dfe6ef', mute: '#566275' }

export function ResultsPage() {
  const { assessmentId } = useParams()
  const location = useLocation()
  const justCompleted = Boolean((location.state as { justCompleted?: boolean } | null)?.justCompleted)
  // L'historique complet sert aussi aux comparaisons et à la courbe d'évolution
  const { data, error, loading } = useLoad(() => api.assessments())
  const assessments = data ?? []
  const current = assessments.find((a) => a.id === assessmentId)

  if (loading) {
    return (
      <p role="status" className="py-20 text-center text-mute">
        Chargement de tes résultats…
      </p>
    )
  }

  if (error) {
    return (
      <p role="alert" className="py-20 text-center text-bloom">
        {error}
      </p>
    )
  }

  if (!current) {
    return (
      <div className="grid gap-4">
        <h1 className="text-2xl font-extrabold">Résultat introuvable</h1>
        <p className="text-mute">Cette évaluation n’existe pas ou a été supprimée.</p>
        <div>
          <ButtonLink to="/app/mindprofile" variant="secondary">
            Retour à MindProfile
          </ButtonLink>
        </div>
      </div>
    )
  }

  const idx = assessments.indexOf(current)
  const previous = assessments[idx + 1]
  const radarData = current.results.map((r) => ({ dim: DIMENSIONS[r.dimension].short, score: r.score }))
  const history = [...assessments]
    .reverse()
    .map((a) => ({ date: formatShortDate(a.completedAt), ...Object.fromEntries(a.results.map((r) => [r.dimension, r.score])) }))

  return (
    <div className="grid animate-rise gap-5">
      <Link to="/app/mindprofile" className="flex w-max items-center gap-1.5 text-sm font-semibold text-mute hover:text-brand">
        <ArrowLeft className="size-4" aria-hidden />
        MindProfile
      </Link>

      {justCompleted && (
        <p role="status" className="flex items-center gap-2.5 rounded-2xl bg-mint-50 p-4 font-semibold text-mint">
          <CheckCircle2 className="size-5 flex-none" aria-hidden />
          Merci, ton auto-évaluation est enregistrée. Voici tes indicateurs.
        </p>
      )}

      <header>
        <h1 className="text-[28px] leading-tight font-extrabold sm:text-[32px]">Tes indicateurs</h1>
        <p className="mt-1 text-mute">Auto-évaluation du {formatDate(current.completedAt)}</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="grid content-start">
          <CardLabel>Vue d’ensemble</CardLabel>
          <div className="h-[290px]" role="img" aria-label="Graphique radar des quatre indicateurs">
            <ResponsiveContainer>
              <RadarChart data={radarData} outerRadius="72%">
                <PolarGrid stroke={C.line} />
                <PolarAngleAxis dataKey="dim" tick={{ fill: C.mute, fontSize: 13 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar dataKey="score" stroke={C.brand} fill={C.brand} fillOpacity={0.18} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="grid content-start">
          <CardLabel>Détail par dimension</CardLabel>
          <DimensionBars results={current.results} />
          {previous && (
            <ul className="mt-4 grid gap-2 border-t border-line pt-4 text-sm">
              {current.results.map((r) => {
                const before = previous.results.find((p) => p.dimension === r.dimension)?.score ?? r.score
                const diff = r.score - before
                if (diff === 0) return null
                const Icon = diff > 0 ? TrendingUp : TrendingDown
                return (
                  <li key={r.dimension} className="flex items-center gap-2 text-mute">
                    <Icon className="size-4 flex-none" aria-hidden />
                    {DIMENSIONS[r.dimension].label} : {diff > 0 ? '+' : ''}
                    {diff} points depuis le {formatShortDate(previous.completedAt)}
                  </li>
                )
              })}
            </ul>
          )}
          <NotDiagnosis className="mt-4">
            Ces indicateurs reflètent tes réponses à un moment donné. Ils ne constituent pas un diagnostic médical.
          </NotDiagnosis>
        </Card>
      </div>

      {history.length > 1 && (
      <Card>
        <CardLabel>Ton évolution</CardLabel>
        <div className="h-[280px]" role="img" aria-label="Courbes d’évolution des indicateurs au fil des évaluations">
          <ResponsiveContainer>
            <LineChart data={history} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
              <CartesianGrid stroke={C.line} vertical={false} />
              <XAxis dataKey="date" tick={{ fill: C.mute, fontSize: 13 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: C.mute, fontSize: 13 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, borderColor: C.line, fontSize: 14 }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 14 }} />
              <Line type="monotone" dataKey="stress" name="Stress" stroke={C.brand} strokeWidth={2.5} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="procrastination" name="Procrastination" stroke={C.sun} strokeWidth={2.5} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="motivation" name="Motivation" stroke={C.mint} strokeWidth={2.5} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="organisation" name="Organisation" stroke={C.bloom} strokeWidth={2.5} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
      )}

      <Card tone="tint" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Lightbulb className="size-6 flex-none text-brand" aria-hidden />
          <p className="font-semibold">MindCoach a préparé des conseils adaptés à ces résultats.</p>
        </div>
        <ButtonLink to="/app/mindcoach">Voir mes conseils</ButtonLink>
      </Card>
      <ExampleQuestionsNote />
    </div>
  )
}
