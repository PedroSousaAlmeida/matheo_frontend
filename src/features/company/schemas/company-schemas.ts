import { z } from 'zod'
import type { UpdateCompanyPayload } from '../types/company-types'
import {
  cnpjField,
  optionalEmail,
  optionalPhone,
  optionalText,
} from '@/schemas/document-schemas'

const companyFields = {
  razaoSocial: z
    .string()
    .trim()
    .min(2, 'Informe a razão social.')
    .max(150, 'Use no máximo 150 caracteres.'),
  inscricaoMunicipal: optionalText,
  codigoMunicipio: z
    .string()
    .trim()
    .regex(/^\d{7}$/, 'Escolha o estado e a cidade.'),
  email: optionalEmail,
  telefone: optionalPhone,
}

export const createCompanySchema = z.object({ cnpj: cnpjField, ...companyFields })
/**
 * Mesmo formulário do onboarding; o CNPJ é só exibido e não vai no PATCH.
 * Campo opcional esvaziado vai como `null`: sem a chave o back manteria o
 * valor antigo.
 */
export const updateCompanySchema = z
  .object({ cnpj: z.string(), ...companyFields })
  .transform((values): UpdateCompanyPayload => {
    const { cnpj, inscricaoMunicipal, email, telefone, ...required } = values
    void cnpj
    return {
      ...required,
      inscricaoMunicipal: inscricaoMunicipal ?? null,
      email: email ?? null,
      telefone: telefone ?? null,
    }
  })

export type CreateCompanyForm = z.input<typeof createCompanySchema>

export const EMPTY_COMPANY_FORM: CreateCompanyForm = {
  cnpj: '',
  razaoSocial: '',
  inscricaoMunicipal: '',
  codigoMunicipio: '',
  email: '',
  telefone: '',
}

export const MAX_CERTIFICATE_BYTES = 10 * 1024

export const certificateSchema = z.object({
  file: z
    .instanceof(File, { message: 'Escolha o arquivo do certificado.' })
    .refine(
      (f) => /\.(pfx|p12)$/i.test(f.name),
      'O certificado A1 é um arquivo .pfx ou .p12.'
    )
    .refine(
      (f) => f.size <= MAX_CERTIFICATE_BYTES,
      'O arquivo passa de 10 KB. Confira se é o certificado A1.'
    ),
  password: z.string().min(1, 'Informe a senha do certificado.'),
})

export type CertificateForm = z.input<typeof certificateSchema>
