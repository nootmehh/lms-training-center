import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

async function handleDelete(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    let id = searchParams.get("id")

    // Support receiving ID in body or query param
    if (!id) {
      try {
        const body = await request.json()
        id = body.id
      } catch {
        // body might be empty if using query params
      }
    }

    if (!id) {
      return NextResponse.json(
        { error: "Instructor 'id' is required for deletion." },
        { status: 400 }
      )
    }

    const { data, error } = await supabaseAdmin
      .from("instructors")
      .delete()
      .eq("id", id)
      .select()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json(
      { message: "Instructor deleted successfully", data },
      { status: 200 }
    )
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Internal server error"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}

export async function POST(request: Request) {
  return handleDelete(request)
}

export async function DELETE(request: Request) {
  return handleDelete(request)
}
