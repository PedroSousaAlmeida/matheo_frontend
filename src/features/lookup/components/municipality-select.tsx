import { Check, ChevronsUpDown } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils/cn'
import { useMunicipalities } from '../hooks/lookup-hooks'
import { placeName, UF_SIGLAS, ufFromMunicipality, type Uf } from '../lib/places'

/**
 * Estado + cidade pelo nome, no lugar de digitar o código IBGE.
 * O valor é o código IBGE de 7 dígitos (`codigoMunicipio` da API).
 */
export function MunicipalitySelect({
  id,
  value,
  onChange,
  onBlur,
  ref,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  id?: string
  value: string
  onChange: (codigo: string) => void
  onBlur?: () => void
  /** O formulário foca aqui quando o município está inválido. */
  ref?: (element: HTMLElement | null) => void
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}) {
  const [pickedUf, setPickedUf] = useState<Uf | null>(null)
  const [open, setOpen] = useState(false)
  const uf = ufFromMunicipality(value) ?? pickedUf
  const list = useMunicipalities(uf)
  const selected = list.data?.municipios.find((m) => m.codigo === value)

  const label =
    selected ? placeName(selected.nome)
    : !uf ? 'Cidade'
    : list.isPending ? 'Carregando…'
    : 'Escolha a cidade'

  // Lista fora do ar (BrasilAPI): nunca bloqueia, vira código IBGE digitado.
  if (uf && list.isError)
    return (
      <div className="space-y-2">
        <Input
          id={id}
          ref={ref}
          inputMode="numeric"
          maxLength={7}
          placeholder="Código IBGE, 7 números"
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
          onBlur={onBlur}
          aria-invalid={invalid}
          aria-describedby={describedBy}
        />
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          A lista de cidades está fora do ar. Digite o código IBGE do município
          (São Paulo é 3550308).
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto p-0"
            onClick={() => void list.refetch()}
          >
            Tentar de novo
          </Button>
        </p>
      </div>
    )

  // min-w-0: sem isso o texto do botão estica a coluna por cima da vizinha.
  return (
    <div className="grid min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
      <Select
        value={uf ?? ''}
        onValueChange={(next) => {
          setPickedUf(next as Uf)
          if (next !== ufFromMunicipality(value)) onChange('')
        }}
      >
        <SelectTrigger
          ref={uf ? undefined : ref}
          aria-label="Estado"
          aria-invalid={invalid && !uf}
          className="w-full"
        >
          <SelectValue placeholder="UF" />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {UF_SIGLAS.map((sigla) => (
            <SelectItem
              key={sigla}
              value={sigla}
            >
              {sigla}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Popover
        open={open}
        onOpenChange={setOpen}
      >
        <PopoverTrigger asChild>
          <button
            id={id}
            ref={uf ? ref : undefined}
            onBlur={onBlur}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            disabled={!uf || list.isPending}
            className={cn(
              'flex h-10 w-full min-w-0 items-center justify-between gap-2 form-line px-3 text-left text-sm disabled:cursor-not-allowed disabled:opacity-60',
              !selected && 'text-muted-foreground'
            )}
          >
            <span className="truncate">{label}</span>
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          className="w-(--radix-popover-trigger-width) min-w-64 p-0"
          align="start"
        >
          <Command>
            <CommandInput placeholder="Buscar cidade" />
            <CommandList>
              <CommandEmpty>Nenhuma cidade com esse nome.</CommandEmpty>
              <CommandGroup>
                {list.data?.municipios.map((municipio) => (
                  <CommandItem
                    key={municipio.codigo}
                    value={`${municipio.nome} ${municipio.codigo}`}
                    onSelect={() => {
                      onChange(municipio.codigo)
                      setOpen(false)
                    }}
                  >
                    {placeName(municipio.nome)}
                    <Check
                      className={cn(
                        'ml-auto',
                        municipio.codigo === value ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  )
}
