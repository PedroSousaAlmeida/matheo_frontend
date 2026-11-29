import { useEffect, useRef, useState } from 'react'
import type { CnpjLookup } from '../types/lookup-types'
import { useCnpjLookup } from './lookup-hooks'

/**
 * Consulta o CNPJ digitado e chama `onFound` uma vez por CNPJ encontrado,
 * para o formulário se preencher. `onFound` devolve se preencheu algo; a
 * tela usa isso para não dizer "preenchemos" quando nada mudou.
 */
export function useCnpjAutofill(
  documento: string,
  onFound: (data: CnpjLookup) => boolean
) {
  const lookup = useCnpjLookup(documento)
  const latest = useRef(onFound)
  const applied = useRef<string | null>(null)
  const [filled, setFilled] = useState(false)

  useEffect(() => {
    latest.current = onFound
  })

  // Sincroniza o resultado com o formulário (não busca dado: só aplica).
  useEffect(() => {
    if (!lookup.data || applied.current === lookup.data.cnpj) return
    applied.current = lookup.data.cnpj
    setFilled(latest.current(lookup.data))
  }, [lookup.data])

  return { lookup, filled: Boolean(lookup.data) && filled }
}
