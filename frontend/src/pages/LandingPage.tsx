import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  EyeOff,
  Languages,
  Lightbulb,
  Lock,
  MessageCircle,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { ButtonLink } from '../components/ui/Button'
import { IconBadge, Logo } from '../components/ui/misc'
import { DoorScene } from '../components/illustrations/DoorScene'

const modules = [
  {
    icon: MessageCircle,
    name: 'MindBot',
    title: 'Parler, en français ou en Derja',
    text: 'Un assistant qui écoute sans juger et t’aide à y voir plus clair face au stress, à la procrastination ou à la peur de l’échec.',
    tone: 'brand' as const,
  },
  {
    icon: ClipboardList,
    name: 'MindProfile',
    title: 'Faire le point en 10 minutes',
    text: 'Une auto-évaluation sur quatre dimensions : stress, procrastination, motivation, organisation. Des indicateurs clairs, jamais un diagnostic.',
    tone: 'mint' as const,
  },
  {
    icon: Lightbulb,
    name: 'MindCoach',
    title: 'Des conseils qui te ressemblent',
    text: 'Pomodoro, découpage des tâches, planning, respiration : des techniques choisies selon tes résultats et tes objectifs.',
    tone: 'sun' as const,
  },
  {
    icon: BarChart3,
    name: 'MindAnalytics',
    title: 'Comprendre, sans exposer personne',
    text: 'Pour l’université : des tendances anonymes et agrégées pour mieux accompagner les étudiants.',
    tone: 'bloom' as const,
  },
]

const steps = [
  ['Crée ton espace', 'Un compte, ton consentement explicite, et c’est parti. Tu gardes la main sur tes données.'],
  ['Fais le point', 'Réponds à l’auto-évaluation ou commence simplement par une conversation avec MindBot.'],
  ['Avance à ton rythme', 'Reçois des conseils concrets, dis s’ils t’aident, et suis ta progression semaine après semaine.'],
]

const promises = [
  { icon: Lock, title: 'Tes conversations restent privées', text: 'Personne à l’université ne peut lire tes échanges avec MindBot.' },
  { icon: EyeOff, title: 'Statistiques anonymes', text: 'Le tableau de bord ne montre que des tendances de groupes d’au moins 10 personnes.' },
  { icon: Trash2, title: 'Supprime quand tu veux', text: 'Une conversation, une évaluation ou tout ton compte, en un clic.' },
  { icon: ShieldCheck, title: 'Pas un diagnostic', text: 'MindAI ne remplace pas un professionnel. En cas de besoin, il t’oriente vers une aide humaine.' },
]

export function LandingPage() {
  return (
    <div className="min-h-svh bg-white">
      {/* Hero */}
      <div className="bg-brand-deep text-white">
        <header className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 py-5 sm:px-8">
          <Logo light />
          <nav className="flex items-center gap-2" aria-label="Compte">
            <Link to="/connexion" className="min-h-11 content-center rounded-xl px-4 font-semibold text-white/90 hover:bg-white/10">
              Connexion
            </Link>
            <ButtonLink to="/inscription" variant="light" className="hidden sm:inline-flex">
              Créer mon compte
            </ButtonLink>
          </nav>
        </header>

        <section className="mx-auto grid max-w-[1240px] items-center gap-10 px-4 pt-8 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:pt-14 lg:pb-24">
          <div className="animate-rise">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 px-3.5 py-1.5 text-sm text-white/90">
              <Languages className="size-4" aria-hidden />
              Français et Derja
            </p>
            <h1 className="text-[40px] leading-[1.05] font-extrabold sm:text-[52px]">Ta vie d’étudiant, un peu plus sereine.</h1>
            <p className="mt-5 max-w-[56ch] text-lg text-brand-100">
              MindAI t’accompagne face au stress des examens, à la procrastination et au manque d’organisation. Un espace bienveillant, privé, pensé pour les
              étudiants tunisiens.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/inscription" variant="light" className="min-h-12 px-6 text-base">
                Commencer gratuitement
                <ArrowRight className="size-[18px]" aria-hidden />
              </ButtonLink>
              <a href="#modules" className="inline-flex min-h-12 items-center rounded-xl border border-white/30 px-6 font-semibold text-white hover:bg-white/10">
                Découvrir les modules
              </a>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[460px]">
            <DoorScene className="h-auto w-full" />
          </div>
        </section>
      </div>

      {/* Modules */}
      <section id="modules" className="mx-auto max-w-[1240px] scroll-mt-6 px-4 py-16 sm:px-8 lg:py-24">
        <h2 className="max-w-[24ch] text-[32px] leading-tight font-extrabold sm:text-[40px]">Quatre modules, un seul objectif : t’aider à avancer.</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {modules.map(({ icon, name, title, text, tone }) => (
            <article key={name} className="rounded-2xl border border-line p-6 transition-colors hover:border-brand-200">
              <div className="flex items-center gap-3">
                <IconBadge icon={icon} tone={tone} />
                <span className="text-sm font-bold text-mute">{name}</span>
              </div>
              <h3 className="mt-5 text-xl font-bold">{title}</h3>
              <p className="mt-2 text-mute">{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Étapes */}
      <section className="bg-brand-50">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-16 sm:px-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:py-24">
          <div>
            <h2 className="text-[32px] leading-tight font-extrabold sm:text-[40px]">Comment ça marche</h2>
            <p className="mt-3 max-w-[44ch] text-mute">Pas de pression, pas de classement. Juste un pas après l’autre.</p>
          </div>
          <ol className="grid gap-4">
            {steps.map(([title, text], i) => (
              <li key={title} className="flex gap-5 rounded-2xl bg-white p-6">
                <span className="grid size-11 flex-none place-items-center rounded-full bg-brand text-lg font-extrabold text-white">{i + 1}</span>
                <span>
                  <span className="block text-lg font-bold">{title}</span>
                  <span className="mt-1 block text-mute">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Confidentialité */}
      <section className="mx-auto max-w-[1240px] px-4 py-16 sm:px-8 lg:py-24">
        <h2 className="max-w-[26ch] text-[32px] leading-tight font-extrabold sm:text-[40px]">Ta confiance compte plus que tout.</h2>
        <div className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {promises.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <Icon className="size-6 text-brand" aria-hidden />
              <h3 className="mt-3 text-lg font-bold">{title}</h3>
              <p className="mt-1.5 text-mute">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Appel final */}
      <section className="px-4 pb-16 sm:px-8">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-6 rounded-3xl bg-brand px-6 py-10 text-white sm:px-12">
          <div>
            <h2 className="text-[28px] leading-tight font-extrabold sm:text-[34px]">Prêt·e à faire le premier pas ?</h2>
            <p className="mt-2 text-brand-100">Création de compte en moins d’une minute.</p>
          </div>
          <ButtonLink to="/inscription" variant="light" className="min-h-12 px-6 text-base">
            Créer mon espace
            <ArrowRight className="size-[18px]" aria-hidden />
          </ButtonLink>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-mute sm:px-8">
          <Logo className="text-base text-ink" />
          <p className="max-w-[60ch]">
            MindAI ne pose aucun diagnostic et ne remplace pas un professionnel de santé. En cas d’urgence en Tunisie, appelle le SAMU au 190.
          </p>
        </div>
      </footer>
    </div>
  )
}
