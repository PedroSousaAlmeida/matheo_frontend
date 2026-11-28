import { describe, expect, it } from 'vitest'
import {
  customerFormSchema,
  toCreatePayload,
  toUpdatePayload,
} from './customer-schemas'

const parse = (input: Record<string, string>) =>
  customerFormSchema.parse({ email: '', telefone: '', ...input })

describe('formulário de cliente', () => {
  it('cadastro omite campos opcionais vazios', () => {
    const values = parse({ documento: '529.982.247-25', nome: ' Ana ' })
    expect(toCreatePayload(values)).toEqual({
      documento: '52998224725',
      nome: 'Ana',
    })
  })

  it('cadastro leva e-mail e telefone só com dígitos', () => {
    const values = parse({
      documento: '11.444.777/0001-61',
      nome: 'Padaria',
      email: 'fin@padaria.com',
      telefone: '(11) 3333-4444',
    })
    expect(toCreatePayload(values)).toMatchObject({
      email: 'fin@padaria.com',
      telefone: '1133334444',
    })
  })

  it('edição manda null para limpar e-mail e telefone', () => {
    const values = parse({ documento: '52998224725', nome: 'Ana' })
    expect(toUpdatePayload(values)).toEqual({
      documento: '52998224725',
      nome: 'Ana',
      email: null,
      telefone: null,
    })
  })

  it('recusa documento e nome inválidos', () => {
    const result = customerFormSchema.safeParse({
      documento: '123',
      nome: 'A',
      email: 'x@',
      telefone: '12',
    })
    expect(result.success).toBe(false)
    expect(result.error?.issues.map((i) => i.path[0])).toEqual([
      'documento',
      'nome',
      'email',
      'telefone',
    ])
  })
})
