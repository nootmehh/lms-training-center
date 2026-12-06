"use client"

import * as React from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LordIcon } from "@/components/lord-icon"

export interface DeleteOfflineSessionDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => Promise<void> | void
  session: {
    id: string | number
    course_name: string
    instructor?: string
    location?: string
  } | null
  isDeleting?: boolean
}

export function DeleteOfflineSessionDialog({
  isOpen,
  onClose,
  onConfirm,
  session,
  isDeleting = false,
}: DeleteOfflineSessionDialogProps) {
  // Handle ESC key to close
  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isDeleting) {
        onClose()
      }
    }
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown)
    }
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, onClose, isDeleting])

  if (!isOpen || !session) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) {
          onClose()
        }
      }}
    >
      {/* Dialog Container */}
      <div
        className="w-full max-w-md rounded-3xl bg-[#ffffff] border border-black/10 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-session-dialog-title"
        aria-describedby="delete-session-dialog-description"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-black/5 bg-[#fafafa]">
          <div className="flex items-center gap-2.5">
            <LordIcon
              src="https://cdn.lordicon.com/oqeixref.json"
              trigger="morph"
              state="morph-trash-full"
              colors="primary:#F01B09"
              size={24}
            />
            <div>
              <h2
                id="delete-session-dialog-title"
                className="text-lg font-semibold font-heading text-foreground tracking-tight"
              >
                Delete Offline Session
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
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

        {/* Content */}
        <div className="p-6 space-y-5">
          <p
            id="delete-session-dialog-description"
            className="text-sm text-muted-foreground leading-relaxed font-sans"
          >
            Are you sure you want to remove{" "}
            <span className="font-semibold text-red-primary">
              {session.course_name}
            </span>{" "}
            {session.location ? `at ${session.location}` : ""} from the offline sessions schedule?
          </p>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/5">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isDeleting}
              className="h-8 px-4 rounded-full text-xs cursor-pointer border-border/60 hover:bg-red-primary/5 hover:border-red-primary/30 hover:text-red-primary transition-all duration-200"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={onConfirm}
              disabled={isDeleting}
              className="h-8 px-4 rounded-full text-xs bg-red-primary text-white hover:bg-red-primary/90 font-medium cursor-pointer transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 gap-1.5 shadow-sm"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <LordIcon
                    src="https://cdn.lordicon.com/oqeixref.json"
                    trigger="morph"
                    state="morph-trash-full"
                    colors="primary:#ffffff"
                    size={18}
                  />
                  <span>Delete</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
