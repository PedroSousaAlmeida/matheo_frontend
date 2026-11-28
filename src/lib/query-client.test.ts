import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'
import { createQueryClient, shouldRetry } from './query-client'

const withStatus = (status: number) =>
  new AxiosError('x', 'ERR', undefined, {}, {
    status,
    data: null,
    headers: {},
    statusText: '',
    config: { headers: new AxiosHeaders() },
  } as AxiosResponse)

describe('shouldRetry', () => {
  it('não repete erro 4xx', () => {
    expect(shouldRetry(0, withStatus(404))).toBe(false)
  })
  it('repete erro 5xx e de rede até duas vezes', () => {
    expect(shouldRetry(0, withStatus(503))).toBe(true)
    expect(shouldRetry(1, new Error('rede'))).toBe(true)
    expect(shouldRetry(2, withStatus(503))).toBe(false)
  })
})

describe('createQueryClient', () => {
  it('não refaz a busca ao focar a janela', () => {
    const options = createQueryClient().getDefaultOptions()
    expect(options.queries?.refetchOnWindowFocus).toBe(false)
    expect(options.mutations?.retry).toBe(false)
  })
})
