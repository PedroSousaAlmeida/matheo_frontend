import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'
import { emissionErrorView } from './emission-error'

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
    expect(view.title).toMatch(/certificado/)
    expect(view.link?.to).toBe('/empresa')
  })

  it('rejeição do fisco mostra o motivo', () => {
    const view = emissionErrorView(
      fail(422, { code: 'E0310', reason: 'Código inválido.' })
    )
    expect(view.title).toBe('A Receita recusou a nota')
    expect(view.body).toMatch(/^Código inválido\./)
  })

  it('rejeição sem motivo avisa que não foi informado', () => {
    expect(emissionErrorView(fail(422, ['x'])).body).toMatch(
      /Motivo não informado/
    )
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
})
