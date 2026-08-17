"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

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
  );
}

function SkeletonText({ className, width = "full", height = "0.5rem", ...props }: React.ComponentProps<"div"> & {
  width?: string;
  height?: string;
}) {
  return (
    <Skeleton
      className={cn(
        "h-[height] w-[width]",
        className
      )}
      style={{ height, width }}
      {...props}
    />
  );
}

function SkeletonCircle({ className, size = "1rem", ...props }: React.ComponentProps<"div"> & {
  size?: string;
}) {
  return (
    <Skeleton
      className={cn(
        "h-[size] w-[size] rounded-full",
        className
      )}
      style={{ height: size, width: size }}
      {...props}
    />
  );
}

function SkeletonSquare({ className, size = "1rem", ...props }: React.ComponentProps<"div"> & {
  size?: string;
}) {
  return (
    <Skeleton
      className={cn(
        "h-[size] w-[size]",
        className
      )}
      style={{ height: size, width: size }}
      {...props}
    />
  );
}

function SkeletonRectangle({ className, width = "100%", height = "1rem", ...props }: React.ComponentProps<"div"> & {
  width?: string;
  height?: string;
}) {
  return (
    <Skeleton
      className={cn(
        "h-[height] w-[width]",
        className
      )}
      style={{ height, width }}
      {...props}
    />
  );
}

Skeleton.text = SkeletonText;
Skeleton.circle = SkeletonCircle;
Skeleton.square = SkeletonSquare;
Skeleton.rectangle = SkeletonRectangle;

export { Skeleton, SkeletonText, SkeletonCircle, SkeletonSquare, SkeletonRectangle };

