import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from 'next-themes'
import type { User, UserManager } from 'oidc-client-ts'
import { MemoryRouter } from 'react-router'
import { expect, vi } from 'vitest'
import { AppRoutes } from '@/app-routes'
import { Toaster } from '@/components/ui/sonner'
import { AuthContext, type AuthContextValue } from '@/features/auth'
import { axiosClient } from '@/lib/axios-client'
import { createApiStub, type ApiStub, type StubRoutes } from './api-stub'
import { accountRoutes } from './fixtures'

export const SIGNED_IN: AuthContextValue = {
  status: 'authenticated',
  user: { name: 'Ana Paula Lima', email: 'ana@studio.com' },
  login: vi.fn(async () => {}),
  logout: vi.fn(async () => {}),
}

export const SIGNED_OUT: AuthContextValue = {
  ...SIGNED_IN,
  status: 'anonymous',
  user: null,
}

let currentApi: ApiStub | null = null

/** Chamadas do último teste que ficaram sem resposta definida (e zera). */
export function takeUnhandledRequests(): string[] {
  const unhandled = currentApi?.unhandled ?? []
  currentApi = null
  return unhandled
}

/**
 * Renderiza o app numa rota. `routes` é o que a API real responderia nesse
 * cenário (padrão: conta completa, `accountRoutes()`). Chamada sem resposta
 * definida falha com 501 e fica em `api.unhandled`.
 */
export function renderApp(
  route: string | { pathname: string; state?: unknown } = '/',
  auth: AuthContextValue = SIGNED_IN,
  routes: StubRoutes = accountRoutes()
) {
  const api = createApiStub(routes)
  currentApi = api
  axiosClient.defaults.adapter = api.adapter
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const view = render(
    <MemoryRouter initialEntries={[route]}>
      <ThemeProvider attribute="class">
        <QueryClientProvider client={queryClient}>
          <AuthContext.Provider value={auth}>
            <AppRoutes />
          </AuthContext.Provider>
        </QueryClientProvider>
        <Toaster />
      </ThemeProvider>
    </MemoryRouter>
  )
  return { ...view, api, queryClient }
}

type Listener = (user: User) => void

/** UserManager falso: guarda os listeners para o teste disparar eventos. */
export function createFakeUserManager(initialUser: User | null = null) {
  const loaded = new Set<Listener>()
  const cleared = new Set<() => void>()
  const fake = {
    getUser: vi.fn(async () => initialUser),
    removeUser: vi.fn(async () => {}),
    signinRedirect: vi.fn(async () => {}),
    signoutRedirect: vi.fn(async () => {}),
    signinRedirectCallback: vi.fn(async () => initialUser),
    signinSilent: vi.fn(async (): Promise<User | null> => null),
    events: {
      addUserLoaded: (cb: Listener) => loaded.add(cb),
      removeUserLoaded: (cb: Listener) => loaded.delete(cb),
      addUserUnloaded: (cb: () => void) => cleared.add(cb),
      removeUserUnloaded: (cb: () => void) => cleared.delete(cb),
      addUserSignedOut: (cb: () => void) => cleared.add(cb),
      removeUserSignedOut: (cb: () => void) => cleared.delete(cb),
      addSilentRenewError: (cb: () => void) => cleared.add(cb),
      removeSilentRenewError: (cb: () => void) => cleared.delete(cb),
    },
  }
  return {
    fake,
    manager: fake as unknown as UserManager,
    emitLoaded: (user: User) => loaded.forEach((cb) => cb(user)),
    emitCleared: () => cleared.forEach((cb) => cb()),
  }
}

export function fakeOidcUser(overrides: Partial<User> = {}): User {
  return {
    access_token: 'token-de-teste',
    expired: false,
    state: undefined,
    profile: {
      sub: 'user-1',
      iss: 'http://localhost:8080/realms/matheo-dev',
      aud: 'matheo-api',
      exp: 0,
      iat: 0,
      name: 'Ana Paula Lima',
      email: 'ana@studio.com',
    },
    ...overrides,
  } as User
}

/** Escolhe estado e cidade no seletor de município. */
export async function pickMunicipality(uf: string, cidade: string) {
  await userEvent.click(screen.getByRole('combobox', { name: 'Estado' }))
  await userEvent.click(await screen.findByRole('option', { name: uf }))
  await waitFor(() => expect(screen.getByLabelText('Município')).toBeEnabled())
  await userEvent.click(screen.getByLabelText('Município'))
  await userEvent.click(await screen.findByRole('option', { name: cidade }))
}
