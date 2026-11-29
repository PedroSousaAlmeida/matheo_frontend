import {
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { LoadError } from '@/components/_shared/load-error'
import { PageHeader } from '@/components/_shared/page-header'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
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
import { formatDocument, formatPhone, normalizeSearch } from '@/lib/utils/format'
import { CustomerFormDialog } from '../components/customer-form-dialog'
import { DeleteCustomerDialog } from '../components/delete-customer-dialog'
import { useCustomersPage } from '../hooks/customers-hooks'
import type { Customer } from '../types/customers-types'

const PAGE_SIZE = 10

/**
 * Diálogo de cadastro (`customer: null`) ou edição. Ao fechar, o cliente fica
 * guardado até a animação de saída terminar, para o título não piscar.
 */
type DialogState = { open: boolean; customer: Customer | null }
const CLOSED: DialogState = { open: false, customer: null }

export default function CustomersPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('pagina') ?? 1) || 1)
  const [search, setSearch] = useState(params.get('busca') ?? '')
  const debounced = useDebouncedValue(normalizeSearch(search), 300)
  const [form, setForm] = useState<DialogState>(CLOSED)
  const [deleting, setDeleting] = useState<DialogState>(CLOSED)

  const customers = useCustomersPage({
    search: debounced || undefined,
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

  const result = customers.data
  const totalPages = result ? Math.max(1, Math.ceil(result.total / PAGE_SIZE)) : 1
  // Página além do fim (excluiu o último da página, ou link antigo): volta
  // para a última página que existe, em vez de mostrar lista vazia.
  const pastTheEnd = Boolean(result && result.total > 0 && page > totalPages)
  useEffect(() => {
    if (!pastTheEnd) return
    const next = new URLSearchParams(params)
    next.set('pagina', String(totalPages))
    setParams(next, { replace: true })
  }, [pastTheEnd, totalPages, params, setParams])
  const first = result && result.total ? (page - 1) * PAGE_SIZE + 1 : 0
  const last = result ? Math.min(page * PAGE_SIZE, result.total) : 0
  const emitFor = (customer: Customer) =>
    navigate('/notas/nova', { state: { customer } })

  return (
    <div className="space-y-8">
      <PageHeader
        title="Clientes"
        description="Quem você atende. Cadastre uma vez e escolha na hora de emitir."
        actions={
          <Button onClick={() => setForm({ open: true, customer: null })}>
            <Plus /> Novo cliente
          </Button>
        }
      />

      <div className="relative max-w-xl">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Buscar clientes"
          placeholder="Nome, CPF ou CNPJ"
          className="pl-9"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            update({ busca: event.target.value.trim() || undefined })
          }}
        />
      </div>

      {customers.isError ?
        <LoadError
          error={customers.error}
          what="os clientes"
          onRetry={() => void customers.refetch()}
        />
      : customers.isPending ?
        <div className="space-y-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton
              key={i}
              className="h-14 w-full"
            />
          ))}
        </div>
      : result && result.total === 0 ?
        <div className="paper border-dashed px-6 py-14 text-center shadow-none">
          <h2 className="text-xl font-semibold">
            {debounced ?
              'Nenhum cliente encontrado'
            : 'Você ainda não cadastrou clientes'}
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-muted-foreground">
            {debounced ?
              'Confira o nome ou o documento digitado.'
            : 'Clientes também são salvos ao emitir uma nota com a opção marcada.'
            }
          </p>
          {!debounced && (
            <Button
              className="mt-6"
              onClick={() => setForm({ open: true, customer: null })}
            >
              Cadastrar primeiro cliente
            </Button>
          )}
        </div>
      : <>
          <div className="overflow-hidden paper">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Cliente</TableHead>
                  <TableHead className="hidden md:table-cell">E-mail</TableHead>
                  <TableHead className="hidden lg:table-cell">Telefone</TableHead>
                  <TableHead className="w-12 pr-5">
                    <span className="sr-only">Ações</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result?.data.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell className="max-w-64 pl-5">
                      <span className="block truncate font-medium">
                        {customer.nome}
                      </span>
                      <span className="block text-xs text-muted-foreground tabular-nums">
                        {formatDocument(customer.documento)}
                      </span>
                    </TableCell>
                    <TableCell className="hidden max-w-64 truncate text-muted-foreground md:table-cell">
                      {customer.email ?? '—'}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground tabular-nums lg:table-cell">
                      {customer.telefone ? formatPhone(customer.telefone) : '—'}
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Ações para ${customer.nome}`}
                          >
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => emitFor(customer)}>
                            <FilePlus2 /> Emitir nota
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() => setForm({ open: true, customer })}
                          >
                            <Pencil /> Editar
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onSelect={() => setDeleting({ open: true, customer })}
                          >
                            <Trash2 /> Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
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

      <CustomerFormDialog
        open={form.open}
        customer={form.customer}
        onOpenChange={(open) => setForm((state) => ({ ...state, open }))}
      />
      <DeleteCustomerDialog
        open={deleting.open}
        customer={deleting.customer}
        onOpenChange={(open) => setDeleting((state) => ({ ...state, open }))}
      />
    </div>
  )
}
