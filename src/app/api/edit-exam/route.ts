import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

function isUUID(str?: string | null): boolean {
  if (!str) return false
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(str)
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const {
      id,
      title,
      course_name,
      course_id,
      program_type,
      amount_questions,
      duration,
      date_schedule,
      pass_mark,
      status,
      students,
    } = body

    if (!id) {
      return NextResponse.json({ error: "Missing exam ID" }, { status: 400 })
    }

    if (!title || !title.trim()) {
      return NextResponse.json({ error: "Exam title is required" }, { status: 400 })
    }

    const finalCourseName = (course_name || "").trim() || (program_type === "direct" || program_type === "none" ? "Direct Certification" : "")

    const payload: Record<string, any> = {
      title: title.trim(),
      course_name: finalCourseName,
      course_id: isUUID(course_id) ? course_id : null,
      amount_questions: typeof amount_questions === "number" ? amount_questions : parseInt(amount_questions) || 40,
      duration: (duration || "60m").trim(),
      date_schedule,
      pass_mark: typeof pass_mark === "number" ? pass_mark : parseInt(pass_mark) || 75,
      status: status || "Scheduled",
      students: Array.isArray(students) ? students : [],
      updated_at: new Date().toISOString(),
    }

    if (program_type) {
      payload.program_type = program_type
    }

    const strId = String(id)
    if (!isUUID(strId)) {
      return NextResponse.json(
        { data: { ...payload, id }, message: "Local mock updated" },
        { status: 200 }
      )
    }

    let { data, error } = await supabaseAdmin
      .from("exams")
      .update(payload)
      .eq("id", strId)
      .select()
      .single()

    // Handle schema discrepancies or foreign key constraint failures (e.g. course_id not in courses table)
    if (error && (error.message.includes("exams_course_id_fkey") || error.message.includes("course_id") || error.message.includes("program_type"))) {
      if (error.message.includes("exams_course_id_fkey") || error.message.includes("course_id")) {
        payload.course_id = null
      }
      if (error.message.includes("program_type")) {
        delete payload.program_type
      }
      const retry = await supabaseAdmin
        .from("exams")
        .update(payload)
        .eq("id", strId)
        .select()
        .single()
      data = retry.data
      error = retry.error

      if (error && (error.message.includes("exams_course_id_fkey") || error.message.includes("course_id") || error.message.includes("program_type"))) {
        if (error.message.includes("exams_course_id_fkey") || error.message.includes("course_id")) {
          payload.course_id = null
        }
        if (error.message.includes("program_type")) {
          delete payload.program_type
        }
        const retry2 = await supabaseAdmin
          .from("exams")
          .update(payload)
          .eq("id", strId)
          .select()
          .single()
        data = retry2.data
        error = retry2.error
      }
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ data }, { status: 200 })
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Internal server error"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
