"use client"

import * as React from "react"
import { Check, Minus } from "lucide-react"

import { cn } from "@/lib/utils"

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange" | "checked"> {
  checked?: boolean | "indeterminate"
  onCheckedChange?: (checked: boolean) => void
}

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, checked, onCheckedChange, disabled, ...props }, ref) => {
    const isIndeterminate = checked === "indeterminate"
    const isChecked = checked === true

    return (
      <label
        className={cn(
          "relative inline-flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-border/80 transition-colors cursor-pointer select-none text-white",
          isChecked && "bg-red-primary border-red-primary shadow-2xs",
          isIndeterminate && "bg-red-primary border-red-primary shadow-2xs",
          !isChecked && !isIndeterminate && "bg-white hover:border-red-primary/50",
          disabled && "cursor-not-allowed opacity-50",
          className
        )}
      >
        <input
          type="checkbox"
          ref={ref}
          role="checkbox"
          aria-checked={isIndeterminate ? "mixed" : isChecked}
          checked={isChecked}
          disabled={disabled}
          onChange={(e) => {
            onCheckedChange?.(e.target.checked)
          }}
          className="sr-only"
          {...props}
        />
        {isChecked && <Check className="size-3 stroke-[3] text-white" />}
        {isIndeterminate && <Minus className="size-3 stroke-[3] text-white" />}
      </label>
    )
  }
)
Checkbox.displayName = "Checkbox"

export { Checkbox }
