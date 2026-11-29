import type { CompanyAlert } from '@/features/alerts/types/alerts-types'
import type { Company } from '@/features/company/types/company-types'
import type { Customer } from '@/features/customers/types/customers-types'
import type {
  Invoice,
  InvoiceStatus,
} from '@/features/invoices/types/invoices-types'

/** Estado em memória da API falsa (persistido no localStorage do navegador). */
export interface MockDb {
  company: Company | null
  customers: Customer[]
  invoices: Invoice[]
}

export type Scenario = 'novo' | 'completo'

const STORAGE_KEY = 'matheo-mocks-v1'
const DAY = 86_400_000

export const uuid = () => crypto.randomUUID()

const iso = (offsetDays: number, now: number) =>
  new Date(now + offsetDays * DAY).toISOString()

const CUSTOMERS: [string, string, string | null][] = [
  ['11444777000161', 'Padaria Pão Dourado', 'financeiro@paodourado.com.br'],
  ['52998224725', 'Ana Paula Ribeiro', 'ana.ribeiro@gmail.com'],
  ['19131243000197', 'Studio Ana Lima', 'contato@studioanalima.com'],
  ['39053344705', 'Marcos Vinícius Souza', null],
  ['04252011000110', 'Clínica Bem Viver', 'adm@bemviver.med.br'],
  ['11222333000181', 'Oficina do Zé Ltda', null],
  ['7K3MP9Q2000A09', 'Agência Kappa Digital', 'contato@kappa.digital'],
]

const SERVICES: [string, string, number][] = [
  ['Criação de identidade visual', '01.01.01', 1250],
  ['Manutenção de site institucional (mensal)', '01.07.01', 380],
  ['Consultoria em marketing digital', '17.01.01', 900],
  ['Gestão de redes sociais (mensal)', '17.06.01', 650],
  ['Desenvolvimento de landing page', '01.01.01', 2100],
  ['Fotografia de produtos', '13.03.01', 540],
]

export function seed(scenario: Scenario, now = Date.now()): MockDb {
  if (scenario === 'novo') return { company: null, customers: [], invoices: [] }

  const company: Company = {
    id: uuid(),
    cnpj: '45723174000110',
    razaoSocial: 'Ana Lima Design MEI',
    inscricaoMunicipal: '1234567',
    codigoMunicipio: '3550308',
    email: 'ana@studioanalima.com',
    telefone: '11987654321',
    hasCertificate: true,
    certificateExpiry: iso(24, now),
    plan: 'TRIAL',
    trialEndsAt: iso(4, now),
    createdAt: iso(-26, now),
    updatedAt: iso(-26, now),
  }
  const customers: Customer[] = CUSTOMERS.map(([documento, nome, email], i) => ({
    id: uuid(),
    documento,
    nome,
    email,
    telefone: null,
    createdAt: iso(-25 + i, now),
    updatedAt: iso(-25 + i, now),
  }))

  const statuses: InvoiceStatus[] = [
    'ISSUED',
    'ISSUED',
    'ISSUED',
    'REJECTED',
    'ISSUED',
    'CANCELLED',
    'ISSUED',
    'ISSUED',
  ]
  const invoices: Invoice[] = Array.from({ length: 22 }, (_, i) => {
    const customer = customers[i % customers.length]!
    const [descricao, codigoTributacao, base] = SERVICES[i % SERVICES.length]!
    const status: InvoiceStatus =
      i === 0 ? 'PENDING' : statuses[i % statuses.length]!
    const createdAt = iso(-(i * 5 + 1), now)
    return buildInvoice({
      companyId: company.id,
      numero: 22 - i,
      status,
      customer,
      descricao,
      codigoTributacao,
      valor: base + (i % 3) * 50,
      createdAt,
    })
  })
  return { company, customers, invoices }
}

export function buildInvoice(input: {
  companyId: string
  numero: number
  status: InvoiceStatus
  customer?: Customer
  tomadorDocumento?: string
  tomadorNome?: string
  tomadorEmail?: string | null
  descricao: string
  codigoTributacao: string
  valor: number
  createdAt: string
}): Invoice {
  const issued = input.status === 'ISSUED' || input.status === 'CANCELLED'
  return {
    id: uuid(),
    companyId: input.companyId,
    status: input.status,
    dpsNumero: input.numero,
    dpsSerie: '1',
    customerId: input.customer?.id ?? null,
    tomadorDocumento: input.customer?.documento ?? input.tomadorDocumento ?? '',
    tomadorNome: input.customer?.nome ?? input.tomadorNome ?? '',
    tomadorEmail: input.customer?.email ?? input.tomadorEmail ?? null,
    descricao: input.descricao,
    valor: input.valor.toFixed(2),
    codigoTributacao: input.codigoTributacao,
    chaveAcesso:
      issued ?
        `3550308245723174000110${String(input.numero).padStart(13, '0')}000000000000000`.slice(
          0,
          50
        )
      : null,
    numeroNfse: issued ? String(input.numero) : null,
    rejectionReason:
      input.status === 'REJECTED' ?
        'E0310: código de tributação não permitido para o município do prestador.'
      : null,
    cancelledAt: input.status === 'CANCELLED' ? input.createdAt : null,
    cancelReason:
      input.status === 'CANCELLED' ?
        'Serviço não foi prestado, cliente desistiu.'
      : null,
    createdAt: input.createdAt,
    updatedAt: input.createdAt,
  }
}

/** Mesma regra do back (GET /alerts): critical → warning → info. */
export function computeAlerts(db: MockDb, now = Date.now()): CompanyAlert[] {
  const alerts: CompanyAlert[] = []
  const { company } = db
  if (!company) return alerts
  const daysLeft = (date: string) =>
    Math.ceil((new Date(date).getTime() - now) / DAY)

  if (!company.hasCertificate)
    alerts.push({
      code: 'CERTIFICATE_MISSING',
      severity: 'warning',
      message: 'Cadastre seu certificado digital A1 para emitir notas.',
    })
  else if (company.certificateExpiry) {
    const left = daysLeft(company.certificateExpiry)
    if (left <= 0)
      alerts.push({
        code: 'CERTIFICATE_EXPIRED',
        severity: 'critical',
        message:
          'Seu certificado digital venceu. Envie um novo para voltar a emitir.',
        data: { expiredAt: company.certificateExpiry },
      })
    else if (left <= 30)
      alerts.push({
        code: 'CERTIFICATE_EXPIRING',
        severity: 'warning',
        message: `Seu certificado digital vence em ${left} dia${left === 1 ? '' : 's'}.`,
        data: { expiresAt: company.certificateExpiry, daysLeft: left },
      })
  }
  if (company.plan === 'TRIAL') {
    const left = daysLeft(company.trialEndsAt)
    if (left <= 0)
      alerts.push({
        code: 'TRIAL_EXPIRED',
        severity: 'critical',
        message: 'Seu período de teste terminou.',
        data: { trialEndsAt: company.trialEndsAt },
      })
    else if (left <= 5)
      alerts.push({
        code: 'TRIAL_ENDING',
        severity: 'warning',
        message: `Seu período de teste termina em ${left} dia${left === 1 ? '' : 's'}.`,
        data: { trialEndsAt: company.trialEndsAt, daysLeft: left },
      })
  }
  const stuck = db.invoices.filter(
    (i) =>
      i.status === 'PENDING' &&
      now - new Date(i.createdAt).getTime() > 10 * 60_000
  ).length
  if (stuck)
    alerts.push({
      code: 'INVOICES_PENDING',
      severity: 'warning',
      message: `${stuck} nota${stuck === 1 ? '' : 's'} aguardando confirmação do fisco.`,
      data: { count: stuck },
    })
  const order = { critical: 0, warning: 1, info: 2 }
  return alerts.sort((a, b) => order[a.severity] - order[b.severity])
}

export function loadDb(storage: Storage, scenario?: Scenario): MockDb {
  if (scenario) {
    const fresh = seed(scenario)
    saveDb(storage, fresh)
    return fresh
  }
  const raw = storage.getItem(STORAGE_KEY)
  if (raw) {
    try {
      return JSON.parse(raw) as MockDb
    } catch {
      // estado corrompido: recomeça do cenário completo
    }
  }
  return loadDb(storage, 'completo')
}

export function saveDb(storage: Storage, db: MockDb) {
  storage.setItem(STORAGE_KEY, JSON.stringify(db))
}
