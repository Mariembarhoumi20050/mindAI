import { lazy, Suspense, type ReactElement } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { RequireAuth } from './features/auth/guards'
import { LandingPage } from './pages/LandingPage'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import { DashboardPage } from './pages/DashboardPage'
import { MindBotPage } from './pages/MindBotPage'
import { MindProfilePage } from './pages/MindProfilePage'
import { QuestionnairePage } from './pages/QuestionnairePage'
import { MindCoachPage } from './pages/MindCoachPage'
import { AccountPage } from './pages/AccountPage'
import { SettingsPage } from './pages/SettingsPage'
import { HelpPage } from './pages/HelpPage'
import { NotFoundPage } from './pages/NotFoundPage'

// Pages avec graphiques (Recharts) chargées à la demande pour alléger le premier chargement.
const ResultsPage = lazy(() => import('./pages/ResultsPage').then((m) => ({ default: m.ResultsPage })))
const AdminAnalyticsPage = lazy(() => import('./pages/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage })))

const loading = <p className="py-16 text-center text-mute">Chargement…</p>
const withSuspense = (el: ReactElement) => <Suspense fallback={loading}>{el}</Suspense>

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/connexion" element={<LoginPage />} />
      <Route path="/inscription" element={<RegisterPage />} />

      <Route element={<RequireAuth role="student" />}>
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="mindbot" element={<MindBotPage />} />
          <Route path="mindbot/:conversationId" element={<MindBotPage />} />
          <Route path="mindprofile" element={<MindProfilePage />} />
          <Route path="mindprofile/evaluation" element={<QuestionnairePage />} />
          <Route path="mindprofile/resultats/:assessmentId" element={withSuspense(<ResultsPage />)} />
          <Route path="mindcoach" element={<MindCoachPage />} />
          <Route path="profil" element={<AccountPage />} />
          <Route path="parametres" element={<SettingsPage />} />
          <Route path="aide" element={<HelpPage />} />
        </Route>
      </Route>

      <Route element={<RequireAuth role="admin" />}>
        <Route path="/admin" element={<AppLayout variant="admin" />}>
          <Route index element={withSuspense(<AdminAnalyticsPage />)} />
          <Route path="parametres" element={<SettingsPage admin />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
