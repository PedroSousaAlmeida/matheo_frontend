import type { User } from 'oidc-client-ts'
import type { AuthUser } from '../types/auth-types'

export function toAuthUser(user: User): AuthUser {
  const { name, email, preferred_username: username } = user.profile
  return {
    name: name || username || email || 'Você',
    email: email ?? null,
  }
}
