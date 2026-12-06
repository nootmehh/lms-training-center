"use client"

import * as React from "react"
import { LordIcon } from "@/components/lord-icon"
import { Input } from "@/components/ui/input"

export function TopNavSearch() {
  const [query, setQuery] = React.useState("")

  return (
    <div className="search-container relative w-56 sm:w-72">
      <div className="absolute left-2.5 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none z-10">
        <LordIcon
          src="https://cdn.lordicon.com/xaekjsls.json"
          trigger="morph"
          state="morph-select"
          colors="primary:#e4e4e4"
          target=".search-container"
          size={18}
        />
      </div>
      <Input
        type="text"
        placeholder="Search students, courses, certificat"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="pl-8.5 pr-3 bg-[#fafafa] border-border/60 text-xs placeholder:text-muted-foreground/60 rounded-lg h-8 transition-colors"
      />
    </div>
  )
}
