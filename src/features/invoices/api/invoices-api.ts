import { axiosClient } from '@/lib/axios-client'
import type { Paginated } from '@/types/api-response-types'
import type {
  CancelInvoicePayload,
  CreateInvoicePayload,
  Invoice,
  InvoiceListParams,
  InvoiceSummary,
} from '../types/invoices-types'

const BASE_URL = '/invoices'

export const invoicesServices = {
  list: async (params: InvoiceListParams) => {
    const response = await axiosClient.get<Paginated<Invoice>>(BASE_URL, {
      params,
    })
    return response.data
  },

  /** KPIs do painel, calculados no servidor (só notas emitidas somam). */
  summary: async () => {
    const response = await axiosClient.get<InvoiceSummary>(`${BASE_URL}/summary`)
    return response.data
  },

  get: async (id: string) => {
    const response = await axiosClient.get<Invoice>(`${BASE_URL}/${id}`)
    return response.data
  },

  /** Emissão síncrona: a resposta já traz o resultado do fisco. */
  create: async (payload: CreateInvoicePayload) => {
    const response = await axiosClient.post<Invoice>(BASE_URL, payload)
    return response.data
  },

  cancel: async ({ id, motivo }: CancelInvoicePayload) => {
    const response = await axiosClient.post<Invoice>(`${BASE_URL}/${id}/cancel`, {
      motivo,
    })
    return response.data
  },

  /** PDF (DANFSe) ou XML como arquivo, para abrir ou baixar. */
  download: async (id: string, kind: 'pdf' | 'xml') => {
    const response = await axiosClient.get<Blob>(`${BASE_URL}/${id}/${kind}`, {
      responseType: 'blob',
    })
    return response.data
  },
}
