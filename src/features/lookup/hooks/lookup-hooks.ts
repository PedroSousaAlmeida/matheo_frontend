import { useQuery } from '@tanstack/react-query'
import { onlyDigits } from '@/lib/utils/format'
import { isValidCnpj } from '@/schemas/document-schemas'
import { lookupServices } from '../api/lookup-api'

export const lookupKeys = {
  all: ['lookup'] as const,
  cnpj: (cnpj: string) => [...lookupKeys.all, 'cnpj', cnpj] as const,
  municipalities: (uf: string) => [...lookupKeys.all, 'municipios', uf] as const,
}

/**
 * Consulta o CNPJ assim que ele está completo e válido. Sem novas
 * tentativas: 404/503 significam "siga preenchendo à mão".
 */
export function useCnpjLookup(documento: string) {
  const cnpj = onlyDigits(documento)
  const ready = cnpj.length === 14 && isValidCnpj(cnpj)
  return useQuery({
    queryKey: lookupKeys.cnpj(cnpj),
    queryFn: () => lookupServices.cnpj(cnpj),
    enabled: ready,
    retry: false,
    staleTime: 60 * 60_000,
  })
}

/** Lista de municípios da UF; quase nunca muda, então fica em cache. */
export const useMunicipalities = (uf: string | null) =>
  useQuery({
    queryKey: lookupKeys.municipalities(uf ?? ''),
    queryFn: () => lookupServices.municipalities(uf ?? ''),
    enabled: Boolean(uf),
    staleTime: Infinity,
    gcTime: Infinity,
  })
