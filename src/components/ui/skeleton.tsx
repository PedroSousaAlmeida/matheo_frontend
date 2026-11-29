import { cn } from '@/lib/utils/cn'

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        'rounded-[7px] bg-[linear-gradient(90deg,var(--muted)_25%,var(--brand-soft)_50%,var(--muted)_75%)] bg-size-[200%_100%] motion-safe:animate-[paper-shimmer_1.6s_ease-in-out_infinite]',
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
