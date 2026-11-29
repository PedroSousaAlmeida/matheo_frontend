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

  it('valida CNPJ alfanumérico (IN RFB 2.229/2024)', () => {
    expect(isValidCnpj('12.ABC.345/01DE-35')).toBe(true)
    expect(isValidCnpj('12abc34501de35')).toBe(true)
    expect(isValidCnpj('7K3MP9Q2000A09')).toBe(true)
    expect(isValidCnpj('12ABC34501DE36')).toBe(false)
    // Dígito verificador é sempre número.
    expect(isValidCnpj('12ABC34501DE3A')).toBe(false)
    expect(isValidCnpj('AAAAAAAAAAAAAA')).toBe(false)
  })

  it('CNPJ alfanumérico sai em maiúsculas e sem máscara', () => {
    expect(cnpjField.parse('12.abc.345/01de-35')).toBe('12ABC34501DE35')
    expect(documentField.parse('7k.3mp.9q2/000a-09')).toBe('7K3MP9Q2000A09')
    // CPF continua só números.
    expect(documentField.safeParse('5299822472A').success).toBe(false)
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
