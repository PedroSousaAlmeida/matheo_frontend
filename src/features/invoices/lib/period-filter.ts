import { monthRange } from './invoice-status'

export type PeriodKey = 'this-month' | 'last-month' | 'this-year' | 'all'

export const PERIOD_LABEL: Record<PeriodKey, string> = {
  'this-month': 'Este mês',
  'last-month': 'Mês passado',
  'this-year': 'Este ano',
  all: 'Todo o período',
}

export const isPeriodKey = (value: string | null): value is PeriodKey =>
  value !== null && Object.hasOwn(PERIOD_LABEL, value)

/** Ano e mês (0–11) de hoje no calendário fiscal de São Paulo. */
export function saoPauloYearMonth(now: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(now)
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return { year: part('year'), month: part('month') - 1 }
}

/** Converte o período escolhido no `from`/`to` da API (fuso -03:00). */
export function periodRange(
  period: PeriodKey,
  now = new Date()
): { from?: string; to?: string } {
  const { year, month } = saoPauloYearMonth(now)
  if (period === 'this-month') return monthRange(year, month)
  if (period === 'last-month') return monthRange(year, month - 1)
  if (period === 'this-year')
    return {
      from: monthRange(year, 0).from,
      to: monthRange(year, 11).to,
    }
  return {}
}
