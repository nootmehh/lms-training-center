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
      course_name,
      course_id,
      instructor,
      instructor_id,
      location,
      date_start,
      date_end,
      students,
      status,
    } = body

    if (!id) {
      return NextResponse.json({ error: "Missing session ID" }, { status: 400 })
    }

    if (!course_name || !course_name.trim()) {
      return NextResponse.json({ error: "Course name is required" }, { status: 400 })
    }

    if (!location || !location.trim()) {
      return NextResponse.json({ error: "Location is required" }, { status: 400 })
    }

    const payload = {
      course_name: course_name.trim(),
      course_id: isUUID(course_id) ? course_id : null,
      instructor: (instructor || "Unassigned").trim(),
      instructor_id: isUUID(instructor_id) ? instructor_id : null,
      location: location.trim(),
      date_start,
      date_end,
      students: Array.isArray(students) ? students : [],
      status: status || "Scheduled",
      updated_at: new Date().toISOString(),
    }

    const strId = String(id)
    if (!isUUID(strId)) {
      return NextResponse.json(
        { data: { ...payload, id }, message: "Local mock updated" },
        { status: 200 }
      )
    }

    const { data, error } = await supabaseAdmin
      .from("offline_sessions")
      .update(payload)
      .eq("id", strId)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    // Automatically push newly enrolled students to the students table in Supabase
    if (Array.isArray(students) && students.length > 0) {
      for (const st of students) {
        if (st && typeof st === "object" && st.name && st.name.trim()) {
          const studentName = st.name.trim()
          const studentEmail =
            (st.email && st.email.trim()) ||
            `${studentName.toLowerCase().replace(/\s+/g, ".")}@example.com`

          try {
            const { data: existing } = await supabaseAdmin
              .from("students")
              .select("id")
              .or(`email.eq.${studentEmail},name.eq.${studentName}`)
              .limit(1)

            if (!existing || existing.length === 0) {
              await supabaseAdmin.from("students").insert([
                {
                  name: studentName,
                  email: studentEmail,
                  course_name: course_name.trim(),
                  course_id: isUUID(course_id) ? course_id : null,
                  course_mode: "Offline",
                  status: "On-Training",
                  certificate: "On-progress",
                },
              ])
            }
          } catch (stErr) {
            console.error("Error auto-inserting student into students table:", stErr)
          }
        }
      }
    }

    return NextResponse.json({ data }, { status: 200 })
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Internal server error"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
