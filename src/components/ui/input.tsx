import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-xs transition-all duration-200 outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-xs file:font-medium file:text-foreground placeholder:text-xs placeholder:text-muted-foreground hover:border-red-primary/30 hover:-translate-y-0.5 hover:shadow-2xs focus:border-red-primary/50 focus:-translate-y-0.5 focus:ring-2 focus:ring-red-primary/15 focus:shadow-xs focus-visible:border-red-primary/50 focus-visible:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-red-primary/15 focus-visible:shadow-xs active:translate-y-0 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-0 dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 font-heading",
        className
      )}
      {...props}
    />
  )
}

export { Input }
