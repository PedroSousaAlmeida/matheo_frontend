type RawEnv = Partial<Record<keyof ImportMetaEnv, string | undefined>>

const trimSlashes = (value: string) => value.replace(/\/+$/, '')

/** Lê e normaliza as variáveis `VITE_*`, com os padrões de desenvolvimento. */
export function readEnv(raw: RawEnv) {
  return {
    apiUrl: trimSlashes(raw.VITE_API_BASE_URL || 'http://localhost:3000/api/v0'),
    oidcAuthority: trimSlashes(
      raw.VITE_OIDC_AUTHORITY || 'http://localhost:8080/realms/matheo-dev'
    ),
    oidcClientId: raw.VITE_OIDC_CLIENT_ID || 'matheo-frontend',
    appVersion: raw.VITE_APP_VERSION || 'dev',
    /** Liga a API falsa de src/mocks (protótipos, sem back nem Keycloak). */
    useMocks: raw.VITE_API_MOCKS === 'true',
  }
}

export const env = readEnv(import.meta.env)
