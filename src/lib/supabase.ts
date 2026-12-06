import { createClient } from "@supabase/supabase-js"

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://placeholder.supabase.co"

const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "placeholder-key"

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export interface InstructorRecord {
  id: string
  name: string
  email: string
  department: string
  courses_count: number
  rating: number
  status: "Active" | "Inactive"
  avatar_url?: string | null
  created_at?: string
  updated_at?: string
}

export interface CourseRecord {
  id: string | number
  title: string
  mode: "Online" | "Offline" | "Hybrid"
  duration: string
  instructor_id?: string | null
  instructor?: string
  enrolled: number
  certification: "Required" | "Optional"
  created_at?: string
  updated_at?: string
}

export interface StudentRecord {
  id: string | number
  name: string
  email: string
  course_id?: string | null
  course_name: string
  course_mode: "Online" | "Offline" | "Hybrid"
  status: "On-Training" | "Finished" | "In-Active"
  certificate: "N/A" | "On-progress" | "Ready"
  created_at?: string
  updated_at?: string
}

export interface EnrolledStudent {
  id?: string | number
  name: string
  email?: string
}

export interface OnlineTrainingRecord {
  id: string | number
  course_id?: string | null
  course_name: string
  instructor_id?: string | null
  instructor: string
  date_start: string
  date_end: string
  students: EnrolledStudent[]
  status: "Scheduled" | "In Progress" | "Completed" | "Cancelled"
  created_at?: string
  updated_at?: string
}

export interface OfflineSessionRecord {
  id: string | number
  course_id?: string | null
  course_name: string
  instructor_id?: string | null
  instructor: string
  location: string
  date_start: string
  date_end: string
  students: EnrolledStudent[]
  status: "Scheduled" | "In Progress" | "Completed" | "Cancelled"
  created_at?: string
  updated_at?: string
}

export interface ExamStudent {
  id?: string | number
  name: string
  email?: string
  score?: number | null
  status?: "Passed" | "Failed" | "Pending"
}

export interface ExamRecord {
  id: string | number
  title: string
  course_name: string
  course_id?: string | null
  program_type?: "online" | "offline" | string | null
  amount_questions: number
  duration: string
  date_schedule: string
  pass_mark: number
  status: "Scheduled" | "In Progress" | "Completed" | "Cancelled"
  students: ExamStudent[]
  created_at?: string
  updated_at?: string
}
