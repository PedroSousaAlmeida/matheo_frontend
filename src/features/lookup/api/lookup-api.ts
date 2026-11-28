import { axiosClient } from '@/lib/axios-client'
import type { CnpjLookup, MunicipalitiesResponse } from '../types/lookup-types'

const BASE_URL = '/lookup'

/** Consultas públicas (a API fala com a BrasilAPI; o front nunca direto). */
export const lookupServices = {
  cnpj: async (cnpj: string) => {
    const response = await axiosClient.get<CnpjLookup>(`${BASE_URL}/cnpj`, {
      params: { cnpj },
    })
    return response.data
  },

  municipalities: async (uf: string) => {
    const response = await axiosClient.get<MunicipalitiesResponse>(
      `${BASE_URL}/municipios`,
      { params: { uf } }
    )
    return response.data
  },
}
