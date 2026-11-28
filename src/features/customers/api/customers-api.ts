import { axiosClient } from '@/lib/axios-client'
import type { Paginated } from '@/types/api-response-types'
import type { Customer, CustomerListParams } from '../types/customers-types'

const BASE_URL = '/customers'

export const customersServices = {
  /** Busca por nome (contém) ou início do documento, em ordem de nome. */
  list: async (params: CustomerListParams) => {
    const response = await axiosClient.get<Paginated<Customer>>(BASE_URL, {
      params,
    })
    return response.data
  },
}
