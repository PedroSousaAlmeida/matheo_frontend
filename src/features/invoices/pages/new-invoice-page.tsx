import { zodResolver } from '@hookform/resolvers/zod'
import { Download, FileCode2, Plus } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link, useLocation } from 'react-router'
import { FormField } from '@/components/_shared/form-field'
import { Notice } from '@/components/_shared/notice'
import { PageHeader } from '@/components/_shared/page-header'
import { PrefixedInput } from '@/components/_shared/prefixed-input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useMyCompany } from '@/features/company'
import { CnpjLookupStatus, useCustomerAutofill } from '@/features/lookup'
import type { Customer } from '@/features/customers'
import { cn } from '@/lib/utils/cn'
import {
  formatDocument,
  formatMoneyInput,
  formatTaxCode,
  normalizeDocument,
  parseMoney,
} from '@/lib/utils/format'
import { CustomerPicker } from '../components/customer-picker'
import { InvoiceReceipt } from '../components/invoice-receipt'
import { useCreateInvoice, useDownloadInvoice } from '../hooks/invoices-hooks'
import { emissionErrorView } from '../lib/emission-error'
import {
  EMPTY_INVOICE_FORM,
  invoiceFormSchema,
  type InvoiceFormValues,
} from '../schemas/invoice-schemas'
import type { Invoice } from '../types/invoices-types'

const fromState = (state: unknown, key: string): unknown =>
  typeof state === 'object' && state !== null && key in state ?
    (state as Record<string, unknown>)[key]
  : undefined

/** O state do histórico sobrevive a recarregar: confere a forma antes de usar. */
const isCustomer = (value: unknown): value is Customer =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Customer).id === 'string' &&
  typeof (value as Customer).nome === 'string' &&
  typeof (value as Customer).documento === 'string'

const isInvoice = (value: unknown): value is Invoice =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Invoice).tomadorDocumento === 'string' &&
  typeof (value as Invoice).descricao === 'string' &&
  typeof (value as Invoice).valor === 'string'

const customerFromState = (state: unknown): Customer | null => {
  const value = fromState(state, 'customer')
  return isCustomer(value) ? value : null
}

/**
 * Valores iniciais. "Emitir novamente" de uma nota rejeitada chega com a nota
 * (`prefill`); "Emitir nota" na tela de clientes chega com o cliente.
 */
function initialValues(state: unknown): InvoiceFormValues {
  const customer = customerFromState(state)
  if (customer)
    return { ...EMPTY_INVOICE_FORM, mode: 'saved', customerId: customer.id }
  const invoice = fromState(state, 'prefill')
  if (!isInvoice(invoice)) return EMPTY_INVOICE_FORM
  return {
    ...EMPTY_INVOICE_FORM,
    tomadorDocumento: formatDocument(invoice.tomadorDocumento),
    tomadorNome: invoice.tomadorNome,
    tomadorEmail: invoice.tomadorEmail ?? '',
    saveCustomer: false,
    descricao: invoice.descricao,
    valor: formatMoneyInput(Number(invoice.valor).toFixed(2)),
    codigoTributacao: invoice.codigoTributacao,
  }
}

function IssuedView({ invoice, onNew }: { invoice: Invoice; onNew: () => void }) {
  const { download } = useDownloadInvoice()
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        <PageHeader
          title="Nota emitida"
          description={`A NFS-e nº ${invoice.numeroNfse} foi aceita pela Receita. Baixe o PDF para mandar ao cliente.`}
        />
        <dl className="space-y-1 paper p-5">
          <dt className="text-sm text-muted-foreground">Chave de acesso</dt>
          <dd className="font-mono text-sm break-all">{invoice.chaveAcesso}</dd>
        </dl>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => download(invoice.id, 'pdf')}>
            <Download /> Baixar PDF
          </Button>
          <Button
            variant="outline"
            onClick={() => download(invoice.id, 'xml')}
          >
            <FileCode2 /> Baixar XML
          </Button>
          <Button
            variant="ghost"
            onClick={onNew}
          >
            <Plus /> Emitir outra nota
          </Button>
        </div>
        <Link
          to={`/notas/${invoice.id}`}
          className="inline-block text-sm text-brand-strong underline-offset-4 hover:underline"
        >
          Ver detalhes da nota
        </Link>
      </div>
      <InvoiceReceipt
        state="ISSUED"
        data={{
          numero: invoice.numeroNfse,
          tomadorNome: invoice.tomadorNome,
          tomadorDocumento: invoice.tomadorDocumento,
          descricao: invoice.descricao,
          valor: invoice.valor,
          codigoTributacao: invoice.codigoTributacao,
          date: invoice.createdAt,
        }}
      />
    </div>
  )
}

export default function NewInvoicePage() {
  const location = useLocation()
  const company = useMyCompany()
  const create = useCreateInvoice()
  const [customer, setCustomer] = useState<Customer | null>(() =>
    customerFromState(location.state)
  )
  const [today] = useState(() => new Date().toISOString())
  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: initialValues(location.state),
  })
  const watched = useWatch({ control })
  const form: InvoiceFormValues = { ...EMPTY_INVOICE_FORM, ...watched }
  const autofill = useCustomerAutofill(
    form.mode === 'new' ? form.tomadorDocumento : '',
    { nome: form.tomadorNome, email: form.tomadorEmail },
    (field, value) =>
      setValue(field === 'nome' ? 'tomadorNome' : 'tomadorEmail', value, {
        shouldValidate: true,
      })
  )

  if (create.data)
    return (
      <IssuedView
        invoice={create.data}
        onNew={() => {
          create.reset()
          setCustomer(null)
          reset(EMPTY_INVOICE_FORM)
        }}
      />
    )

  const error = create.isError ? emissionErrorView(create.error) : null
  const tomadorDoc =
    form.mode === 'saved' ? (customer?.documento ?? '') : form.tomadorDocumento
  // CNPJ com letras segue o leiaute novo (NT 009/2026): só informa.
  const alphanumericCnpj = [company.data?.cnpj ?? '', tomadorDoc].some((doc) =>
    /[A-Z]/.test(normalizeDocument(doc))
  )
  const document = register('tomadorDocumento')
  const money = register('valor')
  const taxCode = register('codigoTributacao')
  const setMode = (mode: InvoiceFormValues['mode']) =>
    setValue('mode', mode, { shouldValidate: false })

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-8">
        <PageHeader
          title="Emitir nota"
          description="Preencha os dados do serviço. A nota vai direto para a Receita."
        />
        {company.data && !company.data.hasCertificate && (
          <Notice
            tone="warning"
            title="Envie o certificado digital antes de emitir"
            action={
              <Button
                asChild
                size="sm"
                variant="outline"
              >
                <Link to="/empresa">Enviar</Link>
              </Button>
            }
          >
            Sem ele a Receita recusa a nota.
          </Notice>
        )}
        <form
          noValidate
          onSubmit={handleSubmit((payload) => create.mutate(payload))}
          className="space-y-8"
        >
          <fieldset className="space-y-5">
            <legend className="mb-4 font-display text-xl font-semibold">
              Para quem
            </legend>
            <div
              role="radiogroup"
              aria-label="Cliente"
              className="inline-flex rounded-[9px] border bg-muted/70 p-1"
            >
              {(
                [
                  ['saved', 'Cliente salvo'],
                  ['new', 'Novo cliente'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={form.mode === mode}
                  onClick={() => setMode(mode)}
                  className={cn(
                    'rounded-[6px] px-4 py-1.5 text-sm font-medium text-muted-foreground focus-ink transition-colors hover:text-foreground',
                    form.mode === mode &&
                      'bg-card text-foreground shadow-paper ring-1 ring-border'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {form.mode === 'saved' ?
              <div className="space-y-1.5">
                <Label htmlFor="customer">Cliente</Label>
                <CustomerPicker
                  id="customer"
                  value={customer}
                  invalid={Boolean(errors.customerId)}
                  describedBy={errors.customerId ? 'customer-error' : undefined}
                  onChange={(picked) => {
                    setCustomer(picked)
                    setValue('customerId', picked.id, { shouldValidate: true })
                  }}
                />
                {errors.customerId && (
                  <p
                    id="customer-error"
                    className="text-sm text-destructive"
                  >
                    {errors.customerId.message}
                  </p>
                )}
              </div>
            : <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <FormField
                    id="tomadorDocumento"
                    label="CPF ou CNPJ"
                    error={errors.tomadorDocumento?.message}
                  >
                    <Input
                      autoCapitalize="characters"
                      autoComplete="off"
                      spellCheck={false}
                      maxLength={18}
                      {...document}
                      onChange={(event) => {
                        event.target.value = formatDocument(event.target.value)
                        void document.onChange(event)
                      }}
                    />
                  </FormField>
                  <CnpjLookupStatus
                    {...autofill}
                    alerts="critical"
                  />
                </div>
                <FormField
                  id="tomadorNome"
                  label="Nome ou razão social"
                  error={errors.tomadorNome?.message}
                >
                  <Input {...register('tomadorNome')} />
                </FormField>
                <FormField
                  id="tomadorEmail"
                  label="E-mail"
                  optional
                  error={errors.tomadorEmail?.message}
                  className="sm:col-span-2"
                >
                  <Input
                    type="email"
                    {...register('tomadorEmail')}
                  />
                </FormField>
                <Controller
                  control={control}
                  name="saveCustomer"
                  render={({ field }) => (
                    <div className="flex items-center gap-2 sm:col-span-2">
                      <Checkbox
                        id="saveCustomer"
                        checked={field.value}
                        onCheckedChange={(checked) =>
                          field.onChange(checked === true)
                        }
                      />
                      <Label
                        htmlFor="saveCustomer"
                        className="font-normal"
                      >
                        Salvar este cliente para as próximas notas
                      </Label>
                    </div>
                  )}
                />
              </div>
            }
          </fieldset>

          <fieldset className="space-y-5">
            <legend className="mb-4 font-display text-xl font-semibold">
              O serviço
            </legend>
            <FormField
              id="descricao"
              label="Descrição"
              hint="Como vai aparecer na nota. Seja específico: o que, quando, para quê."
              error={errors.descricao?.message}
            >
              <Textarea
                rows={4}
                {...register('descricao')}
              />
            </FormField>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                id="valor"
                label="Valor"
                error={errors.valor?.message}
              >
                <PrefixedInput
                  prefix="R$"
                  inputMode="numeric"
                  placeholder="0,00"
                  className="tabular-nums"
                  {...money}
                  onChange={(event) => {
                    event.target.value = formatMoneyInput(event.target.value)
                    void money.onChange(event)
                  }}
                />
              </FormField>
              <FormField
                id="codigoTributacao"
                label="Código de tributação"
                hint="Código nacional do seu serviço, no formato 00.00.00."
                error={errors.codigoTributacao?.message}
              >
                <Input
                  inputMode="numeric"
                  placeholder="01.01.01"
                  className="tabular-nums"
                  {...taxCode}
                  onChange={(event) => {
                    event.target.value = formatTaxCode(event.target.value)
                    void taxCode.onChange(event)
                  }}
                />
              </FormField>
            </div>
          </fieldset>

          {alphanumericCnpj && (
            <Notice tone="info">
              CNPJ com letras: a emissão segue o novo leiaute nacional da NFS-e
              (NT 009/2026). Se a Receita recusar, o motivo aparece aqui.
            </Notice>
          )}

          {error && (
            <Notice
              tone={error.tone}
              title={error.title}
              action={
                error.link && (
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                  >
                    <Link to={error.link.to}>{error.link.label}</Link>
                  </Button>
                )
              }
            >
              {error.body}
            </Notice>
          )}

          <Button
            type="submit"
            size="lg"
            className="h-12 w-full text-base sm:w-auto sm:px-10"
            disabled={create.isPending}
          >
            {create.isPending ? 'Emitindo…' : 'Emitir nota'}
          </Button>
        </form>
      </div>

      <div className="lg:sticky lg:top-8">
        <InvoiceReceipt
          state={create.isPending ? 'sending' : 'draft'}
          data={{
            tomadorNome:
              form.mode === 'saved' ? (customer?.nome ?? '') : form.tomadorNome,
            tomadorDocumento:
              form.mode === 'saved' ?
                (customer?.documento ?? '')
              : form.tomadorDocumento,
            descricao: form.descricao,
            valor: parseMoney(form.valor),
            codigoTributacao: form.codigoTributacao,
            date: today,
          }}
          className="mx-auto max-w-sm"
        />
      </div>
    </div>
  )
}
