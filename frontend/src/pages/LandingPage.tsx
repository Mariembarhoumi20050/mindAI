import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  EyeOff,
  Heart,
  Languages,
  Lightbulb,
  Lock,
  MessageCircle,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react'
import { ButtonLink } from '../components/ui/Button'
import { IconBadge, Logo } from '../components/ui/misc'
import { MediterraneanScene } from '../components/illustrations/MediterraneanScene'
import { CalmCorner } from '../components/illustrations/CalmCorner'
import { cn } from '../lib/cn'

const modules = [
  {
    icon: MessageCircle,
    name: 'MindBot',
    title: 'Parler, en français ou en Derja',
    text: 'Un assistant qui écoute sans juger et t’aide à y voir plus clair face au stress, à la procrastination ou à la peur de l’échec.',
    tone: 'brand' as const,
    bg: 'from-sky to-white',
  },
  {
    icon: ClipboardList,
    name: 'MindProfile',
    title: 'Faire le point en 10 minutes',
    text: 'Une auto-évaluation sur quatre dimensions : stress, procrastination, motivation, organisation. Des indicateurs clairs, jamais un diagnostic.',
    tone: 'mint' as const,
    bg: 'from-mint-50 to-white',
  },
  {
    icon: Lightbulb,
    name: 'MindCoach',
    title: 'Des conseils qui te ressemblent',
    text: 'Pomodoro, découpage des tâches, planning, respiration : des techniques choisies selon tes résultats et tes objectifs.',
    tone: 'sun' as const,
    bg: 'from-sun-50 to-white',
  },
  {
    icon: BarChart3,
    name: 'MindAnalytics',
    title: 'Comprendre, sans exposer personne',
    text: 'Pour l’université : des tendances anonymes et agrégées pour mieux accompagner les étudiants.',
    tone: 'bloom' as const,
    bg: 'from-bloom-50 to-white',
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
    <div className="min-h-svh bg-canvas">
      {/* Hero : ciel du matin */}
      <div className="relative overflow-hidden bg-linear-to-b from-sky via-sand to-canvas">
        <div className="pointer-events-none absolute -top-24 -right-24 size-[420px] rounded-full bg-peach/50 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute top-40 -left-32 size-[320px] rounded-full bg-brand-100/60 blur-3xl" aria-hidden />

        <header className="relative mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 py-5 sm:px-8">
          <Logo />
          <nav className="flex items-center gap-2" aria-label="Compte">
            <Link to="/connexion" className="min-h-11 content-center rounded-full px-4 font-semibold text-brand-deep hover:bg-white/60">
              Connexion
            </Link>
            <ButtonLink to="/inscription" className="hidden sm:inline-flex">
              Créer mon compte
            </ButtonLink>
          </nav>
        </header>

        <section className="relative mx-auto grid max-w-[1240px] items-center gap-10 px-4 pt-6 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pt-12 lg:pb-24">
          <div className="animate-rise">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-brand shadow-soft">
              <Languages className="size-4" aria-hidden />
              Français et Derja
            </p>
            <h1 className="text-[42px] leading-[1.04] font-extrabold text-brand-deep sm:text-[56px]">
              Ta vie d’étudiant, <span className="bg-linear-to-r from-sea to-bloom bg-clip-text text-transparent">un peu plus sereine.</span>
            </h1>
            <p className="mt-5 max-w-[54ch] text-lg text-mute">
              MindAI t’accompagne face au stress des examens, à la procrastination et au manque d’organisation. Un espace bienveillant, privé, pensé pour les
              étudiants tunisiens.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/inscription" className="min-h-12 px-6 text-base">
                Commencer gratuitement
                <ArrowRight className="size-[18px]" aria-hidden />
              </ButtonLink>
              <a
                href="#modules"
                className="inline-flex min-h-12 items-center rounded-full border border-brand-200 bg-white/70 px-6 font-semibold text-brand-deep hover:bg-white"
              >
                Découvrir les modules
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-mute">
              <li className="flex items-center gap-2">
                <Lock className="size-4 text-mint" aria-hidden /> Conversations privées
              </li>
              <li className="flex items-center gap-2">
                <Heart className="size-4 text-bloom" aria-hidden /> Sans jugement
              </li>
              <li className="flex items-center gap-2">
                <Sun className="size-4 text-sun" aria-hidden /> À ton rythme
              </li>
            </ul>
          </div>
          <div className="relative mx-auto w-full max-w-[580px] animate-rise">
            <MediterraneanScene className="h-auto w-full drop-shadow-[0_30px_40px_rgba(31,95,174,0.25)]" />
            <div className="absolute -bottom-5 left-4 flex animate-float items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-lift sm:left-8">
              <span className="grid size-9 place-items-center rounded-full bg-mint-50 text-mint">
                <MessageCircle className="size-[18px]" aria-hidden />
              </span>
              <span className="text-sm">
                <span className="block font-bold">« Ahla bik ! Chnowa a7welek lyoum ? »</span>
                <span className="text-mute">MindBot te répond en Derja</span>
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Modules */}
      <section id="modules" className="mx-auto max-w-[1240px] scroll-mt-6 px-4 py-16 sm:px-8 lg:py-24">
        <p className="text-sm font-bold tracking-wide text-sea uppercase">Les modules</p>
        <h2 className="mt-2 max-w-[24ch] text-[32px] leading-tight font-extrabold sm:text-[40px]">Quatre modules, un seul objectif : t’aider à avancer.</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {modules.map(({ icon, name, title, text, tone, bg }) => (
            <article
              key={name}
              className={cn('rounded-3xl border border-line/70 bg-linear-to-br p-6 shadow-soft transition-transform duration-200 hover:-translate-y-1', bg)}
            >
              <div className="flex items-center gap-3">
                <IconBadge icon={icon} tone={tone} className="bg-white shadow-soft" />
                <span className="text-sm font-bold text-mute">{name}</span>
              </div>
              <h3 className="mt-5 text-xl font-bold">{title}</h3>
              <p className="mt-2 text-mute">{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Un coin de calme */}
      <section className="bg-linear-to-br from-sand-100 via-peach-50 to-sky">
        <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-4 py-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:py-24">
          <CalmCorner className="mx-auto h-auto w-full max-w-[460px]" />
          <div>
            <p className="text-sm font-bold tracking-wide text-sea uppercase">Comment ça marche</p>
            <h2 className="mt-2 text-[32px] leading-tight font-extrabold sm:text-[40px]">Pas de pression. Juste un pas après l’autre.</h2>
            <ol className="mt-8 grid gap-4">
              {steps.map(([title, text], i) => (
                <li key={title} className="flex gap-5 rounded-3xl bg-white/85 p-5 shadow-soft backdrop-blur">
                  <span className="grid size-11 flex-none place-items-center rounded-full bg-linear-to-br from-brand to-sea text-lg font-extrabold text-white">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-lg font-bold">{title}</span>
                    <span className="mt-1 block text-mute">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Confidentialité */}
      <section className="mx-auto max-w-[1240px] px-4 py-16 sm:px-8 lg:py-24">
        <p className="text-sm font-bold tracking-wide text-sea uppercase">Confidentialité</p>
        <h2 className="mt-2 max-w-[26ch] text-[32px] leading-tight font-extrabold sm:text-[40px]">Ta confiance compte plus que tout.</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {promises.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-3xl border border-line/70 bg-white p-6 shadow-soft">
              <span className="grid size-11 place-items-center rounded-2xl bg-sky text-brand">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-lg font-bold">{title}</h3>
              <p className="mt-1.5 text-mute">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Appel final */}
      <section className="px-4 pb-16 sm:px-8">
        <div className="relative mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-6 overflow-hidden rounded-[2rem] bg-linear-to-br from-brand-deep via-brand to-sea px-6 py-12 text-white shadow-lift sm:px-12">
          <svg className="pointer-events-none absolute right-0 bottom-0 w-[520px] opacity-20" viewBox="0 0 520 120" aria-hidden>
            <path d="M0 60c40-20 80-20 120 0s80 20 120 0 80-20 120 0 80 20 120 0 40-10 40-10v70H0z" fill="#fff" />
            <path d="M0 90c40-16 80-16 120 0s80 16 120 0 80-16 120 0 80 16 120 0 40-8 40-8v40H0z" fill="#fff" />
          </svg>
          <div className="relative">
            <h2 className="text-[28px] leading-tight font-extrabold sm:text-[34px]">Prêt·e à faire le premier pas ?</h2>
            <p className="mt-2 text-brand-100">Création de compte en moins d’une minute.</p>
          </div>
          <ButtonLink to="/inscription" variant="light" className="relative min-h-12 px-6 text-base">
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
