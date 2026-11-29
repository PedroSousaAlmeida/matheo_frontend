import { zodResolver } from '@hookform/resolvers/zod'
import { AxiosError } from 'axios'
import { useForm, useWatch } from 'react-hook-form'
import { FormField } from '@/components/_shared/form-field'
import { Notice } from '@/components/_shared/notice'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { extractErrorMessage } from '@/lib/utils/extract-error-message'
import { CnpjLookupStatus, useCustomerAutofill } from '@/features/lookup'
import {
  formatDocument,
  formatPhone,
  normalizeDocument,
} from '@/lib/utils/format'
import { useCreateCustomer, useUpdateCustomer } from '../hooks/customers-hooks'
import {
  customerFormSchema,
  EMPTY_CUSTOMER_FORM,
  toCreatePayload,
  toUpdatePayload,
  type CustomerFormValues,
} from '../schemas/customer-schemas'
import type { Customer } from '../types/customers-types'

const toFormValues = (customer: Customer): CustomerFormValues => ({
  documento: formatDocument(customer.documento),
  nome: customer.nome,
  email: customer.email ?? '',
  telefone: customer.telefone ? formatPhone(customer.telefone) : '',
})

const isDuplicate = (error: unknown) =>
  error instanceof AxiosError && error.response?.status === 409

function CustomerForm({
  customer,
  onDone,
}: {
  customer: Customer | null
  onDone: () => void
}) {
  const create = useCreateCustomer()
  const update = useUpdateCustomer()
  const mutation = customer ? update : create
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(customerFormSchema),
    defaultValues: customer ? toFormValues(customer) : EMPTY_CUSTOMER_FORM,
  })
  const documento = register('documento')
  const telefone = register('telefone')
  const [typedDoc = '', nome = '', email = ''] = useWatch({
    control,
    name: ['documento', 'nome', 'email'],
  })
  // Na edição só consulta se o documento mudou.
  const lookupDoc =
    customer && normalizeDocument(typedDoc) === customer.documento ? '' : typedDoc
  const autofill = useCustomerAutofill(
    lookupDoc,
    { nome, email },
    (field, value) =>
      setValue(field, value, { shouldValidate: true, shouldDirty: true })
  )

  const onError = (error: unknown) => {
    if (isDuplicate(error))
      setError('documento', {
        message: 'Já existe um cliente com este CPF/CNPJ.',
      })
  }

  const onSubmit = handleSubmit((values) => {
    if (customer)
      update.mutate(
        { id: customer.id, payload: toUpdatePayload(values) },
        { onSuccess: onDone, onError }
      )
    else create.mutate(toCreatePayload(values), { onSuccess: onDone, onError })
  })

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="space-y-5"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <FormField
            id="customer-documento"
            label="CPF ou CNPJ"
            error={errors.documento?.message}
          >
            <Input
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={18}
              {...documento}
              onChange={(event) => {
                event.target.value = formatDocument(event.target.value)
                void documento.onChange(event)
              }}
            />
          </FormField>
          <CnpjLookupStatus
            {...autofill}
            alerts="critical"
          />
        </div>
        <FormField
          id="customer-nome"
          label="Nome ou razão social"
          error={errors.nome?.message}
        >
          <Input {...register('nome')} />
        </FormField>
        <FormField
          id="customer-email"
          label="E-mail"
          optional
          hint="Para mandar a nota direto ao cliente."
          error={errors.email?.message}
        >
          <Input
            type="email"
            {...register('email')}
          />
        </FormField>
        <FormField
          id="customer-telefone"
          label="Telefone"
          optional
          error={errors.telefone?.message}
        >
          <Input
            type="tel"
            {...telefone}
            onChange={(event) => {
              event.target.value = formatPhone(event.target.value)
              void telefone.onChange(event)
            }}
          />
        </FormField>
      </div>
      {mutation.isError && !isDuplicate(mutation.error) && (
        <Notice tone="critical">
          {extractErrorMessage(mutation.error, 'Não foi possível salvar.')}
        </Notice>
      )}
      <DialogFooter>
        <DialogClose asChild>
          <Button
            type="button"
            variant="ghost"
          >
            Cancelar
          </Button>
        </DialogClose>
        <Button
          type="submit"
          disabled={mutation.isPending}
        >
          {mutation.isPending ?
            'Salvando…'
          : customer ?
            'Salvar alterações'
          : 'Cadastrar cliente'}
        </Button>
      </DialogFooter>
    </form>
  )
}

/** Cadastro (sem `customer`) ou edição de um cliente, num diálogo. */
export function CustomerFormDialog({
  open,
  customer,
  onOpenChange,
}: {
  open: boolean
  customer: Customer | null
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {customer ? 'Editar cliente' : 'Novo cliente'}
          </DialogTitle>
          <DialogDescription>
            {customer ?
              'As notas já emitidas não mudam; a alteração vale para as próximas.'
            : 'Depois é só escolher o cliente na hora de emitir a nota.'}
          </DialogDescription>
        </DialogHeader>
        {/* O conteúdo desmonta ao fechar, então cada abertura começa um
            formulário novo; manter montado evita o corpo sumir na animação. */}
        <CustomerForm
          key={customer?.id ?? 'novo'}
          customer={customer}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
