import { axiosClient } from '@/lib/axios-client'
import type { Paginated } from '@/types/api-response-types'
import type {
  CreateCustomerPayload,
  Customer,
  CustomerListParams,
  UpdateCustomerPayload,
} from '../types/customers-types'

const BASE_URL = '/customers'

export const customersServices = {
  /** Busca por nome (contém) ou início do documento, em ordem de nome. */
  list: async (params: CustomerListParams) => {
    const response = await axiosClient.get<Paginated<Customer>>(BASE_URL, {
      params,
    })
    return response.data
  },

  create: async (payload: CreateCustomerPayload) => {
    const response = await axiosClient.post<Customer>(BASE_URL, payload)
    return response.data
  },

  update: async (id: string, payload: UpdateCustomerPayload) => {
    const response = await axiosClient.patch<Customer>(
      `${BASE_URL}/${id}`,
      payload
    )
    return response.data
  },

  /** Notas antigas do cliente continuam intactas (ficam sem vínculo). */
  remove: async (id: string) => {
    await axiosClient.delete(`${BASE_URL}/${id}`)
  },
}
