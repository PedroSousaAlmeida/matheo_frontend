import { QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from 'next-themes'
import { ErrorBoundary } from 'react-error-boundary'
import { BrowserRouter } from 'react-router'
import { ErrorFallback } from '@/components/_shared/error-fallback'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthContext, AuthProvider, type AuthContextValue } from '@/features/auth'
import type { ReactNode } from 'react'
import { createQueryClient } from '@/lib/query-client'
import { AppRoutes } from './app-routes'

const queryClient = createQueryClient()

/** `auth` fixo só no modo protótipo (src/mocks); senão, Keycloak. */
function Session({
  auth,
  children,
}: {
  auth?: AuthContextValue
  children: ReactNode
}) {
  if (auth)
    return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>
  return <AuthProvider>{children}</AuthProvider>
}

export function App({ auth }: { auth?: AuthContextValue }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      storageKey="matheo-theme"
      enableSystem
    >
      <BrowserRouter>
        <QueryClientProvider client={queryClient}>
          <Session auth={auth}>
            <TooltipProvider>
              <ErrorBoundary FallbackComponent={ErrorFallback}>
                <AppRoutes />
              </ErrorBoundary>
            </TooltipProvider>
          </Session>
        </QueryClientProvider>
        <Toaster richColors />
      </BrowserRouter>
    </ThemeProvider>
  )
}
