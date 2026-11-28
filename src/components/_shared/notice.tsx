import { CircleAlert, Info, TriangleAlert, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

const TONES = {
  critical: {
    icon: CircleAlert,
    className:
      'border-destructive/30 border-l-destructive bg-destructive/8 text-foreground',
    iconClass: 'text-destructive',
  },
  warning: {
    icon: TriangleAlert,
    className: 'border-warning/30 border-l-warning bg-warning/8 text-foreground',
    iconClass: 'text-warning',
  },
  info: {
    icon: Info,
    className: 'border-border border-l-input-line bg-muted/60 text-foreground',
    iconClass: 'text-muted-foreground',
  },
} as const

export type NoticeTone = keyof typeof TONES

/** Faixa de aviso com ícone, texto, ação opcional e botão de dispensar. */
export function Notice({
  tone,
  title,
  children,
  action,
  onDismiss,
  className,
}: {
  tone: NoticeTone
  title?: string
  children?: ReactNode
  action?: ReactNode
  onDismiss?: () => void
  className?: string
}) {
  const { icon: Icon, className: toneClass, iconClass } = TONES[tone]
  return (
    <div
      role={tone === 'critical' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-[10px] border border-l-4 px-4 py-3',
        toneClass,
        className
      )}
    >
      <Icon className={cn('mt-0.5 size-5 shrink-0', iconClass)} />
      <div className="min-w-0 flex-1 text-sm">
        {title && <p className="font-medium">{title}</p>}
        {children && (
          <div className={cn(title && 'mt-0.5 text-muted-foreground')}>
            {children}
          </div>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dispensar aviso"
          className="-m-1 rounded-[5px] p-1 text-muted-foreground focus-ink hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}
