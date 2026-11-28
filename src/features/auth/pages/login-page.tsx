import { Navigate, useLocation } from 'react-router'
import { BrandMark } from '@/components/_shared/brand-mark'
import { Button } from '@/components/ui/button'
import { IssuedInvoiceIllustration } from '../components/issued-invoice-illustration'
import { useAuth } from '../hooks/auth-context'
import { readReturnTo } from '../lib/return-to'

export default function LoginPage() {
  const { status, login } = useAuth()
  const location = useLocation()
  const returnTo = readReturnTo(location.state)

  if (status === 'authenticated')
    return (
      <Navigate
        to={returnTo}
        replace
      />
    )

  return (
    <main className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative isolate flex flex-col justify-between gap-10 overflow-hidden bg-brand-soft px-6 py-8 sm:px-12 lg:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -bottom-24 -z-10 size-96 rounded-full bg-brand-tint/60 blur-3xl"
        />
        <BrandMark />
        <div className="max-w-md">
          <h1 className="text-4xl leading-[1.05] font-bold sm:text-5xl">
            Nota fiscal de serviço em poucos cliques.
          </h1>
          <p className="mt-5 max-w-sm text-lg text-muted-foreground">
            Cadastre sua empresa e o certificado uma vez. Depois é só preencher,
            emitir e mandar para o cliente.
          </p>
        </div>
        <div className="hidden justify-center pb-4 lg:flex">
          <IssuedInvoiceIllustration />
        </div>
      </section>

      <section className="flex items-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <h2 className="text-2xl font-semibold">Entre na sua conta</h2>
          <p className="mt-2 text-muted-foreground">
            Você vai para a página segura de acesso e volta para cá logo depois.
          </p>
          <Button
            size="lg"
            className="mt-8 h-12 w-full text-base"
            disabled={status === 'loading'}
            onClick={() => void login({ returnTo })}
          >
            Entrar
          </Button>
          <div className="mt-10 border-t pt-6">
            <p className="font-medium">Ainda não usa o matheo?</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Teste grátis por 30 dias, sem cartão.
            </p>
            <Button
              variant="outline"
              size="lg"
              className="mt-4 h-12 w-full text-base"
              disabled={status === 'loading'}
              onClick={() => void login({ returnTo, signUp: true })}
            >
              Criar conta
            </Button>
          </div>
        </div>
      </section>
    </main>
  )
}
