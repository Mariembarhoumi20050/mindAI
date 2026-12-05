import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../features/auth/AuthContext'
import { App } from '../App'
import type { User } from '../types'

/** `user: 'server'` : aucune session injectée, l'application interroge /auth/me. */
type SessionOption = User | null | 'server'

export function renderWithProviders(ui: ReactElement, { route = '/', user = null as SessionOption } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider initialUser={user === 'server' ? undefined : user}>{ui}</AuthProvider>
    </MemoryRouter>,
  )
}

export function renderApp(options: { route?: string; user?: SessionOption } = {}) {
  return renderWithProviders(<App />, options)
}
