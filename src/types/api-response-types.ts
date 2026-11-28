/**
 * Formatos que a API do MATHEO devolve (contrato: docs/openapi.json do back).
 *
 * Recurso único volta sem envelope (o próprio objeto). Listas voltam paginadas.
 */
export interface Paginated<T> {
  data: T[]
  page: number
  limit: number
  total: number
}

export interface PaginationParams {
  page?: number
  limit?: number
}

/** Corpo de todo erro da API. `requestId` = header `x-request-id`. */
export interface ApiErrorResponse {
  statusCode: number
  message: string
  /** Validação: lista de mensagens por campo. Negócio: objeto com contexto. */
  details?: string[] | Record<string, unknown>
  requestId: string
}
