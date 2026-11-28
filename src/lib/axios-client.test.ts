import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it, vi } from 'vitest'
import { axiosClient, configureAuth } from './axios-client'

function respondWith(status: number) {
  return vi.fn(async (config: InternalAxiosRequestConfig) => {
    const response = { status, statusText: '', data: {}, headers: {}, config }
    if (status >= 400) throw new AxiosError('falhou', 'ERR', config, {}, response)
    return response
  })
}

describe('axiosClient', () => {
  it('manda o token do provedor de auth no header', async () => {
    configureAuth({ getAccessToken: async () => 'abc', onUnauthorized: () => {} })
    const adapter = respondWith(200)
    await axiosClient.get('/companies/me', { adapter })
    const config = adapter.mock.calls[0]?.[0]
    expect(config?.headers.get('Authorization')).toBe('Bearer abc')
    expect(config?.baseURL).toBe('http://localhost:3000/api/v0')
  })

  it('não manda Authorization sem token', async () => {
    configureAuth({ getAccessToken: async () => null, onUnauthorized: () => {} })
    const adapter = respondWith(200)
    await axiosClient.get('/health', { adapter })
    expect(adapter.mock.calls[0]?.[0].headers.has('Authorization')).toBe(false)
  })

  it('avisa a auth quando a API responde 401', async () => {
    const onUnauthorized = vi.fn()
    configureAuth({ getAccessToken: async () => 'velho', onUnauthorized })
    await expect(
      axiosClient.get('/invoices', { adapter: respondWith(401) })
    ).rejects.toBeInstanceOf(AxiosError)
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })

  it('não desloga em outros erros', async () => {
    const onUnauthorized = vi.fn()
    configureAuth({ getAccessToken: async () => 'abc', onUnauthorized })
    await expect(
      axiosClient.get('/invoices', { adapter: respondWith(500) })
    ).rejects.toBeInstanceOf(AxiosError)
    expect(onUnauthorized).not.toHaveBeenCalled()
  })
})
