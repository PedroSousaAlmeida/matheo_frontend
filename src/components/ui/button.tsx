import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils/cn'
import { Slot } from 'radix-ui'

const buttonVariants = cva(
  "focus-ink inline-flex shrink-0 items-center justify-center gap-2 rounded-[7px] text-sm font-semibold whitespace-nowrap transition-[background-color,box-shadow,transform,color] duration-150 outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'key bg-primary text-primary-foreground hover:bg-primary-hover',
        destructive:
          'key bg-destructive text-white hover:bg-destructive/90 focus-visible:outline-destructive dark:bg-destructive/70',
        outline:
          'key border border-input bg-card text-foreground hover:border-input-line hover:bg-brand-soft',
        secondary:
          'key bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'font-medium hover:bg-brand-soft hover:text-accent-foreground',
        link: 'text-brand-strong underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2 has-[>svg]:px-3.5',
        xs: "h-6 gap-1 rounded-[5px] px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-8 gap-1.5 rounded-[6px] px-3 has-[>svg]:px-2.5',
        lg: 'h-12 rounded-[8px] px-6 text-base has-[>svg]:px-5',
        icon: 'size-10',
        'icon-xs': "size-6 rounded-[5px] [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8',
        'icon-lg': 'size-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
