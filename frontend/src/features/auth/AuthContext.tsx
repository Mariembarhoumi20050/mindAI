import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '../../types'
import { api, ApiError } from '../../lib/api'

// Session portée par un cookie httpOnly posé par l'API (D-016). Le frontend ne
// stocke ni jeton ni mot de passe : il demande simplement « qui suis-je ? » au serveur.

interface AuthValue {
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<User>
  signUp: (input: { firstName: string; email: string; password: string; consentResearch: boolean }) => Promise<User>
  signOut: () => Promise<void>
  setUser: (user: User | null) => void
}

const AuthContext = createContext<AuthValue | null>(null)

/** `initialUser` (tests) : session fournie directement, sans appel au serveur. */
export function AuthProvider({ children, initialUser }: { children: ReactNode; initialUser?: User | null }) {
  const [user, setUser] = useState<User | null>(initialUser ?? null)
  const [loading, setLoading] = useState(initialUser === undefined)

  useEffect(() => {
    if (initialUser !== undefined) return
    let cancelled = false
    api
      .me()
      .then((u) => !cancelled && setUser(u))
      .catch((e: unknown) => {
        // 401 = pas de session ; autre erreur = serveur injoignable, on reste déconnecté
        if (!(e instanceof ApiError) || e.status !== 401) console.warn('Session non vérifiée :', e)
      })
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [initialUser])

  const signIn = useCallback(async (email: string, password: string) => {
    const u = await api.login(email.trim(), password)
    setUser(u)
    return u
  }, [])

  const signUp = useCallback(async (input: { firstName: string; email: string; password: string; consentResearch: boolean }) => {
    const u = await api.register({ ...input, consentTerms: true })
    setUser(u)
    return u
  }, [])

  const signOut = useCallback(async () => {
    try {
      await api.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const value = useMemo(() => ({ user, loading, signIn, signUp, signOut, setUser }), [user, loading, signIn, signUp, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider')
  return ctx
}
