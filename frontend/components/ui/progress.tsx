"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number
}

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value = 0, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "relative h-2 w-full overflow-hidden rounded-full bg-[var(--surface-container)]",
        className
      )}
      {...props}
    >
      <div
        className="h-full w-full flex-1 bg-[var(--accent-cyan)] transition-all duration-300"
        style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
      />
    </div>
  )
)
Progress.displayName = "Progress"

const ProgressTrack = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("relative flex h-1 w-full items-center overflow-x-hidden rounded-full bg-muted", className)} {...props} />
)
const ProgressIndicator = ({ className, style, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("h-full bg-primary transition-all", className)} style={style} {...props} />
)
const ProgressLabel = ({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) => (
  <span className={cn("text-sm font-medium", className)} {...props} />
)
const ProgressValue = ({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) => (
  <span className={cn("ml-auto text-sm text-muted-foreground tabular-nums", className)} {...props} />
)

export {
  Progress,
  ProgressTrack,
  ProgressIndicator,
  ProgressLabel,
  ProgressValue,
}
