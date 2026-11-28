import { UserManager, WebStorageStateStore } from 'oidc-client-ts'
import { env } from '@/lib/env'

export const CALLBACK_PATH = '/callback'

/**
 * Cliente OIDC genérico (Authorization Code + PKCE). Hoje aponta para o Logto
 * do back; trocar de provedor é mudar só as variáveis `VITE_OIDC_*`.
 *
 * `resource` é obrigatório: sem ele o Logto emite token opaco e a API dá 401.
 */
export function createUserManager(origin = window.location.origin) {
  return new UserManager({
    authority: env.oidcAuthority,
    client_id: env.oidcClientId,
    redirect_uri: `${origin}${CALLBACK_PATH}`,
    post_logout_redirect_uri: origin,
    response_type: 'code',
    scope: 'openid profile email offline_access',
    resource: env.apiResource,
    extraQueryParams: { prompt: 'consent' },
    automaticSilentRenew: true,
    userStore: new WebStorageStateStore({ store: window.localStorage }),
  })
}

export const userManager = createUserManager()
