import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

function isUUID(str: unknown): boolean {
  if (typeof str !== "string") return false
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str)
}

async function handleUpdate(request: Request) {
  try {
    const body = await request.json()
    const {
      id,
      title,
      mode,
      duration,
      instructor_id,
      instructor,
      enrolled,
      certification,
    } = body

    if (!id) {
      return NextResponse.json(
        { error: "Course 'id' is required for editing." },
        { status: 400 }
      )
    }

    const payload: Record<string, unknown> = {}
    if (title !== undefined) payload.title = title.trim()
    if (mode !== undefined) payload.mode = mode
    if (duration !== undefined) payload.duration = duration.trim()
    if (enrolled !== undefined) payload.enrolled = Number(enrolled)
    if (certification !== undefined) payload.certification = certification === "Optional" ? "Optional" : "Required"
    if (instructor !== undefined) payload.instructor = instructor.trim()

    if (instructor_id !== undefined) {
      payload.instructor_id = isUUID(instructor_id) ? instructor_id : null
    }

    let data: any = null
    let error: any = null

    if (isUUID(id)) {
      const res = await supabaseAdmin
        .from("courses")
        .update(payload)
        .eq("id", id)
        .select()
        .single()
      data = res.data
      error = res.error
    }

    // If not a valid UUID (e.g. initial mock ID "1") or not found in DB, insert as new row
    if (!isUUID(id) || (error && !data)) {
      const insertRes = await supabaseAdmin
        .from("courses")
        .insert([{
          title: payload.title || "Untitled Course",
          mode: payload.mode || "Online",
          duration: payload.duration || "6 weeks",
          instructor: payload.instructor || "Unassigned",
          instructor_id: payload.instructor_id || null,
          enrolled: payload.enrolled ?? 0,
          certification: payload.certification || "Required",
        }])
        .select()
        .single()
      data = insertRes.data
      error = insertRes.error
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    const formatted = {
      id: data.id,
      title: data.title,
      mode: data.mode,
      duration: data.duration,
      instructor_id: data.instructor_id ?? null,
      instructor: data.instructor || "Unassigned",
      enrolled: data.enrolled ?? 0,
      certification: data.certification ?? "Required",
    }

    return NextResponse.json(
      { message: "Course updated successfully", data: formatted },
      { status: 200 }
    )
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Internal server error"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}

export async function POST(request: Request) {
  return handleUpdate(request)
}

export async function PUT(request: Request) {
  return handleUpdate(request)
}

export async function PATCH(request: Request) {
  return handleUpdate(request)
}
