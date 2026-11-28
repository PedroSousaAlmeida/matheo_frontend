import { ArrowLeft, Download, FileCode2, RotateCcw } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Notice } from '@/components/_shared/notice'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { isNotFound, isUnauthorized } from '@/lib/utils/http-status'
import {
  formatCurrency,
  formatDateTime,
  formatDocument,
} from '@/lib/utils/format'
import { CancelInvoiceDialog } from '../components/cancel-invoice-dialog'
import { StatusBadge } from '../components/status-badge'
import { useDownloadInvoice, useInvoice } from '../hooks/invoices-hooks'
import type { Invoice } from '../types/invoices-types'

function Field({
  label,
  children,
  wide,
}: {
  label: string
  children: React.ReactNode
  wide?: boolean
}) {
  return (
    <div className={wide ? 'sm:col-span-2' : undefined}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words">{children}</dd>
    </div>
  )
}

function Actions({ invoice }: { invoice: Invoice }) {
  const { download } = useDownloadInvoice()
  const hasFiles = invoice.status === 'ISSUED' || invoice.status === 'CANCELLED'
  return (
    <div className="flex flex-wrap gap-3">
      {hasFiles && (
        <>
          <Button onClick={() => download(invoice.id, 'pdf')}>
            <Download /> Baixar PDF
          </Button>
          <Button
            variant="outline"
            onClick={() => download(invoice.id, 'xml')}
          >
            <FileCode2 /> Baixar XML
          </Button>
        </>
      )}
      {invoice.status === 'ISSUED' && (
        <CancelInvoiceDialog invoiceId={invoice.id} />
      )}
      {invoice.status === 'REJECTED' && (
        <Button asChild>
          <Link
            to="/notas/nova"
            state={{ prefill: invoice }}
          >
            <RotateCcw /> Corrigir e emitir de novo
          </Link>
        </Button>
      )}
    </div>
  )
}

export default function InvoiceDetailPage() {
  const { id = '' } = useParams()
  const invoice = useInvoice(id)

  if (invoice.isPending)
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-80 w-full" />
      </div>
    )
  if (invoice.isError) {
    if (isUnauthorized(invoice.error)) return null
    if (!isNotFound(invoice.error)) throw invoice.error
    return (
      <div className="rounded-xl border border-dashed bg-card px-6 py-14 text-center">
        <h1 className="text-2xl font-semibold">Nota não encontrada</h1>
        <p className="mt-2 text-muted-foreground">
          Ela pode ter sido digitada errado no endereço.
        </p>
        <Button
          asChild
          className="mt-6"
        >
          <Link to="/notas">Ver todas as notas</Link>
        </Button>
      </div>
    )
  }

  const data = invoice.data
  const title =
    data.numeroNfse ? `Nota nº ${data.numeroNfse}` : `DPS nº ${data.dpsNumero}`

  return (
    <div className="space-y-8">
      <Link
        to="/notas"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:underline"
      >
        <ArrowLeft className="size-4" /> Notas
      </Link>
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
            <StatusBadge
              status={data.status}
              className="px-3 py-1 text-sm"
            />
          </div>
          <p className="mt-2 text-muted-foreground">
            Criada em {formatDateTime(data.createdAt)}
          </p>
        </div>
        <p className="font-display text-4xl font-bold tabular-nums">
          {formatCurrency(data.valor)}
        </p>
      </header>

      {data.status === 'REJECTED' && (
        <Notice
          tone="critical"
          title="A Receita recusou esta nota"
        >
          {data.rejectionReason ?? 'Motivo não informado.'}
        </Notice>
      )}
      {data.status === 'PENDING' && (
        <Notice
          tone="warning"
          title="Aguardando a Receita confirmar"
        >
          A Receita não respondeu na hora da emissão. Não emita de novo: assim que
          ela confirmar, a nota muda de situação aqui.
        </Notice>
      )}
      {data.status === 'CANCELLED' && data.cancelledAt && (
        <Notice
          tone="info"
          title={`Cancelada em ${formatDateTime(data.cancelledAt)}`}
        >
          {data.cancelReason}
        </Notice>
      )}

      <Actions invoice={data} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="tomador-title"
          className="rounded-xl border bg-card p-6"
        >
          <h2
            id="tomador-title"
            className="mb-4 text-lg font-semibold"
          >
            Cliente
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Nome"
              wide
            >
              {data.tomadorNome}
            </Field>
            <Field label="CPF/CNPJ">
              <span className="tabular-nums">
                {formatDocument(data.tomadorDocumento)}
              </span>
            </Field>
            <Field label="E-mail">{data.tomadorEmail ?? 'Não informado'}</Field>
          </dl>
        </section>
        <section
          aria-labelledby="servico-title"
          className="rounded-xl border bg-card p-6"
        >
          <h2
            id="servico-title"
            className="mb-4 text-lg font-semibold"
          >
            Serviço
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Descrição"
              wide
            >
              {data.descricao}
            </Field>
            <Field label="Código de tributação">
              <span className="tabular-nums">{data.codigoTributacao}</span>
            </Field>
            <Field label="Série e número do DPS">
              <span className="tabular-nums">
                {data.dpsSerie} / {data.dpsNumero}
              </span>
            </Field>
            {data.chaveAcesso && (
              <Field
                label="Chave de acesso"
                wide
              >
                <span className="font-mono text-sm break-all">
                  {data.chaveAcesso}
                </span>
              </Field>
            )}
          </dl>
        </section>
      </div>
    </div>
  )
}
