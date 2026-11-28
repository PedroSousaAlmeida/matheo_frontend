import { describe, expect, it } from 'vitest'
import { meiPace } from './mei-pace'

describe('meiPace', () => {
  it('projeta o fim do ano mantendo o ritmo', () => {
    const pace = meiPace(40500, 81000, new Date(2026, 6, 2, 12))
    expect(pace.yearElapsed).toBeCloseTo(0.5, 1)
    expect(pace.projected).toBeCloseTo(81000, -3)
  })

  it('aponta o mês em que o teto seria passado', () => {
    const pace = meiPace(60000, 81000, new Date(2026, 5, 30))
    expect(pace.limitMonth).toBe(8)
  })

  it('sem faturamento não há mês de estouro', () => {
    const pace = meiPace(0, 81000, new Date(2026, 0, 1))
    expect(pace.projected).toBe(0)
    expect(pace.limitMonth).toBeNull()
  })
})
