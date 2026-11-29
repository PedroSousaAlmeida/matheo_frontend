import { cloneElement, isValidElement, type ReactElement } from 'react'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils/cn'

interface FormFieldProps {
  id: string
  label: string
  error?: string
  hint?: string
  optional?: boolean
  className?: string
  children: ReactElement<{
    id?: string
    'aria-invalid'?: boolean
    'aria-describedby'?: string
  }>
}

/** Rótulo, campo, dica e erro ligados por id (acessível ao leitor de tela). */
export function FormField({
  id,
  label,
  error,
  hint,
  optional,
  className,
  children,
}: FormFieldProps) {
  const describedBy =
    error ? `${id}-error`
    : hint ? `${id}-hint`
    : undefined
  return (
    <div className={cn('min-w-0 space-y-1.5', className)}>
      <Label htmlFor={id}>
        {label}
        {optional && (
          <span className="font-normal text-muted-foreground">(opcional)</span>
        )}
      </Label>
      {isValidElement(children) &&
        cloneElement(children, {
          id,
          'aria-invalid': Boolean(error),
          'aria-describedby': describedBy,
        })}
      {error ?
        <p
          id={`${id}-error`}
          className="text-sm text-destructive"
        >
          {error}
        </p>
      : hint && (
          <p
            id={`${id}-hint`}
            className="text-sm text-muted-foreground"
          >
            {hint}
          </p>
        )
      }
    </div>
  )
}
