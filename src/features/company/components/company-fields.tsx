import {
  Controller,
  type Control,
  type FieldErrors,
  type FieldValues,
  type UseFormRegister,
} from 'react-hook-form'
import { FormField } from '@/components/_shared/form-field'
import { Input } from '@/components/ui/input'
import { MunicipalitySelect } from '@/features/lookup'
import { formatPhone } from '@/lib/utils/format'
import type { CreateCompanyForm } from '../schemas/company-schemas'

/**
 * Campos da empresa comuns ao onboarding e à tela Empresa. Os dois formulários
 * usam o mesmo tipo; na tela Empresa o CNPJ só é exibido (não muda).
 */
export function CompanyFields<TOutput extends FieldValues>({
  register,
  control,
  errors,
}: {
  register: UseFormRegister<CreateCompanyForm>
  /** TOutput: o que o schema de cada tela entrega (criar ou editar). */
  control: Control<CreateCompanyForm, unknown, TOutput>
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
      <Controller
        control={control}
        name="codigoMunicipio"
        render={({ field }) => (
          <FormField
            id="codigoMunicipio"
            label="Município"
            error={errors.codigoMunicipio?.message}
          >
            <MunicipalitySelect
              ref={field.ref}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          </FormField>
        )}
      />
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
