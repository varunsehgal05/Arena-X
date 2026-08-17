"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

function Skeleton({
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { children?: React.ReactNode }) {
  return (
    <div
      className={cn(
        "animate-pulse bg-[var(--surface-container-low)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

Skeleton.text = ({ className, width = "full", height = "0.5rem", ...props }: {
  className?: string
  width?: string
  height?: string
  ...props: React.ComponentProps<"div">
}) => {
  return (
    <Skeleton
      className={cn(
        "h-[height] w-[width]",
        className
      )}
      style={{ height, width }}
      {...props}
    />
  )
}

Skeleton.circle = ({ className, size = "1rem", ...props }: {
  className?: string
  size?: string
  ...props: React.ComponentProps<"div">
}) => {
  return (
    <Skeleton
      className={cn(
        "h-[size] w-[size] rounded-full",
        className
      )}
      style={{ height: size, width: size }}
      {...props}
    />
  )
}

Skeleton.square = ({ className, size = "1rem", ...props }: {
  className?: string
  size?: string
  ...props: React.ComponentProps<"div">
}) => {
  return (
    <Skeleton
      className={cn(
        "h-[size] w-[size]",
        className
      )}
      style={{ height: size, width: size }}
      {...props}
    />
  )
}

Skeleton.rectangle = ({ className, width = "100%", height = "1rem", ...props }: {
  className?: string
  width?: string
  height?: string
  ...props: React.ComponentProps<"div">
}) => {
  return (
    <Skeleton
      className={cn(
        "h-[height] w-[width]",
        className
      )}
      style={{ height, width }}
      {...props}
    />
  )
}

export { Skeleton }