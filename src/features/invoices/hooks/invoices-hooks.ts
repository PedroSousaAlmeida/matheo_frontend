import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { customersKeys } from '@/features/customers'
import { extractErrorMessage } from '@/lib/utils/extract-error-message'
import { invoicesServices } from '../api/invoices-api'
import type {
  CancelInvoicePayload,
  CreateInvoicePayload,
  InvoiceListParams,
} from '../types/invoices-types'

export const invoicesKeys = {
  all: ['invoices'] as const,
  lists: () => [...invoicesKeys.all, 'list'] as const,
  list: (params: InvoiceListParams) => [...invoicesKeys.lists(), params] as const,
  summary: () => [...invoicesKeys.all, 'summary'] as const,
  detail: (id: string) => [...invoicesKeys.all, 'detail', id] as const,
}

const ALERTS_KEY = ['alerts'] as const

export const useInvoices = (params: InvoiceListParams) =>
  useQuery({
    queryKey: invoicesKeys.list(params),
    queryFn: () => invoicesServices.list(params),
    placeholderData: keepPreviousData,
  })

export const useInvoiceSummary = () =>
  useQuery({
    queryKey: invoicesKeys.summary(),
    queryFn: invoicesServices.summary,
  })

export const useInvoice = (id: string) =>
  useQuery({
    queryKey: invoicesKeys.detail(id),
    queryFn: () => invoicesServices.get(id),
  })

/**
 * Emite a nota. Sem toast de erro aqui: a tela mostra o motivo (rejeição do
 * fisco, certificado, teste vencido) no próprio formulário.
 */
export function useCreateInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateInvoicePayload) =>
      invoicesServices.create(payload),
    onSuccess: (invoice) =>
      queryClient.setQueryData(invoicesKeys.detail(invoice.id), invoice),
    onSettled: (_data, _error, payload) => {
      void queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: invoicesKeys.summary() })
      void queryClient.invalidateQueries({ queryKey: ALERTS_KEY })
      if ('saveCustomer' in payload && payload.saveCustomer)
        void queryClient.invalidateQueries({ queryKey: customersKeys.all })
    },
  })
}

export function useCancelInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CancelInvoicePayload) =>
      invoicesServices.cancel(payload),
    onSuccess: (invoice) => {
      queryClient.setQueryData(invoicesKeys.detail(invoice.id), invoice)
      toast.success('Nota cancelada')
    },
    onError: (error) =>
      toast.error('Não foi possível cancelar', {
        description: extractErrorMessage(error, 'Tente de novo.'),
      }),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: invoicesKeys.summary() })
    },
  })
}

/** Abre o PDF numa aba nova ou baixa o XML. */
export function useDownloadInvoice() {
  return useMutation({
    mutationFn: async ({ id, kind }: { id: string; kind: 'pdf' | 'xml' }) => {
      const blob = await invoicesServices.download(id, kind)
      const url = URL.createObjectURL(blob)
      if (kind === 'pdf') window.open(url, '_blank', 'noopener')
      else {
        const link = document.createElement('a')
        link.href = url
        link.download = `nfse-${id}.xml`
        link.click()
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    },
    onError: (error) =>
      toast.error('Não foi possível abrir o arquivo', {
        description: extractErrorMessage(error, 'Tente de novo.'),
      }),
  })
}
