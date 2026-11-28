import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { customersServices } from '../api/customers-api'
import type { CustomerListParams } from '../types/customers-types'

export const customersKeys = {
  all: ['customers'] as const,
  lists: () => [...customersKeys.all, 'list'] as const,
  list: (params: CustomerListParams) =>
    [...customersKeys.lists(), params] as const,
}

export const useCustomers = (
  params: CustomerListParams,
  options?: { enabled?: boolean }
) =>
  useQuery({
    queryKey: customersKeys.list(params),
    queryFn: () => customersServices.list(params),
    select: (page) => page.data,
    placeholderData: keepPreviousData,
    enabled: options?.enabled,
  })
