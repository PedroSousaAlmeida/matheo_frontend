import { z } from 'zod'
import {
  documentField,
  optionalEmail,
  optionalPhone,
} from '@/schemas/document-schemas'
import type {
  CreateCustomerPayload,
  UpdateCustomerPayload,
} from '../types/customers-types'

/** Mesmo formulário para cadastrar e editar; a saída já vem só com dígitos. */
export const customerFormSchema = z.object({
  documento: documentField,
  nome: z
    .string()
    .trim()
    .min(2, 'Informe o nome do cliente.')
    .max(150, 'Use no máximo 150 caracteres.'),
  email: optionalEmail,
  telefone: optionalPhone,
})

export type CustomerFormValues = z.input<typeof customerFormSchema>
type CustomerFormOutput = z.output<typeof customerFormSchema>

export const toCreatePayload = (
  values: CustomerFormOutput
): CreateCustomerPayload => ({
  documento: values.documento,
  nome: values.nome,
  ...(values.email && { email: values.email }),
  ...(values.telefone && { telefone: values.telefone }),
})

/** Na edição, e-mail ou telefone esvaziado vai como `null` para limpar. */
export const toUpdatePayload = (
  values: CustomerFormOutput
): UpdateCustomerPayload => ({
  documento: values.documento,
  nome: values.nome,
  email: values.email ?? null,
  telefone: values.telefone ?? null,
})

export const EMPTY_CUSTOMER_FORM: CustomerFormValues = {
  documento: '',
  nome: '',
  email: '',
  telefone: '',
}
