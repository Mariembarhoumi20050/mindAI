import { NavLink, Outlet, Link } from 'react-router-dom'
import {
  BarChart3,
  ClipboardList,
  Home,
  LifeBuoy,
  Lightbulb,
  LogOut,
  MessageCircle,
  Settings,
  User as UserIcon,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '../../features/auth/AuthContext'
import { cn } from '../../lib/cn'
import { Logo } from '../ui/misc'

interface NavItem {
  to: string
  label: string
  short: string
  icon: LucideIcon
  end?: boolean
}

const studentNav: NavItem[] = [
  { to: '/app', label: 'Accueil', short: 'Accueil', icon: Home, end: true },
  { to: '/app/mindbot', label: 'MindBot', short: 'MindBot', icon: MessageCircle },
  { to: '/app/mindprofile', label: 'MindProfile', short: 'Profile', icon: ClipboardList },
  { to: '/app/mindcoach', label: 'MindCoach', short: 'Coach', icon: Lightbulb },
  { to: '/app/profil', label: 'Mon profil', short: 'Moi', icon: UserIcon },
]

const adminNav: NavItem[] = [
  { to: '/admin', label: 'MindAnalytics', short: 'Analytics', icon: BarChart3, end: true },
  { to: '/admin/parametres', label: 'Paramètres', short: 'Réglages', icon: Settings },
]

export function AppLayout({ variant = 'student' }: { variant?: 'student' | 'admin' }) {
  const { user, signOut } = useAuth()
  const items = variant === 'admin' ? adminNav : studentNav
  const settingsPath = variant === 'admin' ? null : '/app/parametres'

  return (
    <div className="min-h-svh bg-linear-to-br from-canvas via-sand to-sky/60 bg-fixed lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-svh flex-col gap-1 border-r border-line/70 bg-white/80 px-4 py-6 backdrop-blur lg:flex">
        <Link to={variant === 'admin' ? '/admin' : '/app'} className="mb-6 px-2" aria-label="MindAI, accueil">
          <Logo />
        </Link>
        <nav aria-label="Navigation principale" className="grid gap-1">
          {items.map((item) => (
            <SideLink key={item.to} item={item} />
          ))}
          {settingsPath && <SideLink item={{ to: settingsPath, label: 'Paramètres', short: 'Réglages', icon: Settings }} />}
        </nav>

        <div className="mt-auto grid gap-3">
          {variant === 'student' && (
            <Link to="/app/aide" className="block rounded-2xl bg-linear-to-br from-bloom-50 to-peach-50 p-4 text-sm transition-transform hover:-translate-y-0.5">
              <span className="mb-1 flex items-center gap-2 font-bold text-bloom">
                <LifeBuoy className="size-4" aria-hidden />
                Besoin de parler ?
              </span>
              Des personnes sont là pour t’écouter. Voir les ressources d’aide.
            </Link>
          )}
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <span className="grid size-9 flex-none place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand">
              {user?.firstName.charAt(0)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{user?.firstName}</span>
              <span className="block truncate text-[13px] text-mute">{variant === 'admin' ? 'Administration' : 'Étudiant·e'}</span>
            </span>
            <button
              type="button"
              onClick={signOut}
              className="grid size-9 place-items-center rounded-lg text-mute hover:bg-brand-50 hover:text-brand"
              aria-label="Se déconnecter"
              title="Se déconnecter"
            >
              <LogOut className="size-[18px]" />
            </button>
          </div>
        </div>
      </aside>

      {/* En-tête mobile */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link to={variant === 'admin' ? '/admin' : '/app'} aria-label="MindAI, accueil">
          <Logo className="text-[17px]" />
        </Link>
        <div className="flex items-center gap-1">
          {variant === 'student' && (
            <Link to="/app/aide" className="grid size-11 place-items-center rounded-xl text-bloom hover:bg-bloom-50" aria-label="Ressources d’aide">
              <LifeBuoy className="size-5" />
            </Link>
          )}
          {settingsPath && (
            <Link to={settingsPath} className="grid size-11 place-items-center rounded-xl text-mute hover:bg-brand-50" aria-label="Paramètres">
              <Settings className="size-5" />
            </Link>
          )}
          <button type="button" onClick={signOut} className="grid size-11 place-items-center rounded-xl text-mute hover:bg-brand-50" aria-label="Se déconnecter">
            <LogOut className="size-5" />
          </button>
        </div>
      </header>

      <main className="min-w-0 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-12">
        <div className="mx-auto max-w-[1180px]">
          <Outlet />
        </div>
      </main>

      {/* Onglets mobiles */}
      <nav
        aria-label="Navigation mobile"
        className="fixed inset-x-0 bottom-0 z-20 grid border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map(({ to, short, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn('flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold', isActive ? 'text-brand' : 'text-mute')
            }
          >
            <Icon className="size-5" aria-hidden />
            {short}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

function SideLink({ item }: { item: NavItem }) {
  const { to, label, icon: Icon, end } = item
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'flex min-h-11 items-center gap-3 rounded-full px-4 text-[15px] font-semibold transition-colors',
          isActive ? 'bg-linear-to-r from-brand to-sea text-white shadow-[0_6px_16px_-8px_rgb(31_95_174/0.7)]' : 'text-mute hover:bg-sand hover:text-ink',
        )
      }
    >
      <Icon className="size-[18px]" aria-hidden />
      {label}
    </NavLink>
  )
}
