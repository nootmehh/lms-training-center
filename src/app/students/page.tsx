"use client"

import * as React from "react"
import { RowDeleteButton, RowStudentActionButton } from "@/components/table-row-actions"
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
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { DeleteStudentDialog } from "@/components/delete-student-dialog"

export interface StudentItem {
  id: string | number
  name: string
  email: string
  course_id?: string | null
  course_name: string
  course_mode: "Online" | "Offline" | "Hybrid"
  status: "On-Training" | "Finished" | "In-Active"
  certificate: "N/A" | "On-progress" | "Ready"
}

const STATUS_OPTIONS: FilterOption[] = [
  { label: "All Status", value: "ALL" },
  { label: "On-Training", value: "On-Training" },
  { label: "Finished", value: "Finished" },
  { label: "In-Active", value: "In-Active" },
]

const ITEMS_PER_PAGE = 8

// Mode badge component
function CourseModeBadge({ mode }: { mode: "Online" | "Offline" | "Hybrid" | string }) {
  if (mode === "Offline") {
    return (
      <Badge className="bg-[#8b5cf6]/15 text-[#7c3aed] border-0 gap-1.5 font-medium text-[11px] px-2 py-0.5 rounded-full shadow-none">
        <span className="size-1.5 rounded-full bg-[#8b5cf6]" />
        Offline
      </Badge>
    )
  }
  if (mode === "Hybrid") {
    return (
      <Badge className="bg-[#06b6d4]/15 text-[#0891b2] border-0 gap-1.5 font-medium text-[11px] px-2 py-0.5 rounded-full shadow-none">
        <span className="size-1.5 rounded-full bg-[#06b6d4]" />
        Hybrid
      </Badge>
    )
  }
  return (
    <Badge className="bg-[#3b82f6]/15 text-[#2563eb] border-0 gap-1.5 font-medium text-[11px] px-2 py-0.5 rounded-full shadow-none">
      <span className="size-1.5 rounded-full bg-[#3b82f6]" />
      Online
    </Badge>
  )
}

// Student Status Badge (On-Training, Finished, In-Active)
function StudentStatusBadge({ status }: { status: "On-Training" | "Finished" | "In-Active" | string }) {
  if (status === "Finished") {
    return (
      <Badge className="bg-[#22c55e]/15 text-[#16a34a] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
        <span className="size-1.5 rounded-full bg-[#22c55e]" />
        Finished
      </Badge>
    )
  }
  if (status === "In-Active") {
    return (
      <Badge className="bg-zinc-100 text-zinc-600 border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
        <span className="size-1.5 rounded-full bg-zinc-400" />
        In-Active
      </Badge>
    )
  }
  return (
    <Badge className="bg-[#3b82f6]/15 text-[#2563eb] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
      <span className="size-1.5 rounded-full bg-[#3b82f6]" />
      On-Training
    </Badge>
  )
}

// Student Certificate Badge (N/A, On-progress, Ready)
function CertificateStatusBadge({ certificate }: { certificate: "N/A" | "On-progress" | "Ready" | string }) {
  if (certificate === "Ready") {
    return (
      <Badge className="bg-[#22c55e]/15 text-[#16a34a] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
        <span className="size-1.5 rounded-full bg-[#22c55e]" />
        Ready
      </Badge>
    )
  }
  if (certificate === "On-progress") {
    return (
      <Badge className="bg-[#ff6d00]/15 text-[#ea580c] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
        <span className="size-1.5 rounded-full bg-[#ff9100]" />
        On-progress
      </Badge>
    )
  }
  return (
    <Badge className="bg-zinc-100 text-zinc-600 border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
      <span className="size-1.5 rounded-full bg-zinc-400" />
      N/A
    </Badge>
  )
}

export default function StudentsPage() {
  const [studentsList, setStudentsList] = React.useState<StudentItem[]>([])
  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState("ALL")
  const [selectedIds, setSelectedIds] = React.useState<Set<string | number>>(new Set())
  const [currentPage, setCurrentPage] = React.useState(1)
  const [isLoading, setIsLoading] = React.useState(true)

  // Delete modal state
  const [deletingStudent, setDeletingStudent] = React.useState<StudentItem | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  // Fetch students from Supabase on mount
  React.useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch("/api/students")
        if (res.ok) {
          const json = await res.json()
          if (json.data && Array.isArray(json.data)) {
            setStudentsList(json.data)
          }
        }
      } catch (e) {
        console.warn("Could not fetch remote students", e)
      } finally {
        setIsLoading(false)
      }
    }
    loadData()
  }, [])

  const handleConfirmDelete = async () => {
    if (!deletingStudent) return
    setIsDeleting(true)
    const target = deletingStudent
    try {
      await fetch("/api/delete-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: target.id }),
      })
    } catch {
      // ignore
    }
    setStudentsList((prev) => prev.filter((item) => item.id !== target.id))
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.delete(target.id)
      return next
    })
    setIsDeleting(false)
    setDeletingStudent(null)
    toast.create({
      title: "Student deleted",
      description: `"${target.name}" has been removed.`,
      type: "success",
      duration: 3500,
    })
  }

  // Filter logic
  const filteredStudents = React.useMemo(() => {
    return studentsList.filter((student) => {
      const matchesStatus =
        statusFilter === "ALL" || student.status === statusFilter
      const q = searchQuery.toLowerCase().trim()
      const matchesSearch =
        !q ||
        student.name.toLowerCase().includes(q) ||
        student.email.toLowerCase().includes(q) ||
        student.course_name.toLowerCase().includes(q)
      return matchesStatus && matchesSearch
    })
  }, [studentsList, searchQuery, statusFilter])

  // Pagination logic
  const totalPages = Math.ceil(filteredStudents.length / ITEMS_PER_PAGE) || 1

  const paginatedStudents = React.useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredStudents.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredStudents, currentPage])

  // Selection handlers
  const currentPageIds = paginatedStudents.map((s) => s.id)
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
              All Students
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Active learners enrolled across certified occupational and technical training programs.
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
          </div>
        </div>

        {/* Students Table Container */}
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
                    aria-label="Select all students"
                  />
                </TableHead>
                <TableHead className="w-[30%] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground font-heading">
                  Student
                </TableHead>
                <TableHead className="w-[30%] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground font-heading">
                  Courses
                </TableHead>
                <TableHead className="w-32 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground font-heading">
                  Status
                </TableHead>
                <TableHead className="w-32 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground font-heading">
                  Certificate
                </TableHead>
                <TableHead className="w-24 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground font-heading">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <TableRow key={idx} className="border-b border-border/30">
                    <TableCell className="w-10 px-4 py-3.5">
                      <Skeleton className="size-4 rounded" />
                    </TableCell>
                    <TableCell className="w-[30%] py-3.5 px-4 space-y-1">
                      <Skeleton className="h-4 w-36 rounded" />
                      <Skeleton className="h-3 w-48 rounded" />
                    </TableCell>
                    <TableCell className="w-[30%] py-3.5 px-4">
                      <Skeleton className="h-4 w-44 rounded" />
                    </TableCell>
                    <TableCell className="w-28 py-3.5 px-4">
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </TableCell>
                    <TableCell className="w-32 py-3.5 px-4">
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </TableCell>
                    <TableCell className="w-24 py-3.5 px-4">
                      <div className="flex items-center gap-1">
                        <Skeleton className="size-7 rounded-full" />
                        <Skeleton className="size-7 rounded-full" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : paginatedStudents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center">
                    <Empty>
                      <EmptyMedia>
                        <EmptyIcon size={88} />
                      </EmptyMedia>
                      <EmptyHeader>
                        <EmptyTitle>No students found</EmptyTitle>
                        <EmptyDescription>
                          {searchQuery || statusFilter !== "ALL"
                            ? "No students matched your search criteria. Try clearing filters."
                            : "There are no students registered in the system yet."}
                        </EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedStudents.map((student) => {
                  const isSelected = selectedIds.has(student.id)
                  return (
                    <TableRow
                      key={student.id}
                      data-state={isSelected ? "selected" : undefined}
                      className="border-b border-border/30 hover:bg-red-primary/[0.02] data-[state=selected]:bg-red-primary/[0.04] transition-colors"
                    >
                      {/* Checkbox */}
                      <TableCell className="w-10 px-4 py-3.5">
                         <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) => handleSelectRow(student.id, checked)}
                          aria-label={`Select student ${student.name}`}
                        />
                      </TableCell>

                      {/* Student Name & Email */}
                      <TableCell className="w-[30%] py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground text-sm">
                            {student.name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {student.email}
                          </span>
                        </div>
                      </TableCell>

                      {/* Course Name & Mode Badge */}
                      <TableCell className="w-[30%] py-3.5 px-4">
                        <div className="flex flex-col gap-1 items-start">
                          <span className="font-medium text-foreground text-sm font-heading">
                            {student.course_name}
                          </span>
                          <CourseModeBadge mode={student.course_mode} />
                        </div>
                      </TableCell>

                      {/* Status Badge */}
                      <TableCell className="w-32 py-3.5 px-4">
                        <StudentStatusBadge status={student.status} />
                      </TableCell>

                      {/* Certificate Badge */}
                      <TableCell className="w-32 py-3.5 px-4">
                        <CertificateStatusBadge certificate={student.certificate} />
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="w-24 py-3.5 px-4 text-left">
                        <div className="flex items-center justify-start gap-1">
                          <RowStudentActionButton title="View student profile" />
                          <RowDeleteButton
                            title="Delete student"
                            onClick={() => setDeletingStudent(student)}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>

          {/* Table Footer with Pagination */}
          <DataTablePagination
            selectedCount={selectedIds.size}
            totalCount={filteredStudents.length}
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={ITEMS_PER_PAGE}
            onPageChange={(page) => setCurrentPage(page)}
          />
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <DeleteStudentDialog
        isOpen={!!deletingStudent}
        onClose={() => setDeletingStudent(null)}
        onConfirm={handleConfirmDelete}
        student={deletingStudent}
        isDeleting={isDeleting}
      />
    </div>
  )
}
