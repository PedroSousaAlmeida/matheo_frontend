import { describe, expect, it } from 'vitest'
import {
  cnpjField,
  documentField,
  isValidCnpj,
  isValidCpf,
  optionalEmail,
  optionalPhone,
  optionalText,
} from './document-schemas'

describe('CPF e CNPJ', () => {
  it('valida o dígito verificador do CPF', () => {
    expect(isValidCpf('529.982.247-25')).toBe(true)
    expect(isValidCpf('529.982.247-24')).toBe(false)
    expect(isValidCpf('111.111.111-11')).toBe(false)
    expect(isValidCpf('123')).toBe(false)
  })

  it('valida o dígito verificador do CNPJ', () => {
    expect(isValidCnpj('11.444.777/0001-61')).toBe(true)
    expect(isValidCnpj('11.444.777/0001-62')).toBe(false)
    expect(isValidCnpj('00000000000000')).toBe(false)
  })

  it('campos devolvem só os dígitos', () => {
    expect(cnpjField.parse('11.444.777/0001-61')).toBe('11444777000161')
    expect(documentField.parse('529.982.247-25')).toBe('52998224725')
    expect(documentField.safeParse('123').success).toBe(false)
  })
})

describe('campos opcionais', () => {
  it('texto vazio vira undefined', () => {
    expect(optionalText.parse('  ')).toBeUndefined()
    expect(optionalText.parse(' abc ')).toBe('abc')
  })

  it('e-mail vazio é aceito e inválido é recusado', () => {
    expect(optionalEmail.parse('')).toBeUndefined()
    expect(optionalEmail.parse('a@b.com')).toBe('a@b.com')
    expect(optionalEmail.safeParse('a@').success).toBe(false)
  })

  it('telefone precisa de DDD', () => {
    expect(optionalPhone.parse('')).toBeUndefined()
    expect(optionalPhone.parse('(11) 98765-4321')).toBe('11987654321')
    expect(optionalPhone.safeParse('9876').success).toBe(false)
  })
})
