import type { UserRole } from "@/lib/auth-context"

export type Meridiem = "AM" | "PM"

export type MeetingStatus = "scheduled" | "completed" | "cancelled"

export interface Meeting {
  id: string
  title: string
  description: string
  date: string
  time: string
  location: string
  attendees: string[]
  status: MeetingStatus
  client_name: string | null
  owner_username: string
}

export interface MeetingFormState {
  title: string
  description: string
  date: string
  timeHour: string
  timeMinute: string
  timeMeridiem: Meridiem
  location: string
  attendees: string
  client_name: string
  owner_username: string
}

export interface MeetingStats {
  total: number
  scheduled: number
  completed: number
  cancelled: number
}

export interface UserRecord {
  username: string
  full_name: string | null
  role: UserRole
}

export interface OwnerOption {
  username: string
  fullName: string | null
  role?: UserRole
}

