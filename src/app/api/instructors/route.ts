import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const department = searchParams.get("department")
    const status = searchParams.get("status")
    const search = searchParams.get("search")

    let query = supabaseAdmin
      .from("instructors")
      .select("*")
      .order("created_at", { ascending: false })

    if (department && department !== "ALL") {
      query = query.eq("department", department)
    }

    if (status && status !== "ALL") {
      query = query.eq("status", status)
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%,department.ilike.%${search}%`)
    }

    const [{ data: instructors, error: instructorsError }, { data: courses, error: coursesError }] =
      await Promise.all([
        query,
        supabaseAdmin.from("courses").select("id, instructor_id, instructor"),
      ])

    if (instructorsError) {
      return NextResponse.json({ error: instructorsError.message }, { status: 400 })
    }

    // Map course count per instructor by instructor_id (or fallback by name)
    const countById: Record<string, number> = {}
    const countByName: Record<string, number> = {}

    if (courses && Array.isArray(courses)) {
      for (const course of courses) {
        if (course.instructor_id) {
          const idKey = String(course.instructor_id).toLowerCase()
          countById[idKey] = (countById[idKey] || 0) + 1
        }
        if (course.instructor && course.instructor !== "Unassigned") {
          const nameKey = course.instructor.trim().toLowerCase()
          countByName[nameKey] = (countByName[nameKey] || 0) + 1
        }
      }
    }

    // Attach dynamic real-time courses_count to each instructor
    const enriched = (instructors || []).map((ins) => {
      const idKey = String(ins.id).toLowerCase()
      const nameKey = (ins.name || "").trim().toLowerCase()

      // Look up count by instructor_id, fallback to instructor name match
      const dynamicCount = countById[idKey] ?? countByName[nameKey] ?? 0

      return {
        ...ins,
        courses_count: dynamicCount,
      }
    })

    return NextResponse.json({ data: enriched, count: enriched.length }, { status: 200 })
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Internal server error"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
