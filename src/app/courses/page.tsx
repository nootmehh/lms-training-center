"use client"

import * as React from "react"
import { RowEditButton, RowDeleteButton } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { DataTablePagination } from "@/components/data-table-pagination"
import { FilterCombobox, type FilterOption } from "@/components/filter-combobox"
import { AddCourseModal, type CourseFormData } from "@/components/add-course-modal"
import { DeleteCourseDialog } from "@/components/delete-course-dialog"
import { toast } from "@/components/ui/toast"
import { LordIcon } from "@/components/lord-icon"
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

export interface CourseItem {
  id: string | number
  title: string
  mode: "Online" | "Offline" | "Hybrid"
  duration: string
  instructor: string
  instructor_id?: string | null
  enrolled: number
  certification: "Required" | "Optional"
}

const MODE_OPTIONS: FilterOption[] = [
  { label: "All Mode", value: "ALL" },
  { label: "Hybrid", value: "Hybrid" },
  { label: "Offline", value: "Offline" },
  { label: "Online", value: "Online" },
]

const ITEMS_PER_PAGE = 8

function ModeBadge({ mode }: { mode: string }) {
  if (mode === "Online") {
    return (
      <Badge className="bg-[#3b82f6]/15 text-[#2563eb] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
        <span className="size-1.5 rounded-full bg-[#3b82f6]" />
        Online
      </Badge>
    )
  }
  if (mode === "Offline") {
    return (
      <Badge className="bg-[#8b5cf6]/15 text-[#7c3aed] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
        <span className="size-1.5 rounded-full bg-[#8b5cf6]" />
        Offline
      </Badge>
    )
  }
  return (
    <Badge className="bg-[#06b6d4]/15 text-[#0891b2] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
      <span className="size-1.5 rounded-full bg-[#06b6d4]" />
      Hybrid
    </Badge>
  )
}

function CertificationBadge({ certification }: { certification: string }) {
  if (certification === "Required") {
    return (
      <Badge className="bg-[#22c55e]/15 text-[#16a34a] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
        <span className="size-1.5 rounded-full bg-[#22c55e]" />
        Required
      </Badge>
    )
  }
  return (
    <Badge className="bg-[#ff6d00]/15 text-[#ea580c] border-0 gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full shadow-none">
      <span className="size-1.5 rounded-full bg-[#ff9100]" />
      {certification || "Optional"}
    </Badge>
  )
}

export default function CoursesPage() {
  const [coursesList, setCoursesList] = React.useState<CourseItem[]>([])
  const [searchQuery, setSearchQuery] = React.useState("")
  const [modeFilter, setModeFilter] = React.useState("ALL")
  const [selectedIds, setSelectedIds] = React.useState<Set<string | number>>(new Set())
  const [currentPage, setCurrentPage] = React.useState(1)
  const [isLoading, setIsLoading] = React.useState(true)

  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false)
  const [editingCourse, setEditingCourse] = React.useState<CourseItem | null>(null)
  const [deletingCourse, setDeletingCourse] = React.useState<CourseItem | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  // Fetch courses from Supabase on mount
  React.useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch("/api/courses")
        if (res.ok) {
          const json = await res.json()
          if (json.data && Array.isArray(json.data)) {
            setCoursesList(json.data)
          }
        }
      } catch (e) {
        console.warn("Could not fetch remote courses", e)
      } finally {
        setIsLoading(false)
      }
    }
    loadData()
  }, [])

  const handleCourseAdded = (newCourse: CourseFormData & { id: string | number }) => {
    const formatted: CourseItem = {
      id: newCourse.id,
      title: newCourse.title,
      mode: newCourse.mode,
      duration: newCourse.duration,
      instructor: newCourse.instructor,
      instructor_id: newCourse.instructor_id,
      enrolled: newCourse.enrolled,
      certification: newCourse.certification,
    }
    setCoursesList((prev) => [formatted, ...prev])
    setCurrentPage(1)
  }

  const handleCourseUpdated = (updated: CourseFormData & { id: string | number }) => {
    const formatted: CourseItem = {
      id: updated.id,
      title: updated.title,
      mode: updated.mode,
      duration: updated.duration,
      instructor: updated.instructor,
      instructor_id: updated.instructor_id,
      enrolled: updated.enrolled,
      certification: updated.certification,
    }
    setCoursesList((prev) =>
      prev.map((item) => (item.id === updated.id ? formatted : item))
    )
    setEditingCourse(null)
  }

  const handleConfirmDelete = async () => {
    if (!deletingCourse) return
    setIsDeleting(true)
    const target = deletingCourse
    try {
      await fetch("/api/delete-course", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: target.id }),
      })
    } catch {
      // ignore
    }
    setCoursesList((prev) => prev.filter((item) => item.id !== target.id))
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.delete(target.id)
      return next
    })
    setIsDeleting(false)
    setDeletingCourse(null)
    toast.create({
      title: "Course deleted",
      description: `"${target.title}" has been removed.`,
      type: "success",
      duration: 3500,
    })
  }

  const filteredCourses = React.useMemo(() => {
    return coursesList.filter((course) => {
      const matchesSearch =
        course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.instructor.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.mode.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesMode = modeFilter === "ALL" || course.mode === modeFilter
      return matchesSearch && matchesMode
    })
  }, [coursesList, searchQuery, modeFilter])

  const totalPages = Math.ceil(filteredCourses.length / ITEMS_PER_PAGE) || 1

  const paginatedCourses = React.useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredCourses.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredCourses, currentPage])

  // Selection handlers
  const currentPageIds = paginatedCourses.map((c) => c.id)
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
              All Courses
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              All programs run by the center, across online, offline and hybrid delivery.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <FilterCombobox
              label="Mode"
              options={MODE_OPTIONS}
              value={modeFilter}
              onChange={(val) => {
                setModeFilter(val)
                setCurrentPage(1)
              }}
            />
            <Button
              onClick={() => setIsAddModalOpen(true)}
              className="bg-red-primary text-white hover:bg-red-primary/90 font-medium text-xs h-8 px-3.5 rounded-full cursor-pointer transition-all gap-1.5 duration-200 hover:-translate-y-0.5 active:translate-y-0 shadow-sm"
              leftIcon={{}}
            >
              New course
            </Button>
          </div>
        </div>

        {/* Courses Table Container */}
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
                    aria-label="Select all courses on current page"
                  />
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4">
                  COURSE TITLE
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4">
                  MODE
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4">
                  DURATION
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4">
                  INSTRUCTOR
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4 text-center">
                  ENROLLED
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4">
                  CERTIFICATION
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 py-3 px-4 text-left">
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
                    <TableCell className="py-3.5 px-4">
                      <Skeleton className="h-4 w-44 rounded" />
                    </TableCell>
                    <TableCell className="py-3.5 px-4">
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </TableCell>
                    <TableCell className="py-3.5 px-4">
                      <Skeleton className="h-4 w-20 rounded" />
                    </TableCell>
                    <TableCell className="py-3.5 px-4">
                      <Skeleton className="h-4 w-28 rounded" />
                    </TableCell>
                    <TableCell className="py-3.5 px-4 text-center">
                      <Skeleton className="h-4 w-10 mx-auto rounded" />
                    </TableCell>
                    <TableCell className="py-3.5 px-4">
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </TableCell>
                    <TableCell className="w-24 py-3.5 px-4">
                      <div className="flex items-center gap-1">
                        <Skeleton className="size-7 rounded-full" />
                        <Skeleton className="size-7 rounded-full" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : paginatedCourses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-12 text-center">
                    <Empty>
                      <EmptyMedia>
                        <EmptyIcon size={88} />
                      </EmptyMedia>
                      <EmptyHeader>
                        <EmptyTitle>No courses found</EmptyTitle>
                        <EmptyDescription>
                          {searchQuery || modeFilter !== "ALL"
                            ? "No courses matched your current filter criteria. Try resetting filters."
                            : "There are no courses recorded in the directory yet. Add your first training program."}
                        </EmptyDescription>
                      </EmptyHeader>
                      <EmptyContent>
                        <Button
                          onClick={() => setIsAddModalOpen(true)}
                          className="bg-red-primary text-white hover:bg-red-primary/90 font-medium text-xs h-8 px-4 rounded-full cursor-pointer transition-all gap-1.5 duration-200 hover:-translate-y-0.5 active:translate-y-0 shadow-sm"
                        >
                          New course
                        </Button>
                      </EmptyContent>
                    </Empty>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedCourses.map((course) => {
                  const isSelected = selectedIds.has(course.id)
                  return (
                    <TableRow
                      key={course.id}
                      data-state={isSelected ? "selected" : undefined}
                      className="border-b border-border/30 hover:bg-red-primary/[0.02] data-[state=selected]:bg-red-primary/[0.04] transition-colors"
                    >
                      {/* Checkbox */}
                      <TableCell className="w-10 px-4 py-3.5">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) => handleSelectRow(course.id, checked)}
                          aria-label={`Select course ${course.title}`}
                        />
                      </TableCell>

                      {/* Course Title */}
                      <TableCell className="font-semibold text-foreground py-3.5 px-4 text-sm font-heading">
                        {course.title}
                      </TableCell>

                      {/* Mode Badge */}
                      <TableCell className="py-3.5 px-4">
                        <ModeBadge mode={course.mode} />
                      </TableCell>

                      {/* Duration */}
                      <TableCell className="text-muted-foreground py-3.5 px-4 text-sm font-heading font-medium">
                        {course.duration}
                      </TableCell>

                      {/* Instructor */}
                      <TableCell className="text-muted-foreground py-3.5 px-4 text-sm font-heading font-medium">
                        {course.instructor}
                      </TableCell>

                      {/* Enrolled */}
                      <TableCell className="text-muted-foreground py-3.5 px-4 text-sm text-center font-heading font-medium">
                        {course.enrolled}
                      </TableCell>

                      {/* Certification Badge */}
                      <TableCell className="py-3.5 px-4">
                        <CertificationBadge certification={course.certification} />
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="py-3.5 px-4 text-left">
                        <div className="flex items-center justify-start gap-1">
                          <RowEditButton title="Edit course" onClick={() => setEditingCourse(course)} />
                          <RowDeleteButton title="Delete course" onClick={() => setDeletingCourse(course)} />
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
            totalCount={filteredCourses.length}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>

      {/* Add / Edit Course Modal */}
      <AddCourseModal
        isOpen={isAddModalOpen || !!editingCourse}
        onClose={() => {
          setIsAddModalOpen(false)
          setEditingCourse(null)
        }}
        onSuccess={(result) => {
          if (editingCourse) {
            handleCourseUpdated(result as Parameters<typeof handleCourseUpdated>[0])
          } else {
            handleCourseAdded(result as Parameters<typeof handleCourseAdded>[0])
          }
        }}
        initialData={
          editingCourse
            ? {
                id: editingCourse.id,
                title: editingCourse.title,
                mode: editingCourse.mode,
                duration: editingCourse.duration,
                instructor: editingCourse.instructor,
                instructor_id: editingCourse.instructor_id,
                enrolled: editingCourse.enrolled,
                certification: editingCourse.certification,
              }
            : undefined
        }
      />

      {/* Delete Course Confirmation Dialog */}
      <DeleteCourseDialog
        isOpen={!!deletingCourse}
        onClose={() => setDeletingCourse(null)}
        onConfirm={handleConfirmDelete}
        course={deletingCourse}
        isDeleting={isDeleting}
      />
    </div>
  )
}
