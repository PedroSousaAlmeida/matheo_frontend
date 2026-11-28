import { QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from 'next-themes'
import { ErrorBoundary } from 'react-error-boundary'
import { BrowserRouter } from 'react-router'
import { ErrorFallback } from '@/components/_shared/error-fallback'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/features/auth'
import { createQueryClient } from '@/lib/query-client'
import { AppRoutes } from './app-routes'

const queryClient = createQueryClient()

export function App() {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      storageKey="matheo-theme"
      enableSystem
    >
      <BrowserRouter>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <TooltipProvider>
              <ErrorBoundary FallbackComponent={ErrorFallback}>
                <AppRoutes />
              </ErrorBoundary>
            </TooltipProvider>
          </AuthProvider>
        </QueryClientProvider>
        <Toaster richColors />
      </BrowserRouter>
    </ThemeProvider>
  )
}
