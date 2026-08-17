"use client"

import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "w-full bg-[var(--surface-base)] border border-[var(--outline-variant)] rounded-none px-3.5 py-2 text-[var(--on-surface)] font-data text-sm outline-none transition-all placeholder:text-[var(--on-surface-variant)] focus:border-[var(--accent-orange)] focus:bg-[var(--surface-dim)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Input }