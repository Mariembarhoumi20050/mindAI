import { startTransition, useEffect, useState, type ReactNode } from 'react'
import { api, ApiError } from '../lib/api'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Download, Languages, ShieldCheck, Trash2 } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card, CardLabel } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { PageHeader } from '../components/ui/misc'
import { useAuth } from '../features/auth/AuthContext'
import { cn } from '../lib/cn'

type Pending = 'conversations' | 'assessments' | 'account' | null

const deletions: Record<Exclude<Pending, null>, { title: string; text: string; label: string }> = {
  conversations: {
    title: 'Supprimer toutes tes conversations ?',
    text: 'Tous tes échanges avec MindBot seront définitivement effacés. Cette action est irréversible.',
    label: 'Supprimer les conversations',
  },
  assessments: {
    title: 'Supprimer ton historique d’évaluations ?',
    text: 'Tes réponses, tes indicateurs et tes conseils MindCoach seront effacés. Tes objectifs sont conservés. Cette action est irréversible.',
    label: 'Supprimer l’historique',
  },
  account: {
    title: 'Supprimer ton compte ?',
    text: 'Ton compte, tes conversations et tes données personnelles seront effacés. Les statistiques déjà agrégées et anonymes ne permettent pas de te retrouver. Cette action est irréversible.',
    label: 'Supprimer mon compte',
  },
}

const errorText = (e: unknown) => (e instanceof ApiError ? e.message : 'Une erreur est survenue. Réessaie.')

export function SettingsPage({ admin = false }: { admin?: boolean }) {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const language = user?.language ?? 'fr'
  const [research, setResearch] = useState<boolean | null>(null)
  const [pending, setPending] = useState<Pending>(null)
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (admin) return
    let cancelled = false
    api
      .consents()
      .then((c) => !cancelled && setResearch(c.research))
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [admin])

  async function changeLanguage(value: 'fr' | 'derja') {
    if (value === language) return
    setError(null)
    try {
      setUser(await api.updateMe({ language: value }))
    } catch (e) {
      setError(errorText(e))
    }
  }

  async function toggleResearch(value: boolean) {
    setError(null)
    try {
      setResearch((await api.setConsent('research', value)).research)
    } catch (e) {
      setError(errorText(e))
    }
  }

  async function exportData() {
    setError(null)
    try {
      const data = await api.exportMe()
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = 'mindai-mes-donnees.json'
      a.click()
      URL.revokeObjectURL(url)
      setDone('Tes données ont été téléchargées.')
    } catch (e) {
      setError(errorText(e))
    }
  }

  async function confirm() {
    if (!pending) return
    const action = pending
    setPending(null)
    setError(null)
    try {
      if (action === 'account') {
        await api.deleteMe()
        // React Router applique la navigation dans une transition : la session est effacée
        // dans la même transition, sinon la garde voit l'utilisateur disparaître avant le
        // changement de page et redirige vers la connexion.
        startTransition(() => {
          navigate('/', { replace: true })
          setUser(null)
        })
        return
      }
      if (action === 'conversations') {
        await api.deleteAllConversations()
        setDone('Toutes tes conversations ont été supprimées.')
      }
      if (action === 'assessments') {
        await api.deleteAssessments()
        setDone('Ton historique d’évaluations et tes conseils ont été supprimés.')
      }
    } catch (e) {
      setError(errorText(e))
    }
  }

  return (
    <div className="grid max-w-[880px] animate-rise gap-5">
      <PageHeader title="Paramètres" subtitle={admin ? 'Préférences de ton compte administrateur.' : 'Langue, confidentialité et gestion de tes données.'} />

      <Card>
        <CardLabel icon={Languages}>Langue de MindBot</CardLabel>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Langue préférée">
          {(
            [
              ['fr', 'Français'],
              ['derja', 'Derja (tunisien)'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={language === value}
              onClick={() => void changeLanguage(value)}
              className={cn(
                'min-h-11 rounded-xl border px-4 font-semibold transition-colors',
                language === value ? 'border-brand bg-brand-50 text-brand' : 'border-line hover:border-brand-200',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[13px] text-mute">Tu peux toujours écrire dans l’autre langue : MindBot s’adapte.</p>
      </Card>

      {!admin && (
        <Card>
          <CardLabel icon={ShieldCheck}>Confidentialité et consentement</CardLabel>
          <div className="divide-y divide-line">
            <Toggle
              id="set-research"
              checked={research ?? false}
              disabled={research === null}
              onChange={(v) => void toggleResearch(v)}
              title="Inclure mes résultats anonymisés dans les statistiques"
              text="Uniquement des moyennes de groupes d’au moins 10 personnes. Tes conversations ne sont jamais utilisées."
            />
          </div>
        </Card>
      )}

      {!admin && (
        <Card>
          <CardLabel icon={Trash2}>Mes données</CardLabel>
          {done && (
            <p role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-mint-50 p-3 text-sm font-semibold text-mint">
              <CheckCircle2 className="size-4" aria-hidden />
              {done}
            </p>
          )}
          {error && (
            <p role="alert" className="mb-4 rounded-xl bg-bloom-50 p-3 text-sm font-semibold text-bloom">
              {error}
            </p>
          )}
          <div className="grid gap-3">
            <Row title="Télécharger mes données" text="Un fichier avec ton profil, tes évaluations et tes conversations.">
              <Button variant="secondary" onClick={() => void exportData()}>
                <Download className="size-4" aria-hidden />
                Exporter
              </Button>
            </Row>
            <Row title="Supprimer mes conversations" text="Efface tous tes échanges avec MindBot.">
              <Button variant="danger" onClick={() => setPending('conversations')}>
                Supprimer
              </Button>
            </Row>
            <Row title="Supprimer mon historique d’évaluations" text="Efface tes réponses, tes indicateurs et les conseils MindCoach qui en découlent.">
              <Button variant="danger" onClick={() => setPending('assessments')}>
                Supprimer
              </Button>
            </Row>
            <Row title="Supprimer mon compte" text="Efface définitivement ton compte et tes données personnelles.">
              <Button variant="danger" onClick={() => setPending('account')}>
                Supprimer le compte
              </Button>
            </Row>
          </div>
        </Card>
      )}

      {admin && error && (
        <p role="alert" className="rounded-xl bg-bloom-50 p-3 text-sm font-semibold text-bloom">
          {error}
        </p>
      )}

      {pending && (
        <ConfirmDialog {...deletions[pending]} confirmLabel={deletions[pending].label} onCancel={() => setPending(null)} onConfirm={() => void confirm()} />
      )}
    </div>
  )
}

function Row({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4">
      <div className="min-w-0 flex-1 basis-60">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-mute">{text}</p>
      </div>
      {children}
    </div>
  )
}

function Toggle({
  id,
  checked,
  disabled = false,
  onChange,
  title,
  text,
}: {
  id: string
  checked: boolean
  disabled?: boolean
  onChange: (v: boolean) => void
  title: string
  text: string
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-mute">{text}</span>
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn('relative mt-1 h-7 w-12 flex-none rounded-full transition-colors disabled:opacity-50', checked ? 'bg-brand' : 'bg-line')}
      >
        <span className={cn('absolute top-1 left-1 size-5 rounded-full bg-white shadow-sm transition-transform', checked && 'translate-x-5')} />
      </button>
    </div>
  )
}
