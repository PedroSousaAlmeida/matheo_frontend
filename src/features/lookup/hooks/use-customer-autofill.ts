import type { UseQueryResult } from '@tanstack/react-query'
import type { CnpjLookup } from '../types/lookup-types'
import { useCnpjAutofill } from './use-cnpj-autofill'

/**
 * Cliente com CNPJ: preenche nome (razão social) e e-mail, só nos campos
 * vazios, para nunca sobrescrever o que já foi digitado ou cadastrado.
 */
export function useCustomerAutofill(
  documento: string,
  current: { nome: string; email: string },
  fill: (field: 'nome' | 'email', value: string) => void
): UseQueryResult<CnpjLookup> {
  return useCnpjAutofill(documento, (data) => {
    if (!current.nome.trim()) fill('nome', data.razaoSocial)
    if (!current.email.trim() && data.email) fill('email', data.email)
  })
}
