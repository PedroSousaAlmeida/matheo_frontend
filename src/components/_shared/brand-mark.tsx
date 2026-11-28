import { cn } from '@/lib/utils/cn'

/** Logotipo provisório: o "recibo" laranja com o nome em Bricolage. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground',
        className
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 28"
        className="h-7 w-6"
      >
        <path
          d="M3 2.5A2.5 2.5 0 0 1 5.5 0h13A2.5 2.5 0 0 1 21 2.5V26l-3-2-3 2-3-2-3 2-3-2-3 2Z"
          className="fill-primary"
        />
        <path
          d="M7 8h10M7 12.5h10M7 17h6"
          className="stroke-primary-foreground"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      matheo
    </span>
  )
}
