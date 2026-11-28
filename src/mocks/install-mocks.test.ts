import { describe, expect, it, vi } from 'vitest'
import { axiosClient } from '@/lib/axios-client'
import { installMocks } from './install-mocks'

describe('installMocks', () => {
  it('liga a API falsa, aplica o cenário da URL e devolve uma sessão', async () => {
    window.history.pushState({}, '', '/?cenario=novo')
    const auth = installMocks()
    expect(window.location.search).toBe('')
    expect(auth.status).toBe('authenticated')
    const error = await axiosClient.get('/companies/me').catch((e: unknown) => e)
    expect(error).toMatchObject({ response: { status: 404 } })
    await expect(auth.login()).resolves.toBeUndefined()
  })

  it('sair recomeça o protótipo com os dados de exemplo', async () => {
    const assign = vi.fn()
    vi.spyOn(window, 'location', 'get').mockReturnValue({
      ...window.location,
      href: 'http://localhost/',
      assign,
    })
    const auth = installMocks()
    await auth.logout()
    expect(assign).toHaveBeenCalledWith('/?cenario=completo')
  })
})
