import axios from 'axios'
import { env } from '@/lib/env'

type AccessTokenProvider = () => Promise<string | null>
type UnauthorizedHandler = () => void

let getAccessToken: AccessTokenProvider = async () => null
let onUnauthorized: UnauthorizedHandler = () => {}

/**
 * A feature de auth registra aqui como obter o token e o que fazer num 401.
 * Assim `lib/` não depende de `features/`.
 */
export function configureAuth(options: {
  getAccessToken: AccessTokenProvider
  onUnauthorized: UnauthorizedHandler
}) {
  getAccessToken = options.getAccessToken
  onUnauthorized = options.onUnauthorized
}

/** Instância única de HTTP do app. Services de feature sempre usam esta. */
export const axiosClient = axios.create({
  baseURL: env.apiUrl,
  headers: { 'Content-Type': 'application/json' },
})

axiosClient.interceptors.request.use(async (config) => {
  const token = await getAccessToken()
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})

axiosClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401)
      onUnauthorized()
    return Promise.reject(error)
  }
)
