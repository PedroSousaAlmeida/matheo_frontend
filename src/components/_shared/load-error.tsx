import { RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils/cn'
import {
  extractErrorMessage,
  extractRequestId,
} from '@/lib/utils/extract-error-message'

/** Falha ao carregar um bloco da tela, com o motivo e um botão de tentar de novo. */
export function LoadError({
  error,
  what,
  onRetry,
  className,
}: {
  error: unknown
  /** O que não carregou, ex.: "as notas". */
  what: string
  onRetry: () => void
  className?: string
}) {
  const requestId = extractRequestId(error)
  return (
    <div
      role="alert"
      className={cn(
        'rounded-xl border border-destructive/25 bg-card px-6 py-8 text-center',
        className
      )}
    >
      <p className="font-medium">Não foi possível carregar {what}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
        {extractErrorMessage(error, 'Tente de novo em instantes.')}
      </p>
      {requestId && (
        <p className="mt-2 text-xs text-muted-foreground">
          Código para o suporte: <span className="font-mono">{requestId}</span>
        </p>
      )}
      <Button
        variant="outline"
        size="sm"
        className="mt-4"
        onClick={onRetry}
      >
        <RotateCw /> Tentar de novo
      </Button>
    </div>
  )
}
