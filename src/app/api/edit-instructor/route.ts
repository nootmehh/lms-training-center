import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

async function handleUpdate(request: Request) {
  try {
    const body = await request.json()
    const { id, name, email, department, courses_count, rating, status, avatar_url } = body

    if (!id) {
      return NextResponse.json(
        { error: "Instructor 'id' is required for editing." },
        { status: 400 }
      )
    }

    const updatePayload: Record<string, unknown> = {}
    if (name !== undefined) updatePayload.name = name.trim()
    if (email !== undefined) updatePayload.email = email.trim().toLowerCase()
    if (department !== undefined) updatePayload.department = department.trim()
    if (courses_count !== undefined) updatePayload.courses_count = Number(courses_count)
    if (rating !== undefined) updatePayload.rating = Number(rating)
    if (status !== undefined) updatePayload.status = status === "Inactive" ? "Inactive" : "Active"
    if (avatar_url !== undefined) updatePayload.avatar_url = avatar_url

    const { data, error } = await supabaseAdmin
      .from("instructors")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json(
      { message: "Instructor updated successfully", data },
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
