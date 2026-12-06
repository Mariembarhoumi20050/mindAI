import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { BarChart3, ChevronRight, ClipboardList, Lightbulb, MessageCircle, Send, Target } from 'lucide-react'
import { Button, ButtonLink } from '../components/ui/Button'
import { Card, CardLabel } from '../components/ui/Card'
import { NotDiagnosis, ProgressBar } from '../components/ui/misc'
import { DimensionBars } from '../components/DimensionBars'
import { RecommendationCard } from '../components/RecommendationCard'
import { BreathingCard } from '../components/BreathingCard'
import { MediterraneanScene } from '../components/illustrations/MediterraneanScene'
import { useAuth } from '../features/auth/AuthContext'
import { api } from '../lib/api'
import { useLoad } from '../lib/useLoad'
import { formatDate, formatToday, greeting } from '../lib/format'

export function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [draft, setDraft] = useState('')
  const { data: assessments } = useLoad(() => api.assessments())
  const { data: recos } = useLoad(() => api.recommendations())
  const { data: goals } = useLoad(() => api.goals())
  const latest = assessments?.[0]
  // Conseil du jour : un conseil non rejeté, qui change chaque jour
  const candidates = (recos ?? []).filter((r) => r.feedback !== 'not_useful')
  const tip = candidates.length ? candidates[new Date().getDate() % candidates.length] : null

  function ask(e: FormEvent) {
    e.preventDefault()
    navigate('/app/mindbot', { state: { draft: draft.trim() } })
  }

  return (
    <div className="grid animate-rise gap-5">
      <header className="relative overflow-hidden rounded-3xl bg-linear-to-br from-sky via-sand to-peach-50 shadow-soft">
        <div className="grid items-center sm:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
          <div className="relative z-10 p-6 sm:p-8">
            <p className="text-sm font-semibold text-sea">{formatToday()}</p>
            <h1 className="mt-1 text-[30px] leading-tight font-extrabold sm:text-[36px]">
              {greeting()}, {user?.firstName}
            </h1>
            <p className="mt-2 max-w-[42ch] text-mute">Prends une seconde pour toi. Ici, tu avances à ton rythme, un petit pas à la fois.</p>
            <ButtonLink to="/app/mindbot" className="mt-5">
              <MessageCircle className="size-[18px]" aria-hidden />
              Parler à MindBot
            </ButtonLink>
          </div>
          <MediterraneanScene compact className="order-first h-40 w-full sm:order-none sm:h-full sm:min-h-[240px]" />
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Card tone="brand" className="grid gap-3 p-6">
          <CardLabel icon={ClipboardList} light className="mb-0">
            Ta prochaine étape
          </CardLabel>
          <h2 className="text-2xl font-extrabold">{latest ? 'Refais le point ce mois-ci' : 'Fais ta première auto-évaluation'}</h2>
          <p className="max-w-[52ch] text-brand-100">
            {latest
              ? `Ta dernière auto-évaluation date du ${formatDate(latest.completedAt)}. Une nouvelle évaluation permet de suivre ton évolution.`
              : 'Quelques minutes pour faire le point sur ton stress, ta motivation et ton organisation, et recevoir des conseils adaptés.'}
          </p>
          <ProgressBar value={0} tone="white" label="Progression de l’auto-évaluation" />
          <div>
            <ButtonLink to="/app/mindprofile/evaluation" variant="light">
              Commencer
              <ChevronRight className="size-[18px]" aria-hidden />
            </ButtonLink>
          </div>
        </Card>

        <BreathingCard />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Card>
          <div className="flex items-start justify-between gap-3">
            <CardLabel icon={BarChart3}>Tes indicateurs d’auto-évaluation</CardLabel>
            {latest && (
              <Link to={`/app/mindprofile/resultats/${latest.id}`} className="text-sm font-semibold whitespace-nowrap text-brand hover:underline">
                Détails
              </Link>
            )}
          </div>
          {latest ? (
            <>
              <DimensionBars results={latest.results} compact />
              <NotDiagnosis className="mt-3" />
            </>
          ) : (
            <p className="text-[15px] text-mute">Tes indicateurs apparaîtront après ta première auto-évaluation.</p>
          )}
        </Card>

        <Card>
          <CardLabel icon={Lightbulb}>Conseil du jour</CardLabel>
          {tip ? (
            <RecommendationCard key={tip.id} reco={tip} onFeedback={(id, value) => api.sendFeedback(id, value)} />
          ) : (
            <p className="text-[15px] text-mute">MindCoach te proposera des conseils après ton auto-évaluation.</p>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Card>
          <CardLabel icon={MessageCircle}>Une question, un souci ?</CardLabel>
          <form onSubmit={ask} className="flex items-center gap-2 rounded-xl border border-line p-1.5 pl-4 focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15">
            <label htmlFor="dash-ask" className="sr-only">
              Message pour MindBot
            </label>
            <input
              id="dash-ask"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Dis à MindBot ce qui te préoccupe…"
              className="min-h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-mute"
              maxLength={1000}
            />
            <Button type="submit" size="icon" aria-label="Ouvrir MindBot avec ce message">
              <Send className="size-[18px]" />
            </Button>
          </form>
        </Card>
        <Card>
          <CardLabel icon={Target}>Tes objectifs</CardLabel>
          {goals && goals.length === 0 && (
            <p className="text-[15px] text-mute">
              Aucun objectif pour l’instant.{' '}
              <Link to="/app/mindcoach" className="font-semibold text-brand hover:underline">
                En ajouter
              </Link>
            </p>
          )}
          <ul className="grid gap-2 text-[15px]">
            {(goals ?? []).map((g) => (
              <li key={g} className="flex gap-2.5">
                <span className="mt-2 size-2 flex-none rounded-full bg-mint" aria-hidden />
                {g}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
