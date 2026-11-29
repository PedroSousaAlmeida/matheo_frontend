import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useNavigate, type NavigateFunction } from 'react-router'
import { toast } from 'sonner'
import { customersKeys } from '@/features/customers'
import { extractErrorMessage } from '@/lib/utils/extract-error-message'
import { invoicesServices } from '../api/invoices-api'
import { fiscalErrorView } from '../lib/emission-error'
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

/** Toast de erro: certificado e recusa do fisco ganham título e atalho próprios. */
function notifyError(
  error: unknown,
  title: string,
  navigate: NavigateFunction,
  action?: 'o cancelamento'
) {
  const fiscal = fiscalErrorView(error, action)
  const link = fiscal?.link
  toast.error(fiscal?.title ?? title, {
    description: fiscal?.body ?? extractErrorMessage(error, 'Tente de novo.'),
    action: link && { label: link.label, onClick: () => navigate(link.to) },
  })
}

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
  const navigate = useNavigate()
  return useMutation({
    mutationFn: (payload: CancelInvoicePayload) =>
      invoicesServices.cancel(payload),
    onSuccess: (invoice) => {
      queryClient.setQueryData(invoicesKeys.detail(invoice.id), invoice)
      toast.success('Nota cancelada')
    },
    onError: (error) =>
      notifyError(error, 'Não foi possível cancelar', navigate, 'o cancelamento'),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: invoicesKeys.summary() })
    },
  })
}

type FileKind = 'pdf' | 'xml'

function saveAs(url: string, name: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
}

/**
 * Abre o PDF numa aba nova ou baixa o XML.
 *
 * A aba do PDF é aberta já no clique (antes do download), senão o bloqueador
 * de pop-up a barra por estar fora do gesto do usuário. Se mesmo assim não
 * abrir, o PDF é baixado como arquivo.
 */
export function useDownloadInvoice() {
  const navigate = useNavigate()
  const mutation = useMutation({
    mutationFn: async ({
      id,
      kind,
      tab,
    }: {
      id: string
      kind: FileKind
      tab: Window | null
    }) => {
      const blob = await invoicesServices.download(id, kind)
      const url = URL.createObjectURL(blob)
      if (tab) tab.location.href = url
      else saveAs(url, `nfse-${id}.${kind}`)
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    },
    onError: (error, { tab }) => {
      tab?.close()
      notifyError(error, 'Não foi possível abrir o arquivo', navigate)
    },
  })

  /** Chamar direto no clique do botão. */
  const download = (id: string, kind: FileKind) => {
    const tab = kind === 'pdf' ? window.open('', '_blank') : null
    if (tab) tab.opener = null
    mutation.mutate({ id, kind, tab })
  }

  return { download, isPending: mutation.isPending }
}
