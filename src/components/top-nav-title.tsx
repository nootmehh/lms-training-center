"use client"

import * as React from "react"
import { usePathname } from "next/navigation"

const pageTitles: Record<string, string> = {
  "/": "Dashboard",
  "/dashboard": "Dashboard",
  "/courses": "Courses",
  "/offline-sessions": "Offline Sessions",
  "/online-training": "Online Training",
  "/exams-certification": "Exams & Certification",
  "/students": "Students",
  "/instructors": "Instructors",
  "/instructor": "Instructors",
}

export function TopNavTitle() {
  const pathname = usePathname()

  const title =
    pageTitles[pathname] ||
    pathname
      .split("/")
      .filter(Boolean)
      .map((segment) => segment.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()))
      .join(" / ") ||
    "Dashboard"

  return (
    <span className="text-sm font-semibold font-heading text-foreground tracking-tight">
      {title}
    </span>
  )
}
