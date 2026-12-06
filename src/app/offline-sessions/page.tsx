"use client"

import * as React from "react"
import { RowEditButton, RowDeleteButton } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { DataTablePagination } from "@/components/data-table-pagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { FilterCombobox, type FilterOption } from "@/components/filter-combobox"
import { toast } from "@/components/ui/toast"
import {
  Empty,
  EmptyIcon,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyMedia,
  EmptyContent,
} from "@/components/ui/empty"
import { AddOfflineSessionModal } from "@/components/add-offline-session-modal"
import { DeleteOfflineSessionDialog } from "@/components/delete-offline-session-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import type { OfflineSessionRecord } from "@/lib/supabase"

const STATUS_OPTIONS: FilterOption[] = [
  { label: "All Status", value: "ALL" },
  { label: "Scheduled", value: "Scheduled" },
  { label: "In Progress", value: "In Progress" },
  { label: "Completed", value: "Completed" },
  { label: "Cancelled", value: "Cancelled" },
]

const ITEMS_PER_PAGE = 8

// Helper to calculate days dynamically
function calculateDays(start?: string, end?: string): string {
  if (!start || !end) return "—"
  const startDate = new Date(start).getTime()
  const endDate = new Date(end).getTime()
  if (isNaN(startDate) || isNaN(endDate) || endDate < startDate) return "1 day"
  const diffTime = Math.abs(endDate - startDate)
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return `${Math.max(1, diffDays)} ${Math.max(1, diffDays) === 1 ? "day" : "days"}`
}

// Format date nicely
function formatDate(dateStr?: string): string {
  if (!dateStr) return "—"
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
  } catch {
    return dateStr
  }
}

// Status badge component
function SessionStatusBadge({ status }: { status: string }) {
  if (status === "Completed") {
    return (
      <Badge className="bg-[#22c55e]/15 text-[#16a34a] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none font-heading">
        <span className="size-1.5 rounded-full bg-[#22c55e]" />
        Completed
      </Badge>
    )
  }
  if (status === "In Progress") {
    return (
      <Badge className="bg-[#ff6d00]/15 text-[#ea580c] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none font-heading">
        <span className="size-1.5 rounded-full bg-[#ff9100]" />
        In Progress
      </Badge>
    )
  }
  if (status === "Cancelled") {
    return (
      <Badge className="bg-zinc-100 text-zinc-600 border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none font-heading">
        <span className="size-1.5 rounded-full bg-zinc-400" />
        Cancelled
      </Badge>
    )
  }
  return (
    <Badge className="bg-[#06b6d4]/15 text-[#0891b2] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none font-heading">
      <span className="size-1.5 rounded-full bg-[#06b6d4]" />
      Scheduled
    </Badge>
  )
}

export default function OfflineSessionsPage() {
  const [sessionsList, setSessionsList] = React.useState<OfflineSessionRecord[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState("ALL")
  const [selectedIds, setSelectedIds] = React.useState<Set<string | number>>(new Set())
  const [currentPage, setCurrentPage] = React.useState(1)

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false)
  const [editingSession, setEditingSession] = React.useState<OfflineSessionRecord | null>(null)
  const [deletingSession, setDeletingSession] = React.useState<OfflineSessionRecord | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  // Fetch offline sessions from Supabase
  const loadData = React.useCallback(async () => {
    try {
      const res = await fetch("/api/offline-sessions")
      if (res.ok) {
        const json = await res.json()
        if (json.data && Array.isArray(json.data)) {
          setSessionsList(json.data)
        }
      }
    } catch (e) {
      console.warn("Could not fetch remote offline sessions", e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    loadData()
  }, [loadData])

  const handleSessionAdded = (item: OfflineSessionRecord) => {
    setSessionsList((prev) => [item, ...prev])
    setCurrentPage(1)
  }

  const handleSessionUpdated = (item: OfflineSessionRecord) => {
    setSessionsList((prev) => prev.map((s) => (s.id === item.id ? item : s)))
    setEditingSession(null)
  }

  const handleConfirmDelete = async () => {
    if (!deletingSession) return
    setIsDeleting(true)
    const target = deletingSession
    try {
      await fetch("/api/delete-offline-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: target.id }),
      })
      setSessionsList((prev) => prev.filter((s) => s.id !== target.id))
      setSelectedIds((prev) => {
        const next = new Set(prev)
        next.delete(target.id)
        return next
      })
      toast.create({
        title: "Session deleted",
        description: `"${target.course_name}" session has been removed.`,
        type: "success",
        duration: 3500,
      })
      setDeletingSession(null)
    } catch (err) {
      console.error(err)
      toast.create({
        title: "Delete failed",
        description: "Could not remove the offline session. Please try again.",
        type: "error",
        duration: 4000,
      })
    } finally {
      setIsDeleting(false)
    }
  }

  // Filtered list
  const filteredSessions = React.useMemo(() => {
    return sessionsList.filter((s) => {
      const matchesStatus = statusFilter === "ALL" || s.status === statusFilter
      const q = searchQuery.toLowerCase().trim()
      const matchesSearch =
        !q ||
        s.course_name.toLowerCase().includes(q) ||
        s.instructor.toLowerCase().includes(q) ||
        s.location.toLowerCase().includes(q)
      return matchesStatus && matchesSearch
    })
  }, [sessionsList, searchQuery, statusFilter])

  // Pagination logic
  const totalPages = Math.ceil(filteredSessions.length / ITEMS_PER_PAGE) || 1

  const paginatedSessions = React.useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredSessions.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredSessions, currentPage])

  // Selection handlers
  const currentPageIds = paginatedSessions.map((s) => s.id)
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
    <div className="w-full">
      {/* Wrapped Content Container with #ffffff background & border */}
      <div className="w-full rounded-4xl bg-[#ffffff] border border-black/5 p-6 md:p-8 space-y-6">
        {/* Top Header */}
        <div className="w-full flex items-start justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold font-heading tracking-tight text-foreground">
              Offline Sessions
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Classroom workshops, practical diagnostics, locations, and enrolled students.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <FilterCombobox
              label="Status"
              options={STATUS_OPTIONS}
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val)
                setCurrentPage(1)
              }}
            />
            <Button
              onClick={() => setIsAddModalOpen(true)}
              className="bg-red-primary text-white hover:bg-red-primary/90 font-medium text-xs h-8 px-4 rounded-full cursor-pointer transition-all gap-1.5 duration-200 hover:-translate-y-0.5 active:translate-y-0 shadow-sm"
              leftIcon={{}}
            >
              New session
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
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4">
                  Course & Trainer
                </TableHead>
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4">
                  Location
                </TableHead>
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4 whitespace-nowrap">
                  Date Start
                </TableHead>
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4 whitespace-nowrap">
                  Date End
                </TableHead>
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4 text-center whitespace-nowrap">
                  Days
                </TableHead>
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4 whitespace-nowrap">
                  Student Enrolled
                </TableHead>
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4">
                  Status
                </TableHead>
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4 text-left">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i} className="border-b border-border/40">
                    <TableCell className="py-3.5 px-4"><Skeleton className="size-4 rounded" /></TableCell>
                    <TableCell className="py-3.5 px-4">
                      <div className="flex flex-col gap-1.5">
                        <Skeleton className="h-4 w-44" />
                        <Skeleton className="h-3 w-28" />
                      </div>
                    </TableCell>
                    <TableCell className="py-3.5 px-4"><Skeleton className="h-4 w-36" /></TableCell>
                    <TableCell className="py-3.5 px-4"><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell className="py-3.5 px-4"><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell className="py-3.5 px-4 text-center"><Skeleton className="h-5 w-14 mx-auto rounded-full" /></TableCell>
                    <TableCell className="py-3.5 px-4"><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell className="py-3.5 px-4"><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
                    <TableCell className="py-3.5 px-4">
                      <div className="flex items-center gap-1">
                        <Skeleton className="size-7 rounded-full" />
                        <Skeleton className="size-7 rounded-full" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : paginatedSessions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-12 text-center">
                    <Empty>
                      <EmptyMedia>
                        <EmptyIcon size={88} />
                      </EmptyMedia>
                      <EmptyHeader>
                        <EmptyTitle>No offline sessions found</EmptyTitle>
                        <EmptyDescription>
                          {searchQuery || statusFilter !== "ALL"
                            ? "No offline sessions matched your filter criteria."
                            : "No offline session schedules recorded in the system yet."}
                        </EmptyDescription>
                      </EmptyHeader>
                      <EmptyContent>
                        <Button
                          onClick={() => setIsAddModalOpen(true)}
                          className="bg-red-primary text-white hover:bg-red-primary/90 font-medium text-xs h-8 px-4 rounded-full cursor-pointer transition-all gap-1.5 duration-200 hover:-translate-y-0.5 active:translate-y-0 shadow-sm"
                          leftIcon={{}}
                        >
                          Schedule first session
                        </Button>
                      </EmptyContent>
                    </Empty>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedSessions.map((item) => {
                  const isSelected = selectedIds.has(item.id)
                  const studentCount = Array.isArray(item.students) ? item.students.length : 0

                  return (
                    <TableRow
                      key={item.id}
                      data-state={isSelected ? "selected" : undefined}
                      className="border-b border-border/40 hover:bg-muted/30 transition-colors"
                    >
                      {/* Checkbox */}
                      <TableCell className="py-3.5 px-4">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) =>
                            handleSelectRow(item.id, !!checked)
                          }
                          aria-label={`Select session ${item.course_name}`}
                        />
                      </TableCell>

                      {/* Course & Trainer */}
                      <TableCell className="py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="font-heading font-semibold text-xs text-foreground">
                            {item.course_name}
                          </span>
                          <span className="text-xs text-muted-foreground mt-0.5">
                            {item.instructor}
                          </span>
                        </div>
                      </TableCell>

                      {/* Location */}
                      <TableCell className="py-3.5 px-4 text-xs font-heading text-foreground">
                        <span className="truncate max-w-[180px] inline-block font-medium">
                          {item.location}
                        </span>
                      </TableCell>

                      {/* Date Start */}
                      <TableCell className="py-3.5 px-4 text-xs font-heading font-medium text-foreground whitespace-nowrap">
                        {formatDate(item.date_start)}
                      </TableCell>

                      {/* Date End */}
                      <TableCell className="py-3.5 px-4 text-xs font-heading font-medium text-foreground whitespace-nowrap">
                        {formatDate(item.date_end)}
                      </TableCell>

                      {/* Days (Computed dynamically) */}
                      <TableCell className="py-3.5 px-4 text-center text-xs font-heading font-medium whitespace-nowrap">
                        <span className="inline-block bg-red-primary/10 text-red-primary px-2.5 py-0.5 rounded-full text-[11px] font-semibold font-heading">
                          {calculateDays(item.date_start, item.date_end)}
                        </span>
                      </TableCell>

                      {/* Student Enrolled */}
                      <TableCell className="py-3.5 px-4">
                        {studentCount > 0 ? (
                          <span className="text-xs font-heading font-medium text-foreground">
                            {studentCount} {studentCount === 1 ? "student" : "students"}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground font-heading">
                            0 enrolled
                          </span>
                        )}
                      </TableCell>

                      {/* Status */}
                      <TableCell className="py-3.5 px-4">
                        <SessionStatusBadge status={item.status} />
                      </TableCell>

                      {/* Action */}
                      <TableCell className="py-3.5 px-4 text-left">
                        <div className="flex items-center justify-start gap-1">
                          <RowEditButton
                            title="Edit session"
                            onClick={() => setEditingSession(item)}
                          />
                          <RowDeleteButton
                            title="Delete session"
                            onClick={() => setDeletingSession(item)}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {filteredSessions.length > 0 && (
          <DataTablePagination
            totalCount={filteredSessions.length}
            selectedCount={selectedIds.size}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

      {/* Add / Edit Modal */}
      <AddOfflineSessionModal
        isOpen={isAddModalOpen || !!editingSession}
        onClose={() => {
          setIsAddModalOpen(false)
          setEditingSession(null)
        }}
        onSessionAdded={handleSessionAdded}
        onSessionUpdated={handleSessionUpdated}
        initialData={editingSession}
      />

      {/* Delete Dialog */}
      <DeleteOfflineSessionDialog
        isOpen={!!deletingSession}
        onClose={() => setDeletingSession(null)}
        onConfirm={handleConfirmDelete}
        session={deletingSession}
        isDeleting={isDeleting}
      />
    </div>
  )
}
