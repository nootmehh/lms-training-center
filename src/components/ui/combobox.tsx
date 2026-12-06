"use client"

import * as React from "react"
import { Combobox as ComboboxPrimitive } from "@base-ui/react"
import { Search, ChevronDown, X, Loader2 } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { LordIcon } from "@/components/lord-icon"
import { cn } from "@/lib/utils"

// Base-UI exports for custom composite usage
const Combobox = ComboboxPrimitive.Root
const ComboboxValue = ComboboxPrimitive.Value

export { Combobox, ComboboxValue }

// High-level Universal Combobox
export interface ComboboxOption {
  id?: string | number
  label: string
  subtitle?: string
  badge?: string
  avatarText?: string
  raw?: unknown
}

export interface UniversalComboboxProps {
  value?: string
  onChange: (value: string, option?: ComboboxOption) => void
  options: ComboboxOption[]
  placeholder?: string
  searchPlaceholder?: string
  allowCustom?: boolean
  customLabelPrefix?: string
  disabled?: boolean
  isLoading?: boolean
  emptyText?: string
  className?: string
  popoverWidth?: string
  side?: "right" | "bottom" | "left" | "top"
  align?: "start" | "center" | "end"
  sideOffset?: number
}

export function UniversalCombobox({
  value = "",
  onChange,
  options = [],
  placeholder = "Select an option...",
  searchPlaceholder = "Search...",
  allowCustom = false,
  customLabelPrefix = "Use custom:",
  disabled = false,
  isLoading = false,
  emptyText = "No results found",
  className,
  popoverWidth = "w-80",
  side = "right",
  align = "start",
  sideOffset = 14,
}: UniversalComboboxProps) {
  const [isOpen, setIsOpen] = React.useState(false)
  const [search, setSearch] = React.useState("")

  // Find selected item from options
  const selectedOption = React.useMemo(() => {
    if (!value) return null
    return options.find(
      (opt) => opt.label.toLowerCase() === value.toLowerCase() || (opt.id && String(opt.id) === String(value))
    ) || { label: value }
  }, [value, options])

  // Filtered options based on search query
  const filteredOptions = React.useMemo(() => {
    if (!search.trim()) return options
    const q = search.toLowerCase().trim()
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subtitle && opt.subtitle.toLowerCase().includes(q))
    )
  }, [search, options])

  const handleSelect = (opt: ComboboxOption) => {
    onChange(opt.label, opt)
    setIsOpen(false)
    setSearch("")
  }

  const handleCustomSelect = () => {
    if (!search.trim()) return
    const customOpt: ComboboxOption = { label: search.trim() }
    onChange(search.trim(), customOpt)
    setIsOpen(false)
    setSearch("")
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange("", undefined)
    setSearch("")
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        render={
          <div
            className={cn(
              "flex items-center justify-between w-full h-9.5 px-3 rounded-xl border bg-[#ffffff] text-xs cursor-pointer transition-all duration-200 select-none",
              disabled && "opacity-50 pointer-events-none cursor-not-allowed",
              isOpen
                ? "-translate-y-0.5 shadow-md border-red-primary/40 ring-2 ring-red-primary/15 text-foreground"
                : "border-input hover:border-red-primary/30 hover:-translate-y-0.5 hover:shadow-xs active:translate-y-0 text-foreground",
              className
            )}
          >
            {value ? (
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {selectedOption?.avatarText && (
                  <div className="size-5 rounded-full bg-red-primary/10 text-red-primary font-heading font-bold text-[10px] flex items-center justify-center shrink-0">
                    {selectedOption.avatarText}
                  </div>
                )}
                <span className="font-heading font-medium text-foreground truncate text-xs">
                  {selectedOption?.label || value}
                </span>
                {selectedOption?.badge && (
                  <span className="text-[10px] bg-red-primary/10 text-red-primary px-2 py-0.5 rounded-full font-medium shrink-0">
                    {selectedOption.badge}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-muted-foreground truncate text-xs font-normal">{placeholder}</span>
            )}

            <div className="flex items-center gap-1 shrink-0 ml-2">
              {value && !disabled && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="size-5.5 flex items-center justify-center rounded-full text-muted-foreground hover:text-red-primary hover:bg-red-primary/10 transition-colors cursor-pointer"
                  title="Clear"
                >
                  <X className="size-3.5" />
                </button>
              )}
              <ChevronDown
                className={cn(
                  "size-4 text-muted-foreground transition-transform duration-200",
                  isOpen && "rotate-180 text-red-primary"
                )}
              />
            </div>
          </div>
        }
      />
      <PopoverContent
        side={side}
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "p-2.5 rounded-2xl bg-white border border-black/10 shadow-md z-50 animate-in zoom-in-95 duration-150",
          popoverWidth
        )}
      >
        {/* Search Header */}
        <div className="relative mb-2">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-8 pl-8 pr-3 text-xs rounded-xl bg-zinc-50 border border-border/60 focus:outline-none focus:border-red-primary/40 focus:ring-1 focus:ring-red-primary/20 font-heading"
            autoFocus
          />
        </div>

        {/* Options List */}
        <div className="max-h-52 overflow-y-auto space-y-0.5 pr-1">
          {isLoading ? (
            <div className="flex items-center justify-center py-6 text-xs text-muted-foreground gap-2">
              <Loader2 className="size-4 animate-spin text-red-primary" />
              <span>Loading options...</span>
            </div>
          ) : filteredOptions.length === 0 && !allowCustom ? (
            <div className="py-4 text-center text-xs text-muted-foreground">
              {emptyText}
            </div>
          ) : (
            filteredOptions.map((opt, idx) => {
              const isSelected =
                value &&
                (opt.label.toLowerCase() === value.toLowerCase() ||
                  (opt.id && String(opt.id) === String(value)))

              return (
                <div
                  key={opt.id ?? idx}
                  onClick={() => handleSelect(opt)}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors cursor-pointer group",
                    isSelected
                      ? "bg-red-primary/10 text-red-primary font-semibold"
                      : "text-foreground hover:bg-zinc-50 hover:text-red-primary"
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {opt.avatarText && (
                      <div
                        className={cn(
                          "size-6 rounded-full font-heading font-bold text-xs flex items-center justify-center shrink-0 transition-colors",
                          isSelected
                            ? "bg-red-primary text-white"
                            : "bg-zinc-100 text-foreground group-hover:bg-red-primary/15 group-hover:text-red-primary"
                        )}
                      >
                        {opt.avatarText}
                      </div>
                    )}
                    <div className="flex flex-col min-w-0">
                      <span className="font-semibold font-heading truncate text-xs">
                        {opt.label}
                      </span>
                      {opt.subtitle && (
                        <span className="text-[10px] text-muted-foreground truncate">
                          {opt.subtitle}
                        </span>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <LordIcon
                      src="https://cdn.lordicon.com/uvofdfal.json"
                      trigger="morph"
                      state="morph-tick"
                      colors="primary:#F01B09"
                      size={18}
                      className="shrink-0 ml-2"
                    />
                  )}
                </div>
              )
            })
          )}

          {/* Option to use custom typed value */}
          {allowCustom && search.trim() !== "" && (
            <div
              onClick={handleCustomSelect}
              className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-heading font-semibold bg-red-primary/10 text-red-primary hover:bg-red-primary/15 transition-colors cursor-pointer mt-1"
            >
              <span className="truncate">
                {customLabelPrefix} &ldquo;{search.trim()}&rdquo;
              </span>
              <LordIcon
                src="https://cdn.lordicon.com/swqmjczo.json"
                trigger="morph"
                state="morph-select"
                colors="primary:#F01B09"
                size={18}
                className="shrink-0 ml-2"
              />
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
