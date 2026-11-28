import { createContext, useContext } from 'react'
import type { AuthContextValue } from '../types/auth-types'

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth precisa estar dentro do AuthProvider')
  return value
}
