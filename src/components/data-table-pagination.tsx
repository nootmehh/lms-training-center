"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { LordIcon } from "@/components/lord-icon"
import { cn } from "@/lib/utils"

interface DataTablePaginationProps {
  selectedCount: number
  totalCount: number
  currentPage: number
  totalPages: number
  pageSize?: number
  onPageChange: (page: number) => void
}

interface PaginationBtnProps extends React.ComponentProps<typeof Button> {
  iconSrc: string
  iconState?: string
  iconTransform?: string
  title: string
}

function PaginationBtn({
  iconSrc,
  iconState,
  iconTransform,
  title,
  disabled,
  className,
  ...props
}: PaginationBtnProps) {
  const [isHovered, setIsHovered] = React.useState(false)

  return (
    <Button
      variant="outline"
      size="icon-xs"
      disabled={disabled}
      className={cn(
        "size-7 rounded-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 border-border/60 hover:bg-red-primary/5 hover:border-red-primary/30 transition-all",
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      title={title}
      {...props}
    >
      <LordIcon
        src={iconSrc}
        trigger="hover"
        state={iconState}
        colors={isHovered && !disabled ? "primary:#F01B09" : "primary:#18181b"}
        size={18}
        style={iconTransform ? { transform: iconTransform } : undefined}
      />
      <span className="sr-only">{title}</span>
    </Button>
  )
}

export function DataTablePagination({
  selectedCount,
  totalCount,
  currentPage,
  totalPages,
  pageSize = 8,
  onPageChange,
}: DataTablePaginationProps) {
  const safeTotalPages = Math.max(1, totalPages)

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border/40 bg-[#fafafa]">
      <div className="text-xs text-muted-foreground font-medium font-heading">
        {selectedCount} of {totalCount} row(s) selected.
      </div>

      <div className="flex items-center gap-4 sm:gap-6">
        <div className="text-xs text-muted-foreground font-medium font-heading">
          Page {currentPage} of {safeTotalPages}
        </div>

        <div className="flex items-center gap-1">
          {/* First page */}
          <PaginationBtn
            title="First page"
            iconSrc="https://cdn.lordicon.com/gqfozvrp.json"
            iconState="hover-arrow-down-1"
            iconTransform="rotate(90deg)"
            onClick={() => onPageChange(1)}
            disabled={currentPage <= 1}
          />

          {/* Previous page */}
          <PaginationBtn
            title="Previous page"
            iconSrc="https://cdn.lordicon.com/hjashvmz.json"
            iconState="hover-slide"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
          />

          {/* Next page */}
          <PaginationBtn
            title="Next page"
            iconSrc="https://cdn.lordicon.com/ioabdriz.json"
            iconState="hover-slide"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= safeTotalPages}
          />

          {/* Last page */}
          <PaginationBtn
            title="Last page"
            iconSrc="https://cdn.lordicon.com/gqfozvrp.json"
            iconState="hover-arrow-down-1"
            iconTransform="rotate(-90deg)"
            onClick={() => onPageChange(safeTotalPages)}
            disabled={currentPage >= safeTotalPages}
          />
        </div>
      </div>
    </div>
  )
}
