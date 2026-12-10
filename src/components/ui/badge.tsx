import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-border bg-surface-elevated text-foreground',
        accent: 'border-accent/30 bg-accent/15 text-accent',
        muted: 'border-border bg-transparent text-muted',
        warning: 'border-amber-500/30 bg-amber-500/12 text-amber-400',
        danger: 'border-red-500/30 bg-red-500/12 text-red-400',
        success: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-400',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
