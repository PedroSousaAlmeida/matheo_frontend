/** Só aceita caminho interno, para o callback nunca redirecionar para fora. */
export function safeReturnTo(value: unknown): string {
  if (typeof value !== 'string') return '/'
  if (!value.startsWith('/') || value.startsWith('//')) return '/'
  return value
}

export function readReturnTo(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'returnTo' in state)
    return safeReturnTo(state.returnTo)
  return '/'
}
