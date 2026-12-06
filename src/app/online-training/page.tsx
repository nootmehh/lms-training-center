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
import { AddOnlineTrainingModal } from "@/components/add-online-training-modal"
import { DeleteOnlineTrainingDialog } from "@/components/delete-online-training-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import type { OnlineTrainingRecord } from "@/lib/supabase"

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
function TrainingStatusBadge({ status }: { status: string }) {
  if (status === "Completed") {
    return (
      <Badge className="bg-[#22c55e]/15 text-[#16a34a] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
        <span className="size-1.5 rounded-full bg-[#22c55e]" />
        Completed
      </Badge>
    )
  }
  if (status === "In Progress") {
    return (
      <Badge className="bg-[#ff6d00]/15 text-[#ea580c] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
        <span className="size-1.5 rounded-full bg-[#ff9100]" />
        In Progress
      </Badge>
    )
  }
  if (status === "Cancelled") {
    return (
      <Badge className="bg-zinc-100 text-zinc-600 border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
        <span className="size-1.5 rounded-full bg-zinc-400" />
        Cancelled
      </Badge>
    )
  }
  return (
    <Badge className="bg-[#06b6d4]/15 text-[#0891b2] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
      <span className="size-1.5 rounded-full bg-[#06b6d4]" />
      Scheduled
    </Badge>
  )
}

export default function OnlineTrainingPage() {
  const [trainingsList, setTrainingsList] = React.useState<OnlineTrainingRecord[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState("ALL")
  const [selectedIds, setSelectedIds] = React.useState<Set<string | number>>(new Set())
  const [currentPage, setCurrentPage] = React.useState(1)

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false)
  const [editingTraining, setEditingTraining] = React.useState<OnlineTrainingRecord | null>(null)
  const [deletingTraining, setDeletingTraining] = React.useState<OnlineTrainingRecord | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  // Fetch online trainings from Supabase
  const loadData = React.useCallback(async () => {
    try {
      const res = await fetch("/api/online-trainings")
      if (res.ok) {
        const json = await res.json()
        if (json.data && Array.isArray(json.data)) {
          setTrainingsList(json.data)
        }
      }
    } catch (e) {
      console.warn("Could not fetch remote online trainings", e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    loadData()
  }, [loadData])

  const handleTrainingAdded = (item: OnlineTrainingRecord) => {
    setTrainingsList((prev) => [item, ...prev])
    setCurrentPage(1)
  }

  const handleTrainingUpdated = (item: OnlineTrainingRecord) => {
    setTrainingsList((prev) => prev.map((t) => (t.id === item.id ? item : t)))
    setEditingTraining(null)
  }

  const handleConfirmDelete = async () => {
    if (!deletingTraining) return
    setIsDeleting(true)
    const target = deletingTraining
    try {
      await fetch("/api/delete-online-training", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: target.id }),
      })
    } catch {
      // ignore
    }
    setTrainingsList((prev) => prev.filter((item) => item.id !== target.id))
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.delete(target.id)
      return next
    })
    setIsDeleting(false)
    setDeletingTraining(null)
    toast.create({
      title: "Training deleted",
      description: `"${target.course_name}" schedule has been removed.`,
      type: "success",
      duration: 3500,
    })
  }

  // Filter logic
  const filteredTrainings = React.useMemo(() => {
    return trainingsList.filter((item) => {
      const matchesStatus =
        statusFilter === "ALL" || item.status === statusFilter
      const q = searchQuery.toLowerCase().trim()
      const matchesSearch =
        !q ||
        item.course_name.toLowerCase().includes(q) ||
        item.instructor.toLowerCase().includes(q)
      return matchesStatus && matchesSearch
    })
  }, [trainingsList, searchQuery, statusFilter])

  // Pagination logic
  const totalPages = Math.ceil(filteredTrainings.length / ITEMS_PER_PAGE) || 1

  const paginatedTrainings = React.useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredTrainings.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredTrainings, currentPage])

  // Selection handlers
  const currentPageIds = paginatedTrainings.map((t) => t.id)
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
              Online Training
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Active schedules, dates, and enrolled learners across remote e-learning programs.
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
              New training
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
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4 w-[28%] font-heading">
                  Courses
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4 w-32 font-heading">
                  Date Start
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4 w-32 font-heading">
                  Date End
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4 w-24 text-center font-heading">
                  Days
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4 w-[22%] font-heading">
                  Student Enrolled
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4 w-28 font-heading">
                  Status
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4 w-20 text-left font-heading">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i} className="border-b border-border/30">
                    <TableCell className="w-10 px-4 py-3.5"><Skeleton className="size-4 rounded" /></TableCell>
                    <TableCell className="py-3.5 px-4"><Skeleton className="h-4 w-48" /></TableCell>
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
              ) : paginatedTrainings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-12 text-center">
                    <Empty>
                      <EmptyMedia>
                        <EmptyIcon size={88} />
                      </EmptyMedia>
                      <EmptyHeader>
                        <EmptyTitle>No online training found</EmptyTitle>
                        <EmptyDescription>
                          {searchQuery || statusFilter !== "ALL"
                            ? "No online trainings matched your filter criteria."
                            : "No online training schedules recorded in the system yet."}
                        </EmptyDescription>
                      </EmptyHeader>
                      <EmptyContent>
                        <Button
                          onClick={() => setIsAddModalOpen(true)}
                          className="bg-red-primary text-white hover:bg-red-primary/90 font-medium text-xs h-8 px-4 rounded-full cursor-pointer transition-all gap-1.5 duration-200 hover:-translate-y-0.5 active:translate-y-0 shadow-sm"
                        >
                          Schedule first training
                        </Button>
                      </EmptyContent>
                    </Empty>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedTrainings.map((item) => {
                  const isSelected = selectedIds.has(item.id)
                  const studentCount = Array.isArray(item.students) ? item.students.length : 0

                  return (
                    <TableRow
                      key={item.id}
                      data-state={isSelected ? "selected" : undefined}
                      className="border-b border-border/30 hover:bg-red-primary/[0.02] data-[state=selected]:bg-red-primary/[0.04] transition-colors"
                    >
                      {/* Checkbox */}
                      <TableCell className="w-10 px-4 py-3.5">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) => handleSelectRow(item.id, checked)}
                          aria-label={`Select ${item.course_name}`}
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
                        <TrainingStatusBadge status={item.status} />
                      </TableCell>

                      {/* Action */}
                      <TableCell className="py-3.5 px-4 text-left">
                        <div className="flex items-center justify-start gap-1">
                          <RowEditButton
                            title="Edit training"
                            onClick={() => setEditingTraining(item)}
                          />
                          <RowDeleteButton
                            title="Delete training"
                            onClick={() => setDeletingTraining(item)}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>

          {/* Pagination & Selection Bar */}
          <DataTablePagination
            selectedCount={selectedIds.size}
            totalCount={filteredTrainings.length}
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={ITEMS_PER_PAGE}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>

      {/* Add / Edit Modal */}
      <AddOnlineTrainingModal
        isOpen={isAddModalOpen || !!editingTraining}
        onClose={() => {
          setIsAddModalOpen(false)
          setEditingTraining(null)
        }}
        onSuccess={(result) => {
          if (editingTraining) {
            handleTrainingUpdated(result)
          } else {
            handleTrainingAdded(result)
          }
        }}
        initialData={editingTraining}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteOnlineTrainingDialog
        isOpen={!!deletingTraining}
        onClose={() => setDeletingTraining(null)}
        onConfirm={handleConfirmDelete}
        training={deletingTraining}
        isDeleting={isDeleting}
      />
    </div>
  )
}
