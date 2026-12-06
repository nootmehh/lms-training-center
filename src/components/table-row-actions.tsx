"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { LordIcon } from "@/components/lord-icon"
import { cn } from "@/lib/utils"

interface RowActionButtonProps extends React.ComponentProps<typeof Button> {
  onAction?: () => void
}

export function RowEditButton({
  className,
  title = "Edit",
  onAction,
  onClick,
  ...props
}: RowActionButtonProps) {
  const [isHovered, setIsHovered] = React.useState(false)

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={cn(
        "size-7 rounded-full cursor-pointer hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 text-muted-foreground",
        className
      )}
      title={title}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={(e) => {
        onClick?.(e)
        onAction?.()
      }}
      {...props}
    >
      <LordIcon
        src="https://cdn.lordicon.com/jjjktlkk.json"
        trigger="hover"
        state="hover-pinch"
        colors={isHovered ? "primary:#F01B09" : "primary:#18181b"}
        size={18}
      />
      <span className="sr-only">{title}</span>
    </Button>
  )
}

export function RowDeleteButton({
  className,
  title = "Delete",
  onAction,
  onClick,
  ...props
}: RowActionButtonProps) {
  const [isHovered, setIsHovered] = React.useState(false)

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={cn(
        "size-7.5 rounded-full cursor-pointer hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 text-muted-foreground",
        className
      )}
      title={title}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={(e) => {
        onClick?.(e)
        onAction?.()
      }}
      {...props}
    >
      <LordIcon
        src="https://cdn.lordicon.com/oqeixref.json"
        trigger="morph"
        state="morph-trash-full"
        colors={isHovered ? "primary:#F01B09" : "primary:#18181b"}
        size={18}
      />
      <span className="sr-only">{title}</span>
    </Button>
  )
}

export function RowStudentActionButton({
  className,
  title = "View profile",
  onAction,
  onClick,
  ...props
}: RowActionButtonProps) {
  const [isHovered, setIsHovered] = React.useState(false)

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={cn(
        "size-7.5 rounded-full cursor-pointer hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 text-muted-foreground",
        className
      )}
      title={title}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={(e) => {
        onClick?.(e)
        onAction?.()
      }}
      {...props}
    >
      <LordIcon
        src="https://cdn.lordicon.com/oxmjavzr.json"
        trigger="hover"
        state="hover-pinch"
        colors={isHovered ? "primary:#F01B09" : "primary:#18181b"}
        size={18}
      />
      <span className="sr-only">{title}</span>
    </Button>
  )
}

