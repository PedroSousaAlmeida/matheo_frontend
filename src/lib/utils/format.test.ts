import { describe, expect, it } from 'vitest'
import {
  daysUntil,
  formatCurrency,
  formatDate,
  formatDocument,
  formatMoneyInput,
  formatPhone,
  formatTaxCode,
  normalizeSearch,
  parseMoney,
  plural,
} from './format'

// Intl usa espaço não separável entre "R$" e o número.
const plain = (value: string) => value.replace(/\s/g, ' ')

describe('formatação', () => {
  it('formata dinheiro em reais a partir de texto ou número', () => {
    expect(plain(formatCurrency('1250.5'))).toBe('R$ 1.250,50')
    expect(plain(formatCurrency(0))).toBe('R$ 0,00')
    expect(plain(formatCurrency('abc'))).toBe('R$ 0,00')
  })

  it('formata datas no fuso de São Paulo', () => {
    expect(formatDate('2026-09-01T02:00:00Z')).toBe('31/08/2026')
  })

  it('aplica máscara de CPF e de CNPJ conforme o tamanho', () => {
    expect(formatDocument('52998224725')).toBe('529.982.247-25')
    expect(formatDocument('11444777000161')).toBe('11.444.777/0001-61')
    expect(formatDocument('5299')).toBe('529.9')
  })

  it('aplica máscara de telefone fixo e celular', () => {
    expect(formatPhone('')).toBe('')
    expect(formatPhone('1')).toBe('(1')
    expect(formatPhone('1133334444')).toBe('(11) 3333-4444')
    expect(formatPhone('11987654321')).toBe('(11) 98765-4321')
  })

  it('digita dinheiro da direita para a esquerda', () => {
    expect(formatMoneyInput('')).toBe('')
    expect(formatMoneyInput('5')).toBe('0,05')
    expect(formatMoneyInput('125050')).toBe('1.250,50')
    expect(parseMoney('1.250,50')).toBe(1250.5)
    expect(parseMoney('')).toBe(0)
  })

  it('formata o código de tributação', () => {
    expect(formatTaxCode('010101')).toBe('01.01.01')
    expect(formatTaxCode('0107')).toBe('01.07')
  })

  it('máscara de CNPJ alfanumérico, também enquanto digita', () => {
    expect(formatDocument('12abc34501de35')).toBe('12.ABC.345/01DE-35')
    expect(formatDocument('12ABC')).toBe('12.ABC')
    expect(formatDocument('12.ABC.345/01DE-35xyz')).toBe('12.ABC.345/01DE-35')
    expect(formatDocument('')).toBe('')
  })

  it('busca de CNPJ alfanumérico vira o formato do back; nome fica', () => {
    expect(normalizeSearch('12.abc.345')).toBe('12ABC345')
    expect(normalizeSearch('7K3MP')).toBe('7K3MP')
    expect(normalizeSearch('Studio 2')).toBe('Studio 2')
    expect(normalizeSearch('Kappa')).toBe('Kappa')
  })

  it('busca com máscara de documento vira só dígitos', () => {
    expect(normalizeSearch(' 529.982 ')).toBe('529982')
    expect(normalizeSearch('11.444.777/0001')).toBe('114447770001')
    expect(normalizeSearch(' Padaria ')).toBe('Padaria')
  })

  it('conta dias até uma data e pluraliza', () => {
    const now = new Date('2026-11-27T12:00:00Z')
    expect(daysUntil('2026-12-01T12:00:00Z', now)).toBe(4)
    expect(daysUntil('2026-11-20T12:00:00Z', now)).toBe(-7)
    expect(plural(1, 'nota', 'notas')).toBe('1 nota')
    expect(plural(3, 'nota', 'notas')).toBe('3 notas')
  })
})
