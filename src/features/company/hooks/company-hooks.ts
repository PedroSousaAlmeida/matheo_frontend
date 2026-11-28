import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { extractErrorMessage } from '@/lib/utils/extract-error-message'
import { companyServices } from '../api/company-api'
import type {
  CreateCompanyPayload,
  UpdateCompanyPayload,
  UploadCertificatePayload,
} from '../types/company-types'

export const companyKeys = {
  all: ['company'] as const,
  mine: () => [...companyKeys.all, 'me'] as const,
}

// Avisos dependem do estado da empresa (certificado, teste).
const ALERTS_KEY = ['alerts'] as const

export const useMyCompany = (options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: companyKeys.mine(),
    queryFn: companyServices.getMine,
    enabled: options?.enabled,
    staleTime: 5 * 60_000,
  })

export function useCreateCompany() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateCompanyPayload) =>
      companyServices.create(payload),
    onSuccess: (company) => queryClient.setQueryData(companyKeys.mine(), company),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ALERTS_KEY }),
  })
}

export function useUpdateCompany() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateCompanyPayload) =>
      companyServices.update(payload),
    onSuccess: (company) => {
      queryClient.setQueryData(companyKeys.mine(), company)
      toast.success('Dados da empresa salvos')
    },
    onError: (error) =>
      toast.error('Não foi possível salvar', {
        description: extractErrorMessage(error, 'Tente de novo.'),
      }),
  })
}

export function useUploadCertificate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UploadCertificatePayload) =>
      companyServices.uploadCertificate(payload),
    onSuccess: (company) => queryClient.setQueryData(companyKeys.mine(), company),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ALERTS_KEY }),
  })
}
