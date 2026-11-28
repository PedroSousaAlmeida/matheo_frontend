import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../hooks/auth-context'

/** Rotas internas: sem sessão, vai para /entrar e volta depois do login. */
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return null
  if (status === 'anonymous') {
    const returnTo = `${location.pathname}${location.search}`
    return (
      <Navigate
        to="/entrar"
        state={{ returnTo }}
        replace
      />
    )
  }
  return <Outlet />
}
