import { describe, expect, it } from 'vitest'
import { firstName, initials } from './names'

describe('initials', () => {
  it('usa a primeira letra do primeiro e do último nome', () => {
    expect(initials('Ana Paula Lima')).toBe('AL')
  })
  it('usa só uma letra para nome único', () => {
    expect(initials('ana')).toBe('A')
  })
  it('devolve ? para nome vazio', () => {
    expect(initials('   ')).toBe('?')
  })
})

describe('firstName', () => {
  it('devolve o primeiro nome', () => {
    expect(firstName('  Ana Paula Lima ')).toBe('Ana')
  })
  it('devolve o próprio texto quando vazio', () => {
    expect(firstName('')).toBe('')
  })
})
