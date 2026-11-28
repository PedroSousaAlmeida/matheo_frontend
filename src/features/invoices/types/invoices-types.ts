export type InvoiceStatus = 'PENDING' | 'ISSUED' | 'REJECTED' | 'CANCELLED'

export interface Invoice {
  id: string
  companyId: string
  status: InvoiceStatus
  dpsNumero: number
  dpsSerie: string
  customerId: string | null
  tomadorDocumento: string
  tomadorNome: string
  tomadorEmail: string | null
  descricao: string
  /** Decimal com 2 casas, ex.: "150.00". */
  valor: string
  codigoTributacao: string
  chaveAcesso: string | null
  numeroNfse: string | null
  rejectionReason: string | null
  cancelledAt: string | null
  cancelReason: string | null
  createdAt: string
  updatedAt: string
}

interface InvoiceServiceFields {
  descricao: string
  valor: number
  codigoTributacao: string
}

/** Tomador é um cliente salvo OU dados soltos, nunca os dois. */
export type CreateInvoicePayload = InvoiceServiceFields &
  (
    | { customerId: string }
    | {
        tomadorDocumento: string
        tomadorNome: string
        tomadorEmail?: string
        saveCustomer?: boolean
      }
  )

export interface InvoiceListParams {
  status?: InvoiceStatus
  search?: string
  from?: string
  to?: string
  page?: number
  limit?: number
}

export interface PeriodTotals {
  count: number
  total: string
  start: string
}

export interface InvoiceSummary {
  month: PeriodTotals
  year: PeriodTotals
  byStatus: Record<InvoiceStatus, number>
  annualLimit: string
  annualUsagePct: number
}

export interface CancelInvoicePayload {
  id: string
  motivo: string
}
