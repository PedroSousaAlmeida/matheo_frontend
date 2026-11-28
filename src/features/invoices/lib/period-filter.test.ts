import { describe, expect, it } from 'vitest'
import { monthRange } from './invoice-status'
import { isPeriodKey, periodRange } from './period-filter'

describe('períodos', () => {
  it('mês no fuso -03:00', () => {
    expect(monthRange(2026, 8)).toEqual({
      from: '2026-09-01T03:00:00.000Z',
      to: '2026-10-01T02:59:59.000Z',
    })
  })

  it('converte cada período em from/to', () => {
    const now = new Date(2026, 10, 15)
    expect(periodRange('this-month', now).from).toBe('2026-11-01T03:00:00.000Z')
    expect(periodRange('last-month', now).from).toBe('2026-10-01T03:00:00.000Z')
    expect(periodRange('this-year', now)).toEqual({
      from: '2026-01-01T03:00:00.000Z',
      to: '2027-01-01T02:59:59.000Z',
    })
    expect(periodRange('all', now)).toEqual({})
  })

  it('reconhece só períodos válidos', () => {
    expect(isPeriodKey('this-year')).toBe(true)
    expect(isPeriodKey('ontem')).toBe(false)
    expect(isPeriodKey(null)).toBe(false)
  })
})
