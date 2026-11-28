import { describe, expect, it } from 'vitest'
import { fakeOidcUser } from '@/tests/test-utils'
import { toAuthUser } from './to-auth-user'

const withProfile = (profile: Record<string, string | undefined>) =>
  fakeOidcUser({
    profile: { sub: '1', iss: 'x', aud: 'x', exp: 0, iat: 0, ...profile },
  })

describe('toAuthUser', () => {
  it('usa nome e e-mail do perfil', () => {
    expect(toAuthUser(fakeOidcUser())).toEqual({
      name: 'Ana Paula Lima',
      email: 'ana@studio.com',
    })
  })
  it('cai no username e depois no e-mail quando não há nome', () => {
    expect(toAuthUser(withProfile({ preferred_username: 'ana' })).name).toBe(
      'ana'
    )
    expect(toAuthUser(withProfile({ email: 'a@b.com' })).name).toBe('a@b.com')
  })
  it('usa "Você" e e-mail nulo quando o perfil está vazio', () => {
    expect(toAuthUser(withProfile({}))).toEqual({ name: 'Você', email: null })
  })
})
