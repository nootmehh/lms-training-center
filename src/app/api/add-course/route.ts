import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

function isUUID(str: unknown): boolean {
  if (typeof str !== "string") return false
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str)
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const {
      title,
      mode = "Online",
      duration = "4 weeks",
      instructor_id,
      instructor,
      enrolled = 0,
      certification = "Required",
    } = body

    if (!title || !title.trim()) {
      return NextResponse.json(
        { error: "Course title is required." },
        { status: 400 }
      )
    }

    const payload: Record<string, unknown> = {
      title: title.trim(),
      mode: mode || "Online",
      duration: duration?.trim() || "4 weeks",
      enrolled: Number(enrolled) || 0,
      certification: certification === "Optional" ? "Optional" : "Required",
      instructor: instructor?.trim() || "Unassigned",
      instructor_id: isUUID(instructor_id) ? instructor_id : null,
    }

    const { data, error } = await supabaseAdmin
      .from("courses")
      .insert([payload])
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    const formatted = {
      id: data.id,
      title: data.title,
      mode: data.mode,
      duration: data.duration,
      instructor_id: data.instructor_id ?? data.instructors?.id ?? null,
      instructor: data.instructors?.name || data.instructor || "Unassigned",
      enrolled: data.enrolled ?? 0,
      certification: data.certification ?? "Required",
    }

    return NextResponse.json(
      { message: "Course created successfully", data: formatted },
      { status: 201 }
    )
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Internal server error"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
