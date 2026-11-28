import { describe, expect, it } from 'vitest'
import { readReturnTo, safeReturnTo } from './return-to'

describe('safeReturnTo', () => {
  it('aceita caminho interno', () => {
    expect(safeReturnTo('/notas?page=2')).toBe('/notas?page=2')
  })
  it('recusa URL externa e protocolo relativo', () => {
    expect(safeReturnTo('https://malicioso.com')).toBe('/')
    expect(safeReturnTo('//malicioso.com')).toBe('/')
  })
  it('recusa valor que não é texto', () => {
    expect(safeReturnTo(undefined)).toBe('/')
  })
})

describe('readReturnTo', () => {
  it('lê o returnTo do state', () => {
    expect(readReturnTo({ returnTo: '/clientes' })).toBe('/clientes')
  })
  it('volta ao início sem state', () => {
    expect(readReturnTo(null)).toBe('/')
    expect(readReturnTo({ outro: 1 })).toBe('/')
  })
})
