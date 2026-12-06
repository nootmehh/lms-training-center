import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

export async function GET() {
  try {
    const [coursesRes, studentsRes, offlineRes, onlineRes, examsRes] = await Promise.all([
      supabaseAdmin.from("courses").select("*").order("created_at", { ascending: false }),
      supabaseAdmin.from("students").select("*").order("created_at", { ascending: false }),
      supabaseAdmin.from("offline_sessions").select("*").order("date_start", { ascending: false }),
      supabaseAdmin.from("online_trainings").select("*").order("date_start", { ascending: false }),
      supabaseAdmin.from("exams").select("*").order("date_schedule", { ascending: false }),
    ])

    const courses = coursesRes.data || []
    const students = studentsRes.data || []
    const offlineSessions = offlineRes.data || []
    const onlineTrainings = onlineRes.data || []
    const exams = examsRes.data || []

    // Calculate stats
    const activeCoursesCount = courses.length
    const totalStudentsCount = students.length
    const offlineSessionsCount = offlineSessions.length
    const certificationsCount =
      students.filter((s) => s.certificate === "Ready").length + exams.length

    // Build unified recent activities
    const activities: Array<{
      id: string | number
      student: string
      course: string
      type: string
      status: string
      date: string
      score: string
      raw_date: string
    }> = []

    // 1. From Students table
    students.forEach((s) => {
      activities.push({
        id: `st-${s.id}`,
        student: s.name,
        course: s.course_name || "General Course",
        type:
          s.course_mode === "Offline"
            ? "Offline Session"
            : s.course_mode === "Online"
            ? "Online Module"
            : "Skill Assessment",
        status:
          s.status === "Finished"
            ? "Completed"
            : s.status === "On-Training"
            ? "In Progress"
            : "Scheduled",
        date: s.created_at
          ? new Date(s.created_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : "Recent",
        score:
          s.certificate === "Ready"
            ? "100%"
            : s.certificate === "On-progress"
            ? "In Progress"
            : "—",
        raw_date: s.created_at || new Date().toISOString(),
      })
    })

    // 2. From Exams table
    exams.forEach((ex) => {
      if (Array.isArray(ex.students) && ex.students.length > 0) {
        ex.students.forEach((st: { name?: string; score?: number | null; status?: string }, idx: number) => {
          if (st && st.name) {
            activities.push({
              id: `ex-${ex.id}-${idx}`,
              student: st.name,
              course: ex.course_name || ex.title,
              type: "Certification Exam",
              status:
                st.status === "Passed"
                  ? "Passed"
                  : st.status === "Failed"
                  ? "Cancelled"
                  : ex.status || "Scheduled",
              date: ex.date_schedule
                ? new Date(ex.date_schedule).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : "Scheduled",
              score:
                st.score !== null && st.score !== undefined
                  ? `${st.score}%`
                  : `${ex.pass_mark}% pass mark`,
              raw_date: ex.date_schedule || ex.created_at || new Date().toISOString(),
            })
          }
        })
      } else {
        activities.push({
          id: `ex-gen-${ex.id}`,
          student: "Batch Assessment",
          course: ex.course_name || ex.title,
          type: "Certification Exam",
          status: ex.status || "Scheduled",
          date: ex.date_schedule
            ? new Date(ex.date_schedule).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "Scheduled",
          score: `${ex.pass_mark}% pass mark`,
          raw_date: ex.date_schedule || ex.created_at || new Date().toISOString(),
        })
      }
    })

    // 3. From Offline Sessions
    offlineSessions.forEach((off) => {
      if (Array.isArray(off.students) && off.students.length > 0) {
        off.students.forEach((st: { name?: string }, idx: number) => {
          if (st && st.name) {
            activities.push({
              id: `off-${off.id}-${idx}`,
              student: st.name,
              course: off.course_name,
              type: "Offline Session",
              status: off.status || "Scheduled",
              date: off.date_start
                ? new Date(off.date_start).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : "Scheduled",
              score: "—",
              raw_date: off.date_start || off.created_at || new Date().toISOString(),
            })
          }
        })
      }
    })

    // 4. From Online Trainings
    onlineTrainings.forEach((onl) => {
      if (Array.isArray(onl.students) && onl.students.length > 0) {
        onl.students.forEach((st: { name?: string }, idx: number) => {
          if (st && st.name) {
            activities.push({
              id: `onl-${onl.id}-${idx}`,
              student: st.name,
              course: onl.course_name,
              type: "Online Module",
              status: onl.status || "Scheduled",
              date: onl.date_start
                ? new Date(onl.date_start).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : "Scheduled",
              score: "—",
              raw_date: onl.date_start || onl.created_at || new Date().toISOString(),
            })
          }
        })
      }
    })

    // Sort by raw_date descending
    activities.sort(
      (a, b) => new Date(b.raw_date).getTime() - new Date(a.raw_date).getTime()
    )

    return NextResponse.json({
      stats: {
        activeCourses: activeCoursesCount,
        totalStudents: totalStudentsCount,
        offlineSessions: offlineSessionsCount,
        certifications: certificationsCount,
      },
      recentActivities: activities,
    })
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Internal server error"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
