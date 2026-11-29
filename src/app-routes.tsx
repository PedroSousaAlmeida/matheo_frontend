import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { AppLayout } from '@/components/_shared/app-layout'
import { CALLBACK_PATH, RequireAuth } from '@/features/auth'
import { ONBOARDING_PATH, RequireCompany } from '@/features/company'

const LoginPage = lazy(() => import('@/features/auth/pages/login-page'))
const CallbackPage = lazy(() => import('@/features/auth/pages/callback-page'))
const OnboardingPage = lazy(
  () => import('@/features/company/pages/onboarding-page')
)
const DashboardPage = lazy(
  () => import('@/features/dashboard/pages/dashboard-page')
)
const InvoicesPage = lazy(() => import('@/features/invoices/pages/invoices-page'))
const NewInvoicePage = lazy(
  () => import('@/features/invoices/pages/new-invoice-page')
)
const InvoiceDetailPage = lazy(
  () => import('@/features/invoices/pages/invoice-detail-page')
)
const CustomersPage = lazy(
  () => import('@/features/customers/pages/customers-page')
)
const CompanyPage = lazy(() => import('@/features/company/pages/company-page'))
// Vitrine da identidade: só em desenvolvimento (fica fora do build).
const StyleGuidePage =
  import.meta.env.DEV ?
    lazy(() => import('@/features/style-guide/pages/style-guide-page'))
  : null
const NotFoundPage = lazy(() => import('@/pages/not-found-page'))

export function AppRoutes() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route
          path="/entrar"
          element={<LoginPage />}
        />
        <Route
          path={CALLBACK_PATH}
          element={<CallbackPage />}
        />
        <Route element={<RequireAuth />}>
          <Route
            path={ONBOARDING_PATH}
            element={<OnboardingPage />}
          />
          <Route element={<RequireCompany />}>
            <Route element={<AppLayout />}>
              <Route
                index
                element={<DashboardPage />}
              />
              <Route
                path="/notas"
                element={<InvoicesPage />}
              />
              <Route
                path="/notas/nova"
                element={<NewInvoicePage />}
              />
              <Route
                path="/notas/:id"
                element={<InvoiceDetailPage />}
              />
              <Route
                path="/clientes"
                element={<CustomersPage />}
              />
              <Route
                path="/empresa"
                element={<CompanyPage />}
              />
              {StyleGuidePage && (
                <Route
                  path="/identidade"
                  element={<StyleGuidePage />}
                />
              )}
              <Route
                path="*"
                element={<NotFoundPage />}
              />
            </Route>
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
