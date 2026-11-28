import { QueryClient } from '@tanstack/react-query'
import axios from 'axios'

/** Erro 4xx não melhora repetindo; rede e 5xx ganham até 2 novas tentativas. */
export function shouldRetry(failureCount: number, error: unknown) {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined
  if (status && status < 500) return false
  return failureCount < 2
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: shouldRetry,
      },
      mutations: { retry: false },
    },
  })
}
