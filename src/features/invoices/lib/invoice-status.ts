import type { InvoiceStatus } from '../types/invoices-types'

export const STATUS_LABEL: Record<InvoiceStatus, string> = {
  ISSUED: 'Emitida',
  PENDING: 'Aguardando',
  REJECTED: 'Rejeitada',
  CANCELLED: 'Cancelada',
}

export const STATUS_OPTIONS: InvoiceStatus[] = [
  'ISSUED',
  'PENDING',
  'REJECTED',
  'CANCELLED',
]

/** Limites do mês (fuso -03:00) no formato que o filtro `from`/`to` espera. */
export function monthRange(year: number, monthIndex: number) {
  const from = new Date(Date.UTC(year, monthIndex, 1, 3, 0, 0))
  const to = new Date(Date.UTC(year, monthIndex + 1, 1, 2, 59, 59))
  return { from: from.toISOString(), to: to.toISOString() }
}
