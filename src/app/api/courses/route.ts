import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const mode = searchParams.get("mode")
    const search = searchParams.get("search")

    let query = supabaseAdmin
      .from("courses")
      .select("*, instructors(id, name, email, department)")
      .order("created_at", { ascending: false })

    if (mode && mode !== "ALL") {
      query = query.eq("mode", mode)
    }

    if (search) {
      query = query.or(`title.ilike.%${search}%,instructor.ilike.%${search}%,mode.ilike.%${search}%`)
    }

    let data: any[] | null = null
    let error: any = null

    // Try joining with instructors first
    const joinedQuery = query.select("*, instructors:instructor_id(id, name, email, department)")
    const res = await joinedQuery

    if (res.error) {
      // Fallback to simple select if join relationship isn't configured in PostgREST yet
      const simpleRes = await supabaseAdmin
        .from("courses")
        .select("*")
        .order("created_at", { ascending: false })
      data = simpleRes.data
      error = simpleRes.error
    } else {
      data = res.data
      error = res.error
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    // Map data to ensure instructor name is resolved
    const formatted = (data || []).map((item: any) => ({
      id: item.id,
      title: item.title,
      mode: item.mode,
      duration: item.duration,
      instructor_id: item.instructor_id ?? item.instructors?.id ?? null,
      instructor: item.instructors?.name || item.instructor || "Unassigned",
      enrolled: item.enrolled ?? 0,
      certification: item.certification ?? "Required",
      created_at: item.created_at,
    }))

    return NextResponse.json({ data: formatted, count: formatted.length }, { status: 200 })
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Internal server error"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
