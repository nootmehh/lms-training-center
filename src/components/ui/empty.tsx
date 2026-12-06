import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { LordIcon } from "@/components/lord-icon"

function Empty({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty"
      className={cn(
        "group flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-3.5 p-8 text-center text-balance animate-in fade-in-50 duration-200 cursor-default",
        className
      )}
      {...props}
    />
  )
}

function EmptyIcon({
  size = 84,
  className,
}: {
  size?: number | string
  className?: string
}) {
  return (
    <LordIcon
      src="https://cdn.lordicon.com/emhjhfxv.json"
      trigger="hover"
      state="hover-pinch"
      colors="primary:#f01b09,secondary:#f5948c,tertiary:#ffee00,quaternary:#ffffff"
      stroke="regular"
      target="[data-slot=empty]"
      size={size}
      className={className}
    />
  )
}

function EmptyHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-header"
      className={cn("flex max-w-sm flex-col items-center gap-1.5", className)}
      {...props}
    />
  )
}

const emptyMediaVariants = cva(
  "mb-1 flex shrink-0 items-center justify-center transition-transform duration-300 group-hover:scale-105",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        icon: "flex size-14 shrink-0 items-center justify-center rounded-2xl bg-red-primary/10 text-red-primary",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function EmptyMedia({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof emptyMediaVariants>) {
  return (
    <div
      data-slot="empty-icon"
      data-variant={variant}
      className={cn(emptyMediaVariants({ variant, className }))}
      {...props}
    />
  )
}

function EmptyTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-title"
      className={cn(
        "font-heading text-base font-semibold tracking-tight text-foreground",
        className
      )}
      {...props}
    />
  )
}

function EmptyDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <div
      data-slot="empty-description"
      className={cn(
        "text-xs leading-relaxed text-muted-foreground max-w-xs",
        className
      )}
      {...props}
    />
  )
}

function EmptyContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-content"
      className={cn(
        "flex w-full max-w-sm min-w-0 flex-col items-center gap-2 text-xs text-balance mt-2",
        className
      )}
      {...props}
    />
  )
}

export {
  Empty,
  EmptyIcon,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
  EmptyMedia,
}

