import axios, { AxiosError } from 'axios'
import { describe, expect, it, vi } from 'vitest'
import { createMockAdapter } from './mock-api'
import { seed, type MockDb } from './mock-db'

const NOW = new Date('2026-11-27T12:00:00Z').getTime()

function client(db: MockDb, onChange = vi.fn()) {
  const http = axios.create({
    adapter: createMockAdapter({ db, onChange, now: () => NOW }),
  })
  return { http, onChange }
}

async function failure(promise: Promise<unknown>) {
  const error = await promise.catch((e: unknown) => e)
  if (!(error instanceof AxiosError)) throw new Error('esperava erro HTTP')
  return { status: error.response?.status, body: error.response?.data }
}

const pfx = () => new File(['x'], 'cert.pfx')
const form = (password: string, file: File | null = pfx()) => {
  const data = new FormData()
  if (file) data.append('file', file)
  data.append('password', password)
  return data
}

describe('API falsa: empresa', () => {
  it('sem empresa responde 404 no formato de erro do back', async () => {
    const { http } = client(seed('novo'))
    const { status, body } = await failure(http.get('/companies/me'))
    expect(status).toBe(404)
    expect(body).toMatchObject({ statusCode: 404, requestId: expect.any(String) })
  })

  it('cria a empresa com teste de 30 dias e recusa a segunda', async () => {
    const { http, onChange } = client(seed('novo'))
    const created = await http.post('/companies', {
      cnpj: '11444777000161',
      razaoSocial: 'Minha MEI',
      codigoMunicipio: '3550308',
    })
    expect(created.status).toBe(201)
    expect(created.data).toMatchObject({ plan: 'TRIAL', hasCertificate: false })
    expect(created.headers['x-request-id']).toBeTruthy()
    expect(onChange).toHaveBeenCalled()
    expect((await failure(http.post('/companies', {}))).status).toBe(409)
  })

  it('recusa CNPJ inválido com a lista de campos', async () => {
    const { http } = client(seed('novo'))
    const { status, body } = await failure(
      http.post('/companies', { cnpj: '11444777000162' })
    )
    expect(status).toBe(400)
    expect(body).toMatchObject({ details: ['cnpj must be a valid CNPJ'] })
  })

  it('atualiza dados e recebe o certificado; senha "errada" dá 422', async () => {
    const db = seed('completo', NOW)
    db.company!.hasCertificate = false
    const { http } = client(db)
    const updated = await http.patch('/companies/me', {
      razaoSocial: 'Novo nome',
    })
    expect(updated.data.razaoSocial).toBe('Novo nome')
    expect(
      (await failure(http.put('/companies/me/certificate', form('errada'))))
        .status
    ).toBe(422)
    expect(
      (await failure(http.put('/companies/me/certificate', form('x', null))))
        .status
    ).toBe(400)
    const withCert = await http.put('/companies/me/certificate', form('certa'))
    expect(withCert.data.hasCertificate).toBe(true)
  })
})

describe('API falsa: notas', () => {
  it('lista paginada, filtrada e mais recentes primeiro', async () => {
    const { http } = client(seed('completo', NOW))
    const page = await http.get('/invoices', { params: { page: 2, limit: 5 } })
    expect(page.data).toMatchObject({ page: 2, limit: 5, total: 22 })
    expect(page.data.data).toHaveLength(5)
    const issued = await http.get('/invoices', { params: { status: 'ISSUED' } })
    expect(
      issued.data.data.every((i: { status: string }) => i.status === 'ISSUED')
    ).toBe(true)
    const byName = await http.get('/invoices', { params: { search: 'padaria' } })
    expect(byName.data.total).toBeGreaterThan(0)
    const none = await http.get('/invoices', {
      params: { from: '2030-01-01T00:00:00Z', to: '2030-02-01T00:00:00Z' },
    })
    expect(none.data.total).toBe(0)
  })

  it('resumo soma só notas emitidas e calcula o uso do teto', async () => {
    const { http } = client(seed('completo', NOW))
    const { data } = await http.get('/invoices/summary')
    expect(data.annualLimit).toBe('81000.00')
    expect(data.byStatus.PENDING).toBe(1)
    expect(data.annualUsagePct).toBeGreaterThan(0)
  })

  it('emite com cliente salvo e com tomador novo salvando o cliente', async () => {
    const db = seed('completo', NOW)
    const { http } = client(db)
    const service = {
      descricao: 'Logo',
      valor: 100,
      codigoTributacao: '01.01.01',
    }
    const saved = await http.post('/invoices', {
      customerId: db.customers[0]!.id,
      ...service,
    })
    expect(saved.data).toMatchObject({ status: 'ISSUED', valor: '100.00' })
    const before = db.customers.length
    const loose = await http.post('/invoices', {
      tomadorDocumento: '52998224725',
      tomadorNome: 'Fulana',
      tomadorEmail: 'f@x.com',
      saveCustomer: true,
      ...service,
    })
    expect(loose.data.customerId).not.toBeNull()
    expect(db.customers).toHaveLength(before + 1)
  })

  it('caminhos de erro da emissão seguem o contrato', async () => {
    const db = seed('completo', NOW)
    const { http } = client(db)
    const base = { tomadorNome: 'X', valor: 10, codigoTributacao: '01.01.01' }
    const ok = { ...base, tomadorDocumento: '52998224725' }
    expect(
      (
        await failure(
          http.post('/invoices', {
            ...base,
            tomadorDocumento: '1',
            descricao: 'a',
          })
        )
      ).status
    ).toBe(400)
    expect(
      (
        await failure(
          http.post('/invoices', {
            ...ok,
            customerId: 'nao-existe',
            descricao: 'a',
          })
        )
      ).status
    ).toBe(404)
    const rejected = await failure(
      http.post('/invoices', { ...ok, descricao: 'rejeitar' })
    )
    expect(rejected).toMatchObject({
      status: 422,
      body: { details: { code: 'E0310' } },
    })
    expect(
      (await failure(http.post('/invoices', { ...ok, descricao: 'fisco fora' })))
        .status
    ).toBe(502)
    db.company!.hasCertificate = false
    expect(
      (await failure(http.post('/invoices', { ...ok, descricao: 'a' }))).status
    ).toBe(422)
    db.company!.trialEndsAt = new Date(NOW - 1000).toISOString()
    expect(
      (await failure(http.post('/invoices', { ...ok, descricao: 'a' }))).status
    ).toBe(402)
  })

  it('detalhe, arquivos e cancelamento', async () => {
    const db = seed('completo', NOW)
    const { http } = client(db)
    const issued = db.invoices.find((i) => i.status === 'ISSUED')!
    const pending = db.invoices.find((i) => i.status === 'PENDING')!
    expect((await http.get(`/invoices/${issued.id}`)).data.id).toBe(issued.id)
    expect((await failure(http.get('/invoices/nao-existe'))).status).toBe(404)
    const pdf = await http.get(`/invoices/${issued.id}/pdf`)
    expect(pdf.headers['content-type']).toBe('application/pdf')
    const xml = await http.get(`/invoices/${issued.id}/xml`)
    expect(xml.headers['content-type']).toBe('application/xml')
    expect((await failure(http.get(`/invoices/${pending.id}/xml`))).status).toBe(
      404
    )
    expect(
      (
        await failure(
          http.post(`/invoices/${issued.id}/cancel`, { motivo: 'curto' })
        )
      ).status
    ).toBe(400)
    const motivo = 'Serviço não foi prestado.'
    const cancelled = await http.post(`/invoices/${issued.id}/cancel`, { motivo })
    expect(cancelled.data).toMatchObject({
      status: 'CANCELLED',
      cancelReason: motivo,
    })
    expect(
      (await failure(http.post(`/invoices/${issued.id}/cancel`, { motivo })))
        .status
    ).toBe(409)
  })
})

describe('API falsa: clientes, avisos e rotas desconhecidas', () => {
  it('busca clientes por nome ou documento, em ordem de nome', async () => {
    const { http } = client(seed('completo', NOW))
    const all = await http.get('/customers')
    const names = all.data.data.map((c: { nome: string }) => c.nome)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'pt-BR')))
    const byDoc = await http.get('/customers', { params: { search: '114447' } })
    expect(byDoc.data.data[0].nome).toBe('Padaria Pão Dourado')
  })

  it('cadastra, edita (null limpa) e exclui clientes', async () => {
    const db = seed('completo', NOW)
    const { http } = client(db)
    const created = await http.post('/customers', {
      documento: '15350946056',
      nome: 'Bia',
      email: 'bia@x.com',
      telefone: '11987654321',
    })
    expect(created.status).toBe(201)
    const id = created.data.id
    expect(
      (await failure(http.post('/customers', { documento: '15350946056' })))
        .status
    ).toBe(409)
    expect(
      (await failure(http.post('/customers', { documento: '123' }))).status
    ).toBe(400)
    const edited = await http.patch(`/customers/${id}`, {
      email: null,
      nome: 'Bia Costa',
    })
    expect(edited.data).toMatchObject({
      email: null,
      telefone: '11987654321',
      nome: 'Bia Costa',
    })
    expect(
      (await failure(http.patch(`/customers/${id}`, { nome: null }))).status
    ).toBe(400)
    const other = db.customers[0]!.documento
    expect(
      (await failure(http.patch(`/customers/${id}`, { documento: other }))).status
    ).toBe(409)
    // O próprio documento não conta como repetido.
    const moved = await http.patch(`/customers/${id}`, {
      documento: '15350946056',
      telefone: null,
    })
    expect(moved.data.telefone).toBeNull()
    expect((await http.delete(`/customers/${id}`)).status).toBe(204)
    expect((await failure(http.delete(`/customers/${id}`))).status).toBe(404)
  })

  it('cliente excluído deixa as notas sem vínculo', async () => {
    const db = seed('completo', NOW)
    const { http } = client(db)
    const customer = db.customers[0]!
    await http.delete(`/customers/${customer.id}`)
    expect(db.invoices.some((i) => i.customerId === customer.id)).toBe(false)
  })

  it('teste vencido bloqueia criar, editar e excluir cliente', async () => {
    const db = seed('completo', NOW)
    db.company!.trialEndsAt = new Date(NOW - 1000).toISOString()
    const { http } = client(db)
    const id = db.customers[0]!.id
    expect((await failure(http.post('/customers', {}))).status).toBe(402)
    expect((await failure(http.patch(`/customers/${id}`, {}))).status).toBe(402)
    expect((await failure(http.delete(`/customers/${id}`))).status).toBe(402)
  })

  it('consulta de CNPJ: encontrado, inválido, desconhecido e fora do ar', async () => {
    const { http } = client(seed('novo'))
    const found = await http.get('/lookup/cnpj', {
      params: { cnpj: '48.291.037/0001-42' },
    })
    expect(found.data).toMatchObject({ codigoMunicipio: '3509502', alertas: [] })
    expect(
      (await failure(http.get('/lookup/cnpj', { params: { cnpj: 'abc' } })))
        .status
    ).toBe(400)
    expect(
      (
        await failure(
          http.get('/lookup/cnpj', { params: { cnpj: '52337715000138' } })
        )
      ).status
    ).toBe(404)
    expect(
      (
        await failure(
          http.get('/lookup/cnpj', { params: { cnpj: '99999999000191' } })
        )
      ).status
    ).toBe(503)
  })

  it('municípios por UF', async () => {
    const { http } = client(seed('novo'))
    const sp = await http.get('/lookup/municipios', { params: { uf: 'sp' } })
    expect(sp.data.uf).toBe('SP')
    expect(sp.data.municipios).toContainEqual({
      codigo: '3550308',
      nome: 'SÃO PAULO',
    })
    expect(
      (await failure(http.get('/lookup/municipios', { params: { uf: 'XX' } })))
        .status
    ).toBe(400)
  })

  it('devolve os avisos calculados', async () => {
    const { http } = client(seed('completo', NOW))
    const { data } = await http.get('/alerts')
    expect(data.alerts.length).toBeGreaterThan(0)
  })

  it('rota sem mock responde 404', async () => {
    const { http } = client(seed('completo', NOW))
    expect((await failure(http.delete('/invoices'))).status).toBe(404)
  })

  it('respeita a latência configurada', async () => {
    vi.useFakeTimers()
    const http = axios.create({
      adapter: createMockAdapter({
        db: seed('completo', NOW),
        latency: () => 500,
      }),
    })
    const request = http.get('/alerts')
    await vi.advanceTimersByTimeAsync(500)
    expect((await request).status).toBe(200)
    vi.useRealTimers()
  })
})
