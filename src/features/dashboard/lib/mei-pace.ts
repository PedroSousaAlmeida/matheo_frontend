export interface MeiPace {
  /** Fração do ano já passada (0–1). */
  yearElapsed: number
  /** Faturamento estimado no fim do ano, mantendo o ritmo atual. */
  projected: number
  /** Mês (0–11) em que o teto seria atingido, se for no ano corrente. */
  limitMonth: number | null
}

/** Projeta o fechamento do ano a partir do que já foi faturado até hoje. */
export function meiPace(total: number, limit: number, now = new Date()): MeiPace {
  const year = now.getFullYear()
  const start = new Date(year, 0, 1).getTime()
  const end = new Date(year + 1, 0, 1).getTime()
  const yearElapsed = Math.min(
    1,
    Math.max(0, (now.getTime() - start) / (end - start))
  )
  const projected = yearElapsed > 0 ? total / yearElapsed : total
  let limitMonth: number | null = null
  if (projected > limit && total > 0) {
    const reachAt = start + (limit / projected) * (end - start)
    limitMonth = new Date(reachAt).getMonth()
  }
  return { yearElapsed, projected, limitMonth }
}
