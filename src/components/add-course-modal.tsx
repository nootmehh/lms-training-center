"use client"

import * as React from "react"
import { Loader2, ChevronDown, Search, X, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { UniversalCombobox } from "@/components/ui/combobox"
import { LordIcon } from "@/components/lord-icon"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"

export interface CourseFormData {
  title: string
  mode: "Online" | "Offline" | "Hybrid"
  duration: string
  instructor: string
  instructor_id?: string | null
  enrolled: number
  certification: "Required" | "Optional"
}

export interface InstructorOption {
  id: string | number
  name: string
  email: string
  department: string
}

interface AddCourseModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (course: CourseFormData & { id: string | number }) => void
  /** Pass existing course data to switch to Edit mode */
  initialData?: CourseFormData & { id: string | number }
}

export function AddCourseModal({
  isOpen,
  onClose,
  onSuccess,
  initialData,
}: AddCourseModalProps) {
  const isEditMode = !!initialData

  const [title, setTitle] = React.useState("")
  const [mode, setMode] = React.useState<"Online" | "Offline" | "Hybrid">("Online")
  const [duration, setDuration] = React.useState("6 weeks")
  const [selectedInstructor, setSelectedInstructor] = React.useState<InstructorOption | null>(null)
  const [instructorSearch, setInstructorSearch] = React.useState("")
  const [isInstructorOpen, setIsInstructorOpen] = React.useState(false)
  const [enrolled, setEnrolled] = React.useState("0")
  const [certification, setCertification] = React.useState<"Required" | "Optional">("Required")
  const [isLoading, setIsLoading] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  // Loaded instructors from Supabase
  const [availableInstructors, setAvailableInstructors] = React.useState<InstructorOption[]>([])
  const [isLoadingInstructors, setIsLoadingInstructors] = React.useState(false)

  const instructorDropdownRef = React.useRef<HTMLDivElement>(null)
  const searchInputRef = React.useRef<HTMLInputElement>(null)

  // Fetch real instructors directly from Supabase /api/instructors
  const loadInstructors = React.useCallback(async () => {
    setIsLoadingInstructors(true)
    try {
      const res = await fetch("/api/instructors")
      if (res.ok) {
        const json = await res.json()
        if (json.data && Array.isArray(json.data)) {
          setAvailableInstructors(json.data)
        }
      }
    } catch (e) {
      console.warn("Could not fetch instructors list from Supabase", e)
    } finally {
      setIsLoadingInstructors(false)
    }
  }, [])

  // Initialize form state when modal opens
  React.useEffect(() => {
    if (!isOpen) return

    loadInstructors()
    setErrorMsg(null)
    setIsInstructorOpen(false)
    setInstructorSearch("")

    if (initialData) {
      setTitle(initialData.title || "")
      setMode(initialData.mode || "Online")
      setDuration(initialData.duration || "6 weeks")
      setEnrolled(String(initialData.enrolled ?? 0))
      setCertification(initialData.certification || "Required")
      if (initialData.instructor) {
        setSelectedInstructor({
          id: initialData.instructor_id || "",
          name: initialData.instructor,
          email: "",
          department: "",
        })
      } else {
        setSelectedInstructor(null)
      }
    } else {
      setTitle("")
      setMode("Online")
      setDuration("6 weeks")
      setEnrolled("0")
      setCertification("Required")
      setSelectedInstructor(null)
    }
  }, [isOpen, initialData, loadInstructors])

  // Sync selectedInstructor once availableInstructors are loaded in edit mode
  React.useEffect(() => {
    if (isOpen && initialData && availableInstructors.length > 0) {
      const match = availableInstructors.find(
        (ins) =>
          (initialData.instructor_id && String(ins.id) === String(initialData.instructor_id)) ||
          (initialData.instructor && ins.name.toLowerCase() === initialData.instructor.toLowerCase())
      )
      if (match) {
        setSelectedInstructor(match)
      }
    }
  }, [isOpen, initialData, availableInstructors])

  // Focus search input when dropdown opens
  React.useEffect(() => {
    if (isInstructorOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus()
      }, 50)
    }
  }, [isInstructorOpen])

  // Handle click outside combobox dropdown
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        instructorDropdownRef.current &&
        !instructorDropdownRef.current.contains(event.target as Node)
      ) {
        setIsInstructorOpen(false)
      }
    }
    if (isInstructorOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isInstructorOpen])

  // Stepper helper
  const handleEnrolledChange = (delta: number) => {
    setEnrolled((prev) => {
      const val = parseInt(prev, 10) || 0
      return String(Math.max(0, val + delta))
    })
  }

  // Filter instructors by search query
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (!title.trim()) {
      setErrorMsg("Please enter a course title.")
      return
    }

    if (!duration.trim()) {
      setErrorMsg("Please enter a duration.")
      return
    }

    setIsLoading(true)

    const payload: CourseFormData = {
      title: title.trim(),
      mode,
      duration: duration.trim(),
      instructor: selectedInstructor ? selectedInstructor.name : "Unassigned",
      instructor_id: selectedInstructor?.id ? String(selectedInstructor.id) : null,
      enrolled: parseInt(enrolled, 10) || 0,
      certification,
    }

    try {
      const endpoint = isEditMode ? "/api/edit-course" : "/api/add-course"
      const body = isEditMode ? { ...payload, id: initialData!.id } : payload

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      const json = await res.json()

      if (!res.ok) {
        throw new Error(json.error || (isEditMode ? "Failed to update course" : "Failed to create course"))
      }

      const result = json.data || { ...payload, id: initialData?.id ?? Date.now() }
      onSuccess(result)
      onClose()
      toast.create({
        title: isEditMode ? "Course updated" : "Course added",
        description: isEditMode
          ? `"${payload.title}" has been updated.`
          : `"${payload.title}" has been added to programs.`,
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
        className="w-full max-w-lg rounded-3xl bg-[#ffffff] border border-black/10 shadow-2xl relative animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-black/5 bg-[#fafafa] rounded-t-3xl">
          <div className="flex items-center gap-2.5">
            <LordIcon
              src="https://cdn.lordicon.com/hjrbjhnq.json"
              trigger="morph"
              state="morph-book"
              colors="primary:#F01B09"
              size={24}
            />
            <div>
              <h2 className="text-lg font-semibold font-heading text-foreground tracking-tight">
                {isEditMode ? "Edit Course" : "Add New Course"}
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 text-xs rounded-xl bg-destructive/10 text-destructive border border-destructive/20 font-medium">
              {errorMsg}
            </div>
          )}

          {/* Course Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold font-heading text-foreground">
              Course Title <span className="text-red-primary">*</span>
            </label>
            <Input
              type="text"
              placeholder="e.g. Occupational Safety Level II"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="rounded-xl h-9 text-xs font-heading font-medium"
            />
          </div>

          {/* Delivery Mode Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold font-heading text-foreground">
              Delivery Mode
            </label>
            <div className="flex items-center gap-2 pt-0.5">
              {(["Online", "Offline", "Hybrid"] as const).map((item) => {
                const isSelected = mode === item
                return (
                  <Button
                    key={item}
                    type="button"
                    variant="outline"
                    onClick={() => setMode(item)}
                    className={cn(
                      "group flex-1 h-8 rounded-full text-xs font-medium cursor-pointer transition-all duration-200 gap-1.5 hover:-translate-y-0.5 active:translate-y-0",
                      isSelected
                        ? "bg-red-primary/10 text-red-primary border-red-primary/30 font-semibold shadow-2xs hover:bg-red-primary/15 hover:border-red-primary/40 hover:text-red-primary"
                        : "border-border/60 text-foreground bg-transparent hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary"
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 rounded-full transition-colors",
                        isSelected
                          ? "bg-red-primary"
                          : "bg-zinc-400 group-hover:bg-red-primary"
                      )}
                    />
                    {item}
                  </Button>
                )
              })}
            </div>
          </div>

          {/* Duration & Enrolled Grid */}
          <div className="grid grid-cols-2 gap-3">
            {/* Duration */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold font-heading text-foreground">
                Duration <span className="text-red-primary">*</span>
              </label>
              <Input
                type="text"
                placeholder="e.g. 6 weeks or 2 days"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                required
                className="rounded-xl h-9 text-xs font-heading font-medium"
              />
            </div>

            {/* Initial Enrolled */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold font-heading text-foreground">
                Initial Enrolled
              </label>
              <div className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => handleEnrolledChange(-1)}
                  className="absolute left-1.5 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                  title="Decrease enrolled"
                >
                  <LordIcon
                    src="https://cdn.lordicon.com/gqfozvrp.json"
                    trigger="hover"
                    state="hover-arrow-down-1"
                    colors="primary:#F01B09"
                    size={18}
                  />
                </button>
                <Input
                  type="number"
                  min="0"
                  max="1000"
                  value={enrolled}
                  onChange={(e) => setEnrolled(e.target.value)}
                  className="rounded-xl h-9 text-xs text-center px-8 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none font-heading font-medium"
                />
                <button
                  type="button"
                  onClick={() => handleEnrolledChange(1)}
                  className="absolute right-1.5 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                  title="Increase enrolled"
                >
                  <LordIcon
                    src="https://cdn.lordicon.com/wwluxohy.json"
                    trigger="hover"
                    state="hover-arrow-up-1"
                    colors="primary:#F01B09"
                    size={18}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Assigned Instructor Combobox (Live Supabase Data) */}
          <div className="space-y-1.5 relative" ref={instructorDropdownRef}>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold font-heading text-foreground">
                Assigned Instructor (from Supabase)
              </label>
              {availableInstructors.length > 0 && (
                <span className="text-[11px] text-muted-foreground">
                  {availableInstructors.length} available
                </span>
              )}
            </div>

            <UniversalCombobox
              value={selectedInstructor?.name || ""}
              placeholder="Select an instructor..."
              searchPlaceholder="Search by instructor or department..."
              isLoading={isLoadingInstructors}
              emptyText={
                availableInstructors.length === 0
                  ? "No instructors in Supabase database. Add instructors first."
                  : "No matching instructors found."
              }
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
          </div>

          {/* Certification Requirement Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold font-heading text-foreground">
              Certification Exam
            </label>
            <div className="flex items-center gap-2 pt-0.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCertification("Required")}
                className={cn(
                  "group flex-1 h-8 rounded-full text-xs font-medium cursor-pointer transition-all duration-200 gap-1.5 hover:-translate-y-0.5 active:translate-y-0",
                  certification === "Required"
                    ? "bg-red-primary/10 text-red-primary border-red-primary/30 font-semibold shadow-2xs hover:bg-red-primary/15 hover:border-red-primary/40 hover:text-red-primary"
                    : "border-border/60 text-foreground bg-transparent hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary"
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full transition-colors",
                    certification === "Required" ? "bg-red-primary" : "bg-zinc-400 group-hover:bg-red-primary"
                  )}
                />
                Required
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => setCertification("Optional")}
                className={cn(
                  "group flex-1 h-8 rounded-full text-xs font-medium cursor-pointer transition-all duration-200 gap-1.5 hover:-translate-y-0.5 active:translate-y-0",
                  certification === "Optional"
                    ? "bg-red-primary/10 text-red-primary border-red-primary/30 font-semibold shadow-2xs hover:bg-red-primary/15 hover:border-red-primary/40 hover:text-red-primary"
                    : "border-border/60 text-foreground bg-transparent hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary"
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full transition-colors",
                    certification === "Optional" ? "bg-red-primary" : "bg-zinc-400 group-hover:bg-red-primary"
                  )}
                />
                Optional
              </Button>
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
                  <span>{isEditMode ? "Save Changes" : "Save Course"}</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
