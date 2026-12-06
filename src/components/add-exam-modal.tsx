"use client"

import * as React from "react"
import { format } from "date-fns"
import { ChevronDown, Search, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { UniversalCombobox } from "@/components/ui/combobox"
import { LordIcon } from "@/components/lord-icon"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import type { ExamRecord, ExamStudent } from "@/lib/supabase"

interface OnlineOption {
  id: string | number
  course_id?: string | null
  course_name: string
  instructor?: string
  date_start?: string
  date_end?: string
  students?: any[]
}

interface OfflineOption {
  id: string | number
  course_id?: string | null
  course_name: string
  instructor?: string
  location?: string
  date_start?: string
  date_end?: string
  students?: any[]
}

interface StudentOption {
  id: string | number
  name: string
  email?: string
  course_name?: string
}

export interface AddExamModalProps {
  isOpen: boolean
  onClose: () => void
  onExamAdded: (exam: ExamRecord) => void
  onExamUpdated?: (exam: ExamRecord) => void
  initialData?: ExamRecord | null
}

export function AddExamModal({
  isOpen,
  onClose,
  onExamAdded,
  onExamUpdated,
  initialData,
}: AddExamModalProps) {
  const isEditMode = !!initialData

  // Form Fields
  const [title, setTitle] = React.useState("")
  const [programType, setProgramType] = React.useState<"none" | "online" | "offline">("none")
  const [courseName, setCourseName] = React.useState("")
  const [courseId, setCourseId] = React.useState<string | null>(null)
  const [amountQuestions, setAmountQuestions] = React.useState<number>(40)
  const [duration, setDuration] = React.useState("60m")
  const [passMark, setPassMark] = React.useState<number>(75)
  const [dateSchedule, setDateSchedule] = React.useState<Date | undefined>(new Date())
  const [status, setStatus] = React.useState<"Scheduled" | "In Progress" | "Completed" | "Cancelled">("Scheduled")

  const [enrolledStudents, setEnrolledStudents] = React.useState<ExamStudent[]>([])

  // Student Input States
  const [studentEnrollMode, setStudentEnrollMode] = React.useState<"database" | "manual">("database")
  const [selectedDbStudent, setSelectedDbStudent] = React.useState<StudentOption | null>(null)
  const [customStudentName, setCustomStudentName] = React.useState("")
  const [customStudentScore, setCustomStudentScore] = React.useState<string>("")

  // Popover States
  const [isDateOpen, setIsDateOpen] = React.useState(false)
  const [isEnrolledListOpen, setIsEnrolledListOpen] = React.useState(false)
  const [enrolledSearch, setEnrolledSearch] = React.useState("")

  // Remote data options
  const [availableOnlineTrainings, setAvailableOnlineTrainings] = React.useState<OnlineOption[]>([])
  const [availableOfflineSessions, setAvailableOfflineSessions] = React.useState<OfflineOption[]>([])
  const [availableStudents, setAvailableStudents] = React.useState<StudentOption[]>([])

  const [isLoading, setIsLoading] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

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
        const [onlineRes, offlineRes, sRes] = await Promise.all([
          fetch("/api/online-trainings"),
          fetch("/api/offline-sessions"),
          fetch("/api/students"),
        ])
        if (onlineRes.ok) {
          const oJson = await onlineRes.json()
          if (oJson.data) setAvailableOnlineTrainings(oJson.data)
        }
        if (offlineRes.ok) {
          const offJson = await offlineRes.json()
          if (offJson.data) setAvailableOfflineSessions(offJson.data)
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
    setIsDateOpen(false)
    setIsEnrolledListOpen(false)
    setEnrolledSearch("")
    setCustomStudentName("")
    setCustomStudentScore("")
    setSelectedDbStudent(null)
    setStudentEnrollMode("database")

    if (initialData) {
      setTitle(initialData.title || "")
      setCourseName(initialData.course_name || "")
      setCourseId(initialData.course_id ? String(initialData.course_id) : null)
      if (initialData.program_type === "offline") {
        setProgramType("offline")
      } else if (
        initialData.program_type === "direct" ||
        initialData.program_type === "none" ||
        !initialData.course_name ||
        initialData.course_name === "Direct Certification"
      ) {
        setProgramType("none")
      } else {
        setProgramType("online")
      }
      setAmountQuestions(initialData.amount_questions ?? 40)
      setDuration(initialData.duration || "60m")
      setPassMark(initialData.pass_mark ?? 75)
      setDateSchedule(initialData.date_schedule ? new Date(initialData.date_schedule) : new Date())
      setEnrolledStudents(Array.isArray(initialData.students) ? initialData.students : [])
      setStatus(initialData.status || "Scheduled")
    } else {
      setTitle("")
      setProgramType("none")
      setCourseName("")
      setCourseId(null)
      setAmountQuestions(40)
      setDuration("60m")
      setPassMark(75)
      setDateSchedule(new Date())
      setEnrolledStudents([])
      setStatus("Scheduled")
    }
  }, [isOpen, initialData])

  if (!isOpen) return null

  // Number Stepper Handlers (Same as Initial Enrolled)
  const handleQuestionsChange = (delta: number) => {
    setAmountQuestions((prev) => Math.max(1, Math.min(500, (Number(prev) || 0) + delta)))
  }

  const handleDurationChange = (delta: number) => {
    const currentMins = parseInt(duration.replace(/\D/g, ""), 10) || 60
    const newMins = Math.max(5, Math.min(600, currentMins + delta))
    setDuration(`${newMins}m`)
  }

  const handlePassMarkChange = (delta: number) => {
    setPassMark((prev) => Math.max(1, Math.min(100, (Number(prev) || 0) + delta)))
  }

  const handleScoreChange = (delta: number) => {
    setCustomStudentScore((prev) => {
      const current = prev === "" ? 75 : Number(prev) || 0
      const next = Math.max(0, Math.min(100, current + delta))
      return String(next)
    })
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
        description: `${selectedDbStudent.name} is already in the exam list.`,
        type: "error",
        duration: 3000,
      })
      return
    }

    const parsedScore = customStudentScore ? parseInt(customStudentScore, 10) : null
    const studentStatus: "Passed" | "Failed" | "Pending" =
      parsedScore !== null
        ? parsedScore >= passMark
          ? "Passed"
          : "Failed"
        : "Pending"

    const newStudent: ExamStudent = {
      id: selectedDbStudent.id,
      name: selectedDbStudent.name,
      email: selectedDbStudent.email || undefined,
      score: parsedScore,
      status: studentStatus,
    }

    setEnrolledStudents((prev) => [...prev, newStudent])
    setSelectedDbStudent(null)
    setCustomStudentScore("")
  }

  // Add a custom typed student
  const handleAddCustomStudent = () => {
    if (!customStudentName.trim()) return
    const parsedScore = customStudentScore ? parseInt(customStudentScore, 10) : null
    const studentStatus: "Passed" | "Failed" | "Pending" =
      parsedScore !== null
        ? parsedScore >= passMark
          ? "Passed"
          : "Failed"
        : "Pending"

    const newStudent: ExamStudent = {
      name: customStudentName.trim(),
      score: parsedScore,
      status: studentStatus,
    }

    setEnrolledStudents((prev) => [...prev, newStudent])
    setCustomStudentName("")
    setCustomStudentScore("")
  }

  // Remove a student
  const handleRemoveStudent = (index: number) => {
    setEnrolledStudents((prev) => prev.filter((_, idx) => idx !== index))
  }

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (!title.trim()) {
      setErrorMsg("Please enter an Exam Title.")
      return
    }

    if (!dateSchedule) {
      setErrorMsg("Please select a Schedule Date.")
      return
    }

    setIsLoading(true)

    const finalCourseName =
      courseName.trim() ||
      (programType === "none" ? "Direct Certification" : "")

    const payload = {
      title: title.trim(),
      course_name: finalCourseName,
      course_id: programType === "none" ? null : courseId,
      program_type: programType === "none" ? "direct" : programType,
      amount_questions: Number(amountQuestions) || 40,
      duration: duration.trim() || "60m",
      date_schedule: format(dateSchedule, "yyyy-MM-dd"),
      pass_mark: Number(passMark) || 75,
      status,
      students: enrolledStudents,
    }

    try {
      if (isEditMode && initialData) {
        const res = await fetch("/api/edit-exam", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, id: initialData.id }),
        })
        const json = await res.json()
        if (!res.ok) {
          throw new Error(json.error || "Failed to update exam")
        }
        if (onExamUpdated) {
          onExamUpdated(json.data || { ...payload, id: initialData.id })
        }
        toast.create({
          title: "Exam updated",
          description: `"${payload.title}" has been updated.`,
          type: "success",
          duration: 4000,
        })
      } else {
        const res = await fetch("/api/add-exam", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        const json = await res.json()
        if (!res.ok) {
          throw new Error(json.error || "Failed to create exam")
        }
        onExamAdded(json.data || { ...payload, id: Date.now() })
        toast.create({
          title: "Exam scheduled",
          description: `"${payload.title}" has been scheduled.`,
          type: "success",
          duration: 4000,
        })
      }

      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong"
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) {
          onClose()
        }
      }}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-[#ffffff] border border-black/10 shadow-2xl overflow-visible animate-in zoom-in-95 duration-150 flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exam-modal-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-black/5 bg-[#fafafa] rounded-t-3xl shrink-0">
          <div className="flex items-center gap-2.5">
            <LordIcon
              src="https://cdn.lordicon.com/svhkgnlk.json"
              trigger="hover"
              state="hover-pin"
              colors="primary:#F01B09"
              size={24}
            />
            <h2
              id="exam-modal-title"
              className="text-lg font-semibold font-heading text-foreground tracking-tight"
            >
              {isEditMode ? "Edit Exam & Certification" : "Add Exam & Certification"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="size-8 flex items-center justify-center rounded-full text-muted-foreground hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer disabled:opacity-50"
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[calc(88vh-80px)] overflow-y-auto overflow-x-visible">
          {errorMsg && (
            <div className="p-3 text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl animate-in fade-in duration-150 font-heading">
              {errorMsg}
            </div>
          )}

          {/* 1. Exam Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold font-heading text-foreground">
              Exam Title <span className="text-red-primary">*</span>
            </label>
            <Input
              type="text"
              placeholder="e.g. Occupational Safety — Final Assessment"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-xl h-9.5 text-xs font-heading"
              required
            />
          </div>

          {/* 2. Linked Program (Direct vs Online Training vs Offline Session) */}
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-semibold font-heading text-foreground">
                Linked Program
              </label>

              {/* Program Type Switcher: Direct vs Online vs Offline */}
              <div className="flex items-center p-0.5 bg-muted/60 rounded-lg border border-border/50 text-[11px] font-heading font-medium">
                <button
                  type="button"
                  onClick={() => {
                    setProgramType("none")
                    setCourseName("")
                    setCourseId(null)
                  }}
                  className={cn(
                    "px-2.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1.5",
                    programType === "none"
                      ? "bg-white text-emerald-600 shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      programType === "none" ? "bg-emerald-500" : "bg-muted-foreground/60"
                    )}
                  />
                  Direct / None
                </button>
                <button
                  type="button"
                  onClick={() => setProgramType("online")}
                  className={cn(
                    "px-2.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1.5",
                    programType === "online"
                      ? "bg-white text-red-primary shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      programType === "online" ? "bg-red-primary" : "bg-muted-foreground/60"
                    )}
                  />
                  Online Training
                </button>
                <button
                  type="button"
                  onClick={() => setProgramType("offline")}
                  className={cn(
                    "px-2.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1.5",
                    programType === "offline"
                      ? "bg-white text-red-primary shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      programType === "offline" ? "bg-red-primary" : "bg-muted-foreground/60"
                    )}
                  />
                  Offline Session
                </button>
              </div>
            </div>

            {programType === "online" ? (
              <UniversalCombobox
                value={courseName}
                placeholder="Select online training schedule or type custom program..."
                searchPlaceholder="Search online training..."
                allowCustom={true}
                customLabelPrefix="Use custom training:"
                options={availableOnlineTrainings.map((t) => ({
                  id: t.id,
                  label: t.course_name,
                  subtitle: [
                    t.instructor ? `Trainer: ${t.instructor}` : null,
                    t.date_start ? `${t.date_start}${t.date_end ? ` to ${t.date_end}` : ""}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · "),
                  badge: "Online Training",
                  raw: t,
                }))}
                onChange={(val, opt) => {
                  setCourseName(val)
                  if (opt?.raw) {
                    const t = opt.raw as OnlineOption
                    setCourseId(t.course_id ? String(t.course_id) : null)
                    // Auto-fill enrolled students from the selected online training if exam student list is empty
                    if (
                      enrolledStudents.length === 0 &&
                      Array.isArray(t.students) &&
                      t.students.length > 0
                    ) {
                      setEnrolledStudents(
                        t.students.map((s: any) => ({
                          id: s.id,
                          name: s.name,
                          email: s.email,
                          score: null,
                          status: "Pending" as const,
                        }))
                      )
                    }
                  } else {
                    setCourseId(null)
                  }
                }}
              />
            ) : (
              <UniversalCombobox
                value={courseName}
                placeholder="Select offline workshop/session or type custom program..."
                searchPlaceholder="Search offline session..."
                allowCustom={true}
                customLabelPrefix="Use custom session:"
                options={availableOfflineSessions.map((s) => ({
                  id: s.id,
                  label: s.course_name,
                  subtitle: [
                    s.instructor ? `Trainer: ${s.instructor}` : null,
                    s.location ? `Loc: ${s.location}` : null,
                    s.date_start ? `${s.date_start}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · "),
                  badge: "Offline Session",
                  raw: s,
                }))}
                onChange={(val, opt) => {
                  setCourseName(val)
                  if (opt?.raw) {
                    const s = opt.raw as OfflineOption
                    setCourseId(s.course_id ? String(s.course_id) : null)
                    // Auto-fill enrolled students from the selected offline session if exam student list is empty
                    if (
                      enrolledStudents.length === 0 &&
                      Array.isArray(s.students) &&
                      s.students.length > 0
                    ) {
                      setEnrolledStudents(
                        s.students.map((st: any) => ({
                          id: st.id,
                          name: st.name,
                          email: st.email,
                          score: null,
                          status: "Pending" as const,
                        }))
                      )
                    }
                  } else {
                    setCourseId(null)
                  }
                }}
              />
            )}
          </div>

          {/* 3. Questions, Duration, Pass Mark Grid (Same stepper styling as Initial Enrolled) */}
          <div className="grid grid-cols-3 gap-3">
            {/* Questions */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold font-heading text-foreground">
                Questions
              </label>
              <div className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => handleQuestionsChange(-5)}
                  className="absolute left-1.5 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                  title="Decrease questions"
                >
                  <LordIcon
                    src="https://cdn.lordicon.com/gqfozvrp.json"
                    trigger="hover"
                    state="hover-arrow-down-1"
                    colors="primary:#F01B09"
                    size={16}
                  />
                </button>
                <Input
                  type="number"
                  min="1"
                  max="500"
                  value={amountQuestions}
                  onChange={(e) => setAmountQuestions(parseInt(e.target.value) || 0)}
                  className="rounded-xl h-9.5 text-xs text-center px-7 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none font-heading font-medium"
                />
                <button
                  type="button"
                  onClick={() => handleQuestionsChange(5)}
                  className="absolute right-1.5 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                  title="Increase questions"
                >
                  <LordIcon
                    src="https://cdn.lordicon.com/wwluxohy.json"
                    trigger="hover"
                    state="hover-arrow-up-1"
                    colors="primary:#F01B09"
                    size={16}
                  />
                </button>
              </div>
            </div>

            {/* Duration */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold font-heading text-foreground">
                Duration
              </label>
              <div className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => handleDurationChange(-15)}
                  className="absolute left-1.5 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                  title="Decrease duration"
                >
                  <LordIcon
                    src="https://cdn.lordicon.com/gqfozvrp.json"
                    trigger="hover"
                    state="hover-arrow-down-1"
                    colors="primary:#F01B09"
                    size={16}
                  />
                </button>
                <Input
                  type="text"
                  placeholder="e.g. 60m"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="rounded-xl h-9.5 text-xs text-center px-7 font-heading font-medium"
                />
                <button
                  type="button"
                  onClick={() => handleDurationChange(15)}
                  className="absolute right-1.5 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                  title="Increase duration"
                >
                  <LordIcon
                    src="https://cdn.lordicon.com/wwluxohy.json"
                    trigger="hover"
                    state="hover-arrow-up-1"
                    colors="primary:#F01B09"
                    size={16}
                  />
                </button>
              </div>
            </div>

            {/* Pass Mark */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold font-heading text-foreground">
                Pass Mark (%)
              </label>
              <div className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => handlePassMarkChange(-5)}
                  className="absolute left-1.5 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                  title="Decrease pass mark"
                >
                  <LordIcon
                    src="https://cdn.lordicon.com/gqfozvrp.json"
                    trigger="hover"
                    state="hover-arrow-down-1"
                    colors="primary:#F01B09"
                    size={16}
                  />
                </button>
                <Input
                  type="number"
                  min="1"
                  max="100"
                  value={passMark}
                  onChange={(e) => setPassMark(parseInt(e.target.value) || 0)}
                  className="rounded-xl h-9.5 text-xs text-center px-7 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none font-heading font-medium"
                />
                <button
                  type="button"
                  onClick={() => handlePassMarkChange(5)}
                  className="absolute right-1.5 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                  title="Increase pass mark"
                >
                  <LordIcon
                    src="https://cdn.lordicon.com/wwluxohy.json"
                    trigger="hover"
                    state="hover-arrow-up-1"
                    colors="primary:#F01B09"
                    size={16}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* 4. Schedule Date Popover */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold font-heading text-foreground">
              Date Scheduled <span className="text-red-primary">*</span>
            </label>
            <Popover open={isDateOpen} onOpenChange={setIsDateOpen}>
              <PopoverTrigger
                render={
                  <div
                    className={cn(
                      "flex items-center justify-between w-full h-9.5 px-3 rounded-xl border text-xs bg-[#ffffff] cursor-pointer transition-all duration-200 select-none group/cal",
                      isDateOpen
                        ? "-translate-y-0.5 !bg-[#ffffff] border-red-primary/40 ring-2 ring-red-primary/15 shadow-md text-red-primary"
                        : "border-black/10 shadow-2xs hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary hover:-translate-y-0.5 hover:shadow-xs active:translate-y-0 text-foreground",
                      !dateSchedule && "text-muted-foreground"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <LordIcon
                        src="https://cdn.lordicon.com/uoljexdg.json"
                        trigger="hover"
                        state="morph-calendar"
                        colors="primary:#F01B09"
                        target=".group\/cal"
                        size={18}
                      />
                      <span className="font-heading font-medium truncate">
                        {dateSchedule ? format(dateSchedule, "MMM dd, yyyy") : "Pick exam date"}
                      </span>
                    </div>
                    <ChevronDown
                      className={cn(
                        "size-3 text-muted-foreground transition-transform duration-200",
                        isDateOpen && "rotate-180 text-red-primary"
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
                  selected={dateSchedule}
                  onSelect={(d) => {
                    if (d) {
                      setDateSchedule(d)
                      setIsDateOpen(false)
                    }
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* 5. Enrolled Students & Scores Management */}
          <div className="space-y-2.5 border-t border-black/5 pt-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold font-heading text-foreground">
                Enrolled Students &amp; Scores
              </label>

              {/* Switcher */}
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
                    setCustomStudentScore("")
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

            {/* Inputs */}
            {studentEnrollMode === "database" ? (
              <div className="flex items-center gap-1.5">
                <div className="flex-1">
                  <UniversalCombobox
                    value={selectedDbStudent?.name || ""}
                    placeholder="Select registered student..."
                    searchPlaceholder="Search students..."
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
                        ? "Added"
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

                <div className="relative flex items-center w-28 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleScoreChange(-5)}
                    className="absolute left-1 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                    title="Decrease score"
                  >
                    <LordIcon
                      src="https://cdn.lordicon.com/gqfozvrp.json"
                      trigger="hover"
                      state="hover-arrow-down-1"
                      colors="primary:#F01B09"
                      size={14}
                    />
                  </button>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Score"
                    value={customStudentScore}
                    onChange={(e) => setCustomStudentScore(e.target.value)}
                    className="w-full rounded-xl h-9.5 text-xs text-center px-6 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none font-heading font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => handleScoreChange(5)}
                    className="absolute right-1 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                    title="Increase score"
                  >
                    <LordIcon
                      src="https://cdn.lordicon.com/wwluxohy.json"
                      trigger="hover"
                      state="hover-arrow-up-1"
                      colors="primary:#F01B09"
                      size={14}
                    />
                  </button>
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
              <div className="flex items-center gap-1.5">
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
                  className="rounded-xl h-9.5 text-xs font-heading flex-1"
                />
                <div className="relative flex items-center w-28 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleScoreChange(-5)}
                    className="absolute left-1 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                    title="Decrease score"
                  >
                    <LordIcon
                      src="https://cdn.lordicon.com/gqfozvrp.json"
                      trigger="hover"
                      state="hover-arrow-down-1"
                      colors="primary:#F01B09"
                      size={14}
                    />
                  </button>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Score"
                    value={customStudentScore}
                    onChange={(e) => setCustomStudentScore(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        handleAddCustomStudent()
                      }
                    }}
                    className="w-full rounded-xl h-9.5 text-xs text-center px-6 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none font-heading font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => handleScoreChange(5)}
                    className="absolute right-1 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                    title="Increase score"
                  >
                    <LordIcon
                      src="https://cdn.lordicon.com/wwluxohy.json"
                      trigger="hover"
                      state="hover-arrow-up-1"
                      colors="primary:#F01B09"
                      size={14}
                    />
                  </button>
                </div>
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
                  className="rounded-xl h-9.5 px-3 text-xs shrink-0 cursor-pointer bg-white border border-border/60 hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary active:translate-y-0 transition-all font-heading font-semibold gap-1"
                >
                  Add
                </Button>
              </div>
            )}

            {/* Popover for viewing & managing students */}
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
                      <span className="font-heading font-semibold truncate">
                        {enrolledStudents.length === 0
                          ? "No students added to exam yet"
                          : `${enrolledStudents.length} ${enrolledStudents.length === 1 ? "Student" : "Students"} Registered`}
                      </span>
                      {enrolledStudents.length > 0 && (
                        <span className="text-[10px] bg-red-primary/10 text-red-primary px-2 py-0.5 rounded-full font-heading font-semibold shrink-0">
                          View &amp; Edit List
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
                      Exam Students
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

                {enrolledStudents.length > 3 && (
                  <div className="relative mb-2">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search exam students..."
                      value={enrolledSearch}
                      onChange={(e) => setEnrolledSearch(e.target.value)}
                      className="w-full h-7.5 pl-8 pr-3 text-xs rounded-xl bg-zinc-50 border border-border/60 focus:outline-none focus:border-red-primary/40 focus:ring-1 focus:ring-red-primary/20 font-heading"
                    />
                  </div>
                )}

                <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
                  {filteredEnrolledStudents.length === 0 ? (
                    <div className="py-6 text-center text-xs text-muted-foreground font-heading">
                      {enrolledStudents.length === 0
                        ? "No students registered for this exam yet."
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
                            {s.score !== null && s.score !== undefined && (
                              <span className="text-[10px] text-muted-foreground">
                                Score: {s.score}% · {s.score >= passMark ? "Passed" : "Failed"}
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

          {/* 6. Status Selector */}
          <div className="space-y-1.5 border-t border-black/5 pt-3">
            <label className="text-xs font-semibold font-heading text-foreground">
              Exam Status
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

          {/* Modal Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-black/5">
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
                  <LordIcon
                    src="https://cdn.lordicon.com/dpinvufc.json"
                    trigger="loop"
                    colors="primary:#ffffff"
                    size={16}
                  />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <LordIcon
                    src="https://cdn.lordicon.com/swqmjczo.json"
                    trigger="morph"
                    state="morph-select"
                    colors="primary:#ffffff"
                    size={16}
                  />
                  <span>{isEditMode ? "Save Changes" : "Schedule Exam"}</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
