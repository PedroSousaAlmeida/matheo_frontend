import type { UserManager } from 'oidc-client-ts'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { userManager as defaultUserManager } from '../lib/oidc'
import { readReturnTo } from '../lib/return-to'

/** Volta do provedor de login: troca o código pelo token e segue viagem. */
export default function CallbackPage({
  manager = defaultUserManager,
}: {
  manager?: UserManager
}) {
  const navigate = useNavigate()
  const [failed, setFailed] = useState(false)
  const started = useRef(false)

  // O código de autorização só pode ser trocado uma vez (StrictMode roda 2x).
  useEffect(() => {
    if (started.current) return
    started.current = true
    manager
      .signinRedirectCallback()
      .then((user) => navigate(readReturnTo(user.state), { replace: true }))
      .catch(() => setFailed(true))
  }, [manager, navigate])

  if (!failed)
    return (
      <p
        role="status"
        className="grid min-h-svh place-items-center text-muted-foreground"
      >
        Entrando…
      </p>
    )

  return (
    <main className="grid min-h-svh place-items-center p-6">
      <div className="max-w-sm space-y-4 text-center">
        <h1 className="text-2xl font-semibold">
          Não conseguimos concluir o login
        </h1>
        <p className="text-muted-foreground">
          O link de acesso expirou ou já foi usado. Entre de novo para continuar.
        </p>
        <Button asChild>
          <Link to="/entrar">Entrar de novo</Link>
        </Button>
      </div>
    </main>
  )
}
