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
  it('traduz a validação do back pelo nome do campo, nunca em inglês', () => {
    const error = httpError(
      400,
      body(400, 'Validation failed', ['cnpj must be a valid CNPJ'])
    )
    expect(extractErrorMessage(error)).toBe(
      'CNPJ inválido. Confira o que foi digitado.'
    )
    const phone = httpError(
      400,
      body(400, 'Validation failed', ['telefone must be 10 or 11 digits'])
    )
    expect(extractErrorMessage(phone)).toBe('Telefone com DDD, 10 ou 11 números.')
  })

  it('campo desconhecido ou 400 sem detalhes viram frase genérica', () => {
    const unknown = httpError(
      400,
      body(400, 'Validation failed', ['foo must be a string'])
    )
    expect(extractErrorMessage(unknown)).toMatch(/Algum dado está inválido/)
    expect(extractErrorMessage(httpError(400, body(400, 'Bad Request')))).toMatch(
      /Algum dado está inválido/
    )
  })

  it('mensagem de negócio do back não aparece; usa a frase do status', () => {
    const error = httpError(409, body(409, 'Company already exists'))
    expect(extractErrorMessage(error)).toMatch(/conflita com o que já está salvo/)
  })

  it('traduz o trial vencido (402)', () => {
    const error = httpError(402, body(402, 'Trial expired'))
    expect(extractErrorMessage(error)).toMatch(/período de teste acabou/)
  })

  it('403 tem frase própria, sem o texto do back', () => {
    const error = httpError(403, body(403, 'Forbidden resource'))
    expect(extractErrorMessage(error)).toBe(
      'Você não tem permissão para esta ação.'
    )
  })

  it('422 sem tratamento da tela usa o fallback da tela', () => {
    const error = httpError(422, body(422, 'Invalid certificate password'))
    expect(extractErrorMessage(error, 'Não foi possível enviar.')).toBe(
      'Não foi possível enviar.'
    )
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
