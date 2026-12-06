import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, email, department, courses_count = 0, rating = 5.0, status = "Active", avatar_url } = body

    if (!name || !email || !department) {
      return NextResponse.json(
        { error: "Name, email, and department are required fields." },
        { status: 400 }
      )
    }

    // Insert new instructor into Supabase
    const { data, error } = await supabaseAdmin
      .from("instructors")
      .insert([
        {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          department: department.trim(),
          courses_count: Number(courses_count) || 0,
          rating: Number(rating) || 5.0,
          status: status === "Inactive" ? "Inactive" : "Active",
          avatar_url: avatar_url || null,
        },
      ])
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json(
      { message: "Instructor created successfully", data },
      { status: 201 }
    )
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Internal server error"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
