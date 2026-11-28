import { describe, expect, it } from 'vitest'
import { placeName, UF_SIGLAS, ufFromMunicipality } from './places'

describe('lugares', () => {
  it('descobre a UF pelo prefixo IBGE do município', () => {
    expect(ufFromMunicipality('3550308')).toBe('SP')
    expect(ufFromMunicipality('5300108')).toBe('DF')
    expect(ufFromMunicipality('9900000')).toBeNull()
    expect(ufFromMunicipality('')).toBeNull()
    expect(ufFromMunicipality(null)).toBeNull()
  })

  it('escreve o nome da cidade como as pessoas escrevem', () => {
    expect(placeName('SÃO JOSÉ DOS CAMPOS')).toBe('São José dos Campos')
    expect(placeName('RIO DE JANEIRO')).toBe('Rio de Janeiro')
    expect(placeName('Campinas')).toBe('Campinas')
  })

  it('lista as 27 UFs em ordem', () => {
    expect(UF_SIGLAS).toHaveLength(27)
    expect(UF_SIGLAS[0]).toBe('AC')
  })
})
