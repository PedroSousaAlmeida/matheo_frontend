import { Navigate, Outlet } from 'react-router'
import { Skeleton } from '@/components/ui/skeleton'
import { isNotFound, isUnauthorized } from '@/lib/utils/http-status'
import { useMyCompany } from '../hooks/company-hooks'

export const ONBOARDING_PATH = '/comecar'

/** Sem empresa cadastrada (404), nada funciona: manda para o onboarding. */
export function RequireCompany() {
  const company = useMyCompany()

  if (company.isPending)
    return (
      <div
        className="mx-auto max-w-6xl space-y-4 p-8"
        aria-busy="true"
      >
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  if (company.isError) {
    if (isUnauthorized(company.error)) return null
    if (isNotFound(company.error))
      return (
        <Navigate
          to={ONBOARDING_PATH}
          replace
        />
      )
    throw company.error
  }
  return <Outlet />
}
