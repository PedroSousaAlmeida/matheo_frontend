import { AxiosError } from 'axios'
import { ZodError } from 'zod'
import type { ApiErrorResponse } from '@/types/api-response-types'
import {
  GENERIC_VALIDATION_MESSAGE,
  translateValidationDetail,
} from './validation-messages'

const DEFAULT_MESSAGE = 'Não foi possível concluir a ação'

export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'statusCode' in value &&
    typeof value.statusCode === 'number' &&
    'message' in value &&
    typeof value.message === 'string'
  )
}

const STATUS_MESSAGES: Record<number, string> = {
  401: 'Sua sessão terminou. Entre de novo para continuar.',
  402: 'Seu período de teste acabou. Escolha um plano para continuar emitindo.',
  403: 'Você não tem permissão para esta ação.',
  404: 'Não encontramos o que você procurou. Atualize a página e tente de novo.',
  409: 'Isso conflita com o que já está salvo. Atualize a página e tente de novo.',
  429: 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.',
  502: 'O sistema da Receita não respondeu. Tente de novo em instantes.',
  503: 'O serviço está indisponível agora. Tente de novo em instantes.',
}

/**
 * Traduz qualquer erro (axios, zod, Error) em uma frase para a tela.
 * O texto do back vem em inglês e nunca é mostrado: validação (400) é
 * traduzida pelo nome do campo; os demais status têm frase própria, ou caem
 * no `fallback` que cada tela passa. Telas com regra específica (409 de
 * documento repetido, 422 da emissão) tratam o erro antes de chamar aqui.
 */
export function extractErrorMessage(
  error: unknown,
  fallback = DEFAULT_MESSAGE
): string {
  if (error instanceof AxiosError) {
    const body: unknown = error.response?.data
    const status =
      isApiErrorResponse(body) ? body.statusCode : error.response?.status
    if (isApiErrorResponse(body) && Array.isArray(body.details)) {
      const first = body.details.find((d): d is string => typeof d === 'string')
      if (first) return translateValidationDetail(first)
    }
    if (status === 400) return GENERIC_VALIDATION_MESSAGE
    if (status && STATUS_MESSAGES[status]) return STATUS_MESSAGES[status]
    if (!error.response)
      return 'Sem conexão com o servidor. Verifique a internet e tente de novo.'
    return fallback
  }
  if (error instanceof ZodError) return error.issues[0]?.message ?? fallback
  if (error instanceof Error && error.message) return error.message
  return fallback
}

/** Id da requisição para mostrar em telas de erro e suporte. */
export function extractRequestId(error: unknown): string | null {
  if (!(error instanceof AxiosError)) return null
  const body: unknown = error.response?.data
  if (isApiErrorResponse(body) && body.requestId) return body.requestId
  const header: unknown = error.response?.headers?.['x-request-id']
  return typeof header === 'string' ? header : null
}
