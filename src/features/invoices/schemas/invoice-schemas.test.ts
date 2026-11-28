import { describe, expect, it } from 'vitest'
import {
  EMPTY_INVOICE_FORM,
  invoiceFormSchema,
  MAX_INVOICE_VALUE,
} from './invoice-schemas'

const service = {
  descricao: ' Consultoria ',
  valor: '1.250,50',
  codigoTributacao: '01.01.01',
}

const issuesOf = (input: Partial<typeof EMPTY_INVOICE_FORM>) => {
  const result = invoiceFormSchema.safeParse({ ...EMPTY_INVOICE_FORM, ...input })
  return result.success ?
      {}
    : Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]))
}

describe('invoiceFormSchema', () => {
  it('cliente salvo vira payload com customerId', () => {
    const payload = invoiceFormSchema.parse({
      ...EMPTY_INVOICE_FORM,
      ...service,
      mode: 'saved',
      customerId: 'c1',
    })
    expect(payload).toEqual({
      customerId: 'c1',
      descricao: 'Consultoria',
      valor: 1250.5,
      codigoTributacao: '01.01.01',
    })
  })

  it('cliente novo vira payload com tomador, e-mail e salvar', () => {
    const payload = invoiceFormSchema.parse({
      ...EMPTY_INVOICE_FORM,
      ...service,
      tomadorDocumento: '529.982.247-25',
      tomadorNome: ' Ana ',
      tomadorEmail: 'ana@x.com',
      saveCustomer: true,
    })
    expect(payload).toEqual({
      tomadorDocumento: '52998224725',
      tomadorNome: 'Ana',
      tomadorEmail: 'ana@x.com',
      saveCustomer: true,
      descricao: 'Consultoria',
      valor: 1250.5,
      codigoTributacao: '01.01.01',
    })
  })

  it('cliente novo sem e-mail e sem salvar omite os dois campos', () => {
    const payload = invoiceFormSchema.parse({
      ...EMPTY_INVOICE_FORM,
      ...service,
      tomadorDocumento: '11444777000161',
      tomadorNome: 'Padaria',
      saveCustomer: false,
    })
    expect(payload).not.toHaveProperty('tomadorEmail')
    expect(payload).not.toHaveProperty('saveCustomer')
  })

  it('aponta cada campo inválido', () => {
    expect(issuesOf({ mode: 'saved' })).toMatchObject({
      customerId: 'Escolha um cliente.',
      valor: 'Informe um valor maior que zero.',
      descricao: 'Descreva o serviço prestado.',
      codigoTributacao: 'Use o formato 00.00.00.',
    })
    expect(
      issuesOf({ tomadorDocumento: '123', tomadorNome: 'A', tomadorEmail: 'x@' })
    ).toMatchObject({
      tomadorDocumento: 'CPF ou CNPJ inválido. Confira o que foi digitado.',
      tomadorNome: 'Informe o nome do cliente.',
      tomadorEmail: 'E-mail inválido.',
    })
  })

  it('recusa valor acima do limite da API', () => {
    const tooBig = String(Math.round((MAX_INVOICE_VALUE + 1) * 100))
    expect(issuesOf({ valor: tooBig }).valor).toBe('Valor acima do permitido.')
  })
})
