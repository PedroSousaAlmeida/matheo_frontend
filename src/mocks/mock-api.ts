import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import type {
  CreateCompanyPayload,
  UpdateCompanyPayload,
} from '@/features/company/types/company-types'
import type {
  CreateInvoicePayload,
  InvoiceStatus,
} from '@/features/invoices/types/invoices-types'
import { isValidCnpj, isValidCpf } from '@/schemas/document-schemas'
import type { ApiErrorResponse } from '@/types/api-response-types'
import { buildInvoice, computeAlerts, uuid, type MockDb } from './mock-db'
import {
  CNPJ_REGISTRY,
  MUNICIPALITIES,
  UNAVAILABLE_CNPJ,
  UNAVAILABLE_UF,
} from './mock-lookup'

/**
 * API falsa do MATHEO, no formato do contrato do back (docs/openapi.json).
 *
 * Gatilhos para testar os caminhos de erro na emissão:
 * - descrição com "rejeitar" → nota REJECTED (422, motivo do fisco);
 * - descrição com "fisco fora" → 502, nota fica PENDING.
 */
export interface MockApiOptions {
  db: MockDb
  onChange?: (db: MockDb) => void
  /** Atraso simulado da rede, em ms. */
  latency?: (method: string, path: string) => number
  now?: () => number
}

type Params = Record<string, string | undefined>
interface MockRequest {
  params: Params
  query: Params
  body: unknown
}
type Result = { status: number; data?: unknown; headers?: Record<string, string> }
type Handler = (req: MockRequest) => Result

class HttpFailure extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: ApiErrorResponse['details']
  ) {
    super(message)
  }
}

const fail = (
  status: number,
  message: string,
  details?: ApiErrorResponse['details']
): never => {
  throw new HttpFailure(status, message, details)
}

const asRecord = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null ?
    (value as Record<string, unknown>)
  : {}

const DAY = 86_400_000

export function createMockAdapter({
  db,
  onChange = () => {},
  latency = () => 0,
  now = Date.now,
}: MockApiOptions): AxiosAdapter {
  const requireCompany = () =>
    db.company ?? fail(404, 'Company not found for this user')

  const requireActivePlan = () => {
    const company = requireCompany()
    if (
      company.plan === 'TRIAL' &&
      new Date(company.trialEndsAt).getTime() < now()
    )
      fail(402, 'Trial expired', { trialEndsAt: company.trialEndsAt })
    return company
  }

  const paginate = <T>(items: T[], query: Params) => {
    const page = Math.max(1, Number(query.page ?? 1))
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)))
    return {
      data: items.slice((page - 1) * limit, page * limit),
      page,
      limit,
      total: items.length,
    }
  }

  const findInvoice = (id = '') => {
    requireCompany()
    return db.invoices.find((i) => i.id === id) ?? fail(404, 'Invoice not found')
  }

  const findCustomer = (id = '') => {
    requireCompany()
    return (
      db.customers.find((c) => c.id === id) ?? fail(404, 'Customer not found')
    )
  }

  const checkDocument = (documento: string, field: string) => {
    const valid =
      documento.length === 11 ? isValidCpf(documento) : isValidCnpj(documento)
    if (!valid)
      fail(400, 'Validation failed', [`${field} must be a valid CPF or CNPJ`])
  }

  const totals = (from: number) => {
    const issued = db.invoices.filter(
      (i) => i.status === 'ISSUED' && new Date(i.createdAt).getTime() >= from
    )
    return {
      count: issued.length,
      total: issued.reduce((sum, i) => sum + Number(i.valor), 0).toFixed(2),
      start: new Date(from).toISOString(),
    }
  }

  const routes: [string, RegExp, Handler][] = [
    ['GET', /^\/companies\/me$/, () => ({ status: 200, data: requireCompany() })],
    [
      'POST',
      /^\/companies$/,
      ({ body }) => {
        const input = asRecord(body) as Partial<CreateCompanyPayload>
        if (db.company) fail(409, 'Company already exists for this user')
        if (!input.cnpj || !isValidCnpj(input.cnpj))
          fail(400, 'Validation failed', ['cnpj must be a valid CNPJ'])
        const at = new Date(now()).toISOString()
        db.company = {
          id: uuid(),
          cnpj: input.cnpj!,
          razaoSocial: input.razaoSocial ?? '',
          inscricaoMunicipal: input.inscricaoMunicipal ?? null,
          codigoMunicipio: input.codigoMunicipio ?? '',
          email: input.email ?? null,
          telefone: input.telefone ?? null,
          hasCertificate: false,
          certificateExpiry: null,
          plan: 'TRIAL',
          trialEndsAt: new Date(now() + 30 * DAY).toISOString(),
          createdAt: at,
          updatedAt: at,
        }
        return { status: 201, data: db.company }
      },
    ],
    [
      'PATCH',
      /^\/companies\/me$/,
      ({ body }) => {
        const company = requireCompany()
        const input = asRecord(body) as UpdateCompanyPayload
        db.company = {
          ...company,
          ...input,
          updatedAt: new Date(now()).toISOString(),
        }
        return { status: 200, data: db.company }
      },
    ],
    [
      'PUT',
      /^\/companies\/me\/certificate$/,
      ({ body }) => {
        const company = requireCompany()
        const form = body instanceof FormData ? body : new FormData()
        const file = form.get('file')
        const password = form.get('password')
        if (!(file instanceof File))
          fail(400, 'Validation failed', ['file is required'])
        if (password === 'errada')
          fail(422, 'Invalid certificate password', {
            code: 'CERTIFICATE_INVALID',
          })
        db.company = {
          ...company,
          hasCertificate: true,
          certificateExpiry: new Date(now() + 340 * DAY).toISOString(),
          updatedAt: new Date(now()).toISOString(),
        }
        return { status: 200, data: db.company }
      },
    ],
    [
      'GET',
      /^\/invoices\/summary$/,
      () => {
        const company = requireCompany()
        void company
        const date = new Date(now())
        const byStatus: Record<InvoiceStatus, number> = {
          PENDING: 0,
          ISSUED: 0,
          REJECTED: 0,
          CANCELLED: 0,
        }
        db.invoices.forEach((i) => (byStatus[i.status] += 1))
        const year = totals(Date.UTC(date.getUTCFullYear(), 0, 1, 3))
        const annualLimit = 81000
        return {
          status: 200,
          data: {
            month: totals(
              Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 3)
            ),
            year,
            byStatus,
            annualLimit: annualLimit.toFixed(2),
            annualUsagePct:
              Math.round((Number(year.total) / annualLimit) * 1000) / 10,
          },
        }
      },
    ],
    [
      'GET',
      /^\/invoices$/,
      ({ query }) => {
        requireCompany()
        const search = query.search?.trim().toLowerCase()
        const items = db.invoices
          .filter((i) => !query.status || i.status === query.status)
          .filter((i) => !query.from || i.createdAt >= query.from)
          .filter((i) => !query.to || i.createdAt <= query.to)
          .filter(
            (i) =>
              !search ||
              i.tomadorNome.toLowerCase().includes(search) ||
              i.tomadorDocumento.toLowerCase().startsWith(search) ||
              i.numeroNfse === search
          )
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        return { status: 200, data: paginate(items, query) }
      },
    ],
    [
      'POST',
      /^\/invoices$/,
      ({ body }) => {
        const company = requireActivePlan()
        // Mesmo formato do back hoje: 422 só com a mensagem, sem details.
        if (!company.hasCertificate) fail(422, 'Company has no certificate')
        if (
          company.certificateExpiry &&
          new Date(company.certificateExpiry).getTime() < now()
        )
          fail(422, 'Company certificate is expired')
        const input = asRecord(body) as Partial<CreateInvoicePayload> &
          Record<string, unknown>
        const customer =
          typeof input.customerId === 'string' ?
            (db.customers.find((c) => c.id === input.customerId) ??
            fail(404, 'Customer not found'))
          : undefined
        const documento = String(input.tomadorDocumento ?? '').toUpperCase()
        if (!customer) {
          const valid =
            documento.length === 11 ?
              isValidCpf(documento)
            : isValidCnpj(documento)
          if (!valid)
            fail(400, 'Validation failed', [
              'tomadorDocumento must be a valid CPF or CNPJ',
            ])
        }
        const descricao = String(input.descricao ?? '')
        const lower = descricao.toLowerCase()
        const status: InvoiceStatus =
          lower.includes('rejeitar') ? 'REJECTED'
          : lower.includes('fisco fora') ? 'PENDING'
          : 'ISSUED'
        let savedCustomer = customer
        if (!customer && input.saveCustomer === true) {
          const at = new Date(now()).toISOString()
          savedCustomer = {
            id: uuid(),
            documento,
            nome: String(input.tomadorNome ?? ''),
            email:
              typeof input.tomadorEmail === 'string' ? input.tomadorEmail : null,
            telefone: null,
            createdAt: at,
            updatedAt: at,
          }
          db.customers.push(savedCustomer)
        }
        const invoice = buildInvoice({
          companyId: company.id,
          numero: Math.max(0, ...db.invoices.map((i) => i.dpsNumero)) + 1,
          status,
          customer: savedCustomer,
          tomadorDocumento: documento,
          tomadorNome: String(input.tomadorNome ?? ''),
          tomadorEmail:
            typeof input.tomadorEmail === 'string' ? input.tomadorEmail : null,
          descricao,
          codigoTributacao: String(input.codigoTributacao ?? ''),
          valor: Number(input.valor ?? 0),
          createdAt: new Date(now()).toISOString(),
        })
        db.invoices.unshift(invoice)
        if (status === 'REJECTED')
          fail(422, 'NFS-e rejected by the national API', {
            invoiceId: invoice.id,
            code: 'E0310',
            reason: invoice.rejectionReason,
          })
        if (status === 'PENDING')
          fail(502, 'National API unavailable', { invoiceId: invoice.id })
        return { status: 201, data: invoice }
      },
    ],
    [
      'GET',
      /^\/invoices\/(?<id>[^/]+)\/(?<kind>pdf|xml)$/,
      ({ params }) => {
        const invoice = findInvoice(params.id)
        if (!invoice.numeroNfse) fail(404, 'Invoice was not issued')
        const isPdf = params.kind === 'pdf'
        const content =
          isPdf ?
            `%PDF-1.4\n% DANFSe simulado da NFS-e ${invoice.numeroNfse}\n%%EOF`
          : `<?xml version="1.0" encoding="UTF-8"?><NFSe><numero>${invoice.numeroNfse}</numero></NFSe>`
        const type = isPdf ? 'application/pdf' : 'application/xml'
        return {
          status: 200,
          data: new Blob([content], { type }),
          headers: { 'content-type': type },
        }
      },
    ],
    [
      'GET',
      /^\/invoices\/(?<id>[^/]+)$/,
      ({ params }) => ({ status: 200, data: findInvoice(params.id) }),
    ],
    [
      'POST',
      /^\/invoices\/(?<id>[^/]+)\/cancel$/,
      ({ params, body }) => {
        const invoice = findInvoice(params.id)
        const motivo = String(asRecord(body).motivo ?? '')
        if (motivo.length < 15 || motivo.length > 255)
          fail(400, 'Validation failed', [
            'motivo must be between 15 and 255 characters',
          ])
        if (invoice.status !== 'ISSUED')
          fail(409, 'Only issued invoices can be cancelled')
        const at = new Date(now()).toISOString()
        Object.assign(invoice, {
          status: 'CANCELLED',
          cancelledAt: at,
          cancelReason: motivo,
          updatedAt: at,
        })
        return { status: 200, data: invoice }
      },
    ],
    [
      'POST',
      /^\/customers$/,
      ({ body }) => {
        requireActivePlan()
        const input = asRecord(body)
        const documento = String(input.documento ?? '').toUpperCase()
        checkDocument(documento, 'documento')
        if (db.customers.some((c) => c.documento === documento))
          fail(409, 'Customer document already registered')
        const at = new Date(now()).toISOString()
        const customer = {
          id: uuid(),
          documento,
          nome: String(input.nome ?? ''),
          email: typeof input.email === 'string' ? input.email : null,
          telefone: typeof input.telefone === 'string' ? input.telefone : null,
          createdAt: at,
          updatedAt: at,
        }
        db.customers.push(customer)
        return { status: 201, data: customer }
      },
    ],
    [
      'PATCH',
      /^\/customers\/(?<id>[^/]+)$/,
      ({ params, body }) => {
        requireActivePlan()
        const customer = findCustomer(params.id)
        const input = asRecord(body)
        if (input.documento === null || input.nome === null)
          fail(400, 'Validation failed', ['documento and nome cannot be null'])
        if (typeof input.documento === 'string') {
          checkDocument(input.documento, 'documento')
          if (
            db.customers.some(
              (c) => c.documento === input.documento && c.id !== customer.id
            )
          )
            fail(409, 'Customer document already registered')
          customer.documento = input.documento
        }
        if (typeof input.nome === 'string') customer.nome = input.nome
        // null limpa; ausente não muda (mesmo contrato do back).
        if ('email' in input)
          customer.email = typeof input.email === 'string' ? input.email : null
        if ('telefone' in input)
          customer.telefone =
            typeof input.telefone === 'string' ? input.telefone : null
        customer.updatedAt = new Date(now()).toISOString()
        return { status: 200, data: customer }
      },
    ],
    [
      'DELETE',
      /^\/customers\/(?<id>[^/]+)$/,
      ({ params }) => {
        requireActivePlan()
        const customer = findCustomer(params.id)
        db.customers = db.customers.filter((c) => c.id !== customer.id)
        db.invoices.forEach((i) => {
          if (i.customerId === customer.id) i.customerId = null
        })
        return { status: 204 }
      },
    ],
    [
      'GET',
      /^\/customers$/,
      ({ query }) => {
        requireCompany()
        const search = query.search?.trim().toLowerCase()
        const items = db.customers
          .filter(
            (c) =>
              !search ||
              c.nome.toLowerCase().includes(search) ||
              c.documento.toLowerCase().startsWith(search)
          )
          .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
        return { status: 200, data: paginate(items, query) }
      },
    ],
    // Consultas públicas: funcionam sem empresa e com teste vencido.
    [
      'GET',
      /^\/lookup\/cnpj$/,
      ({ query }) => {
        // v0.8.0: aceita máscara, letras e minúsculas.
        const cnpj = (query.cnpj ?? '').toUpperCase().replace(/[\s./-]/g, '')
        if (!isValidCnpj(cnpj))
          fail(400, 'Validation failed', ['cnpj must be a valid CNPJ'])
        if (cnpj === UNAVAILABLE_CNPJ) fail(503, 'BrasilAPI unavailable')
        const found = CNPJ_REGISTRY[cnpj] ?? fail(404, 'CNPJ not found')
        return { status: 200, data: found }
      },
    ],
    [
      'GET',
      /^\/lookup\/municipios$/,
      ({ query }) => {
        const uf = (query.uf ?? '').toUpperCase()
        if (uf === UNAVAILABLE_UF) fail(503, 'BrasilAPI unavailable')
        const municipios = MUNICIPALITIES[uf] ?? fail(400, 'Invalid UF')
        return { status: 200, data: { uf, municipios } }
      },
    ],
    [
      'GET',
      /^\/alerts$/,
      () => {
        requireCompany()
        return { status: 200, data: { alerts: computeAlerts(db, now()) } }
      },
    ],
  ]

  return async (config: InternalAxiosRequestConfig) => {
    const method = (config.method ?? 'get').toUpperCase()
    const path = (config.url ?? '').split('?')[0] ?? ''
    const delay = latency(method, path)
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay))

    const requestId = uuid()
    const respond = (result: Result): AxiosResponse => ({
      status: result.status,
      statusText: '',
      // Cópia, como numa rede de verdade: a tela nunca segura objetos do banco.
      data:
        result.data instanceof Blob ? result.data : structuredClone(result.data),
      headers: new AxiosHeaders({ 'x-request-id': requestId, ...result.headers }),
      config,
      request: {},
    })

    const query: Params = {}
    Object.entries(asRecord(config.params)).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '')
        query[key] = String(value)
    })
    const body =
      typeof config.data === 'string' ?
        (JSON.parse(config.data) as unknown)
      : (config.data as unknown)

    for (const [routeMethod, pattern, handler] of routes) {
      const match = routeMethod === method ? pattern.exec(path) : null
      if (!match) continue
      try {
        const result = handler({ params: { ...match.groups }, query, body })
        onChange(db)
        return respond(result)
      } catch (error) {
        if (!(error instanceof HttpFailure)) throw error
        onChange(db)
        const errorBody: ApiErrorResponse = {
          statusCode: error.status,
          message: error.message,
          ...(error.details !== undefined && { details: error.details }),
          requestId,
        }
        throw new AxiosError(
          error.message,
          error.status >= 500 ? 'ERR_BAD_RESPONSE' : 'ERR_BAD_REQUEST',
          config,
          {},
          respond({ status: error.status, data: errorBody })
        )
      }
    }
    throw new AxiosError(
      `Sem mock para ${method} ${path}`,
      'ERR_BAD_REQUEST',
      config,
      {},
      respond({
        status: 404,
        data: { statusCode: 404, message: `Cannot ${method} ${path}`, requestId },
      })
    )
  }
}
