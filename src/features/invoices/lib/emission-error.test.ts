import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'
import { emissionErrorView, fiscalErrorView } from './emission-error'

const fail = (status: number, details?: unknown) => {
  const config = { headers: new AxiosHeaders() }
  return new AxiosError('x', 'ERR', config, {}, {
    status,
    statusText: '',
    headers: {},
    config,
    data: { statusCode: status, message: 'x', details, requestId: 'r' },
  } as AxiosResponse)
}

describe('emissionErrorView', () => {
  it('certificado ausente leva para a tela Empresa', () => {
    const view = emissionErrorView(fail(422, { code: 'CERTIFICATE_MISSING' }))
    expect(view.title).toBe('Falta enviar o certificado digital')
    expect(view.link?.to).toBe('/empresa')
  })

  it('rejeição do fisco mostra o motivo', () => {
    const view = emissionErrorView(
      fail(422, { code: 'E0310', reason: 'Código inválido.' })
    )
    expect(view.title).toBe('A Receita recusou a nota')
    expect(view.body).toMatch(/^Código inválido\./)
  })

  it('422 sem motivo (formato atual do back) é certificado ausente', () => {
    const config = { headers: new AxiosHeaders() }
    const error = new AxiosError('x', 'ERR', config, {}, {
      status: 422,
      statusText: '',
      headers: {},
      config,
      data: {
        statusCode: 422,
        message: 'Company has no certificate',
        requestId: 'r',
      },
    } as AxiosResponse)
    const view = emissionErrorView(error)
    expect(view.title).toBe('Falta enviar o certificado digital')
    expect(view.link?.to).toBe('/empresa')
  })

  it('certificado vencido, pela mensagem atual ou pelo código novo', () => {
    const config = { headers: new AxiosHeaders() }
    const expiredByMessage = new AxiosError('x', 'ERR', config, {}, {
      status: 422,
      statusText: '',
      headers: {},
      config,
      data: {
        statusCode: 422,
        message: 'Company certificate is expired',
        requestId: 'r',
      },
    } as AxiosResponse)
    expect(emissionErrorView(expiredByMessage).title).toBe(
      'O certificado digital venceu'
    )
    expect(
      emissionErrorView(fail(422, { code: 'CERTIFICATE_EXPIRED' })).title
    ).toBe('O certificado digital venceu')
  })

  it('trial vencido, fisco fora e emissão concorrente têm mensagem própria', () => {
    expect(emissionErrorView(fail(402)).title).toMatch(/teste terminou/)
    const offline = emissionErrorView(fail(502))
    expect(offline.tone).toBe('warning')
    expect(offline.link?.to).toBe('/notas?status=PENDING')
    expect(emissionErrorView(fail(409)).title).toMatch(/em andamento/)
  })

  it('outros erros caem na mensagem genérica', () => {
    const view = emissionErrorView(new Error('quebrou'))
    expect(view.title).toBe('Não foi possível emitir a nota')
    expect(view.body).toBe('quebrou')
  })

  it('a recusa do cancelamento usa o mesmo motivo do fisco', () => {
    const view = fiscalErrorView(
      fail(422, { code: 'E0420', reason: 'Prazo de cancelamento expirado.' }),
      'o cancelamento'
    )
    expect(view?.title).toBe('A Receita recusou o cancelamento')
    expect(view?.body).toMatch(/^Prazo de cancelamento expirado\./)
    expect(fiscalErrorView(fail(500))).toBeNull()
    expect(fiscalErrorView(new Error('x'))).toBeNull()
  })
})
