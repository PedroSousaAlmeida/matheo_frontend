import { MoreHorizontal, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/components/_shared/form-field'
import { Notice } from '@/components/_shared/notice'
import { PageHeader } from '@/components/_shared/page-header'
import { PrefixedInput } from '@/components/_shared/prefixed-input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { Textarea } from '@/components/ui/textarea'
import { StatusBadge } from '@/features/invoices'
import { InvoiceReceipt } from '@/features/invoices/components/invoice-receipt'

const SWATCHES = [
  ['Damasco', 'bg-primary', 'Marca, ação principal'],
  ['Pêssego', 'bg-brand-soft', 'Foco, destaque, papel'],
  ['Tinta', 'bg-brand-strong', 'Links e texto laranja'],
  ['Grafite', 'bg-foreground', 'Texto'],
  ['Linha', 'bg-input-line', 'Linha dos formulários'],
  ['Papel', 'bg-card', 'Superfícies'],
] as const

const ROWS = [
  ['000128', 'Studio Ana Lima', 'R$ 1.250,00', 'ISSUED'],
  ['000127', 'Padaria Pão Dourado', 'R$ 380,00', 'PENDING'],
  ['000126', 'Clínica Bem Viver', 'R$ 2.150,00', 'REJECTED'],
  ['000125', 'Oficina do Zé', 'R$ 640,00', 'CANCELLED'],
] as const

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-5 paper p-6 sm:p-8">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  )
}

/** Vitrine da identidade "papel fiscal". Só existe em desenvolvimento. */
export default function StyleGuidePage() {
  const [checked, setChecked] = useState(true)
  return (
    <div className="space-y-8">
      <PageHeader
        title="Identidade visual"
        description="Papel fiscal: nota, recibo, carimbo e formulário. Cada componente do MATHEO sai desse mundo."
      />

      <Section title="Cores">
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {SWATCHES.map(([name, swatch, use]) => (
            <li key={name}>
              <div className={`h-16 rounded-[10px] border ${swatch}`} />
              <p className="mt-2 font-medium">{name}</p>
              <p className="text-sm text-muted-foreground">{use}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Tipografia">
        <p className="font-display text-5xl font-bold tracking-tight">
          R$ 17.000,00
        </p>
        <p className="font-display text-2xl font-semibold">
          Bricolage Grotesque nos títulos e valores
        </p>
        <p className="max-w-prose text-muted-foreground">
          Instrument Sans no texto corrido, nos rótulos e nas tabelas. Números
          sempre alinhados, para valores se lerem em coluna.
        </p>
      </Section>

      <Section title="Botões: teclas que afundam no clique">
        <div className="flex flex-wrap items-center gap-3">
          <Button>
            <Plus /> Emitir nota
          </Button>
          <Button variant="outline">Baixar XML</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="ghost">Fazer depois</Button>
          <Button variant="destructive">Cancelar nota</Button>
          <Button variant="link">Ver todas</Button>
          <Button disabled>Desabilitado</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg">Grande</Button>
          <Button size="sm">Pequeno</Button>
          <Button
            size="icon"
            variant="outline"
            aria-label="Mais ações"
          >
            <MoreHorizontal />
          </Button>
        </div>
      </Section>

      <Section title="Campos: linhas de formulário">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id="sg-nome"
            label="Nome ou razão social"
          >
            <Input defaultValue="Studio Ana Lima" />
          </FormField>
          <FormField
            id="sg-valor"
            label="Valor"
          >
            <PrefixedInput
              prefix="R$"
              defaultValue="1.250,00"
              className="tabular-nums"
            />
          </FormField>
          <FormField
            id="sg-doc"
            label="CPF ou CNPJ"
            error="CPF ou CNPJ inválido. Confira o que foi digitado."
          >
            <Input defaultValue="529.982.247-24" />
          </FormField>
          <div className="space-y-1.5">
            <Label htmlFor="sg-situacao">Situação</Label>
            <Select defaultValue="ISSUED">
              <SelectTrigger
                id="sg-situacao"
                className="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ISSUED">Emitida</SelectItem>
                <SelectItem value="PENDING">Aguardando</SelectItem>
                <SelectItem value="REJECTED">Rejeitada</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <FormField
            id="sg-desc"
            label="Descrição"
            hint="Como vai aparecer na nota."
            className="sm:col-span-2"
          >
            <Textarea defaultValue="Criação de identidade visual: logotipo, paleta e manual." />
          </FormField>
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Buscar"
              placeholder="Cliente, CPF/CNPJ ou número da nota"
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="sg-check"
              checked={checked}
              onCheckedChange={(value) => setChecked(value === true)}
            />
            <Label
              htmlFor="sg-check"
              className="font-normal"
            >
              Salvar este cliente para as próximas notas
            </Label>
          </div>
        </div>
      </Section>

      <Section title="Carimbos de situação">
        <div className="flex flex-wrap gap-3">
          <StatusBadge status="ISSUED" />
          <StatusBadge status="PENDING" />
          <StatusBadge status="REJECTED" />
          <StatusBadge status="CANCELLED" />
          <Badge>Teste grátis</Badge>
          <Badge variant="secondary">MEI</Badge>
        </div>
      </Section>

      <Section title="Tabela: bobina de recibo">
        <div className="overflow-hidden paper shadow-none">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Nº</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="pr-5">Situação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ROWS.map(([numero, cliente, valor, status]) => (
                <TableRow key={numero}>
                  <TableCell className="pl-5 tabular-nums">{numero}</TableCell>
                  <TableCell className="font-medium">{cliente}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {valor}
                  </TableCell>
                  <TableCell className="pr-5">
                    <StatusBadge status={status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Section>

      <Section title="Avisos">
        <div className="space-y-2">
          <Notice
            tone="critical"
            title="A Receita recusou a nota"
          >
            E0310: código de tributação não permitido para o município.
          </Notice>
          <Notice
            tone="warning"
            onDismiss={() => {}}
          >
            Seu certificado digital vence em 24 dias.
          </Notice>
          <Notice tone="info">O teste grátis termina em 4 dias.</Notice>
        </div>
      </Section>

      <Section title="Folhas, menus e notificações">
        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Abrir diálogo</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Cancelar esta nota?</DialogTitle>
                <DialogDescription>
                  O cancelamento vai para a Receita e não pode ser desfeito.
                </DialogDescription>
              </DialogHeader>
              <FormField
                id="sg-motivo"
                label="Motivo do cancelamento"
              >
                <Textarea />
              </FormField>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="ghost">Voltar</Button>
                </DialogClose>
                <Button variant="destructive">Cancelar nota</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">Abrir menu</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Emitir nota</DropdownMenuItem>
              <DropdownMenuItem>Editar</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive">Excluir</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="outline"
            onClick={() =>
              toast.success('Nota emitida', {
                description: 'NFS-e nº 000129 aceita pela Receita.',
              })
            }
          >
            Mostrar notificação
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              toast.error('Não foi possível cancelar', {
                description: 'Tente de novo em instantes.',
              })
            }
          >
            Notificação de erro
          </Button>
        </div>
      </Section>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section title="Carregando">
          <div className="space-y-2">
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        </Section>
        <Section title="Assinatura: o recibo">
          <InvoiceReceipt
            state="ISSUED"
            className="mx-auto max-w-xs"
            data={{
              numero: '128',
              tomadorNome: 'Studio Ana Lima',
              tomadorDocumento: '19131243000197',
              descricao: 'Criação de identidade visual',
              valor: 1250,
              codigoTributacao: '01.01.01',
              date: '2026-11-27T12:00:00Z',
            }}
          />
        </Section>
      </div>
    </div>
  )
}
