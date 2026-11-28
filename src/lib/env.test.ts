import { describe, expect, it } from 'vitest'
import { readEnv } from './env'

describe('readEnv', () => {
  it('usa os padrões de desenvolvimento quando nada é informado', () => {
    expect(readEnv({})).toEqual({
      apiUrl: 'http://localhost:3000/api/v0',
      oidcAuthority: 'http://localhost:8080/realms/matheo-dev',
      oidcClientId: 'matheo-frontend',
      appVersion: 'dev',
      useMocks: false,
    })
  })

  it('remove barras finais das URLs informadas', () => {
    const env = readEnv({
      VITE_API_BASE_URL: 'https://api.matheo.com.br/api/v0//',
      VITE_OIDC_AUTHORITY: 'https://login.matheo.com.br/oidc/',
      VITE_OIDC_CLIENT_ID: 'spa',
      VITE_APP_VERSION: 'v1.2.0',
      VITE_API_MOCKS: 'true',
    })
    expect(env.useMocks).toBe(true)
    expect(env.apiUrl).toBe('https://api.matheo.com.br/api/v0')
    expect(env.oidcAuthority).toBe('https://login.matheo.com.br/oidc')
    expect(env.oidcClientId).toBe('spa')
    expect(env.appVersion).toBe('v1.2.0')
  })
})
