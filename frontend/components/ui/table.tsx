"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

const TableContext = React.createContext<{
  size?: "default" | "sm" | "lg"
  variant?: "default" | "striped"
}>({})

function Table({
  className,
  size = "default",
  variant = "default",
  ...props
}: React.ComponentProps<"table"> & {
  size?: "default" | "sm" | "lg"
  variant?: "default" | "striped"
}) {
  return (
    <TableContext.Provider value={{ size, variant }}>
      <table
        data-slot="table"
        data-size={size}
        data-variant={variant}
        className={cn(
          "w-full caption-bottom text-sm border-collapse",
          className
        )}
        {...props}
      />
    </TableContext.Provider>
  )
}

function TableHeader({
  className,
  ...props
}: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  )
}

function TableBody({
  className,
  ...props
}: React.ComponentProps<"tbody">) {
  const { variant } = React.useContext(TableContext)

  return (
    <tbody
      data-slot="table-body"
      className={cn(
        variant === "striped" && "[&_tr:nth-child(odd)]:bg-[var(--surface-container-low)]",
        className
      )}
      {...props}
    />
  )
}

function TableFooter({
  className,
  ...props
}: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t border-[var(--border-subtle)] bg-[var(--surface-container-low)]/50 font-medium [&_tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({
  className,
  ...props
}: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b border-[var(--border-subtle)] transition-colors hover:bg-[var(--surface-container-low)]/50",
        "data-[state=selected]:bg-[var(--accent-cyan)]/10 data-[state=selected]:text-[var(--accent-cyan)]",
        className
      )}
      {...props}
    />
  )
}

function TableHead({
  className,
  ...props
}: React.ComponentProps<"th">) {
  const { size } = React.useContext(TableContext)

  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-12 px-4 text-left align-middle font-headline font-bold text-xs uppercase tracking-wider text-[var(--on-surface-variant)]",
        size === "sm" && "h-10 px-3 text-[0.65rem]",
        size === "lg" && "h-14 px-6 text-sm",
        className
      )}
      {...props}
    />
  )
}

function TableCell({
  className,
  ...props
}: React.ComponentProps<"td">) {
  const { size } = React.useContext(TableContext)

  return (
    <td
      data-slot="table-cell"
      className={cn(
        "p-4 align-middle text-[var(--on-surface)]",
        size === "sm" && "p-3 text-xs",
        size === "lg" && "p-6 text-base",
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn(
        "mt-4 text-sm text-[var(--on-surface-variant)] font-body",
        className
      )}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}