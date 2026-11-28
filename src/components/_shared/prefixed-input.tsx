import type { ComponentProps } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils/cn'

/**
 * Input com prefixo fixo (ex.: "R$"). Repassa id e aria-* ao próprio input,
 * para o FormField ligar o rótulo ao campo certo.
 */
export function PrefixedInput({
  prefix,
  className,
  ...props
}: ComponentProps<typeof Input> & { prefix: string }) {
  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground"
      >
        {prefix}
      </span>
      <Input
        className={cn('pl-9', className)}
        {...props}
      />
    </div>
  )
}
