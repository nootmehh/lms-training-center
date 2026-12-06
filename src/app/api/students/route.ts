import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const course = searchParams.get("course")
    const search = searchParams.get("search")

    let query = supabaseAdmin
      .from("students")
      .select("*")
      .order("created_at", { ascending: false })

    if (status && status !== "ALL") {
      query = query.eq("status", status)
    }

    if (course && course !== "ALL") {
      query = query.eq("course_name", course)
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%,course_name.ilike.%${search}%`)
    }

    const { data, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ data: data || [], count: data?.length || 0 }, { status: 200 })
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Internal server error"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
