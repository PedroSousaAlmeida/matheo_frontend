import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { extractErrorMessage } from '@/lib/utils/extract-error-message'
import { customersServices } from '../api/customers-api'
import type {
  CreateCustomerPayload,
  CustomerListParams,
  UpdateCustomerPayload,
} from '../types/customers-types'

export const customersKeys = {
  all: ['customers'] as const,
  lists: () => [...customersKeys.all, 'list'] as const,
  list: (params: CustomerListParams) =>
    [...customersKeys.lists(), params] as const,
}

/** Só os clientes (busca do seletor da emissão). */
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

/** Página completa, com total, para a tela de clientes. */
export const useCustomersPage = (params: CustomerListParams) =>
  useQuery({
    queryKey: customersKeys.list(params),
    queryFn: () => customersServices.list(params),
    placeholderData: keepPreviousData,
  })

/** Erro de criar/editar fica no formulário (ex.: documento já cadastrado). */
export function useCreateCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateCustomerPayload) =>
      customersServices.create(payload),
    onSuccess: (customer) => toast.success(`${customer.nome} foi cadastrado`),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: customersKeys.all }),
  })
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: UpdateCustomerPayload
    }) => customersServices.update(id, payload),
    onSuccess: () => toast.success('Cliente atualizado'),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: customersKeys.all }),
  })
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => customersServices.remove(id),
    onSuccess: () => toast.success('Cliente excluído'),
    onError: (error) =>
      toast.error('Não foi possível excluir', {
        description: extractErrorMessage(error, 'Tente de novo.'),
      }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: customersKeys.all }),
  })
}
