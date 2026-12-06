"use client"

import * as React from "react"
import { RowEditButton, RowDeleteButton } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { DataTablePagination } from "@/components/data-table-pagination"
import { FilterCombobox, type FilterOption } from "@/components/filter-combobox"
import { LordIcon } from "@/components/lord-icon"
import { AddInstructorModal } from "@/components/add-instructor-modal"
import { DeleteInstructorDialog } from "@/components/delete-instructor-dialog"
import { toast } from "@/components/ui/toast"
import {
  Empty,
  EmptyIcon,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
  EmptyMedia,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export interface InstructorItem {
  id: string | number
  name: string
  email: string
  department: string
  coursesCount: number
  rating: string
  status: "Active" | "Inactive"
}

const DEPARTMENT_OPTIONS: FilterOption[] = [
  { label: "All Dept", value: "ALL" },
  { label: "Safety & Ops", value: "Safety & Operations" },
  { label: "Engineering", value: "Engineering & Technical" },
  { label: "Digital & Design", value: "Digital & Design" },
  { label: "Data & IT", value: "Data & Computing" },
  { label: "Management", value: "Management & Business" },
]

const ITEMS_PER_PAGE = 8

function StatusBadge({ status }: { status: string }) {
  if (status === "Active") {
    return (
      <Badge
        className="bg-[#22c55e]/15 text-[#16a34a] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none"
      >
        <span className="size-1.5 rounded-full bg-[#22c55e]" />
        Active
      </Badge>
    )
  }
  return (
    <Badge
      className="bg-[#ff6d00]/15 text-[#ea580c] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none"
    >
      <span className="size-1.5 rounded-full bg-[#ff9100]" />
      Inactive
    </Badge>
  )
}

export default function InstructorsPage() {
  const [instructorsList, setInstructorsList] = React.useState<InstructorItem[]>([])
  const [searchQuery, setSearchQuery] = React.useState("")
  const [departmentFilter, setDepartmentFilter] = React.useState("ALL")
  const [selectedIds, setSelectedIds] = React.useState<Set<string | number>>(new Set())
  const [currentPage, setCurrentPage] = React.useState(1)
  const [isLoading, setIsLoading] = React.useState(true)
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false)
  const [editingInstructor, setEditingInstructor] = React.useState<InstructorItem | null>(null)
  const [deletingInstructor, setDeletingInstructor] = React.useState<InstructorItem | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  // Fetch instructors from Supabase on mount
  React.useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch("/api/instructors")
        if (res.ok) {
          const json = await res.json()
          if (json.data && Array.isArray(json.data)) {
            interface DbInstructor {
              id: string | number
              name: string
              email: string
              department: string
              courses_count?: number
              coursesCount?: number
              rating?: number | string
              status?: string
            }
            const mapped: InstructorItem[] = json.data.map((item: DbInstructor) => ({
              id: item.id,
              name: item.name,
              email: item.email,
              department: item.department,
              coursesCount: item.courses_count ?? item.coursesCount ?? 0,
              rating: item.rating ? String(item.rating) : "5.0",
              status: item.status === "Inactive" ? "Inactive" : "Active",
            }))
            setInstructorsList(mapped)
          }
        }
      } catch (e) {
        console.warn("Could not fetch remote instructors", e)
      } finally {
        setIsLoading(false)
      }
    }
    loadData()
  }, [])

  const handleInstructorAdded = (newInstructor: {
    id: string | number
    name: string
    email: string
    department: string
    courses_count: number
    rating: number
    status: "Active" | "Inactive"
  }) => {
    const formatted: InstructorItem = {
      id: newInstructor.id,
      name: newInstructor.name,
      email: newInstructor.email,
      department: newInstructor.department,
      coursesCount: newInstructor.courses_count,
      rating: String(newInstructor.rating),
      status: newInstructor.status,
    }
    setInstructorsList((prev) => [formatted, ...prev])
    setCurrentPage(1)
  }

  const handleInstructorUpdated = (updated: {
    id: string | number
    name: string
    email: string
    department: string
    courses_count: number
    rating: number
    status: "Active" | "Inactive"
  }) => {
    const formatted: InstructorItem = {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      department: updated.department,
      coursesCount: updated.courses_count,
      rating: String(updated.rating),
      status: updated.status,
    }
    setInstructorsList((prev) =>
      prev.map((item) => (item.id === updated.id ? formatted : item))
    )
    setEditingInstructor(null)
  }

  const handleConfirmDelete = async () => {
    if (!deletingInstructor) return
    setIsDeleting(true)
    const target = deletingInstructor
    try {
      await fetch("/api/delete-instructor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: target.id }),
      })
    } catch {
      // ignore
    }
    setInstructorsList((prev) => prev.filter((item) => item.id !== target.id))
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.delete(target.id)
      return next
    })
    setIsDeleting(false)
    setDeletingInstructor(null)
    toast.create({
      title: "Instructor deleted",
      description: `${target.name} has been removed.`,
      type: "success",
      duration: 3500,
    })
  }

  const filtered = React.useMemo(() => {
    return instructorsList.filter((ins) => {
      const matchesSearch =
        ins.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ins.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ins.department.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesDept = departmentFilter === "ALL" || ins.department === departmentFilter
      return matchesSearch && matchesDept
    })
  }, [instructorsList, searchQuery, departmentFilter])

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE) || 1

  const paginatedInstructors = React.useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filtered.slice(start, start + ITEMS_PER_PAGE)
  }, [filtered, currentPage])

  // Selection handlers
  const currentPageIds = paginatedInstructors.map((i) => i.id)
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
              Instructors
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Certified trainer directory, assigned courses, active sessions and student ratings.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <FilterCombobox
              label="Department"
              options={DEPARTMENT_OPTIONS}
              value={departmentFilter}
              onChange={(val) => {
                setDepartmentFilter(val)
                setCurrentPage(1)
              }}
            />
            <Button
              onClick={() => setIsAddModalOpen(true)}
              className="bg-red-primary text-white hover:bg-red-primary/90 font-medium text-xs h-8 px-3.5 rounded-full cursor-pointer transition-all gap-1.5 duration-200 hover:-translate-y-0.5 active:translate-y-0 shadow-sm"
              leftIcon={{}}
            >
              Add instructor
            </Button>
          </div>
        </div>

        {/* Instructors Table */}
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
                    onCheckedChange={handleSelectAll}
                    aria-label="Select all instructors on current page"
                  />
                </TableHead>
                <TableHead className="w-[30%] text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4">
                  INSTRUCTOR
                </TableHead>
                <TableHead className="w-[30%] text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4">
                  DEPARTMENT
                </TableHead>
                <TableHead className="w-28 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4 text-center">
                  COURSES
                </TableHead>
                <TableHead className="w-28 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4 text-center">
                  RATING
                </TableHead>
                <TableHead className="w-28 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4">
                  STATUS
                </TableHead>
                <TableHead className="w-24 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4 text-left">
                  ACTION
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
                      <Skeleton className="h-4 w-40 rounded" />
                    </TableCell>
                    <TableCell className="w-28 py-3.5 px-4 text-center">
                      <Skeleton className="h-4 w-10 mx-auto rounded" />
                    </TableCell>
                    <TableCell className="w-28 py-3.5 px-4 text-center">
                      <Skeleton className="h-4 w-12 mx-auto rounded" />
                    </TableCell>
                    <TableCell className="w-28 py-3.5 px-4">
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
              ) : paginatedInstructors.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center">
                    <Empty>
                      <EmptyMedia>
                        <EmptyIcon size={88} />
                      </EmptyMedia>
                      <EmptyHeader>
                        <EmptyTitle>No instructors found</EmptyTitle>
                        <EmptyDescription>
                          {searchQuery || departmentFilter !== "ALL"
                            ? "No instructors matched your current filter criteria. Try resetting filters."
                            : "There are no instructors registered in the directory yet. Add your first instructor."}
                        </EmptyDescription>
                      </EmptyHeader>
                      <EmptyContent>
                        <Button
                          onClick={() => setIsAddModalOpen(true)}
                          className="bg-red-primary text-white hover:bg-red-primary/90 font-medium text-xs h-8 px-4 rounded-full cursor-pointer transition-all gap-1.5 duration-200 hover:-translate-y-0.5 active:translate-y-0 shadow-sm"
                        >
                          New instructor
                        </Button>
                      </EmptyContent>
                    </Empty>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedInstructors.map((ins) => {
                  const isSelected = selectedIds.has(ins.id)
                  return (
                    <TableRow
                      key={ins.id}
                      data-state={isSelected ? "selected" : undefined}
                      className="border-b border-border/30 hover:bg-red-primary/[0.02] data-[state=selected]:bg-red-primary/[0.04] transition-colors"
                    >
                      {/* Checkbox */}
                      <TableCell className="w-10 px-4 py-3.5">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) => handleSelectRow(ins.id, checked)}
                          aria-label={`Select instructor ${ins.name}`}
                        />
                      </TableCell>

                      {/* Instructor Name & Email */}
                      <TableCell className="w-[30%] py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground text-sm">
                            {ins.name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {ins.email}
                          </span>
                        </div>
                      </TableCell>

                      {/* Department */}
                      <TableCell className="w-[30%] text-muted-foreground py-3.5 px-4 text-sm font-medium">
                        {ins.department}
                      </TableCell>

                      {/* Courses */}
                      <TableCell className="w-28 text-muted-foreground py-3.5 px-4 text-sm text-center font-heading font-medium">
                        {ins.coursesCount}
                      </TableCell>

                      {/* Rating */}
                      <TableCell className="w-28 text-foreground py-3.5 px-4 text-sm text-center font-heading font-semibold">
                        <div className="inline-flex items-center justify-center gap-1">
                          <LordIcon
                            src="https://cdn.lordicon.com/wbvqtfif.json"
                            trigger="morph"
                            state="morph-select"
                            colors="primary:#F01B09"
                            size={18}
                          />
                          <span>{ins.rating}</span>
                        </div>
                      </TableCell>

                      {/* Status */}
                      <TableCell className="w-28 py-3.5 px-4">
                        <StatusBadge status={ins.status} />
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="w-24 py-3.5 px-4 text-left">
                        <div className="flex items-center justify-start gap-1">
                          <RowEditButton title="Edit instructor" onClick={() => setEditingInstructor(ins)} />
                          <RowDeleteButton
                            title="Delete instructor"
                            onClick={() => setDeletingInstructor(ins)}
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
            totalCount={filtered.length}
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={ITEMS_PER_PAGE}
            onPageChange={(page) => setCurrentPage(page)}
          />
        </div>
      </div>

      {/* Add / Edit Instructor Modal */}
      <AddInstructorModal
        isOpen={isAddModalOpen || !!editingInstructor}
        onClose={() => {
          setIsAddModalOpen(false)
          setEditingInstructor(null)
        }}
        onSuccess={(result) => {
          if (editingInstructor) {
            handleInstructorUpdated(result as Parameters<typeof handleInstructorUpdated>[0])
          } else {
            handleInstructorAdded(result as Parameters<typeof handleInstructorAdded>[0])
          }
        }}
        initialData={
          editingInstructor
            ? {
                id: editingInstructor.id,
                name: editingInstructor.name,
                email: editingInstructor.email,
                department: editingInstructor.department,
                courses_count: editingInstructor.coursesCount,
                rating: parseFloat(editingInstructor.rating) || 5.0,
                status: editingInstructor.status,
              }
            : undefined
        }
      />

      {/* Delete Instructor Confirmation Dialog */}
      <DeleteInstructorDialog
        isOpen={!!deletingInstructor}
        onClose={() => setDeletingInstructor(null)}
        onConfirm={handleConfirmDelete}
        instructor={deletingInstructor}
        isDeleting={isDeleting}
      />
    </div>
  )
}
