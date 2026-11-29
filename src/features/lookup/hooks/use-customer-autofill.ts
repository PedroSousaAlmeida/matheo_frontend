import { useRef } from 'react'
import { fillUntouched } from '../lib/fill-untouched'
import { useCnpjAutofill } from './use-cnpj-autofill'

type CustomerField = 'nome' | 'email'

/**
 * Cliente com CNPJ: preenche nome (razão social) e e-mail que a pessoa não
 * mexeu. Trocar o CNPJ troca o que veio da consulta anterior.
 */
export function useCustomerAutofill(
  documento: string,
  current: Record<CustomerField, string>,
  fill: (field: CustomerField, value: string) => void
) {
  const last = useRef<Partial<Record<CustomerField, string>>>({})
  return useCnpjAutofill(documento, (data) =>
    fillUntouched(
      { nome: data.razaoSocial, email: data.email ?? '' },
      (field) => current[field],
      fill,
      last
    )
  )
}
