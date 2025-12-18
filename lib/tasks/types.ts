export type TaskStatus = "pending" | "in-progress" | "completed"

export type TaskPriority = "low" | "medium" | "high"

export type TaskDateMode = "due" | "created"

export interface Task {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string
  createdDate: string
  completedAt: string | null
  assignee: string
  client_id: number | null
  client_name: string | null
}

export interface TaskRow {
  id: number
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  due_date: string
  created_at: string
  completed_at: string | null
  assignee: string | null
  client_id: number | null
  client_name?: string | null
  clients?: {
    id: number
    name: string | null
  } | {
    id: number
    name: string | null
  }[] | null
}

