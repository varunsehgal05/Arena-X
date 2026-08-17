"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-none border px-2 py-0.5 font-data text-xs font-semibold uppercase tracking-wider transition-all",
  {
    variants: {
      variant: {
        default: "border-[var(--outline)] bg-transparent text-[var(--accent-white)]",
        live: "border-[var(--accent-orange)] bg-transparent text-[var(--accent-orange)]",
        pro: "border-[var(--accent-orange)] bg-[var(--accent-orange)] text-[var(--accent-black)]",
        success: "border-[#059669] bg-transparent text-[#059669]",
        warning: "border-[var(--accent-orange)] bg-transparent text-[var(--accent-orange)]",
        destructive: "border-[#ef4444] bg-transparent text-[#ef4444]",
      },
      size: {
        default: "px-2 py-0.5 text-xs",
        sm: "px-1.5 py-0 text-[0.6rem]",
        lg: "px-3 py-1 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return (
    <span
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }