import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { extractErrorMessage, extractRequestId } from './extract-error-message'

function httpError(status: number, data: unknown, headers = {}) {
  const config = { headers: new AxiosHeaders() }
  const response = {
    status,
    statusText: '',
    data,
    headers,
    config,
  } as AxiosResponse
  return new AxiosError('falhou', 'ERR', config, {}, response)
}

const body = (statusCode: number, message: string, details?: unknown) => ({
  statusCode,
  message,
  details,
  requestId: 'req-1',
})

describe('extractErrorMessage', () => {
  it('mostra a primeira mensagem de validação do back', () => {
    const error = httpError(
      400,
      body(400, 'Validation failed', ['cnpj must be a valid CNPJ'])
    )
    expect(extractErrorMessage(error)).toBe('cnpj must be a valid CNPJ')
  })

  it('mostra a mensagem de negócio quando o status não tem frase própria', () => {
    const error = httpError(409, body(409, 'Company already exists'))
    expect(extractErrorMessage(error)).toBe('Company already exists')
  })

  it('traduz o trial vencido (402)', () => {
    const error = httpError(402, body(402, 'Trial expired'))
    expect(extractErrorMessage(error)).toMatch(/período de teste acabou/)
  })

  it('mantém a mensagem do back no 403', () => {
    const error = httpError(403, body(403, 'Sem acesso a esta empresa'))
    expect(extractErrorMessage(error)).toBe('Sem acesso a esta empresa')
  })

  it('usa a frase do status quando o corpo não é do back', () => {
    expect(extractErrorMessage(httpError(502, '<html>'))).toMatch(/Receita/)
  })

  it('usa o padrão para status desconhecido sem corpo do back', () => {
    expect(extractErrorMessage(httpError(418, null), 'Padrão')).toBe('Padrão')
  })

  it('avisa falta de conexão quando não houve resposta', () => {
    const error = new AxiosError('Network Error', 'ERR_NETWORK')
    expect(extractErrorMessage(error)).toMatch(/Sem conexão/)
  })

  it('usa a primeira mensagem do zod', () => {
    const result = z.string().min(3, 'Mínimo de 3 letras').safeParse('a')
    expect(extractErrorMessage(result.error)).toBe('Mínimo de 3 letras')
  })

  it('usa a mensagem de um Error comum', () => {
    expect(extractErrorMessage(new Error('quebrou'))).toBe('quebrou')
  })

  it('usa o padrão para valor desconhecido', () => {
    expect(extractErrorMessage(42)).toBe('Não foi possível concluir a ação')
  })
})

describe('extractRequestId', () => {
  it('lê o requestId do corpo do erro', () => {
    expect(extractRequestId(httpError(500, body(500, 'x')))).toBe('req-1')
  })
  it('cai no header x-request-id quando o corpo não tem', () => {
    const error = httpError(502, 'bad gateway', { 'x-request-id': 'req-2' })
    expect(extractRequestId(error)).toBe('req-2')
  })
  it('devolve null fora de erro HTTP', () => {
    expect(extractRequestId(new Error('x'))).toBeNull()
    expect(extractRequestId(httpError(500, null))).toBeNull()
  })
})
