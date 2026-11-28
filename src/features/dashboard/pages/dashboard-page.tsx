import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { LoadError } from '@/components/_shared/load-error'
import { PageHeader } from '@/components/_shared/page-header'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertsPanel } from '@/features/alerts'
import { useAuth } from '@/features/auth'
import { StatusBadge, useInvoices, useInvoiceSummary } from '@/features/invoices'
import { formatCurrency, formatDate, plural } from '@/lib/utils/format'
import { firstName } from '@/lib/utils/names'
import { MeiLimitCard } from '../components/mei-limit-card'

const monthName = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(iso))

function RecentInvoices() {
  const recent = useInvoices({ page: 1, limit: 5 })
  return (
    <section
      aria-labelledby="recent-title"
      className="rounded-2xl border bg-card"
    >
      <div className="flex items-center justify-between gap-4 px-6 pt-5 pb-3">
        <h2
          id="recent-title"
          className="text-lg font-semibold"
        >
          Últimas notas
        </h2>
        <Link
          to="/notas"
          className="text-sm text-brand-strong underline-offset-4 hover:underline"
        >
          Ver todas
        </Link>
      </div>
      {recent.isError ?
        <LoadError
          error={recent.error}
          what="as últimas notas"
          onRetry={() => void recent.refetch()}
          className="mx-6 mb-6"
        />
      : recent.isPending ?
        <div className="space-y-2 px-6 pb-6">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      : recent.data?.data.length ?
        <ul className="divide-y">
          {recent.data.data.map((invoice) => (
            <li key={invoice.id}>
              <Link
                to={`/notas/${invoice.id}`}
                className="flex items-center gap-4 px-6 py-3 outline-none hover:bg-muted/50 focus-visible:bg-muted/50"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">
                    {invoice.tomadorNome}
                  </span>
                  <span className="mt-0.5 flex items-center gap-2 text-sm text-muted-foreground">
                    {formatDate(invoice.createdAt)}
                    <StatusBadge status={invoice.status} />
                  </span>
                </span>
                <span className="text-right font-medium tabular-nums">
                  {formatCurrency(invoice.valor)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      : <p className="px-6 pb-6 text-muted-foreground">
          Nenhuma nota ainda. A primeira aparece aqui assim que você emitir.
        </p>
      }
    </section>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const summary = useInvoiceSummary()
  const data = summary.data

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Olá, ${firstName(user?.name ?? 'você')}`}
        description="Seu faturamento e o que precisa da sua atenção."
        actions={
          <Button
            asChild
            size="lg"
          >
            <Link to="/notas/nova">
              <Plus /> Emitir nota
            </Link>
          </Button>
        }
      />
      <AlertsPanel />
      {summary.isError ?
        <LoadError
          error={summary.error}
          what="o resumo do faturamento"
          onRetry={() => void summary.refetch()}
        />
      : data ?
        <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
          <MeiLimitCard
            total={Number(data.year.total)}
            limit={Number(data.annualLimit)}
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1">
            <section className="rounded-2xl border bg-card p-6">
              <h2 className="text-sm text-muted-foreground first-letter:uppercase">
                Emitido em {monthName(data.month.start)}
              </h2>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums">
                {formatCurrency(data.month.total)}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {plural(data.month.count, 'nota emitida', 'notas emitidas')}
              </p>
            </section>
            <section className="rounded-2xl border bg-card p-6">
              <h2 className="text-sm text-muted-foreground">
                Precisam de atenção
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link
                    to="/notas?status=PENDING"
                    className="flex justify-between gap-4 hover:underline"
                  >
                    Aguardando a Receita
                    <span className="font-medium tabular-nums">
                      {data.byStatus.PENDING}
                    </span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/notas?status=REJECTED"
                    className="flex justify-between gap-4 hover:underline"
                  >
                    Rejeitadas
                    <span className="font-medium tabular-nums">
                      {data.byStatus.REJECTED}
                    </span>
                  </Link>
                </li>
              </ul>
            </section>
          </div>
        </div>
      : <Skeleton className="h-72 w-full" />}
      <RecentInvoices />
    </div>
  )
}
