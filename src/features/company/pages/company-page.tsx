import { zodResolver } from '@hookform/resolvers/zod'
import { ShieldAlert, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { LoadError } from '@/components/_shared/load-error'
import { PageHeader } from '@/components/_shared/page-header'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils/cn'
import {
  daysUntil,
  formatDate,
  formatDocument,
  formatPhone,
} from '@/lib/utils/format'
import { CertificateForm } from '../components/certificate-form'
import { CompanyFields } from '../components/company-fields'
import { useMyCompany, useUpdateCompany } from '../hooks/company-hooks'
import {
  updateCompanySchema,
  type CreateCompanyForm,
} from '../schemas/company-schemas'
import type { Company } from '../types/company-types'

function toFormValues(company: Company): CreateCompanyForm {
  return {
    cnpj: company.cnpj,
    razaoSocial: company.razaoSocial,
    inscricaoMunicipal: company.inscricaoMunicipal ?? '',
    codigoMunicipio: company.codigoMunicipio,
    email: company.email ?? '',
    telefone: company.telefone ? formatPhone(company.telefone) : '',
  }
}

function CompanyDataForm({ company }: { company: Company }) {
  const update = useUpdateCompany()
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm({
    resolver: zodResolver(updateCompanySchema),
    defaultValues: toFormValues(company),
  })

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) =>
        update.mutate(values, {
          onSuccess: (saved) => reset(toFormValues(saved)),
        })
      )}
      className="space-y-6"
    >
      <dl>
        <dt className="text-sm text-muted-foreground">CNPJ</dt>
        <dd className="font-medium tabular-nums">
          {formatDocument(company.cnpj)}
        </dd>
      </dl>
      <div className="grid gap-5 sm:grid-cols-2">
        <CompanyFields
          register={register}
          control={control}
          errors={errors}
        />
      </div>
      <Button
        type="submit"
        disabled={!isDirty || update.isPending}
      >
        {update.isPending ? 'Salvando…' : 'Salvar alterações'}
      </Button>
    </form>
  )
}

function CertificateCard({ company }: { company: Company }) {
  const [replacing, setReplacing] = useState(false)
  const expiry = company.certificateExpiry
  const left = expiry ? daysUntil(expiry) : null
  const ok = company.hasCertificate && left !== null && left > 30
  const Icon = ok ? ShieldCheck : ShieldAlert

  const status =
    !company.hasCertificate ? 'Nenhum certificado enviado'
    : left !== null && left <= 0 ? `Vencido em ${formatDate(expiry!)}`
    : `Válido até ${formatDate(expiry!)}${left !== null && left <= 30 ? `, faltam ${left} dias` : ''}`

  return (
    <section
      aria-labelledby="certificate-title"
      className="paper p-6"
    >
      <div className="flex items-start gap-4">
        <span
          className={cn(
            'grid size-11 shrink-0 place-items-center rounded-full',
            ok ? 'bg-success/12 text-success' : 'bg-warning/12 text-warning'
          )}
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2
            id="certificate-title"
            className="text-lg font-semibold"
          >
            Certificado digital A1
          </h2>
          <p className="text-muted-foreground">{status}</p>
        </div>
      </div>
      <div className="mt-6">
        {company.hasCertificate && !replacing ?
          <Button
            variant="outline"
            onClick={() => setReplacing(true)}
          >
            Trocar certificado
          </Button>
        : <CertificateForm
            submitLabel={
              company.hasCertificate ?
                'Enviar novo certificado'
              : 'Enviar certificado'
            }
            onDone={() => setReplacing(false)}
            secondaryAction={
              replacing && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setReplacing(false)}
                >
                  Cancelar
                </Button>
              )
            }
          />
        }
      </div>
    </section>
  )
}

export default function CompanyPage() {
  const company = useMyCompany()
  return (
    <div className="space-y-8">
      <PageHeader
        title="Empresa"
        description="Os dados que saem nas suas notas e o certificado usado para emitir."
      />
      {company.isError ?
        <LoadError
          error={company.error}
          what="os dados da empresa"
          onRetry={() => void company.refetch()}
        />
      : company.data ?
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_24rem]">
          <section
            aria-label="Dados da empresa"
            className="paper p-6"
          >
            <CompanyDataForm company={company.data} />
          </section>
          <CertificateCard company={company.data} />
        </div>
      : <Skeleton className="h-96 w-full" />}
    </div>
  )
}
