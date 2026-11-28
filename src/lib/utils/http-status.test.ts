import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'
import { httpStatus, isNotFound } from './http-status'

describe('http-status', () => {
  it('lê o status de erro do axios', () => {
    const config = { headers: new AxiosHeaders() }
    const error = new AxiosError('x', 'ERR', config, {}, {
      status: 404,
      config,
    } as AxiosResponse)
    expect(httpStatus(error)).toBe(404)
    expect(isNotFound(error)).toBe(true)
    expect(isNotFound(new Error('x'))).toBe(false)
  })
})
