import { describe, expect, it } from 'vitest'
import { CALLBACK_PATH, createUserManager } from './oidc'

describe('createUserManager', () => {
  it('pede o token para o resource da API, com retorno em /callback', () => {
    const { settings } = createUserManager('https://app.matheo.com.br')
    expect(settings.redirect_uri).toBe(
      `https://app.matheo.com.br${CALLBACK_PATH}`
    )
    expect(settings.post_logout_redirect_uri).toBe('https://app.matheo.com.br')
    expect(settings.resource).toBe('https://api.matheo.local')
    expect(settings.scope).toContain('offline_access')
    expect(settings.response_type).toBe('code')
  })
})
