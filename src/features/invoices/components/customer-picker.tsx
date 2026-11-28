import { Check, ChevronsUpDown } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useCustomers, type Customer } from '@/features/customers'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { cn } from '@/lib/utils/cn'
import { formatDocument, normalizeSearch } from '@/lib/utils/format'

/** Busca de cliente salvo (nome ou início do documento) no servidor. */
export function CustomerPicker({
  id,
  value,
  onChange,
  invalid,
  describedBy,
}: {
  id: string
  value: Customer | null
  onChange: (customer: Customer) => void
  invalid?: boolean
  describedBy?: string
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const debounced = useDebouncedValue(normalizeSearch(search), 250)
  const customers = useCustomers(
    { search: debounced || undefined, limit: 8 },
    { enabled: open }
  )

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
    >
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className="h-auto min-h-9 w-full justify-between py-2 font-normal"
        >
          {value ?
            <span className="min-w-0 text-left">
              <span className="block truncate font-medium">{value.nome}</span>
              <span className="block text-xs text-muted-foreground tabular-nums">
                {formatDocument(value.documento)}
              </span>
            </span>
          : <span className="text-muted-foreground">
              Buscar por nome ou CPF/CNPJ
            </span>
          }
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-(--radix-popover-trigger-width) p-0"
        align="start"
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Nome, CPF ou CNPJ"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>
              {customers.isFetching ? 'Buscando…' : 'Nenhum cliente encontrado.'}
            </CommandEmpty>
            <CommandGroup>
              {customers.data?.map((customer) => (
                <CommandItem
                  key={customer.id}
                  value={customer.id}
                  onSelect={() => {
                    onChange(customer)
                    setOpen(false)
                  }}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{customer.nome}</span>
                    <span className="block text-xs text-muted-foreground tabular-nums">
                      {formatDocument(customer.documento)}
                    </span>
                  </span>
                  <Check
                    className={cn(
                      'ml-2',
                      value?.id === customer.id ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
