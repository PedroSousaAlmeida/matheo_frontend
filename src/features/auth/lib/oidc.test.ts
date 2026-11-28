import { describe, expect, it } from 'vitest'
import { CALLBACK_PATH, createUserManager } from './oidc'

describe('createUserManager', () => {
  it('aponta para o realm do Keycloak, com retorno em /callback', () => {
    const { settings } = createUserManager('https://app.matheo.com.br')
    expect(settings.redirect_uri).toBe(
      `https://app.matheo.com.br${CALLBACK_PATH}`
    )
    expect(settings.post_logout_redirect_uri).toBe('https://app.matheo.com.br')
    expect(settings.authority).toBe('http://localhost:8080/realms/matheo-dev')
    expect(settings.client_id).toBe('matheo-frontend')
    expect(settings.scope).toBe('openid profile email')
    expect(settings.response_type).toBe('code')
  })
})
