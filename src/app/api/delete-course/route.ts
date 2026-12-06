import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

function isUUID(str: unknown): boolean {
  if (typeof str !== "string") return false
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str)
}

async function handleDelete(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    let id = searchParams.get("id")

    if (!id) {
      try {
        const body = await request.json()
        id = body.id
      } catch {
        // body might be empty if query param used
      }
    }

    if (!id) {
      return NextResponse.json(
        { error: "Course 'id' is required for deletion." },
        { status: 400 }
      )
    }

    if (!isUUID(id)) {
      // If it's a mock numeric ID, return success immediately
      return NextResponse.json(
        { message: "Course deleted successfully", data: null },
        { status: 200 }
      )
    }

    const { data, error } = await supabaseAdmin
      .from("courses")
      .delete()
      .eq("id", id)
      .select()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json(
      { message: "Course deleted successfully", data },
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
