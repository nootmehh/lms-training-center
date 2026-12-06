"use client"

import * as React from "react"
import { format } from "date-fns"
import {
  Loader2,
  UserPlus,
  X,
  ChevronDown,
  Lock,
  Search,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { UniversalCombobox } from "@/components/ui/combobox"
import { LordIcon } from "@/components/lord-icon"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import type { EnrolledStudent, OnlineTrainingRecord } from "@/lib/supabase"

interface AddOnlineTrainingModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (item: OnlineTrainingRecord) => void
  initialData?: OnlineTrainingRecord | null
}

interface CourseOption {
  id: string | number
  title: string
  instructor?: string
  instructor_id?: string | null
}

interface InstructorOption {
  id: string | number
  name: string
  department?: string
  email?: string
}

interface StudentOption {
  id: string | number
  name: string
  email?: string
  course_name?: string
  course_mode?: string
}

export function AddOnlineTrainingModal({
  isOpen,
  onClose,
  onSuccess,
  initialData,
}: AddOnlineTrainingModalProps) {
  const isEditMode = !!initialData

  // Form State
  const [courseName, setCourseName] = React.useState("")
  const [courseId, setCourseId] = React.useState<string | null>(null)
  const [isBoundToCourse, setIsBoundToCourse] = React.useState(false)

  const [selectedInstructor, setSelectedInstructor] = React.useState<InstructorOption | null>(null)

  const [startDate, setStartDate] = React.useState<Date | undefined>(new Date())
  const [endDate, setEndDate] = React.useState<Date | undefined>(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
  )

  const [enrolledStudents, setEnrolledStudents] = React.useState<EnrolledStudent[]>([])
  const [status, setStatus] = React.useState<"Scheduled" | "In Progress" | "Completed" | "Cancelled">("Scheduled")

  // Combobox Popover states
  const [isCourseComboboxOpen, setIsCourseComboboxOpen] = React.useState(false)
  const [courseSearch, setCourseSearch] = React.useState("")

  const [isInstructorComboboxOpen, setIsInstructorComboboxOpen] = React.useState(false)
  const [instructorSearch, setInstructorSearch] = React.useState("")

  const [isStartDateOpen, setIsStartDateOpen] = React.useState(false)
  const [isEndDateOpen, setIsEndDateOpen] = React.useState(false)

  const [isEnrolledListOpen, setIsEnrolledListOpen] = React.useState(false)
  const [enrolledSearch, setEnrolledSearch] = React.useState("")

  // Student Input States
  const [studentEnrollMode, setStudentEnrollMode] = React.useState<"database" | "manual">("database")
  const [selectedDbStudent, setSelectedDbStudent] = React.useState<StudentOption | null>(null)
  const [customStudentName, setCustomStudentName] = React.useState("")
  const [customStudentEmail, setCustomStudentEmail] = React.useState("")

  // Remote data options
  const [availableCourses, setAvailableCourses] = React.useState<CourseOption[]>([])
  const [availableInstructors, setAvailableInstructors] = React.useState<InstructorOption[]>([])
  const [availableStudents, setAvailableStudents] = React.useState<StudentOption[]>([])

  const [isLoading, setIsLoading] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  // Calculate days dynamically
  const calculatedDays = React.useMemo(() => {
    if (!startDate || !endDate) return null
    const start = startDate.getTime()
    const end = endDate.getTime()
    if (isNaN(start) || isNaN(end) || end < start) return 1
    const diffTime = Math.abs(end - start)
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return Math.max(1, diffDays)
  }, [startDate, endDate])

  // Filtered enrolled students for right popover
  const filteredEnrolledStudents = React.useMemo(() => {
    if (!enrolledSearch.trim()) return enrolledStudents
    const q = enrolledSearch.toLowerCase().trim()
    return enrolledStudents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.email && s.email.toLowerCase().includes(q))
    )
  }, [enrolledStudents, enrolledSearch])

  // Load resources from Supabase
  React.useEffect(() => {
    if (!isOpen) return

    async function loadResources() {
      try {
        const [cRes, iRes, sRes] = await Promise.all([
          fetch("/api/courses"),
          fetch("/api/instructors"),
          fetch("/api/students"),
        ])
        if (cRes.ok) {
          const cJson = await cRes.json()
          if (cJson.data) setAvailableCourses(cJson.data)
        }
        if (iRes.ok) {
          const iJson = await iRes.json()
          if (iJson.data) setAvailableInstructors(iJson.data)
        }
        if (sRes.ok) {
          const sJson = await sRes.json()
          if (sJson.data) setAvailableStudents(sJson.data)
        }
      } catch (err) {
        console.error("Failed to load options from database:", err)
      }
    }
    loadResources()
  }, [isOpen])

  // Initialize form state
  React.useEffect(() => {
    if (!isOpen) return

    setErrorMsg(null)
    setIsCourseComboboxOpen(false)
    setIsInstructorComboboxOpen(false)
    setIsStartDateOpen(false)
    setIsEndDateOpen(false)
    setIsEnrolledListOpen(false)
    setEnrolledSearch("")
    setCourseSearch("")
    setInstructorSearch("")
    setCustomStudentName("")
    setCustomStudentEmail("")
    setSelectedDbStudent(null)
    setStudentEnrollMode("database")

    if (initialData) {
      setCourseName(initialData.course_name || "")
      setCourseId(initialData.course_id ? String(initialData.course_id) : null)
      setIsBoundToCourse(!!initialData.course_id)

      if (initialData.instructor) {
        setSelectedInstructor({
          id: initialData.instructor_id || "",
          name: initialData.instructor,
        })
      } else {
        setSelectedInstructor(null)
      }

      setStartDate(initialData.date_start ? new Date(initialData.date_start) : new Date())
      setEndDate(
        initialData.date_end
          ? new Date(initialData.date_end)
          : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
      )
      setEnrolledStudents(Array.isArray(initialData.students) ? initialData.students : [])
      setStatus(initialData.status || "Scheduled")
    } else {
      setCourseName("")
      setCourseId(null)
      setIsBoundToCourse(false)
      setSelectedInstructor(null)
      setStartDate(new Date())
      setEndDate(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000))
      setEnrolledStudents([])
      setStatus("Scheduled")
    }
  }, [isOpen, initialData])

  // Filtered courses based on search
  const filteredCourses = React.useMemo(() => {
    if (!courseSearch.trim()) return availableCourses
    const q = courseSearch.toLowerCase().trim()
    return availableCourses.filter((c) => c.title.toLowerCase().includes(q))
  }, [courseSearch, availableCourses])

  // Filtered instructors based on search
  const filteredInstructors = React.useMemo(() => {
    if (!instructorSearch.trim()) return availableInstructors
    const q = instructorSearch.toLowerCase().trim()
    return availableInstructors.filter(
      (ins) =>
        ins.name.toLowerCase().includes(q) ||
        ins.department?.toLowerCase().includes(q) ||
        ins.email?.toLowerCase().includes(q)
    )
  }, [instructorSearch, availableInstructors])

  if (!isOpen) return null

  // Selection handler for course
  const handleSelectCourse = (c: CourseOption) => {
    setCourseName(c.title)
    setCourseId(String(c.id))
    setIsBoundToCourse(true)

    // Bind instructor from course
    if (c.instructor && c.instructor !== "Unassigned") {
      setSelectedInstructor({
        id: c.instructor_id ? String(c.instructor_id) : "",
        name: c.instructor,
      })
    } else {
      setSelectedInstructor(null)
    }
    setIsCourseComboboxOpen(false)
  }

  // Custom manual course input
  const handleUseCustomCourse = () => {
    if (!courseSearch.trim()) return
    setCourseName(courseSearch.trim())
    setCourseId(null)
    setIsBoundToCourse(false)
    setIsCourseComboboxOpen(false)
  }

  // Add student picked from database
  const handleAddDbStudent = () => {
    if (!selectedDbStudent) return
    const isAlreadyEnrolled = enrolledStudents.some(
      (s) =>
        s.name.toLowerCase().trim() === selectedDbStudent.name.toLowerCase().trim() ||
        (s.email &&
          selectedDbStudent.email &&
          s.email.toLowerCase().trim() === selectedDbStudent.email.toLowerCase().trim())
    )

    if (isAlreadyEnrolled) {
      toast.create({
        title: "Student already added",
        description: `${selectedDbStudent.name} is already in the enrolled list.`,
        type: "error",
        duration: 3000,
      })
      return
    }

    const newStudent: EnrolledStudent = {
      id: selectedDbStudent.id,
      name: selectedDbStudent.name,
      email: selectedDbStudent.email || undefined,
    }

    setEnrolledStudents((prev) => [...prev, newStudent])
    setSelectedDbStudent(null)
  }

  // Add a custom typed student
  const handleAddCustomStudent = () => {
    if (!customStudentName.trim()) return
    const newStudent: EnrolledStudent = {
      name: customStudentName.trim(),
      email: customStudentEmail.trim() || undefined,
    }
    setEnrolledStudents((prev) => [...prev, newStudent])
    setCustomStudentName("")
    setCustomStudentEmail("")
  }

  // Remove student
  const handleRemoveStudent = (index: number) => {
    setEnrolledStudents((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (!courseName.trim()) {
      setErrorMsg("Please enter or select a course program.")
      return
    }

    if (!startDate || !endDate) {
      setErrorMsg("Please select both start and end dates.")
      return
    }

    setIsLoading(true)

    const payload = {
      course_name: courseName.trim(),
      course_id: courseId,
      instructor: selectedInstructor ? selectedInstructor.name : "Unassigned",
      instructor_id: selectedInstructor?.id ? String(selectedInstructor.id) : null,
      date_start: format(startDate, "yyyy-MM-dd"),
      date_end: format(endDate, "yyyy-MM-dd"),
      students: enrolledStudents,
      status,
    }

    try {
      const endpoint = isEditMode ? "/api/edit-online-training" : "/api/add-online-training"
      const body = isEditMode ? { ...payload, id: initialData!.id } : payload

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      const json = await res.json()

      if (!res.ok) {
        throw new Error(
          json.error || (isEditMode ? "Failed to update training" : "Failed to create training")
        )
      }

      const result = json.data || { ...payload, id: initialData?.id ?? Date.now() }
      onSuccess(result)
      onClose()
      toast.create({
        title: isEditMode ? "Training updated" : "Training scheduled",
        description: isEditMode
          ? `"${payload.course_name}" schedule has been updated.`
          : `"${payload.course_name}" has been scheduled.`,
        type: "success",
        duration: 4000,
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong"
      console.warn("API error:", msg)
      setErrorMsg(msg)
      toast.create({
        title: "Something went wrong",
        description: msg,
        type: "error",
        duration: 5000,
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      {/* Modal Container */}
      <div
        className="w-full max-w-lg rounded-3xl bg-[#ffffff] border border-black/10 shadow-2xl relative animate-in zoom-in-95 duration-150 flex flex-col"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header without description */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-black/5 bg-[#fafafa] rounded-t-3xl shrink-0">
          <div className="flex items-center gap-2.5">
            <LordIcon
              src="https://cdn.lordicon.com/svhkgnlk.json"
              trigger="hover"
              state="hover-pin"
              colors="primary:#F01B09"
              size={24}
            />
            <div>
              <h2 className="text-lg font-semibold font-heading text-foreground tracking-tight">
                {isEditMode ? "Edit Online Training" : "Schedule Online Training"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-8 flex items-center justify-center rounded-full text-muted-foreground hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
            aria-label="Close"
          >
            <LordIcon
              src="https://cdn.lordicon.com/xsjhqecw.json"
              trigger="hover"
              state="hover-slide"
              colors="primary:#F01B09"
              size={18}
            />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[calc(88vh-80px)] overflow-y-auto overflow-x-visible">
          {errorMsg && (
            <div className="p-3 text-xs rounded-xl bg-destructive/10 text-destructive border border-destructive/20 font-medium">
              {errorMsg}
            </div>
          )}

          {/* 1. Course Program Combobox (UniversalCombobox) */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold font-heading text-foreground">
              Course Program <span className="text-red-primary">*</span>
            </label>

            <UniversalCombobox
              value={courseName}
              placeholder="Select course or type custom program..."
              searchPlaceholder="Search or type custom course..."
              allowCustom={true}
              customLabelPrefix="Use custom program:"
              options={availableCourses.map((c) => ({
                id: c.id,
                label: c.title,
                subtitle: c.instructor ? `${c.instructor}` : undefined,
                badge: "Catalog Course",
                raw: c,
              }))}
              onChange={(val, opt) => {
                setCourseName(val)
                if (opt?.raw) {
                  const c = opt.raw as CourseOption
                  setCourseId(String(c.id))
                  setIsBoundToCourse(true)
                  if (c.instructor && c.instructor !== "Unassigned") {
                    setSelectedInstructor({
                      id: c.instructor_id ? String(c.instructor_id) : "",
                      name: c.instructor,
                    })
                  } else {
                    setSelectedInstructor(null)
                  }
                } else {
                  setCourseId(null)
                  setIsBoundToCourse(false)
                  if (!val) {
                    setSelectedInstructor(null)
                  }
                }
              }}
            />
          </div>

          {/* 2. Trainer / Instructor (Bound if catalog course, or Pickable from instructor table if manual) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold font-heading text-foreground">
                Assigned Trainer
              </label>
              {isBoundToCourse ? (
                <span className="text-[10.5px] text-amber-600 font-heading font-medium flex items-center gap-1">
                  <LordIcon
                    src="https://cdn.lordicon.com/meiqgjvx.json"
                    trigger="hover"
                    state="hover-pinch"
                    colors="primary:#d97706"
                    size={14}
                  />
                  Course Instructor
                </span>
              ) : (
                <span className="text-[10.5px] text-muted-foreground font-heading">
                  Pick from Instructor Table
                </span>
              )}
            </div>

            {isBoundToCourse ? (
              /* Locked Display for Catalog Course */
              <div className="flex items-center justify-between w-full h-9.5 px-3 rounded-xl border border-input bg-zinc-50/80 text-xs select-none">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="size-5.5 rounded-full bg-red-primary/10 text-red-primary font-heading font-bold text-[10.5px] flex items-center justify-center shrink-0">
                    {selectedInstructor?.name.charAt(0).toUpperCase() || "T"}
                  </div>
                  <span className="font-semibold font-heading text-foreground truncate">
                    {selectedInstructor?.name || "Unassigned"}
                  </span>
                  <span className="text-[10px] text-muted-foreground bg-zinc-200/70 px-2 py-0.5 rounded-full">
                    Course Instructor
                  </span>
                </div>
                <LordIcon
                  src="https://cdn.lordicon.com/meiqgjvx.json"
                  trigger="hover"
                  state="hover-pinch"
                  colors="primary:#71717a"
                  size={16}
                />
              </div>
            ) : (
              <UniversalCombobox
                value={selectedInstructor?.name || ""}
                placeholder="Select instructor from database..."
                searchPlaceholder="Search instructors..."
                emptyText="No instructors found in database"
                options={availableInstructors.map((ins) => ({
                  id: ins.id,
                  label: ins.name,
                  subtitle: ins.department,
                  avatarText: ins.name.charAt(0).toUpperCase(),
                  raw: ins,
                }))}
                onChange={(val, opt) => {
                  if (opt?.raw) {
                    setSelectedInstructor(opt.raw as InstructorOption)
                  } else {
                    setSelectedInstructor(null)
                  }
                }}
              />
            )}
          </div>

          {/* 3. Shadcn Calendar & Popover Date Range Picker with right-side placement and custom CDN icon */}
          <div className="grid grid-cols-2 gap-3">
            {/* Start Date Popover */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold font-heading text-foreground">
                Date Start <span className="text-red-primary">*</span>
              </label>
              <Popover open={isStartDateOpen} onOpenChange={setIsStartDateOpen}>
                <PopoverTrigger
                  render={
                    <div
                      className={cn(
                        "flex items-center justify-between w-full h-9.5 px-3 rounded-xl border text-xs bg-[#ffffff] cursor-pointer transition-all duration-200 select-none group/cal",
                        isStartDateOpen
                          ? "-translate-y-0.5 !bg-[#ffffff] border-red-primary/40 ring-2 ring-red-primary/15 shadow-md text-red-primary"
                          : "border-black/10 shadow-2xs hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary hover:-translate-y-0.5 hover:shadow-xs active:translate-y-0 text-foreground",
                        !startDate && "text-muted-foreground"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <LordIcon
                          src="https://cdn.lordicon.com/uoljexdg.json"
                          trigger="hover"
                          state="morph-calendar"
                          colors="primary:#F01B09"
                          size={18}
                        />
                        <span className="font-heading font-medium truncate">
                          {startDate ? format(startDate, "MMM dd, yyyy") : "Pick start date"}
                        </span>
                      </div>
                      <ChevronDown
                        className={cn(
                          "size-3 text-muted-foreground transition-transform duration-200",
                          isStartDateOpen && "rotate-180 text-red-primary"
                        )}
                      />
                    </div>
                  }
                />
                <PopoverContent
                  side="right"
                  align="start"
                  sideOffset={14}
                  className="w-auto p-1.5 rounded-2xl bg-white border border-black/10 shadow-xl z-50 animate-in zoom-in-95 duration-150"
                >
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={(d) => {
                      if (d) {
                        setStartDate(d)
                        setIsStartDateOpen(false)
                      }
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* End Date Popover */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold font-heading text-foreground">
                  Date End <span className="text-red-primary">*</span>
                </label>
                {calculatedDays !== null && (
                  <span className="text-[11px] font-semibold text-red-primary bg-red-primary/10 px-2 py-0.2 rounded-full font-heading">
                    {calculatedDays} {calculatedDays === 1 ? "day" : "days"}
                  </span>
                )}
              </div>
              <Popover open={isEndDateOpen} onOpenChange={setIsEndDateOpen}>
                <PopoverTrigger
                  render={
                    <div
                      className={cn(
                        "flex items-center justify-between w-full h-9.5 px-3 rounded-xl border text-xs bg-[#ffffff] cursor-pointer transition-all duration-200 select-none group/cal",
                        isEndDateOpen
                          ? "-translate-y-0.5 !bg-[#ffffff] border-red-primary/40 ring-2 ring-red-primary/15 shadow-md text-red-primary"
                          : "border-black/10 shadow-2xs hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary hover:-translate-y-0.5 hover:shadow-xs active:translate-y-0 text-foreground",
                        !endDate && "text-muted-foreground"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <LordIcon
                          src="https://cdn.lordicon.com/uoljexdg.json"
                          trigger="hover"
                          state="morph-calendar"
                          colors="primary:#F01B09"
                          size={18}
                        />
                        <span className="font-heading font-medium truncate">
                          {endDate ? format(endDate, "MMM dd, yyyy") : "Pick end date"}
                        </span>
                      </div>
                      <ChevronDown
                        className={cn(
                          "size-3 text-muted-foreground transition-transform duration-200",
                          isEndDateOpen && "rotate-180 text-red-primary"
                        )}
                      />
                    </div>
                  }
                />
                <PopoverContent
                  side="right"
                  align="start"
                  sideOffset={14}
                  className="w-auto p-1.5 rounded-2xl bg-white border border-black/10 shadow-xl z-50 animate-in zoom-in-95 duration-150"
                >
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={(d) => {
                      if (d) {
                        setEndDate(d)
                        setIsEndDateOpen(false)
                      }
                    }}
                    disabled={(date) => (startDate ? date < startDate : false)}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* 4. Student Enrolled Management */}
          <div className="space-y-2.5 border-t border-black/5 pt-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold font-heading text-foreground">
                Enrolled Students
              </label>

              {/* Option Switcher: Pick from Database vs Type Manually */}
              <div className="flex items-center gap-1 bg-zinc-100 p-0.5 rounded-full">
                <button
                  type="button"
                  onClick={() => {
                    setStudentEnrollMode("database")
                    setSelectedDbStudent(null)
                  }}
                  className={cn(
                    "text-[10.5px] font-heading font-medium px-2.5 py-0.5 rounded-full transition-all duration-150 cursor-pointer",
                    studentEnrollMode === "database"
                      ? "bg-white text-red-primary shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Pick From Database
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudentEnrollMode("manual")
                    setCustomStudentName("")
                    setCustomStudentEmail("")
                  }}
                  className={cn(
                    "text-[10.5px] font-heading font-medium px-2.5 py-0.5 rounded-full transition-all duration-150 cursor-pointer",
                    studentEnrollMode === "manual"
                      ? "bg-white text-red-primary shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Type Manually
                </button>
              </div>
            </div>

            {/* If Mode === Database */}
            {studentEnrollMode === "database" ? (
              <div className="flex items-center gap-1.5">
                <div className="flex-1">
                  <UniversalCombobox
                    value={selectedDbStudent?.name || ""}
                    placeholder="Select student from database..."
                    searchPlaceholder="Search registered students..."
                    emptyText="No students found in database"
                    options={availableStudents.map((st) => ({
                      id: st.id,
                      label: st.name,
                      subtitle: st.email || (st.course_name ? `Course: ${st.course_name}` : undefined),
                      avatarText: st.name.charAt(0).toUpperCase(),
                      badge: enrolledStudents.some(
                        (e) =>
                          e.name.toLowerCase() === st.name.toLowerCase() ||
                          (e.email && st.email && e.email.toLowerCase() === st.email.toLowerCase())
                      )
                        ? "Enrolled"
                        : undefined,
                      raw: st,
                    }))}
                    onChange={(val, opt) => {
                      if (opt?.raw) {
                        setSelectedDbStudent(opt.raw as StudentOption)
                      } else {
                        setSelectedDbStudent(null)
                      }
                    }}
                  />
                </div>

                {/* Read-only / Locked Email preview */}
                <div className="flex-1 relative">
                  <Input
                    type="email"
                    value={selectedDbStudent?.email || ""}
                    placeholder="Student email (locked)"
                    readOnly
                    disabled
                    className="rounded-xl h-9.5 text-xs bg-zinc-50/80 border-input text-foreground font-heading cursor-not-allowed select-none opacity-85"
                  />
                  {selectedDbStudent?.email && (
                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-zinc-400 font-heading">
                      Auto
                    </div>
                  )}
                </div>

                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={handleAddDbStudent}
                  disabled={!selectedDbStudent}
                  leftIcon={{
                    src: "https://cdn.lordicon.com/swqmjczo.json",
                    trigger: "hover",
                    state: "morph-select",
                    colors: "primary:#F01B09",
                    size: 14,
                  }}
                  className="rounded-xl h-9.5 px-3 text-xs shrink-0 cursor-pointer bg-white border border-border/60 hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary active:translate-y-0 transition-all font-heading font-semibold gap-1 disabled:opacity-50"
                >
                  Add
                </Button>
              </div>
            ) : (
              /* If Mode === Manual */
              <div className="flex items-center gap-1.5">
                <div className="relative group/student flex-1">
                  <div className="absolute left-2.5 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
                    <LordIcon
                      src="https://cdn.lordicon.com/bushiqea.json"
                      trigger="hover"
                      state="hover-pinch"
                      colors="primary:#F01B09"
                      target=".group\/student"
                      size={16}
                    />
                  </div>
                  <Input
                    type="text"
                    placeholder="Student full name *"
                    value={customStudentName}
                    onChange={(e) => setCustomStudentName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        handleAddCustomStudent()
                      }
                    }}
                    className="pl-8.5 rounded-xl h-8.5 text-xs font-heading w-full"
                  />
                </div>
                <Input
                  type="email"
                  placeholder="Email address (optional)"
                  value={customStudentEmail}
                  onChange={(e) => setCustomStudentEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleAddCustomStudent()
                    }
                  }}
                  className="rounded-xl h-8.5 text-xs flex-1"
                />
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={handleAddCustomStudent}
                  disabled={!customStudentName.trim()}
                  leftIcon={{
                    src: "https://cdn.lordicon.com/swqmjczo.json",
                    trigger: "hover",
                    state: "morph-select",
                    colors: "primary:#F01B09",
                    size: 14,
                  }}
                  className="rounded-xl h-8.5 px-3 text-xs shrink-0 cursor-pointer bg-white border border-border/60 hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary active:translate-y-0 transition-all font-heading font-semibold gap-1"
                >
                  Add
                </Button>
              </div>
            )}

            {/* Right-Side Popover Trigger for Student List */}
            <Popover open={isEnrolledListOpen} onOpenChange={setIsEnrolledListOpen}>
              <PopoverTrigger
                render={
                  <div
                    className={cn(
                      "flex items-center justify-between w-full h-10 px-3 rounded-xl border bg-[#ffffff] text-xs cursor-pointer transition-all duration-200 select-none",
                      isEnrolledListOpen
                        ? "-translate-y-0.5 !bg-[#ffffff] border-red-primary/40 ring-2 ring-red-primary/15 shadow-md text-red-primary"
                        : "border-black/10 shadow-2xs hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary hover:-translate-y-0.5 hover:shadow-xs active:translate-y-0 text-foreground"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="flex -space-x-1.5 overflow-hidden shrink-0">
                        {enrolledStudents.slice(0, 3).map((s, idx) => (
                          <div
                            key={idx}
                            className="size-5.5 rounded-full ring-2 ring-white bg-red-primary/10 text-red-primary text-[10px] font-bold font-heading flex items-center justify-center"
                          >
                            {s.name.charAt(0).toUpperCase()}
                          </div>
                        ))}
                        {enrolledStudents.length === 0 && (
                          <div className="size-5.5 rounded-full ring-2 ring-white bg-zinc-100 text-muted-foreground text-[10px] font-bold font-heading flex items-center justify-center">
                            0
                          </div>
                        )}
                      </div>
                      <span className="font-heading font-semibold truncate">
                        {enrolledStudents.length === 0
                          ? "No students enrolled yet"
                          : `${enrolledStudents.length} ${enrolledStudents.length === 1 ? "Student" : "Students"} Enrolled`}
                      </span>
                      {enrolledStudents.length > 0 && (
                        <span className="text-[10px] bg-red-primary/10 text-red-primary px-2 py-0.5 rounded-full font-heading font-semibold shrink-0">
                          View & Manage List
                        </span>
                      )}
                    </div>
                    <ChevronDown
                      className={cn(
                        "size-4 text-muted-foreground transition-transform duration-200",
                        isEnrolledListOpen && "rotate-180 text-red-primary"
                      )}
                    />
                  </div>
                }
              />
              <PopoverContent
                side="right"
                align="start"
                sideOffset={14}
                className="w-80 p-3 rounded-2xl bg-white border border-black/10 shadow-xl z-50 animate-in zoom-in-95 duration-150"
              >
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-black/5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-heading font-semibold text-xs text-foreground">
                      Enrolled Students
                    </span>
                    <span className="text-[10px] font-bold bg-red-primary/10 text-red-primary px-2 py-0.5 rounded-full">
                      {enrolledStudents.length}
                    </span>
                  </div>
                  {enrolledStudents.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setEnrolledStudents([])}
                      className="text-xs font-heading font-semibold text-red-primary bg-red-primary/10 hover:bg-red-primary/20 hover:text-red-700 px-2.5 py-1 rounded-lg transition-colors cursor-pointer shadow-2xs active:scale-95"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {/* Search in Popover if > 3 students */}
                {enrolledStudents.length > 3 && (
                  <div className="relative mb-2">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search enrolled students..."
                      value={enrolledSearch}
                      onChange={(e) => setEnrolledSearch(e.target.value)}
                      className="w-full h-7.5 pl-8 pr-3 text-xs rounded-xl bg-zinc-50 border border-border/60 focus:outline-none focus:border-red-primary/40 focus:ring-1 focus:ring-red-primary/20 font-heading"
                    />
                  </div>
                )}

                {/* Students List */}
                <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
                  {filteredEnrolledStudents.length === 0 ? (
                    <div className="py-6 text-center text-xs text-muted-foreground font-heading">
                      {enrolledStudents.length === 0
                        ? "No students enrolled yet. Add students using the input on the left."
                        : "No matching students found."}
                    </div>
                  ) : (
                    filteredEnrolledStudents.map((s, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-zinc-50 border border-border/40 hover:border-red-primary/20 transition-all text-xs group"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <div className="size-6 rounded-full bg-red-primary/10 text-red-primary text-[10px] font-bold font-heading flex items-center justify-center shrink-0">
                            {s.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-heading font-semibold text-foreground truncate">
                              {s.name}
                            </span>
                            {s.email && (
                              <span className="text-[10px] text-muted-foreground truncate">
                                {s.email}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveStudent(idx)}
                          className="size-6 flex items-center justify-center rounded-full text-muted-foreground hover:text-red-primary hover:bg-red-primary/10 transition-colors cursor-pointer shrink-0 ml-1"
                          title="Remove student"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>

          {/* 5. Status Selector */}
          <div className="space-y-1.5 border-t border-black/5 pt-3">
            <label className="text-xs font-semibold font-heading text-foreground">
              Training Status
            </label>
            <div className="grid grid-cols-4 gap-2 pt-0.5">
              {(["Scheduled", "In Progress", "Completed", "Cancelled"] as const).map((item) => {
                const isSelected = status === item
                return (
                  <Button
                    key={item}
                    type="button"
                    variant="outline"
                    onClick={() => setStatus(item)}
                    className={cn(
                      "group h-8 rounded-full text-xs font-medium cursor-pointer transition-all duration-200 gap-1.5 hover:-translate-y-0.5 active:translate-y-0 px-2",
                      isSelected
                        ? "bg-red-primary/10 text-red-primary border-red-primary/30 font-semibold shadow-2xs hover:bg-red-primary/15 hover:border-red-primary/40 hover:text-red-primary"
                        : "border-border/60 text-foreground bg-transparent hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary"
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 rounded-full transition-colors shrink-0",
                        isSelected ? "bg-red-primary" : "bg-zinc-400 group-hover:bg-red-primary"
                      )}
                    />
                    <span className="truncate">{item}</span>
                  </Button>
                )
              })}
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-black/5">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="h-8 px-4 rounded-full text-xs cursor-pointer border-border/60 hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary transition-all duration-200"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="h-8 px-4 rounded-full text-xs bg-red-primary text-white hover:bg-red-primary/90 font-medium cursor-pointer transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 gap-1.5 shadow-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-4.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  {isEditMode ? (
                    <LordIcon
                      src="https://cdn.lordicon.com/jjjktlkk.json"
                      trigger="hover"
                      state="hover-pinch"
                      colors="primary:#ffffff"
                      size={18}
                    />
                  ) : (
                    <LordIcon
                      src="https://cdn.lordicon.com/swqmjczo.json"
                      trigger="morph"
                      state="morph-select"
                      colors="primary:#ffffff"
                      size={18}
                    />
                  )}
                  <span>{isEditMode ? "Save Changes" : "Schedule Training"}</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
