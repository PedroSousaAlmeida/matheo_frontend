import { axiosClient } from '@/lib/axios-client'
import type { AuthContextValue } from '@/features/auth'
import { createMockAdapter } from './mock-api'
import { loadDb, saveDb, type Scenario } from './mock-db'

/**
 * Liga a API falsa (só com VITE_API_MOCKS=true, nunca em produção).
 * `?cenario=novo` recomeça do onboarding; `?cenario=completo` volta aos dados
 * de exemplo. Devolve uma sessão falsa, sem Keycloak.
 */
export function installMocks(): AuthContextValue {
  const url = new URL(window.location.href)
  const param = url.searchParams.get('cenario')
  const scenario: Scenario | undefined =
    param === 'novo' || param === 'completo' ? param : undefined
  if (scenario) {
    url.searchParams.delete('cenario')
    window.history.replaceState(null, '', url)
  }

  const db = loadDb(window.localStorage, scenario)
  axiosClient.defaults.adapter = createMockAdapter({
    db,
    onChange: (next) => saveDb(window.localStorage, next),
    latency: (method, path) =>
      method === 'POST' && path === '/invoices' ? 1600 : 350,
  })

  return {
    status: 'authenticated',
    user: { name: 'Ana Lima', email: 'ana@studioanalima.com' },
    login: async () => {},
    logout: async () => {
      window.location.assign('/?cenario=completo')
    },
  }
}
