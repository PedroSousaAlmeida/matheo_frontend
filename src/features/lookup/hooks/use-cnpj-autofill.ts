import { useEffect, useRef } from 'react'
import type { CnpjLookup } from '../types/lookup-types'
import { useCnpjLookup } from './lookup-hooks'

/**
 * Consulta o CNPJ digitado e chama `onFound` uma vez por CNPJ encontrado,
 * para o formulário se preencher. Devolve a consulta para mostrar o status.
 */
export function useCnpjAutofill(
  documento: string,
  onFound: (data: CnpjLookup) => void
) {
  const lookup = useCnpjLookup(documento)
  const latest = useRef(onFound)
  const applied = useRef<string | null>(null)

  useEffect(() => {
    latest.current = onFound
  })

  // Sincroniza o resultado com o formulário (não busca dado: só aplica).
  useEffect(() => {
    if (!lookup.data || applied.current === lookup.data.cnpj) return
    applied.current = lookup.data.cnpj
    latest.current(lookup.data)
  }, [lookup.data])

  return lookup
}
