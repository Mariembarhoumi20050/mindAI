import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { Role } from '../../types'
import { useAuth } from './AuthContext'

/** Protège un groupe de routes : connexion obligatoire, rôle éventuellement imposé. */
export function RequireAuth({ role }: { role?: Role }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) {
    return (
      <p role="status" className="grid min-h-svh place-items-center text-mute">
        Chargement…
      </p>
    )
  }
  if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />
  if (role && user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/app'} replace />
  return <Outlet />
}
