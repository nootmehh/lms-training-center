"use client"

import * as React from "react"
import { ChevronDown } from "lucide-react"
import { LordIcon } from "@/components/lord-icon"
import { cn } from "@/lib/utils"

export interface FilterOption {
  label: string
  value: string
}

interface FilterComboboxProps {
  label: string
  options: FilterOption[]
  value: string
  onChange: (value: string) => void
  className?: string
}

export function FilterCombobox({
  label,
  options,
  value,
  onChange,
  className,
}: FilterComboboxProps) {
  const [isOpen, setIsOpen] = React.useState(false)
  const [isBtnHovered, setIsBtnHovered] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)

  const selectedOption = options.find((opt) => opt.value === value) || options[0]

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen])

  return (
    <div ref={containerRef} className={cn("relative inline-block text-left", className)}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        onMouseEnter={() => setIsBtnHovered(true)}
        onMouseLeave={() => setIsBtnHovered(false)}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-full border bg-[#ffffff] px-3.5 text-xs font-medium transition-all duration-200 cursor-pointer group active:translate-y-0",
          isOpen
            ? "-translate-y-0.5 shadow-md border-red-primary/40 ring-2 ring-red-primary/15 text-red-primary"
            : "border-black/10 text-foreground shadow-2xs hover:-translate-y-0.5 hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary"
        )}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <LordIcon
          src="https://cdn.lordicon.com/huuuzars.json"
          trigger="hover"
          state="hover-filter"
          colors={isBtnHovered || isOpen ? "primary:#F01B09" : "primary:#18181b"}
          size={18}
        />
        <span className="text-muted-foreground group-hover:text-red-primary/80 transition-colors">
          {label}:
        </span>
        <span className="font-semibold font-heading text-foreground group-hover:text-red-primary transition-colors">
          {selectedOption?.label}
        </span>
        <ChevronDown
          className={cn(
            "size-3 text-muted-foreground group-hover:text-red-primary transition-all duration-200 ml-0.5",
            isOpen && "rotate-180 text-red-primary"
          )}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-1.5 min-w-[170px] origin-top-right rounded-xl border border-black/5 bg-[#ffffff] p-1 shadow-[0_4px_12px_rgba(0,0,0,0.05)] animate-in fade-in-0 zoom-in-95 duration-100">
          <div className="space-y-0.5" role="listbox">
            {options.map((option) => {
              const isSelected = option.value === value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onChange(option.value)
                    setIsOpen(false)
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-pointer text-left font-heading",
                    isSelected
                      ? "bg-red-primary/10 text-red-primary font-semibold"
                      : "text-foreground hover:bg-red-primary/5 hover:text-red-primary font-medium"
                  )}
                  role="option"
                  aria-selected={isSelected}
                >
                  <span>{option.label}</span>
                  {isSelected && (
                    <LordIcon
                      src="https://cdn.lordicon.com/uvofdfal.json"
                      trigger="morph"
                      state="morph-tick"
                      colors="primary:#F01B09"
                      size={18}
                      className="shrink-0"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
