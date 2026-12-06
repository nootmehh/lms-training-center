"use client"

import * as React from "react"
import Link from "next/link"
import {
  BookOpen,
  Users,
  GraduationCap,
  Award,
  TrendingUp,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { DataTablePagination } from "@/components/data-table-pagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Empty,
  EmptyIcon,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyMedia,
} from "@/components/ui/empty"

import { FilterCombobox, type FilterOption } from "@/components/filter-combobox"
import { LordIcon } from "@/components/lord-icon"
import { Skeleton } from "@/components/ui/skeleton"

interface ActivityItem {
  id: string | number
  student: string
  course: string
  type: string
  status: string
  date: string
  score: string
}

const TYPE_OPTIONS: FilterOption[] = [
  { label: "All Type", value: "ALL" },
  { label: "Offline Session", value: "Offline Session" },
  { label: "Certification Exam", value: "Certification Exam" },
  { label: "Online Module", value: "Online Module" },
  { label: "Course Enrollment", value: "Course Enrollment" },
  { label: "Skill Assessment", value: "Skill Assessment" },
]

const ITEMS_PER_PAGE = 8

function StatusBadge({ status }: { status: string }) {
  if (status === "Completed" || status === "Passed") {
    return (
      <Badge className="bg-[#22c55e]/15 text-[#16a34a] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full font-heading">
        <span className="size-1.5 rounded-full bg-[#22c55e]" />
        {status}
      </Badge>
    )
  }
  if (status === "In Progress" || status === "On-Training") {
    return (
      <Badge className="bg-[#ff6d00]/15 text-[#ea580c] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full font-heading">
        <span className="size-1.5 rounded-full bg-[#ff9100]" />
        In Progress
      </Badge>
    )
  }
  if (status === "Cancelled" || status === "Failed") {
    return (
      <Badge className="bg-zinc-100 text-zinc-600 border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full font-heading">
        <span className="size-1.5 rounded-full bg-zinc-400" />
        {status}
      </Badge>
    )
  }
  return (
    <Badge className="bg-[#06b6d4]/15 text-[#0891b2] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full font-heading">
      <span className="size-1.5 rounded-full bg-[#06b6d4]" />
      {status}
    </Badge>
  )
}

export default function Home() {
  const [stats, setStats] = React.useState({
    activeCourses: 0,
    totalStudents: 0,
    offlineSessions: 0,
    certifications: 0,
  })
  const [activities, setActivities] = React.useState<ActivityItem[]>([])
  const [searchQuery, setSearchQuery] = React.useState("")
  const [typeFilter, setTypeFilter] = React.useState("ALL")
  const [selectedIds, setSelectedIds] = React.useState<Set<string | number>>(new Set())
  const [currentPage, setCurrentPage] = React.useState(1)
  const [isLoading, setIsLoading] = React.useState(true)

  // Fetch live dashboard metrics from database
  React.useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await fetch("/api/dashboard")
        if (res.ok) {
          const json = await res.json()
          if (json.stats) {
            setStats(json.stats)
          }
          if (json.recentActivities && Array.isArray(json.recentActivities)) {
            setActivities(json.recentActivities)
          }
        }
      } catch (e) {
        console.warn("Could not fetch live dashboard metrics", e)
      } finally {
        setIsLoading(false)
      }
    }
    loadDashboard()
  }, [])

  const filtered = React.useMemo(() => {
    return activities.filter((a) => {
      const matchesSearch =
        !searchQuery ||
        a.student.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.course.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.type.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesType = typeFilter === "ALL" || a.type === typeFilter
      return matchesSearch && matchesType
    })
  }, [activities, searchQuery, typeFilter])

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE) || 1

  const paginated = React.useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filtered.slice(start, start + ITEMS_PER_PAGE)
  }, [filtered, currentPage])

  const currentPageIds = paginated.map((a) => a.id)
  const isAllCurrentSelected =
    currentPageIds.length > 0 && currentPageIds.every((id) => selectedIds.has(id))
  const isSomeCurrentSelected =
    currentPageIds.some((id) => selectedIds.has(id)) && !isAllCurrentSelected

  const handleSelectAll = (checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (checked) {
        currentPageIds.forEach((id) => next.add(id))
      } else {
        currentPageIds.forEach((id) => next.delete(id))
      }
      return next
    })
  }

  const handleSelectRow = (id: string | number, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (checked) {
        next.add(id)
      } else {
        next.delete(id)
      }
      return next
    })
  }

  return (
    <div className="w-full space-y-6">
      {/* Stats Cards Row (Live Database Metrics) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Active Courses */}
        <Link
          href="/courses"
          className="rounded-2xl border border-black/5 bg-[#ffffff] p-5 shadow-2xs space-y-2 hover:shadow-xs transition-all group block cursor-pointer hover:-translate-y-0.5 active:translate-y-0"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80 font-heading">
              Active Courses
            </span>
            <div className="size-8 rounded-lg bg-red-primary/10 flex items-center justify-center text-red-primary group-hover:scale-105 transition-transform">
              <BookOpen className="size-4" />
            </div>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground font-heading">
            {isLoading ? <Skeleton className="h-8 w-16 my-0.5 rounded-md" /> : stats.activeCourses}
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-1 font-medium font-heading">
            <span className="text-emerald-600 font-semibold flex items-center">
              <TrendingUp className="size-3 mr-0.5 inline" /> Live
            </span>{" "}
            courses in catalog
          </p>
        </Link>

        {/* Total Students */}
        <Link
          href="/students"
          className="rounded-2xl border border-black/5 bg-[#ffffff] p-5 shadow-2xs space-y-2 hover:shadow-xs transition-all group block cursor-pointer hover:-translate-y-0.5 active:translate-y-0"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80 font-heading">
              Total Students
            </span>
            <div className="size-8 rounded-lg bg-red-primary/10 flex items-center justify-center text-red-primary group-hover:scale-105 transition-transform">
              <Users className="size-4" />
            </div>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground font-heading">
            {isLoading ? <Skeleton className="h-8 w-16 my-0.5 rounded-md" /> : stats.totalStudents}
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-1 font-medium font-heading">
            <span className="text-emerald-600 font-semibold flex items-center">
              <TrendingUp className="size-3 mr-0.5 inline" /> Active
            </span>{" "}
            registered learners
          </p>
        </Link>

        {/* Offline Sessions */}
        <Link
          href="/offline-sessions"
          className="rounded-2xl border border-black/5 bg-[#ffffff] p-5 shadow-2xs space-y-2 hover:shadow-xs transition-all group block cursor-pointer hover:-translate-y-0.5 active:translate-y-0"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80 font-heading">
              Offline Sessions
            </span>
            <div className="size-8 rounded-lg bg-red-primary/10 flex items-center justify-center text-red-primary group-hover:scale-105 transition-transform">
              <GraduationCap className="size-4" />
            </div>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground font-heading">
            {isLoading ? <Skeleton className="h-8 w-16 my-0.5 rounded-md" /> : stats.offlineSessions}
          </div>
          <p className="text-xs text-muted-foreground font-medium font-heading">
            Practical workshops scheduled
          </p>
        </Link>

        {/* Certifications & Exams */}
        <Link
          href="/exams-certification"
          className="rounded-2xl border border-black/5 bg-[#ffffff] p-5 shadow-2xs space-y-2 hover:shadow-xs transition-all group block cursor-pointer hover:-translate-y-0.5 active:translate-y-0"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80 font-heading">
              Certifications &amp; Exams
            </span>
            <div className="size-8 rounded-lg bg-red-primary/10 flex items-center justify-center text-red-primary group-hover:scale-105 transition-transform">
              <Award className="size-4" />
            </div>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground font-heading">
            {isLoading ? <Skeleton className="h-8 w-16 my-0.5 rounded-md" /> : stats.certifications}
          </div>
          <p className="text-xs text-emerald-600 font-semibold font-heading">
            Live assessments &amp; credentials
          </p>
        </Link>
      </div>

      {/* Main Table Card with #ffffff background */}
      <div className="w-full rounded-4xl bg-[#ffffff] border border-black/5 p-6 md:p-8 space-y-6">
        {/* Top Header */}
        <div className="w-full flex items-start justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold font-heading tracking-tight text-foreground">
              Recent Activity &amp; Progress
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Live log of learner activities, assessments, and completion milestones across all active programs.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <FilterCombobox
              label="Type"
              options={TYPE_OPTIONS}
              value={typeFilter}
              onChange={(val) => {
                setTypeFilter(val)
                setCurrentPage(1)
              }}
            />
            {/* Quick Action Button */}
            <Button
              render={<Link href="/courses" />}
              className="bg-red-primary text-white hover:bg-red-primary/90 font-medium text-xs h-8 px-4 rounded-full cursor-pointer transition-all gap-1.5 duration-200 hover:-translate-y-0.5 active:translate-y-0 shadow-sm"
              rightIcon={{
                src: "https://cdn.lordicon.com/iifryyua.json",
                trigger: "morph",
                state: "morph-select",
                colors: "primary:#ffffff",
                size: 14,
              }}
            >
              View All Courses
            </Button>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-xl border border-border/40 bg-[#ffffff] overflow-hidden shadow-xs">
          <Table>
            <TableHeader className="bg-[#fafafa]">
              <TableRow className="border-b border-border/40 hover:bg-transparent">
                <TableHead className="w-10 px-4 py-3">
                  <Checkbox
                    checked={
                      isAllCurrentSelected
                        ? true
                        : isSomeCurrentSelected
                        ? "indeterminate"
                        : false
                    }
                    onCheckedChange={(checked) => handleSelectAll(!!checked)}
                    aria-label="Select all"
                  />
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground py-3 px-4 font-heading">
                  STUDENT
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground py-3 px-4 font-heading">
                  COURSE
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground py-3 px-4 font-heading">
                  ACTIVITY TYPE
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground py-3 px-4 font-heading">
                  STATUS
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground py-3 px-4 text-center font-heading">
                  SCORE
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground py-3 px-4 font-heading whitespace-nowrap">
                  DATE
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <TableRow key={idx} className="border-b border-border/40">
                    <TableCell className="w-10 px-4 py-3.5">
                      <Skeleton className="size-4 rounded" />
                    </TableCell>
                    <TableCell className="py-3.5 px-4">
                      <Skeleton className="h-4 w-32 rounded" />
                    </TableCell>
                    <TableCell className="py-3.5 px-4">
                      <Skeleton className="h-4 w-48 rounded" />
                    </TableCell>
                    <TableCell className="py-3.5 px-4">
                      <Skeleton className="h-5 w-24 rounded-full" />
                    </TableCell>
                    <TableCell className="py-3.5 px-4">
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </TableCell>
                    <TableCell className="py-3.5 px-4 text-center">
                      <Skeleton className="h-4 w-12 mx-auto rounded" />
                    </TableCell>
                    <TableCell className="py-3.5 px-4">
                      <Skeleton className="h-4 w-20 rounded" />
                    </TableCell>
                  </TableRow>
                ))
              ) : paginated.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center">
                    <Empty>
                      <EmptyMedia>
                        <EmptyIcon size={84} />
                      </EmptyMedia>
                      <EmptyHeader>
                        <EmptyTitle>No activities found</EmptyTitle>
                        <EmptyDescription>
                          {searchQuery || typeFilter !== "ALL"
                            ? "No learning activities match your current filter criteria."
                            : "No recent activities recorded in the database yet."}
                        </EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  </TableCell>
                </TableRow>
              ) : (
                paginated.map((item) => {
                  const isSelected = selectedIds.has(item.id)
                  return (
                    <TableRow
                      key={item.id}
                      data-state={isSelected ? "selected" : undefined}
                      className="border-b border-border/40 hover:bg-muted/30 transition-colors"
                    >
                      {/* Checkbox */}
                      <TableCell className="w-10 px-4 py-3.5">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) => handleSelectRow(item.id, !!checked)}
                          aria-label={`Select ${item.student}`}
                        />
                      </TableCell>

                      {/* Student */}
                      <TableCell className="font-semibold text-foreground py-3.5 px-4 text-xs font-heading">
                        {item.student}
                      </TableCell>

                      {/* Course */}
                      <TableCell className="text-muted-foreground py-3.5 px-4 text-xs font-heading font-medium">
                        {item.course}
                      </TableCell>

                      {/* Activity Type */}
                      <TableCell className="text-muted-foreground py-3.5 px-4 text-xs font-heading">
                        <span className="inline-block bg-zinc-100 text-zinc-700 px-2.5 py-0.5 rounded-full text-[11px] font-medium">
                          {item.type}
                        </span>
                      </TableCell>

                      {/* Status */}
                      <TableCell className="py-3.5 px-4">
                        <StatusBadge status={item.status} />
                      </TableCell>

                      {/* Score */}
                      <TableCell className="text-foreground py-3.5 px-4 text-xs text-center font-heading font-medium">
                        {item.score}
                      </TableCell>

                      {/* Date */}
                      <TableCell className="text-foreground py-3.5 px-4 text-xs font-heading font-medium whitespace-nowrap">
                        {item.date}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination & Selection Bar */}
        {filtered.length > 0 && (
          <DataTablePagination
            selectedCount={selectedIds.size}
            totalCount={filtered.length}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        )}
      </div>
    </div>
  )
}
