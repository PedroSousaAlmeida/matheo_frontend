export interface AuthUser {
  name: string
  email: string | null
}

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export interface AuthContextValue {
  status: AuthStatus
  user: AuthUser | null
  /** Vai para a tela do provedor. `signUp` abre direto no cadastro. */
  login: (options?: { returnTo?: string; signUp?: boolean }) => Promise<void>
  logout: () => Promise<void>
}
