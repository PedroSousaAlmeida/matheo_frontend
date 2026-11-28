import { cn } from '@/lib/utils/cn'
import { formatCurrency } from '@/lib/utils/format'
import { meiPace } from '../lib/mei-pace'

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

/**
 * O medidor do teto anual do MEI: quanto já foi faturado, onde o ano está e
 * para onde o ritmo atual leva. É o número que mais preocupa quem é MEI.
 */
export function MeiLimitCard({
  total,
  limit,
  now = new Date(),
}: {
  total: number
  limit: number
  now?: Date
}) {
  const used = limit > 0 ? Math.min(1, total / limit) : 0
  const { yearElapsed, projected, limitMonth } = meiPace(total, limit, now)
  const passed = limit > 0 && total >= limit
  const over = passed || limitMonth !== null
  const near = !over && used >= 0.8

  return (
    <section
      aria-labelledby="mei-limit-title"
      className="rounded-2xl border bg-card p-6 sm:p-8"
    >
      <h2
        id="mei-limit-title"
        className="text-lg font-semibold"
      >
        Teto do MEI em {now.getFullYear()}
      </h2>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-display text-4xl font-bold tabular-nums sm:text-5xl">
          {formatCurrency(total)}
        </span>
        <span className="text-muted-foreground tabular-nums">
          de {formatCurrency(limit)}
        </span>
      </p>

      <div className="relative mt-8 mb-2">
        <div
          role="meter"
          aria-label="Uso do teto anual"
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={total}
          aria-valuetext={`${Math.round(used * 100)}% do teto`}
          className="h-4 overflow-hidden rounded-full bg-brand-soft ring-1 ring-brand-tint/70 ring-inset"
        >
          <div
            className={cn(
              'h-full rounded-full transition-[width] duration-700',
              over || near ? 'bg-warning' : 'bg-primary'
            )}
            style={{ width: `${used * 100}%` }}
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute -top-2 -bottom-2 w-0.5 rounded-full bg-foreground/70"
          style={{ left: `${yearElapsed * 100}%` }}
        />
        <span
          aria-hidden="true"
          className="absolute top-6 -translate-x-1/2 text-xs whitespace-nowrap text-muted-foreground"
          style={{ left: `${Math.min(92, Math.max(8, yearElapsed * 100))}%` }}
        >
          hoje
        </span>
      </div>

      <p className="mt-8 max-w-prose text-sm text-muted-foreground">
        {passed ?
          <span className="font-medium text-warning">
            Você já passou do teto de {formatCurrency(limit)} este ano. Fale com
            seu contador sobre o desenquadramento do MEI.
          </span>
        : over ?
          <>
            <span className="font-medium text-warning">
              No ritmo atual, você passa do teto em {MONTHS[limitMonth ?? 0]}.
            </span>{' '}
            A projeção para o ano é de {formatCurrency(projected)}. Vale conversar
            com seu contador.
          </>
        : <>
            Você usou {Math.round(used * 100)}% do teto. Mantendo o ritmo, fecha o
            ano com cerca de {formatCurrency(projected)}.
          </>
        }
      </p>
    </section>
  )
}
