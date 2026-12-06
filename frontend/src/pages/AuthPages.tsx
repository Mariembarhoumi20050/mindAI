import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, Info } from 'lucide-react'
import { ApiError } from '../lib/api'
import { Button } from '../components/ui/Button'
import { Field } from '../components/ui/Field'
import { Logo } from '../components/ui/misc'
import { MediterraneanScene } from '../components/illustrations/MediterraneanScene'
import { useAuth } from '../features/auth/AuthContext'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden overflow-hidden bg-linear-to-b from-sky via-sand to-peach-50 p-12 lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -top-20 -right-20 size-80 rounded-full bg-peach/60 blur-3xl" aria-hidden />
        <Link to="/" aria-label="Retour à l’accueil" className="relative">
          <Logo />
        </Link>
        <div className="relative my-auto py-8">
          <MediterraneanScene className="mx-auto h-auto w-full max-w-[520px] drop-shadow-[0_24px_32px_rgba(31,95,174,0.22)]" />
        </div>
        <div className="relative max-w-[34ch]">
          <p className="text-[30px] leading-[1.15] font-extrabold tracking-tight text-brand-deep">« Un pas après l’autre, à ton rythme. »</p>
          <p className="mt-3 text-mute">Tes échanges avec MindBot restent privés. Tu peux supprimer tes données à tout moment.</p>
        </div>
      </aside>

      <main className="flex flex-col bg-white px-4 py-6 sm:px-10">
        <Link to="/" className="lg:hidden" aria-label="Retour à l’accueil">
          <Logo />
        </Link>
        <div className="mx-auto my-auto w-full max-w-[420px] py-10">
          <h1 className="text-[32px] leading-tight font-extrabold">{title}</h1>
          <p className="mt-2 text-mute">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-center text-[15px] text-mute">{footer}</p>
        </div>
      </main>
    </div>
  )
}

function DemoNotice({ children }: { children: ReactNode }) {
  return (
    <p className="mb-6 flex gap-2.5 rounded-xl bg-brand-50 p-3.5 text-[13px] text-brand-deep">
      <Info className="mt-0.5 size-4 flex-none" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

function ServerError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex gap-2.5 rounded-xl border border-bloom/25 bg-bloom-50 p-3.5 text-[14px] font-medium text-bloom">
      <AlertCircle className="mt-0.5 size-4 flex-none" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

function messageFrom(err: unknown) {
  if (err instanceof ApiError) {
    if (err.status === 401) return 'Adresse e-mail ou mot de passe incorrect.'
    return err.message
  }
  return 'Une erreur est survenue. Réessaie.'
}

export function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const next: typeof errors = {}
    if (!EMAIL_RE.test(email)) next.email = 'Saisis une adresse e-mail valide.'
    if (!password) next.password = 'Saisis ton mot de passe.'
    setErrors(next)
    setServerError(null)
    if (Object.keys(next).length) return
    setSubmitting(true)
    try {
      const user = await signIn(email, password)
      const from = (location.state as { from?: string } | null)?.from
      navigate(user.role === 'admin' ? '/admin' : from && from.startsWith('/app') ? from : '/app', { replace: true })
    } catch (err) {
      setServerError(messageFrom(err))
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Bon retour"
      subtitle="Connecte-toi pour retrouver ton espace."
      footer={
        <>
          Pas encore de compte ?{' '}
          <Link to="/inscription" className="font-semibold text-brand hover:underline">
            Crée ton espace
          </Link>
        </>
      }
    >
      <form className="grid gap-5" onSubmit={onSubmit} noValidate>
        {serverError && <ServerError>{serverError}</ServerError>}
        <Field id="login-email" label="Adresse e-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <Field
          id="login-password"
          label="Mot de passe"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <Button type="submit" className="mt-1 w-full justify-center" disabled={submitting}>
          {submitting ? 'Connexion…' : 'Se connecter'}
        </Button>
      </form>
    </AuthShell>
  )
}

export function RegisterPage() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ firstName: '', email: '', password: '' })
  const [consent, setConsent] = useState({ terms: false, research: false })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const update = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value })

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (form.firstName.trim().length < 2) next.firstName = 'Indique ton prénom (2 caractères minimum).'
    if (!EMAIL_RE.test(form.email)) next.email = 'Saisis une adresse e-mail valide.'
    if (form.password.length < 8) next.password = 'Choisis au moins 8 caractères.'
    if (!consent.terms) next.terms = 'Ce consentement est nécessaire pour utiliser MindAI.'
    setErrors(next)
    setServerError(null)
    if (Object.keys(next).length) return
    setSubmitting(true)
    try {
      await signUp({ firstName: form.firstName.trim(), email: form.email.trim(), password: form.password, consentResearch: consent.research })
      navigate('/app', { replace: true })
    } catch (err) {
      setServerError(messageFrom(err))
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Crée ton espace"
      subtitle="Moins d’une minute. Tu pourras tout supprimer quand tu veux."
      footer={
        <>
          Déjà inscrit·e ?{' '}
          <Link to="/connexion" className="font-semibold text-brand hover:underline">
            Connecte-toi
          </Link>
        </>
      }
    >
      <DemoNotice>Version de test : utilise un prénom et des messages fictifs, pas tes vraies informations personnelles.</DemoNotice>
      <form className="grid gap-5" onSubmit={onSubmit} noValidate>
        {serverError && <ServerError>{serverError}</ServerError>}
        <Field id="reg-first" label="Prénom" autoComplete="given-name" value={form.firstName} onChange={update('firstName')} error={errors.firstName} />
        <Field id="reg-email" label="Adresse e-mail" type="email" autoComplete="email" value={form.email} onChange={update('email')} error={errors.email} />
        <Field
          id="reg-password"
          label="Mot de passe"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={update('password')}
          error={errors.password}
          hint="8 caractères minimum."
        />

        <fieldset className="grid gap-3 rounded-xl border border-line p-4">
          <legend className="px-1 text-sm font-semibold">Consentement</legend>
          <label className="flex gap-3 text-[15px]">
            <input
              id="reg-consent-terms"
              type="checkbox"
              className="mt-1 size-5 flex-none accent-brand"
              checked={consent.terms}
              onChange={(e) => setConsent({ ...consent, terms: e.target.checked })}
              aria-describedby={errors.terms ? 'reg-terms-error' : undefined}
            />
            <span>
              J’accepte que MindAI traite mes réponses pour me proposer des indicateurs et des conseils. Je sais que MindAI ne pose pas de diagnostic.
            </span>
          </label>
          {errors.terms && (
            <p id="reg-terms-error" className="text-[13px] font-medium text-bloom">
              {errors.terms}
            </p>
          )}
          <label className="flex gap-3 text-[15px]">
            <input
              id="reg-consent-research"
              type="checkbox"
              className="mt-1 size-5 flex-none accent-brand"
              checked={consent.research}
              onChange={(e) => setConsent({ ...consent, research: e.target.checked })}
            />
            <span className="text-mute">
              Facultatif : mes résultats anonymisés peuvent être inclus dans les statistiques agrégées de l’université.
            </span>
          </label>
        </fieldset>

        <Button type="submit" className="w-full justify-center" disabled={submitting}>
          {submitting ? 'Création…' : 'Créer mon compte'}
        </Button>
      </form>
    </AuthShell>
  )
}
