import type { FallbackProps } from 'react-error-boundary'
import { Button } from '@/components/ui/button'
import { extractRequestId } from '@/lib/utils/extract-error-message'

/** Tela de falha geral. Mostra o código da requisição para o suporte. */
export function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  const requestId = extractRequestId(error)
  return (
    <div
      role="alert"
      className="grid min-h-[60svh] place-items-center p-6"
    >
      <div className="max-w-md space-y-4 text-center">
        <h1 className="text-2xl font-semibold">Esta tela não carregou</h1>
        <p className="text-muted-foreground">
          Tente de novo. Se continuar, fale com o suporte
          {requestId ? ' e informe o código abaixo.' : '.'}
        </p>
        {requestId && (
          <p className="rounded-md bg-muted px-3 py-2 font-mono text-sm break-all">
            {requestId}
          </p>
        )}
        <Button onClick={resetErrorBoundary}>Tentar de novo</Button>
      </div>
    </div>
  )
}
