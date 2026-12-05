import { useState, type FormEvent } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card, CardLabel } from '../components/ui/Card'
import { Field } from '../components/ui/Field'
import { PageHeader } from '../components/ui/misc'
import { useAuth } from '../features/auth/AuthContext'
import { formatDate } from '../lib/format'
import { api, ApiError } from '../lib/api'

export function AccountPage() {
  const { user, setUser } = useAuth()
  const [form, setForm] = useState({ firstName: user?.firstName ?? '', faculty: user?.faculty ?? '', level: user?.level ?? '' })
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (form.firstName.trim().length < 2) {
      setError('Indique ton prénom (2 caractères minimum).')
      return
    }
    setSaving(true)
    setError(null)
    try {
      setUser(await api.updateMe({ firstName: form.firstName.trim(), faculty: form.faculty.trim(), level: form.level.trim() }))
      setSaved(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Une erreur est survenue. Réessaie.')
    } finally {
      setSaving(false)
    }
  }

  if (!user) return null

  return (
    <div className="grid max-w-[880px] animate-rise gap-5">
      <PageHeader title="Mon profil" subtitle="Ces informations restent séparées de tes résultats d’auto-évaluation." />

      <Card className="flex flex-wrap items-center gap-4">
        <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-2xl font-extrabold text-brand">{user.firstName.charAt(0)}</span>
        <div className="min-w-0">
          <p className="text-xl font-bold">{user.firstName}</p>
          <p className="truncate text-mute">{user.email}</p>
          <p className="text-[13px] text-mute">Membre depuis le {formatDate(user.createdAt)}</p>
        </div>
      </Card>

      <Card>
        <CardLabel>Informations</CardLabel>
        <form onSubmit={onSubmit} className="grid gap-5" onChange={() => setSaved(false)}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="acc-first" label="Prénom" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            <Field id="acc-email" label="Adresse e-mail" value={user.email} disabled hint="Pour la modifier, contacte l’administration." />
            <Field
              id="acc-faculty"
              label="Établissement (facultatif)"
              value={form.faculty}
              onChange={(e) => setForm({ ...form, faculty: e.target.value })}
              hint="Utilisé uniquement dans des statistiques de groupes d’au moins 10 personnes."
            />
            <Field id="acc-level" label="Niveau d’études (facultatif)" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
            {saved && (
              <span role="status" className="flex items-center gap-1.5 text-sm font-semibold text-mint">
                <CheckCircle2 className="size-4" aria-hidden />
                Modifications enregistrées
              </span>
            )}
            {error && (
              <span role="alert" className="text-sm font-semibold text-bloom">
                {error}
              </span>
            )}
          </div>
        </form>
      </Card>
    </div>
  )
}
