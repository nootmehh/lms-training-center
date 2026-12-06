"use client"

import * as React from "react"
import { Loader2, ChevronDown, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { UniversalCombobox } from "@/components/ui/combobox"
import { LordIcon } from "@/components/lord-icon"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"

export interface InstructorFormData {
  name: string
  email: string
  department: string
  courses_count: number
  rating: number
  status: "Active" | "Inactive"
}

const DEPARTMENTS = [
  "Safety & Operations",
  "Engineering & Technical",
  "Digital & Design",
  "Health & Medical",
  "Management & Business",
  "Data & Computing",
  "Automation & Robotics",
  "Cybersecurity & IT",
  "HVAC & Facilities",
  "Finance & Accounting",
  "Supply Chain & Logistics",
]

interface AddInstructorModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (instructor: InstructorFormData & { id: string | number }) => void
  /** Pass existing instructor data to switch to Edit mode */
  initialData?: InstructorFormData & { id: string | number }
}

export function AddInstructorModal({
  isOpen,
  onClose,
  onSuccess,
  initialData,
}: AddInstructorModalProps) {
  const isEditMode = !!initialData

  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [department, setDepartment] = React.useState(DEPARTMENTS[0])
  const [deptSearch, setDeptSearch] = React.useState("")
  const [isDeptOpen, setIsDeptOpen] = React.useState(false)
  const [coursesCount, setCoursesCount] = React.useState("0")
  const [rating, setRating] = React.useState("5.0")
  const [status, setStatus] = React.useState<"Active" | "Inactive">("Active")
  const [isLoading, setIsLoading] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  const deptContainerRef = React.useRef<HTMLDivElement>(null)
  const deptSearchInputRef = React.useRef<HTMLInputElement>(null)

  // Number helpers
  const handleCoursesChange = (delta: number) => {
    setCoursesCount((prev) => {
      const val = parseInt(prev, 10) || 0
      return String(Math.max(0, val + delta))
    })
  }

  const handleRatingChange = (delta: number) => {
    setRating((prev) => {
      const val = parseFloat(prev) || 5.0
      const updated = Math.min(5.0, Math.max(1.0, val + delta))
      return updated.toFixed(1)
    })
  }

  // Filter department options based on search
  const filteredDepartments = React.useMemo(() => {
    if (!deptSearch.trim()) return DEPARTMENTS
    const search = deptSearch.toLowerCase().trim()
    return DEPARTMENTS.filter((d) => d.toLowerCase().includes(search))
  }, [deptSearch])

  const isCustomDepartment =
    deptSearch.trim() !== "" &&
    !DEPARTMENTS.some((d) => d.toLowerCase() === deptSearch.trim().toLowerCase())

  // Focus search input when dropdown opens
  React.useEffect(() => {
    if (isDeptOpen) {
      setTimeout(() => {
        deptSearchInputRef.current?.focus()
      }, 50)
    } else {
      setDeptSearch("")
    }
  }, [isDeptOpen])

  // Reset / pre-fill form when modal opens
  React.useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setName(initialData.name)
        setEmail(initialData.email)
        setDepartment(initialData.department || DEPARTMENTS[0])
        setCoursesCount(String(initialData.courses_count ?? 0))
        setRating(String(initialData.rating ?? 5.0))
        setStatus(initialData.status ?? "Active")
      } else {
        setName("")
        setEmail("")
        setDepartment(DEPARTMENTS[0])
        setCoursesCount("0")
        setRating("5.0")
        setStatus("Active")
      }
      setIsDeptOpen(false)
      setDeptSearch("")
      setErrorMsg(null)
    }
  }, [isOpen, initialData])

  // Handle click outside combobox dropdown
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        deptContainerRef.current &&
        !deptContainerRef.current.contains(event.target as Node)
      ) {
        setIsDeptOpen(false)
      }
    }
    if (isDeptOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isDeptOpen])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (!name.trim() || !email.trim() || !department.trim()) {
      setErrorMsg("Please fill in instructor name, email, and department.")
      return
    }

    setIsLoading(true)

    const payload: InstructorFormData = {
      name: name.trim(),
      email: email.trim(),
      department: department.trim(),
      courses_count: parseInt(coursesCount, 10) || 0,
      rating: parseFloat(rating) || 5.0,
      status,
    }

    try {
      const endpoint = isEditMode ? "/api/edit-instructor" : "/api/add-instructor"
      const body = isEditMode ? { ...payload, id: initialData!.id } : payload

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      const json = await res.json()

      if (!res.ok) {
        throw new Error(json.error || (isEditMode ? "Failed to update instructor" : "Failed to create instructor"))
      }

      const result = json.data || { ...payload, id: initialData?.id ?? Date.now() }
      onSuccess(result)
      onClose()
      toast.create({
        title: isEditMode ? "Instructor updated" : "Instructor added",
        description: isEditMode
          ? `"${payload.name}" has been updated.`
          : `"${payload.name}" has been added to instructors.`,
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
              src="https://cdn.lordicon.com/vzhmhcrq.json"
              trigger="hover"
              state="hover-contacts"
              colors="primary:#F01B09"
              size={24}
            />
            <div>
              <h2 className="text-lg font-semibold font-heading text-foreground tracking-tight">
                {isEditMode ? "Edit Instructor" : "Add New Instructor"}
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

          <div className="space-y-1.5">
            <label className="text-xs font-semibold font-heading text-foreground">
              Full Name <span className="text-red-primary">*</span>
            </label>
            <Input
              type="text"
              placeholder="e.g. Budi Santoso, M.Pd"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="rounded-xl h-9 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold font-heading text-foreground">
              Email Address <span className="text-red-primary">*</span>
            </label>
            <Input
              type="email"
              placeholder="e.g. budi.santoso@learny.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="rounded-xl h-9 text-xs"
            />
          </div>

          {/* Department Combobox (UniversalCombobox) */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold font-heading text-foreground">
              Department <span className="text-red-primary">*</span>
            </label>

            <UniversalCombobox
              value={department}
              placeholder="Select or type department..."
              searchPlaceholder="Search or type department..."
              allowCustom={true}
              customLabelPrefix="Use custom department:"
              options={DEPARTMENTS.map((dept) => ({
                id: dept,
                label: dept,
              }))}
              onChange={(val) => setDepartment(val)}
            />
          </div>

          {/* Number Inputs (Left Decrement / Right Increment) */}
          <div className="grid grid-cols-2 gap-3">
            {/* Initial Courses */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold font-heading text-foreground">
                Initial Courses
              </label>
              <div className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => handleCoursesChange(-1)}
                  className="absolute left-1.5 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                  title="Decrease courses"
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
                  max="50"
                  value={coursesCount}
                  onChange={(e) => setCoursesCount(e.target.value)}
                  className="rounded-xl h-9 text-xs text-center px-8 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none font-heading font-medium"
                />
                <button
                  type="button"
                  onClick={() => handleCoursesChange(1)}
                  className="absolute right-1.5 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                  title="Increase courses"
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

            {/* Initial Rating */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold font-heading text-foreground">
                Initial Rating
              </label>
              <div className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => handleRatingChange(-0.1)}
                  className="absolute left-1.5 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                  title="Decrease rating"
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
                  min="1.0"
                  max="5.0"
                  step="0.1"
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="rounded-xl h-9 text-xs text-center px-8 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none font-heading font-medium"
                />
                <button
                  type="button"
                  onClick={() => handleRatingChange(0.1)}
                  className="absolute right-1.5 z-10 size-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-red-primary hover:bg-red-primary/5 transition-colors cursor-pointer"
                  title="Increase rating"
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

          {/* Status Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold font-heading text-foreground">
              Status
            </label>
            <div className="flex items-center gap-2 pt-0.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStatus("Active")}
                className={cn(
                  "group flex-1 h-8 rounded-full text-xs font-medium cursor-pointer transition-all duration-200 gap-1.5 hover:-translate-y-0.5 active:translate-y-0",
                  status === "Active"
                    ? "bg-red-primary/10 text-red-primary border-red-primary/30 font-semibold shadow-2xs hover:bg-red-primary/15 hover:border-red-primary/40 hover:text-red-primary"
                    : "border-border/60 text-foreground bg-transparent hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary"
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full transition-colors",
                    status === "Active" ? "bg-red-primary" : "bg-zinc-400 group-hover:bg-red-primary"
                  )}
                />
                Active
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => setStatus("Inactive")}
                className={cn(
                  "group flex-1 h-8 rounded-full text-xs font-medium cursor-pointer transition-all duration-200 gap-1.5 hover:-translate-y-0.5 active:translate-y-0",
                  status === "Inactive"
                    ? "bg-red-primary/10 text-red-primary border-red-primary/30 font-semibold shadow-2xs hover:bg-red-primary/15 hover:border-red-primary/40 hover:text-red-primary"
                    : "border-border/60 text-foreground bg-transparent hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary"
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full transition-colors",
                    status === "Inactive" ? "bg-red-primary" : "bg-zinc-400 group-hover:bg-red-primary"
                  )}
                />
                Inactive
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
                  <span>{isEditMode ? "Saving..." : "Saving..."}</span>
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
                  <span>{isEditMode ? "Save Changes" : "Save Instructor"}</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
