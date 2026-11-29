import { QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from 'next-themes'
import { BrowserRouter } from 'react-router'
import { AppErrorBoundary } from '@/components/_shared/app-error-boundary'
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
              <AppErrorBoundary>
                <AppRoutes />
              </AppErrorBoundary>
            </TooltipProvider>
          </AuthProvider>
        </QueryClientProvider>
        <Toaster />
      </BrowserRouter>
    </ThemeProvider>
  )
}
