import { AxiosError } from 'axios'
import type { NoticeTone } from '@/components/_shared/notice'
import {
  extractErrorMessage,
  isApiErrorResponse,
} from '@/lib/utils/extract-error-message'

export interface EmissionErrorView {
  tone: NoticeTone
  title: string
  body: string
  /** Atalho sugerido para resolver o problema. */
  link?: { to: string; label: string }
}

const detail = (error: AxiosError, key: string): string | undefined => {
  const body: unknown = error.response?.data
  if (!isApiErrorResponse(body) || Array.isArray(body.details)) return undefined
  const value = body.details?.[key]
  return typeof value === 'string' ? value : undefined
}

/** Traduz o erro do POST /invoices no aviso que a tela de emissão mostra. */
export function emissionErrorView(error: unknown): EmissionErrorView {
  if (error instanceof AxiosError && error.response) {
    const { status } = error.response
    const code = detail(error, 'code') ?? ''
    if (status === 422 && code.startsWith('CERTIFICATE'))
      return {
        tone: 'critical',
        title: 'Falta um certificado digital válido',
        body: 'Sem ele a Receita não aceita a nota. Envie o certificado A1 da empresa e tente de novo.',
        link: { to: '/empresa', label: 'Enviar certificado' },
      }
    if (status === 422)
      return {
        tone: 'critical',
        title: 'A Receita recusou a nota',
        body: `${detail(error, 'reason') ?? 'Motivo não informado.'} Corrija os dados e emita de novo.`,
      }
    if (status === 402)
      return {
        tone: 'critical',
        title: 'Seu período de teste terminou',
        body: 'Você ainda pode consultar e baixar as notas já emitidas. Para emitir novas, fale com a gente para ativar seu plano.',
      }
    if (status === 502)
      return {
        tone: 'warning',
        title: 'A Receita não respondeu a tempo',
        body: 'A nota ficou aguardando confirmação e aparece na sua lista. Não emita de novo para não duplicar.',
        link: { to: '/notas?status=PENDING', label: 'Ver notas aguardando' },
      }
    if (status === 409)
      return {
        tone: 'warning',
        title: 'Outra emissão estava em andamento',
        body: 'Espere alguns segundos e tente de novo.',
      }
  }
  return {
    tone: 'critical',
    title: 'Não foi possível emitir a nota',
    body: extractErrorMessage(error, 'Tente de novo em instantes.'),
  }
}
