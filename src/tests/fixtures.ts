import type { CompanyAlert } from '@/features/alerts/types/alerts-types'
import type { Company } from '@/features/company/types/company-types'
import type { Customer } from '@/features/customers/types/customers-types'
import type {
  Invoice,
  InvoiceStatus,
  InvoiceSummary,
} from '@/features/invoices/types/invoices-types'
import type { Paginated } from '@/types/api-response-types'
import { apiError, type StubRequest, type StubRoutes } from './api-stub'
import { lookupRoutes } from './fixtures-lookup'

/**
 * Dados de exemplo para os testes, no formato que a API real devolve. São só
 * valores: quem decide a resposta de cada chamada é o próprio teste.
 */
const DAY = 86_400_000
export const daysFromNow = (days: number) =>
  new Date(Date.now() + days * DAY).toISOString()

export function makeCompany(overrides: Partial<Company> = {}): Company {
  return {
    id: 'company-1',
    cnpj: '45723174000110',
    razaoSocial: 'Ana Lima Design MEI',
    inscricaoMunicipal: '1234567',
    codigoMunicipio: '3550308',
    email: 'ana@studioanalima.com',
    telefone: '11987654321',
    hasCertificate: true,
    certificateExpiry: daysFromNow(24),
    plan: 'TRIAL',
    trialEndsAt: daysFromNow(4),
    createdAt: daysFromNow(-26),
    updatedAt: daysFromNow(-26),
    ...overrides,
  }
}

const CUSTOMER_ROWS: [string, string, string | null][] = [
  ['11444777000161', 'Padaria Pão Dourado', 'financeiro@paodourado.com.br'],
  ['52998224725', 'Ana Paula Ribeiro', 'ana.ribeiro@gmail.com'],
  ['19131243000197', 'Studio Ana Lima', 'contato@studioanalima.com'],
  ['39053344705', 'Marcos Vinícius Souza', null],
  ['04252011000110', 'Clínica Bem Viver', 'adm@bemviver.med.br'],
  ['11222333000181', 'Oficina do Zé Ltda', null],
  ['7K3MP9Q2000A09', 'Agência Kappa Digital', 'contato@kappa.digital'],
]

export function makeCustomer(overrides: Partial<Customer> = {}): Customer {
  return {
    id: 'customer-1',
    documento: '11444777000161',
    nome: 'Padaria Pão Dourado',
    email: 'financeiro@paodourado.com.br',
    telefone: null,
    createdAt: daysFromNow(-25),
    updatedAt: daysFromNow(-25),
    ...overrides,
  }
}

/** Sete clientes, em ordem de nome como a API devolve. */
export const CUSTOMERS: Customer[] = CUSTOMER_ROWS.map(
  ([documento, nome, email], i) =>
    makeCustomer({
      id: `customer-${i + 1}`,
      documento,
      nome,
      email,
      createdAt: daysFromNow(-25 + i),
      updatedAt: daysFromNow(-25 + i),
    })
).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

export function makeInvoice(overrides: Partial<Invoice> = {}): Invoice {
  const status = overrides.status ?? 'ISSUED'
  const numero = overrides.dpsNumero ?? 1
  const issued = status === 'ISSUED' || status === 'CANCELLED'
  const createdAt = overrides.createdAt ?? daysFromNow(-1)
  return {
    id: `invoice-${numero}`,
    companyId: 'company-1',
    status,
    dpsNumero: numero,
    dpsSerie: '1',
    customerId: null,
    tomadorDocumento: '11444777000161',
    tomadorNome: 'Padaria Pão Dourado',
    tomadorEmail: 'financeiro@paodourado.com.br',
    descricao: 'Criação de identidade visual',
    valor: '1250.00',
    codigoTributacao: '01.01.01',
    chaveAcesso:
      issued ?
        `3550308245723174000110${String(numero).padStart(13, '0')}000000000000000`.slice(
          0,
          50
        )
      : null,
    numeroNfse: issued ? String(numero) : null,
    rejectionReason:
      status === 'REJECTED' ?
        'E0310: código de tributação não permitido para o município do prestador.'
      : null,
    cancelledAt: status === 'CANCELLED' ? createdAt : null,
    cancelReason:
      status === 'CANCELLED' ?
        'Serviço não foi prestado, cliente desistiu.'
      : null,
    createdAt,
    updatedAt: createdAt,
    ...overrides,
  }
}

const SERVICES: [string, string, number][] = [
  ['Criação de identidade visual', '01.01.01', 1250],
  ['Manutenção de site institucional (mensal)', '01.07.01', 380],
  ['Consultoria em marketing digital', '17.01.01', 900],
  ['Gestão de redes sociais (mensal)', '17.06.01', 650],
  ['Desenvolvimento de landing page', '01.01.01', 2100],
  ['Fotografia de produtos', '13.03.01', 540],
]
const STATUS_CYCLE: InvoiceStatus[] = [
  'ISSUED',
  'ISSUED',
  'ISSUED',
  'REJECTED',
  'ISSUED',
  'CANCELLED',
  'ISSUED',
  'ISSUED',
]

/**
 * 22 notas, da mais nova para a mais velha: 1 aguardando, 3 rejeitadas,
 * 2 canceladas e o resto emitidas.
 */
export const INVOICES: Invoice[] = Array.from({ length: 22 }, (_, i) => {
  const customer = CUSTOMERS[i % CUSTOMERS.length]!
  const [descricao, codigoTributacao, base] = SERVICES[i % SERVICES.length]!
  return makeInvoice({
    dpsNumero: 22 - i,
    status: i === 0 ? 'PENDING' : STATUS_CYCLE[i % STATUS_CYCLE.length]!,
    customerId: customer.id,
    tomadorDocumento: customer.documento,
    tomadorNome: customer.nome,
    tomadorEmail: customer.email,
    descricao,
    codigoTributacao,
    valor: (base + (i % 3) * 50).toFixed(2),
    createdAt: daysFromNow(-(i * 5 + 1)),
  })
})

export function page<T>(
  items: T[],
  { page: current = 1, limit = 20 }: { page?: number; limit?: number } = {}
): Paginated<T> {
  return {
    data: items.slice((current - 1) * limit, current * limit),
    page: current,
    limit,
    total: items.length,
  }
}

export function makeSummary(
  overrides: Partial<InvoiceSummary> = {}
): InvoiceSummary {
  const start = new Date()
  return {
    month: {
      count: 3,
      total: '3010.00',
      start: new Date(start.getFullYear(), start.getMonth(), 1).toISOString(),
    },
    year: {
      count: 14,
      total: '14280.00',
      start: new Date(start.getFullYear(), 0, 1).toISOString(),
    },
    byStatus: { PENDING: 1, ISSUED: 16, REJECTED: 3, CANCELLED: 2 },
    annualLimit: '81000.00',
    annualUsagePct: 17.6,
    ...overrides,
  }
}

export const ALERTS: CompanyAlert[] = [
  {
    code: 'CERTIFICATE_EXPIRING',
    severity: 'warning',
    message: 'Seu certificado digital vence em 24 dias.',
    data: { expiresAt: daysFromNow(24), daysLeft: 24 },
  },
  {
    code: 'TRIAL_ENDING',
    severity: 'warning',
    message: 'Seu período de teste termina em 4 dias.',
    data: { trialEndsAt: daysFromNow(4), daysLeft: 4 },
  },
]

/**
 * Respostas de uma conta com empresa, certificado, clientes e notas: o que
 * as telas pedem ao abrir. Cada teste sobrescreve o que precisar.
 */
export function accountRoutes(overrides: StubRoutes = {}): StubRoutes {
  return {
    ...lookupRoutes(),
    'GET /companies/me': makeCompany(),
    'GET /alerts': { alerts: ALERTS },
    'GET /invoices/summary': makeSummary(),
    'GET /invoices': ({ query }: StubRequest) =>
      page(INVOICES, {
        page: Number(query.page ?? 1),
        limit: Number(query.limit ?? 20),
      }),
    'GET /invoices/:id': ({ params }: StubRequest) =>
      INVOICES.find((i) => i.id === params.id) ??
      apiError(404, 'Invoice not found'),
    'GET /customers': ({ query }: StubRequest) =>
      page(CUSTOMERS, {
        page: Number(query.page ?? 1),
        limit: Number(query.limit ?? 20),
      }),
    ...overrides,
  }
}
