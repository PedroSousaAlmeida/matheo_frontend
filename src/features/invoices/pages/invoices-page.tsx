import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { LoadError } from '@/components/_shared/load-error'
import { PageHeader } from '@/components/_shared/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import {
  formatCurrency,
  formatDate,
  formatDocument,
  normalizeSearch,
} from '@/lib/utils/format'
import { StatusBadge } from '../components/status-badge'
import { useInvoices } from '../hooks/invoices-hooks'
import { STATUS_LABEL, STATUS_OPTIONS } from '../lib/invoice-status'
import {
  isPeriodKey,
  PERIOD_LABEL,
  periodRange,
  type PeriodKey,
} from '../lib/period-filter'
import type { InvoiceStatus } from '../types/invoices-types'

const PAGE_SIZE = 10
const ALL = 'all'

const isStatus = (value: string | null): value is InvoiceStatus =>
  value !== null && (STATUS_OPTIONS as string[]).includes(value)

export default function InvoicesPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const statusParam = params.get('status')
  const status = isStatus(statusParam) ? statusParam : undefined
  const periodParam = params.get('periodo')
  const period: PeriodKey = isPeriodKey(periodParam) ? periodParam : 'all'
  const page = Math.max(1, Number(params.get('pagina') ?? 1) || 1)
  const [search, setSearch] = useState(params.get('busca') ?? '')
  const debounced = useDebouncedValue(normalizeSearch(search), 300)

  const invoices = useInvoices({
    status,
    search: debounced || undefined,
    ...periodRange(period),
    page,
    limit: PAGE_SIZE,
  })

  const update = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) =>
      value ? next.set(key, value) : next.delete(key)
    )
    if (!('pagina' in changes)) next.delete('pagina')
    setParams(next, { replace: true })
  }

  const result = invoices.data
  const totalPages = result ? Math.max(1, Math.ceil(result.total / PAGE_SIZE)) : 1
  const filtered = Boolean(status || debounced || period !== 'all')
  const first = result && result.total ? (page - 1) * PAGE_SIZE + 1 : 0
  const last = result ? Math.min(page * PAGE_SIZE, result.total) : 0

  return (
    <div className="space-y-8">
      <PageHeader
        title="Notas"
        description="Tudo o que você emitiu, com PDF e XML sempre à mão."
        actions={
          <Button asChild>
            <Link to="/notas/nova">
              <Plus /> Emitir nota
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Buscar notas"
            placeholder="Cliente, CPF/CNPJ ou número da nota"
            className="pl-9"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              update({ busca: event.target.value.trim() || undefined })
            }}
          />
        </div>
        <Select
          value={status ?? ALL}
          onValueChange={(value) =>
            update({ status: value === ALL ? undefined : value })
          }
        >
          <SelectTrigger
            aria-label="Filtrar por situação"
            className="sm:w-44"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todas as situações</SelectItem>
            {STATUS_OPTIONS.map((option) => (
              <SelectItem
                key={option}
                value={option}
              >
                {STATUS_LABEL[option]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={period}
          onValueChange={(value) =>
            update({ periodo: value === 'all' ? undefined : value })
          }
        >
          <SelectTrigger
            aria-label="Filtrar por período"
            className="sm:w-44"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(PERIOD_LABEL) as PeriodKey[]).map((key) => (
              <SelectItem
                key={key}
                value={key}
              >
                {PERIOD_LABEL[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {invoices.isError ?
        <LoadError
          error={invoices.error}
          what="as notas"
          onRetry={() => void invoices.refetch()}
        />
      : invoices.isPending ?
        <div className="space-y-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton
              key={i}
              className="h-14 w-full"
            />
          ))}
        </div>
      : result && result.data.length === 0 ?
        <div className="rounded-xl border border-dashed bg-card px-6 py-14 text-center">
          <h2 className="text-xl font-semibold">
            {filtered ?
              'Nenhuma nota com esses filtros'
            : 'Você ainda não emitiu notas'}
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-muted-foreground">
            {filtered ?
              'Tente outro período, situação ou termo de busca.'
            : 'Sua primeira nota leva menos de um minuto.'}
          </p>
          <div className="mt-6">
            {filtered ?
              <Button
                variant="outline"
                onClick={() => {
                  setSearch('')
                  setParams({}, { replace: true })
                }}
              >
                Limpar filtros
              </Button>
            : <Button asChild>
                <Link to="/notas/nova">Emitir primeira nota</Link>
              </Button>
            }
          </div>
        </div>
      : <>
          <div className="overflow-hidden rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20 pl-5">Nº</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead className="hidden lg:table-cell">Serviço</TableHead>
                  <TableHead className="hidden sm:table-cell">Data</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="pr-5">Situação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result?.data.map((invoice) => (
                  <TableRow
                    key={invoice.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/notas/${invoice.id}`)}
                  >
                    <TableCell className="pl-5 tabular-nums">
                      <Link
                        to={`/notas/${invoice.id}`}
                        className="font-medium outline-none hover:underline focus-visible:underline"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {invoice.numeroNfse ?? `DPS ${invoice.dpsNumero}`}
                      </Link>
                    </TableCell>
                    <TableCell className="max-w-56">
                      <span className="block truncate font-medium">
                        {invoice.tomadorNome}
                      </span>
                      <span className="block text-xs text-muted-foreground tabular-nums">
                        {formatDocument(invoice.tomadorDocumento)}
                      </span>
                    </TableCell>
                    <TableCell className="hidden max-w-64 truncate text-muted-foreground lg:table-cell">
                      {invoice.descricao}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">
                      {formatDate(invoice.createdAt)}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatCurrency(invoice.valor)}
                    </TableCell>
                    <TableCell className="pr-5">
                      <StatusBadge status={invoice.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <nav
            aria-label="Paginação"
            className="flex items-center justify-between gap-4 text-sm text-muted-foreground"
          >
            <span>
              {first}–{last} de {result?.total ?? 0}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => update({ pagina: String(page - 1) })}
              >
                <ChevronLeft /> Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => update({ pagina: String(page + 1) })}
              >
                Próxima <ChevronRight />
              </Button>
            </div>
          </nav>
        </>
      }
    </div>
  )
}
