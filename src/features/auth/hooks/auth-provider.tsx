import type { User, UserManager } from 'oidc-client-ts'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { configureAuth } from '@/lib/axios-client'
import { userManager as defaultUserManager } from '../lib/oidc'
import { toAuthUser } from '../lib/to-auth-user'
import type { AuthContextValue, AuthUser } from '../types/auth-types'
import { AuthContext } from './auth-context'

type SessionState =
  | { status: 'loading'; user: null }
  | { status: 'anonymous'; user: null }
  | { status: 'authenticated'; user: AuthUser }

const fromUser = (user: User | null): SessionState =>
  user && !user.expired ?
    { status: 'authenticated', user: toAuthUser(user) }
  : { status: 'anonymous', user: null }

export function AuthProvider({
  children,
  manager = defaultUserManager,
}: {
  children: ReactNode
  manager?: UserManager
}) {
  const [session, setSession] = useState<SessionState>({
    status: 'loading',
    user: null,
  })

  // Assina os eventos do cliente OIDC (não é busca de dado de servidor).
  useEffect(() => {
    let active = true
    configureAuth({
      getAccessToken: async () => {
        const user = await manager.getUser()
        return user && !user.expired ? user.access_token : null
      },
      onUnauthorized: () => {
        void manager.removeUser()
      },
    })
    void manager.getUser().then((user) => {
      if (active) setSession(fromUser(user))
    })
    const onLoaded = (user: User) => setSession(fromUser(user))
    const onCleared = () => setSession(fromUser(null))
    manager.events.addUserLoaded(onLoaded)
    manager.events.addUserUnloaded(onCleared)
    manager.events.addUserSignedOut(onCleared)
    manager.events.addSilentRenewError(onCleared)
    return () => {
      active = false
      manager.events.removeUserLoaded(onLoaded)
      manager.events.removeUserUnloaded(onCleared)
      manager.events.removeUserSignedOut(onCleared)
      manager.events.removeSilentRenewError(onCleared)
    }
  }, [manager])

  const value = useMemo<AuthContextValue>(
    () => ({
      ...session,
      login: ({ returnTo = '/', signUp = false } = {}) =>
        manager.signinRedirect({
          state: { returnTo },
          // `prompt=create` abre direto o cadastro do Keycloak (OIDC).
          prompt: signUp ? 'create' : undefined,
        }),
      logout: () => manager.signoutRedirect(),
    }),
    [session, manager]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
