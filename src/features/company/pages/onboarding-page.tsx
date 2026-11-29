import { zodResolver } from '@hookform/resolvers/zod'
import { AxiosError } from 'axios'
import { Check } from 'lucide-react'
import { useRef } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Navigate, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { BrandMark } from '@/components/_shared/brand-mark'
import { FormField } from '@/components/_shared/form-field'
import { Notice } from '@/components/_shared/notice'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils/cn'
import { extractErrorMessage } from '@/lib/utils/extract-error-message'
import { CnpjLookupStatus, useCnpjAutofill } from '@/features/lookup'
import { formatDocument, formatPhone } from '@/lib/utils/format'
import { CertificateForm } from '../components/certificate-form'
import { CompanyFields } from '../components/company-fields'
import { isNotFound, isUnauthorized } from '@/lib/utils/http-status'
import { useCreateCompany, useMyCompany } from '../hooks/company-hooks'
import {
  createCompanySchema,
  EMPTY_COMPANY_FORM,
} from '../schemas/company-schemas'

const STEPS = [
  { title: 'Dados da empresa', detail: 'Do cartão CNPJ' },
  { title: 'Certificado digital', detail: 'Arquivo A1 (.pfx) e senha' },
]

function createErrorMessage(error: unknown) {
  if (error instanceof AxiosError && error.response?.status === 409)
    return 'Este CNPJ já está cadastrado no matheo. Se a empresa é sua, entre com a conta que fez o cadastro.'
  return extractErrorMessage(error, 'Não foi possível salvar a empresa.')
}

const AUTOFILL_FIELDS = [
  'razaoSocial',
  'codigoMunicipio',
  'email',
  'telefone',
] as const
type AutofillField = (typeof AUTOFILL_FIELDS)[number]

function CompanyStep() {
  const create = useCreateCompany()
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createCompanySchema),
    defaultValues: EMPTY_COMPANY_FORM,
  })
  const cnpj = register('cnpj')
  const typedCnpj = useWatch({ control, name: 'cnpj' })

  // O que veio da última consulta, para saber o que a pessoa não mexeu.
  const autofilled = useRef<Partial<Record<AutofillField, string>>>({})

  // CNPJ completo: preenche com o cadastro público o que está vazio ou
  // ainda igual à consulta anterior (trocar de CNPJ troca esses campos).
  // Tudo continua editável: o dado público pode estar desatualizado.
  const lookup = useCnpjAutofill(typedCnpj, (data) => {
    const found: Record<AutofillField, string> = {
      razaoSocial: data.razaoSocial,
      codigoMunicipio: data.codigoMunicipio ?? '',
      email: data.email ?? '',
      telefone: data.telefone ? formatPhone(data.telefone) : '',
    }
    for (const field of AUTOFILL_FIELDS) {
      const current = getValues(field) ?? ''
      if (current === '' || current === autofilled.current[field])
        setValue(field, found[field], { shouldValidate: found[field] !== '' })
    }
    autofilled.current = found
  })

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => create.mutate(values))}
      className="space-y-6"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          id="cnpj"
          label="CNPJ"
          error={errors.cnpj?.message}
          className="sm:col-span-2"
        >
          <Input
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={18}
            placeholder="00.000.000/0000-00"
            {...cnpj}
            onChange={(event) => {
              event.target.value = formatDocument(event.target.value)
              void cnpj.onChange(event)
            }}
          />
        </FormField>
        <div className="-mt-2 empty:hidden sm:col-span-2">
          <CnpjLookupStatus lookup={lookup} />
        </div>
        <CompanyFields
          register={register}
          control={control}
          errors={errors}
        />
      </div>
      {create.isError && (
        <Notice tone="critical">{createErrorMessage(create.error)}</Notice>
      )}
      <Button
        type="submit"
        size="lg"
        disabled={create.isPending}
      >
        {create.isPending ? 'Salvando…' : 'Salvar e continuar'}
      </Button>
    </form>
  )
}

export default function OnboardingPage() {
  const company = useMyCompany()
  const navigate = useNavigate()

  if (company.isPending)
    return (
      <div className="mx-auto max-w-xl space-y-4 p-8">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  if (company.isError && isUnauthorized(company.error)) return null
  if (company.isError && !isNotFound(company.error)) throw company.error
  if (company.data?.hasCertificate)
    return (
      <Navigate
        to="/"
        replace
      />
    )

  const step = company.data ? 1 : 0
  const finish = () => {
    toast.success('Tudo pronto. Você já pode emitir notas.')
    navigate('/', { replace: true })
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-[22rem_1fr]">
      <aside className="flex flex-col gap-10 bg-brand-soft px-6 py-8 sm:px-10 lg:py-12">
        <BrandMark />
        <div>
          <p className="font-display text-2xl leading-tight font-bold">
            Vamos deixar tudo pronto para sua primeira nota.
          </p>
          <ol className="mt-8 space-y-5">
            {STEPS.map((item, index) => {
              const done = index < step
              const current = index === step
              return (
                <li
                  key={item.title}
                  className="flex items-start gap-3"
                  aria-current={current ? 'step' : undefined}
                >
                  <span
                    className={cn(
                      'grid size-8 shrink-0 place-items-center rounded-full border-2 text-sm font-semibold',
                      done && 'border-primary bg-primary text-primary-foreground',
                      current && 'border-brand-strong text-brand-strong',
                      !done && !current && 'border-border text-muted-foreground'
                    )}
                  >
                    {done ?
                      <Check className="size-4" />
                    : index + 1}
                  </span>
                  <span>
                    <span className="block font-medium">{item.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {item.detail}
                    </span>
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
        <p className="mt-auto hidden text-sm text-muted-foreground lg:block">
          O teste grátis de 30 dias começa quando você salva os dados da empresa.
        </p>
      </aside>

      <main className="px-6 py-10 sm:px-12 lg:py-16">
        <div className="mx-auto max-w-xl">
          <p className="text-sm text-muted-foreground">
            Passo {step + 1} de {STEPS.length}
          </p>
          {step === 0 ?
            <>
              <h1 className="mt-1 text-3xl font-bold">Dados da sua empresa</h1>
              <p className="mt-2 mb-8 text-muted-foreground">
                Esses dados saem em todas as notas que você emitir.
              </p>
              <CompanyStep />
            </>
          : <>
              <h1 className="mt-1 text-3xl font-bold">Certificado digital</h1>
              <p className="mt-2 mb-8 text-muted-foreground">
                É com ele que a Receita reconhece que a nota foi emitida por você.
                Guardamos o arquivo criptografado e ele nunca volta para a tela.
              </p>
              <CertificateForm
                submitLabel="Enviar e concluir"
                onDone={finish}
                secondaryAction={
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => navigate('/', { replace: true })}
                  >
                    Fazer depois
                  </Button>
                }
              />
            </>
          }
        </div>
      </main>
    </div>
  )
}
