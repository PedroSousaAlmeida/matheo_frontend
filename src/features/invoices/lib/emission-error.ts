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

const message = (error: AxiosError): string => {
  const body: unknown = error.response?.data
  return isApiErrorResponse(body) ? body.message : ''
}

/** Traduz o erro do POST /invoices no aviso que a tela de emissão mostra. */
export function emissionErrorView(error: unknown): EmissionErrorView {
  if (error instanceof AxiosError && error.response) {
    const { status } = error.response
    const code = detail(error, 'code') ?? ''
    const reason = detail(error, 'reason')
    // 422 de certificado: hoje o back manda só a mensagem; o formato novo
    // traz details.code. Rejeição do fisco é a única que traz `reason`.
    const certificateProblem =
      status === 422 && (code.startsWith('CERTIFICATE') || !reason)
    if (certificateProblem) {
      const expired =
        code === 'CERTIFICATE_EXPIRED' || /expired/i.test(message(error))
      return expired ?
          {
            tone: 'critical',
            title: 'O certificado digital venceu',
            body: 'Com o certificado vencido a Receita não aceita a nota. Envie o certificado A1 novo da empresa e tente de novo.',
            link: { to: '/empresa', label: 'Enviar certificado novo' },
          }
        : {
            tone: 'critical',
            title: 'Falta enviar o certificado digital',
            body: 'Sem ele a nota não pode ser assinada e enviada à Receita. Envie o certificado A1 da empresa e tente de novo.',
            link: { to: '/empresa', label: 'Enviar certificado' },
          }
    }
    if (status === 422)
      return {
        tone: 'critical',
        title: 'A Receita recusou a nota',
        body: `${reason} Corrija os dados e emita de novo.`,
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
