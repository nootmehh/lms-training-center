"use client"

import * as React from "react"
import { RowEditButton, RowDeleteButton } from "@/components/table-row-actions"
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
import { AddExamModal } from "@/components/add-exam-modal"
import { DeleteExamDialog } from "@/components/delete-exam-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import type { ExamRecord } from "@/lib/supabase"

const STATUS_OPTIONS: FilterOption[] = [
  { label: "All Status", value: "ALL" },
  { label: "Scheduled", value: "Scheduled" },
  { label: "In Progress", value: "In Progress" },
  { label: "Completed", value: "Completed" },
  { label: "Cancelled", value: "Cancelled" },
]

const ITEMS_PER_PAGE = 8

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

// Exam Status Badge
function ExamStatusBadge({ status }: { status: string }) {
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

// Compute pass rate & taken stats from students array
function computeExamStats(students?: ExamRecord["students"], passMark: number = 75) {
  if (!Array.isArray(students) || students.length === 0) {
    return { taken: 0, passRate: null }
  }
  const taken = students.length
  const passed = students.filter((s) => {
    if (s.status === "Passed") return true
    if (typeof s.score === "number") return s.score >= passMark
    return false
  }).length
  const rate = Math.round((passed / taken) * 100)
  return { taken, passRate: rate }
}

export default function ExamsCertificationPage() {
  const [examsList, setExamsList] = React.useState<ExamRecord[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState("ALL")
  const [selectedIds, setSelectedIds] = React.useState<Set<string | number>>(new Set())
  const [currentPage, setCurrentPage] = React.useState(1)

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false)
  const [editingExam, setEditingExam] = React.useState<ExamRecord | null>(null)
  const [deletingExam, setDeletingExam] = React.useState<ExamRecord | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  // Load from Supabase
  const loadData = React.useCallback(async () => {
    try {
      const res = await fetch("/api/exams")
      if (res.ok) {
        const json = await res.json()
        if (json.data && Array.isArray(json.data)) {
          setExamsList(json.data)
        }
      }
    } catch (e) {
      console.warn("Could not fetch remote exams", e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    loadData()
  }, [loadData])

  const handleExamAdded = (item: ExamRecord) => {
    setExamsList((prev) => [item, ...prev])
    setCurrentPage(1)
  }

  const handleExamUpdated = (item: ExamRecord) => {
    setExamsList((prev) => prev.map((e) => (e.id === item.id ? item : e)))
    setEditingExam(null)
  }

  const handleConfirmDelete = async () => {
    if (!deletingExam) return
    setIsDeleting(true)
    const target = deletingExam
    try {
      await fetch("/api/delete-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: target.id }),
      })
      setExamsList((prev) => prev.filter((e) => e.id !== target.id))
      setSelectedIds((prev) => {
        const next = new Set(prev)
        next.delete(target.id)
        return next
      })
      toast.create({
        title: "Exam deleted",
        description: `"${target.title}" has been removed.`,
        type: "success",
        duration: 3500,
      })
      setDeletingExam(null)
    } catch (err) {
      console.error(err)
      toast.create({
        title: "Delete failed",
        description: "Could not remove the exam. Please try again.",
        type: "error",
        duration: 4000,
      })
    } finally {
      setIsDeleting(false)
    }
  }

  // Filter logic
  const filteredExams = React.useMemo(() => {
    return examsList.filter((e) => {
      const matchesStatus = statusFilter === "ALL" || e.status === statusFilter
      const q = searchQuery.toLowerCase().trim()
      const matchesSearch =
        !q ||
        e.title.toLowerCase().includes(q) ||
        e.course_name.toLowerCase().includes(q) ||
        (e.program_type && e.program_type.toLowerCase().includes(q))
      return matchesStatus && matchesSearch
    })
  }, [examsList, searchQuery, statusFilter])

  // Pagination logic
  const totalPages = Math.ceil(filteredExams.length / ITEMS_PER_PAGE) || 1

  const paginatedExams = React.useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredExams.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredExams, currentPage])

  // Selection handlers
  const currentPageIds = paginatedExams.map((e) => e.id)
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
      {/* Wrapped Content Container with #ffffff background */}
      <div className="w-full rounded-4xl bg-[#ffffff] border border-black/5 p-6 md:p-8 space-y-6">
        {/* Top Header */}
        <div className="w-full flex items-start justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold font-heading tracking-tight text-foreground">
              Exams &amp; Certification
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Certification exam bank, scheduled assessments, durations, and pass-rate performance.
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
              New exam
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
                  EXAM TITLE
                </TableHead>
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4">
                  LINKED PROGRAM
                </TableHead>
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4 text-center whitespace-nowrap">
                  QUESTIONS
                </TableHead>
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4 text-center whitespace-nowrap">
                  DURATION
                </TableHead>
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4 text-center whitespace-nowrap">
                  PASS MARK
                </TableHead>
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4 whitespace-nowrap">
                  SCHEDULED
                </TableHead>
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4">
                  STATUS
                </TableHead>
                <TableHead className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider py-3 px-4 text-left whitespace-nowrap">
                  ACTION
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i} className="border-b border-border/40">
                    <TableCell className="py-3.5 px-4"><Skeleton className="size-4 rounded" /></TableCell>
                    <TableCell className="py-3.5 px-4"><Skeleton className="h-4 w-48" /></TableCell>
                    <TableCell className="py-3.5 px-4"><Skeleton className="h-4 w-36" /></TableCell>
                    <TableCell className="py-3.5 px-4 text-center"><Skeleton className="h-4 w-8 mx-auto" /></TableCell>
                    <TableCell className="py-3.5 px-4 text-center"><Skeleton className="h-4 w-12 mx-auto" /></TableCell>
                    <TableCell className="py-3.5 px-4 text-center"><Skeleton className="h-5 w-12 mx-auto rounded-full" /></TableCell>
                    <TableCell className="py-3.5 px-4"><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell className="py-3.5 px-4"><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
                    <TableCell className="py-3.5 px-4">
                      <div className="flex items-center gap-1">
                        <Skeleton className="size-7 rounded-full" />
                        <Skeleton className="size-7 rounded-full" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : paginatedExams.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-12 text-center">
                    <Empty>
                      <EmptyMedia>
                        <EmptyIcon size={84} />
                      </EmptyMedia>
                      <EmptyHeader>
                        <EmptyTitle>No exams found</EmptyTitle>
                        <EmptyDescription>
                          {searchQuery || statusFilter !== "ALL"
                            ? "No certifications or exams matched your filter criteria."
                            : "No certification assessments configured in the database yet."}
                        </EmptyDescription>
                      </EmptyHeader>
                      <EmptyContent>
                        <Button
                          onClick={() => setIsAddModalOpen(true)}
                          className="bg-red-primary text-white hover:bg-red-primary/90 font-medium text-xs h-8 px-4 rounded-full cursor-pointer transition-all gap-1.5 duration-200 hover:-translate-y-0.5 active:translate-y-0 shadow-sm"
                          leftIcon={{}}
                        >
                          Schedule first exam
                        </Button>
                      </EmptyContent>
                    </Empty>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedExams.map((item) => {
                  const isSelected = selectedIds.has(item.id)
                  const stats = computeExamStats(item.students, item.pass_mark)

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
                          onCheckedChange={(checked) => handleSelectRow(item.id, !!checked)}
                          aria-label={`Select exam ${item.title}`}
                        />
                      </TableCell>

                      {/* Exam Title */}
                      <TableCell className="font-semibold text-foreground py-3.5 px-4 text-xs font-heading">
                        <div className="flex flex-col">
                          <span>{item.title}</span>
                          {stats.taken > 0 && (
                            <span className="text-[10px] text-muted-foreground font-normal mt-0.5">
                              {stats.taken} enrolled · {stats.passRate !== null ? `${stats.passRate}% pass rate` : ""}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* Linked Program */}
                      <TableCell className="py-3.5 px-4 text-xs font-heading">
                        <div className="flex flex-col gap-1 items-start">
                          <span className="font-medium text-foreground">
                            {item.course_name && item.course_name !== "Direct Certification"
                              ? item.course_name
                              : "Direct Certification"}
                          </span>
                          {item.program_type === "offline" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-600 border border-amber-500/20">
                              <span className="size-1.5 rounded-full bg-amber-500" />
                              Offline Session
                            </span>
                          ) : item.program_type === "direct" || item.program_type === "none" || !item.course_name || item.course_name === "Direct Certification" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                              <span className="size-1.5 rounded-full bg-emerald-500" />
                              Direct / No Course
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/10 text-cyan-600 border border-cyan-500/20">
                              <span className="size-1.5 rounded-full bg-cyan-500" />
                              Online Training
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* Questions */}
                      <TableCell className="text-foreground py-3.5 px-4 text-xs text-center font-heading font-medium">
                        {item.amount_questions}
                      </TableCell>

                      {/* Duration */}
                      <TableCell className="text-foreground py-3.5 px-4 text-xs text-center font-heading font-medium">
                        {item.duration}
                      </TableCell>

                      {/* Pass Mark */}
                      <TableCell className="text-center py-3.5 px-4 text-xs font-heading font-medium">
                        <span className="inline-block bg-red-primary/10 text-red-primary px-2.5 py-0.5 rounded-full text-[11px] font-semibold font-heading">
                          {item.pass_mark}%
                        </span>
                      </TableCell>

                      {/* Scheduled */}
                      <TableCell className="text-foreground py-3.5 px-4 text-xs font-heading font-medium whitespace-nowrap">
                        {formatDate(item.date_schedule)}
                      </TableCell>

                      {/* Status */}
                      <TableCell className="py-3.5 px-4">
                        <ExamStatusBadge status={item.status} />
                      </TableCell>

                      {/* Action */}
                      <TableCell className="py-3.5 px-4 text-left">
                        <div className="flex items-center justify-start gap-1">
                          <RowEditButton
                            title="Edit exam"
                            onClick={() => setEditingExam(item)}
                          />
                          <RowDeleteButton
                            title="Delete exam"
                            onClick={() => setDeletingExam(item)}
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

        {/* Pagination & Selection Bar */}
        {filteredExams.length > 0 && (
          <DataTablePagination
            totalCount={filteredExams.length}
            selectedCount={selectedIds.size}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

      {/* Add / Edit Modal */}
      <AddExamModal
        isOpen={isAddModalOpen || !!editingExam}
        onClose={() => {
          setIsAddModalOpen(false)
          setEditingExam(null)
        }}
        onExamAdded={handleExamAdded}
        onExamUpdated={handleExamUpdated}
        initialData={editingExam}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteExamDialog
        isOpen={!!deletingExam}
        onClose={() => setDeletingExam(null)}
        onConfirm={handleConfirmDelete}
        exam={deletingExam}
        isDeleting={isDeleting}
      />
    </div>
  )
}
