import { Check, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { formatCurrency, formatDate, formatDocument } from '@/lib/utils/format'
import type { InvoiceStatus } from '../types/invoices-types'
import { StatusBadge } from './status-badge'

export type ReceiptState = 'draft' | 'sending' | InvoiceStatus

export interface ReceiptData {
  numero?: string | null
  tomadorNome: string
  tomadorDocumento: string
  descricao: string
  valor: number | string
  codigoTributacao: string
  date: string
}

function Line({
  label,
  value,
  placeholder,
}: {
  label: string
  value: string
  placeholder: string
}) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p
        className={cn(
          'font-medium break-words',
          !value && 'text-muted-foreground/60'
        )}
      >
        {value || placeholder}
      </p>
    </div>
  )
}

/**
 * A nota como papel de recibo: prévia ao vivo durante a emissão e
 * comprovante depois. É o elemento de marca do produto.
 */
export function InvoiceReceipt({
  data,
  state,
  className,
}: {
  data: ReceiptData
  state: ReceiptState
  className?: string
}) {
  const amount = Number(data.valor) || 0
  return (
    <figure
      aria-label="Prévia da nota"
      className={cn('w-full', className)}
    >
      <div className="rounded-t-xl bg-card px-6 pt-6 pb-5 text-card-foreground shadow-[0_24px_48px_-28px_rgb(122_53_16/0.45)] ring-1 ring-border/60">
        <div className="flex items-baseline justify-between gap-4 text-xs text-muted-foreground">
          <span>
            {data.numero ? `NFS-e nº ${data.numero.padStart(6, '0')}` : 'NFS-e'}
          </span>
          <span>{formatDate(data.date)}</span>
        </div>
        <div className="mt-5 space-y-3">
          <Line
            label="Tomador"
            value={data.tomadorNome}
            placeholder="Nome do cliente"
          />
          {data.tomadorDocumento && (
            <p className="-mt-2 text-sm text-muted-foreground tabular-nums">
              {formatDocument(data.tomadorDocumento)}
            </p>
          )}
          <Line
            label="Serviço"
            value={data.descricao}
            placeholder="O que você fez"
          />
          {data.codigoTributacao && (
            <p className="-mt-2 text-sm text-muted-foreground tabular-nums">
              Código {data.codigoTributacao}
            </p>
          )}
        </div>
        <div className="mt-5 border-t border-dashed pt-4">
          <p className="text-sm text-muted-foreground">Valor</p>
          <p className="font-display text-3xl font-bold tabular-nums">
            {formatCurrency(amount)}
          </p>
        </div>
        <div className="mt-4 min-h-7">
          {state === 'draft' && (
            <span className="text-sm text-muted-foreground">Rascunho</span>
          )}
          {state === 'sending' && (
            <span className="inline-flex items-center gap-2 text-sm font-medium text-brand-strong">
              <Loader2 className="size-4 animate-spin" />
              Enviando para a Receita…
            </span>
          )}
          {state === 'ISSUED' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success/12 px-3 py-1 text-sm font-medium text-success motion-safe:animate-in motion-safe:zoom-in-95">
              <Check
                className="size-4"
                strokeWidth={2.5}
              />
              Emitida
            </span>
          )}
          {(state === 'PENDING' ||
            state === 'REJECTED' ||
            state === 'CANCELLED') && (
            <StatusBadge
              status={state}
              className="px-3 py-1 text-sm"
            />
          )}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="h-3 bg-[radial-gradient(circle_at_8px_0,var(--card)_7px,transparent_7.5px)] bg-size-[16px_12px] bg-repeat-x drop-shadow-[0_1px_0_var(--border)]"
      />
    </figure>
  )
}
