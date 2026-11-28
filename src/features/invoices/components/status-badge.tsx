import { cn } from '@/lib/utils/cn'
import { STATUS_LABEL } from '../lib/invoice-status'
import type { InvoiceStatus } from '../types/invoices-types'

const STYLES: Record<InvoiceStatus, string> = {
  ISSUED: 'bg-success/12 text-success',
  PENDING: 'bg-warning/14 text-warning',
  REJECTED: 'bg-destructive/10 text-destructive',
  CANCELLED: 'bg-muted text-muted-foreground line-through decoration-1',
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
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        STYLES[status],
        className
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  )
}
