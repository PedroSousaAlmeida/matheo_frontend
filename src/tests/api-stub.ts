import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import type { ApiErrorResponse } from '@/types/api-response-types'

/**
 * Respostas fixas para as chamadas HTTP de um teste. Não é um backend: não
 * guarda estado nem aplica regra de negócio. Cada teste diz o que a API real
 * responderia naquela situação (formato do docs/openapi.json do back).
 */
export interface StubRequest {
  method: string
  path: string
  /** Partes `:nome` do padrão da rota. */
  params: Record<string, string>
  query: Record<string, string>
  body: unknown
}

export interface StubReply {
  readonly stub: 'reply'
  status: number
  data?: unknown
}

/** Valor fixo (200) ou função que decide a resposta pelo pedido. */
export type StubRoute = unknown | ((req: StubRequest) => unknown)

/** `'GET /customers/:id'` → resposta. */
export type StubRoutes = Record<string, StubRoute>

export const reply = (status: number, data?: unknown): StubReply => ({
  stub: 'reply',
  status,
  data,
})

/** Erro no formato do back: `{ statusCode, message, details?, requestId }`. */
export const apiError = (
  status: number,
  message: string,
  details?: ApiErrorResponse['details']
): StubReply =>
  reply(status, {
    statusCode: status,
    message,
    ...(details !== undefined && { details }),
    requestId: 'test-request',
  })

const isReply = (value: unknown): value is StubReply =>
  typeof value === 'object' &&
  value !== null &&
  (value as StubReply).stub === 'reply'

function compile(key: string) {
  const [method = '', pattern = ''] = key.split(' ')
  const names: string[] = []
  const source = pattern
    .split('/')
    .map((part) => {
      if (!part.startsWith(':'))
        return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      names.push(part.slice(1))
      return '([^/]+)'
    })
    .join('/')
  return { method, regex: new RegExp(`^${source}$`), names }
}

export interface ApiStub {
  adapter: AxiosAdapter
  /** Pedidos recebidos, na ordem, para conferir o que a tela mandou. */
  calls: StubRequest[]
  /** Pedidos sem resposta definida no teste (o teste deve falhar). */
  unhandled: string[]
  /** Troca ou acrescenta rotas no meio do teste. */
  set: (routes: StubRoutes) => void
  /** Pedidos que casam com `METHOD /caminho` (sem query). */
  requests: (key: string) => StubRequest[]
}

export function createApiStub(initial: StubRoutes = {}): ApiStub {
  let routes: StubRoutes = { ...initial }
  const calls: StubRequest[] = []
  const unhandled: string[] = []

  const toResponse = (
    config: InternalAxiosRequestConfig,
    status: number,
    data: unknown
  ): AxiosResponse => ({
    status,
    statusText: '',
    data: data instanceof Blob ? data : structuredClone(data),
    headers: new AxiosHeaders({ 'x-request-id': 'test-request' }),
    config,
    request: {},
  })

  const adapter: AxiosAdapter = async (config) => {
    const method = (config.method ?? 'get').toUpperCase()
    const path = (config.url ?? '').split('?')[0] ?? ''
    const query: Record<string, string> = {}
    Object.entries((config.params ?? {}) as Record<string, unknown>).forEach(
      ([key, value]) => {
        if (value !== undefined && value !== null && value !== '')
          query[key] = String(value)
      }
    )
    const body: unknown =
      typeof config.data === 'string' ? JSON.parse(config.data) : config.data

    // Rotas fixas antes das com `:param` (`/invoices/summary` antes de `/invoices/:id`).
    const ordered = Object.entries(routes).sort(
      ([a], [b]) => Number(a.includes(':')) - Number(b.includes(':'))
    )
    for (const [key, route] of ordered) {
      const { method: routeMethod, regex, names } = compile(key)
      const match = routeMethod === method ? regex.exec(path) : null
      if (!match) continue
      const params = Object.fromEntries(
        names.map((name, i) => [name, decodeURIComponent(match[i + 1] ?? '')])
      )
      const req: StubRequest = { method, path, params, query, body }
      calls.push(req)
      const result: unknown =
        typeof route === 'function' ?
          (route as (r: StubRequest) => unknown)(req)
        : route
      const { status, data } =
        isReply(result) ? result : { status: 200, data: result }
      const response = toResponse(config, status, data)
      if (status >= 400)
        throw new AxiosError(
          `HTTP ${status}`,
          status >= 500 ? 'ERR_BAD_RESPONSE' : 'ERR_BAD_REQUEST',
          config,
          {},
          response
        )
      return response
    }

    unhandled.push(`${method} ${path}`)
    throw new AxiosError(
      `Teste sem resposta para ${method} ${path}`,
      'ERR_BAD_REQUEST',
      config,
      {},
      toResponse(config, 501, {
        statusCode: 501,
        message: `Teste sem resposta para ${method} ${path}`,
      })
    )
  }

  return {
    adapter,
    calls,
    unhandled,
    set: (next) => {
      routes = { ...routes, ...next }
    },
    requests: (key) => {
      const { method, regex } = compile(key)
      return calls.filter((c) => c.method === method && regex.test(c.path))
    },
  }
}
