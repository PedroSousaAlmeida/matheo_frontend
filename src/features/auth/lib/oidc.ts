import { UserManager, WebStorageStateStore } from 'oidc-client-ts'
import { env } from '@/lib/env'

export const CALLBACK_PATH = '/callback'

/**
 * Cliente OIDC (Authorization Code + PKCE) do Keycloak, um realm por cliente
 * (vault: Autenticacao e Autorizacao). Realm e client vêm de `VITE_OIDC_*`.
 *
 * O `aud: matheo-api` que a API exige vem de um audience mapper no client
 * `matheo-frontend` do realm, então o front não pede scope extra.
 */
export function createUserManager(origin = window.location.origin) {
  return new UserManager({
    authority: env.oidcAuthority,
    client_id: env.oidcClientId,
    redirect_uri: `${origin}${CALLBACK_PATH}`,
    post_logout_redirect_uri: origin,
    response_type: 'code',
    scope: 'openid profile email',
    automaticSilentRenew: true,
    userStore: new WebStorageStateStore({ store: window.localStorage }),
  })
}

export const userManager = createUserManager()
