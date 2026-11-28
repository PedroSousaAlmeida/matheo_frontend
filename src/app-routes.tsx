import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { AppLayout } from '@/components/_shared/app-layout'
import { CALLBACK_PATH, RequireAuth } from '@/features/auth'

const LoginPage = lazy(() => import('@/features/auth/pages/login-page'))
const CallbackPage = lazy(() => import('@/features/auth/pages/callback-page'))
const HomePage = lazy(() => import('@/features/home/pages/home-page'))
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
          <Route element={<AppLayout />}>
            <Route
              index
              element={<HomePage />}
            />
            <Route
              path="*"
              element={<NotFoundPage />}
            />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
