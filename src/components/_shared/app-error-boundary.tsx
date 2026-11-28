import type { ReactNode } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { useLocation } from 'react-router'
import { useAuth } from '@/features/auth'
import { ErrorFallback } from './error-fallback'

/**
 * Some a tela de erro ao trocar de página ou de sessão. Sem isso, uma falha
 * deixaria o app preso no erro mesmo depois de sair ou de navegar.
 */
export function AppErrorBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const { status } = useAuth()
  return (
    <ErrorBoundary
      FallbackComponent={ErrorFallback}
      resetKeys={[pathname, status]}
    >
      {children}
    </ErrorBoundary>
  )
}
