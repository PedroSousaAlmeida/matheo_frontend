import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { FormField } from '@/components/_shared/form-field'
import { Input } from '@/components/ui/input'
import { formatPhone } from '@/lib/utils/format'
import type { CreateCompanyForm } from '../schemas/company-schemas'

/**
 * Campos da empresa comuns ao onboarding e à tela Empresa. Os dois formulários
 * usam o mesmo tipo; na tela Empresa o CNPJ só é exibido (não muda).
 */
export function CompanyFields({
  register,
  errors,
}: {
  register: UseFormRegister<CreateCompanyForm>
  errors: FieldErrors<CreateCompanyForm>
}) {
  const phone = register('telefone')
  return (
    <>
      <FormField
        id="razaoSocial"
        label="Razão social"
        error={errors.razaoSocial?.message}
        className="sm:col-span-2"
      >
        <Input
          autoComplete="organization"
          {...register('razaoSocial')}
        />
      </FormField>
      <FormField
        id="codigoMunicipio"
        label="Código do município (IBGE)"
        hint="Código IBGE de 7 números. São Paulo, por exemplo, é 3550308."
        error={errors.codigoMunicipio?.message}
      >
        <Input
          inputMode="numeric"
          maxLength={7}
          {...register('codigoMunicipio')}
        />
      </FormField>
      <FormField
        id="inscricaoMunicipal"
        label="Inscrição municipal"
        optional
        error={errors.inscricaoMunicipal?.message}
      >
        <Input {...register('inscricaoMunicipal')} />
      </FormField>
      <FormField
        id="email"
        label="E-mail da empresa"
        optional
        error={errors.email?.message}
      >
        <Input
          type="email"
          autoComplete="email"
          {...register('email')}
        />
      </FormField>
      <FormField
        id="telefone"
        label="Telefone"
        optional
        error={errors.telefone?.message}
      >
        <Input
          type="tel"
          autoComplete="tel"
          {...phone}
          onChange={(event) => {
            event.target.value = formatPhone(event.target.value)
            void phone.onChange(event)
          }}
        />
      </FormField>
    </>
  )
}
