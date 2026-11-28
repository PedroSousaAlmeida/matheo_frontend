import { cn } from '@/lib/utils/cn'
import { STATUS_LABEL } from '../lib/invoice-status'
import type { InvoiceStatus } from '../types/invoices-types'

/** Cada situação é um carimbo: borda e fundo na tinta da própria cor. */
const STYLES: Record<InvoiceStatus, string> = {
  ISSUED: 'text-success',
  PENDING: 'text-warning',
  REJECTED: 'text-destructive',
  CANCELLED: 'text-muted-foreground [&>span:last-child]:line-through',
}

export function StatusBadge({
  status,
  className,
}: {
  status: InvoiceStatus
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[5px] border border-current/30 bg-current/8 px-2 py-0.5 text-xs font-semibold whitespace-nowrap',
        STYLES[status],
        className
      )}
    >
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full bg-current"
      />
      <span>{STATUS_LABEL[status]}</span>
    </span>
  )
}
