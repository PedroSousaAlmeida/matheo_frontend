import { z } from 'zod'
import { onlyDigits, parseMoney } from '@/lib/utils/format'
import { isValidCnpj, isValidCpf } from '@/schemas/document-schemas'
import type { CreateInvoicePayload } from '../types/invoices-types'

export const MAX_INVOICE_VALUE = 9_999_999_999.99

/**
 * Formulário de emissão. O tomador vem de um cliente salvo (`saved`) ou de
 * dados digitados (`new`); a saída já é o payload do POST /invoices.
 */
export const invoiceFormSchema = z
  .object({
    mode: z.enum(['saved', 'new']),
    customerId: z.string(),
    tomadorDocumento: z.string(),
    tomadorNome: z.string(),
    tomadorEmail: z.string(),
    saveCustomer: z.boolean(),
    descricao: z
      .string()
      .trim()
      .min(1, 'Descreva o serviço prestado.')
      .max(2000, 'Use no máximo 2000 caracteres.'),
    valor: z.string(),
    codigoTributacao: z
      .string()
      .regex(/^\d{2}\.\d{2}\.\d{2}$/, 'Use o formato 00.00.00.'),
  })
  .superRefine((form, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message })
    const amount = parseMoney(form.valor)
    if (amount <= 0) issue('valor', 'Informe um valor maior que zero.')
    if (amount > MAX_INVOICE_VALUE) issue('valor', 'Valor acima do permitido.')

    if (form.mode === 'saved') {
      if (!form.customerId) issue('customerId', 'Escolha um cliente.')
      return
    }
    const doc = onlyDigits(form.tomadorDocumento)
    const validDoc = doc.length === 11 ? isValidCpf(doc) : isValidCnpj(doc)
    if (!validDoc)
      issue('tomadorDocumento', 'CPF ou CNPJ inválido. Confira os números.')
    const name = form.tomadorNome.trim()
    if (name.length < 2 || name.length > 150)
      issue('tomadorNome', 'Informe o nome do cliente.')
    const email = form.tomadorEmail.trim()
    if (email && !z.email().safeParse(email).success)
      issue('tomadorEmail', 'E-mail inválido.')
  })
  .transform((form): CreateInvoicePayload => {
    const service = {
      descricao: form.descricao.trim(),
      valor: parseMoney(form.valor),
      codigoTributacao: form.codigoTributacao,
    }
    if (form.mode === 'saved') return { customerId: form.customerId, ...service }
    const email = form.tomadorEmail.trim()
    return {
      tomadorDocumento: onlyDigits(form.tomadorDocumento),
      tomadorNome: form.tomadorNome.trim(),
      ...(email && { tomadorEmail: email }),
      ...(form.saveCustomer && { saveCustomer: true }),
      ...service,
    }
  })

export type InvoiceFormValues = z.input<typeof invoiceFormSchema>

export const EMPTY_INVOICE_FORM: InvoiceFormValues = {
  mode: 'new',
  customerId: '',
  tomadorDocumento: '',
  tomadorNome: '',
  tomadorEmail: '',
  saveCustomer: true,
  descricao: '',
  valor: '',
  codigoTributacao: '',
}

export const cancelInvoiceSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(15, 'Explique o motivo com pelo menos 15 caracteres.')
    .max(255, 'Use no máximo 255 caracteres.'),
})
