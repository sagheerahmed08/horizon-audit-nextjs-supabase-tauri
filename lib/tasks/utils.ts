import type { Task, TaskDateMode, TaskRow } from "./types"

export interface TaskGroup {
  date: string
  tasks: Task[]
}

export function mapTaskRowToTask(row: TaskRow): Task {
  return {
    id: String(row.id),
    title: row.title,
    description: row.description ?? "",
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    createdDate: row.created_at,
    completedAt: row.completed_at ?? null,
    assignee: row.assignee ?? "",
    client_id: row.client_id ?? null,
    client_name: row.client_name ?? row.clients?.name ?? null,
  }
}

export function normalizeValue(value?: string | null): string {
  return value?.trim().toLowerCase() ?? ""
}

export function enforceCharLimit(text: string, maxChars: number) {
  if (text.length <= maxChars) {
    return { value: text, limited: false }
  }
  return { value: text.slice(0, maxChars), limited: true }
}

function extractDateKey(value: string): string {
  if (!value) return value
  return value.includes("T") ? value.split("T")[0] : value
}

export function groupTasksByDate(tasks: Task[], mode: TaskDateMode = "due"): TaskGroup[] {
  const grouped: Record<string, Task[]> = {}

  tasks.forEach((task) => {
    const raw = mode === "created" ? task.createdDate : task.dueDate
    const dateKey = extractDateKey(raw)
    if (!grouped[dateKey]) {
      grouped[dateKey] = []
    }
    grouped[dateKey].push(task)
  })

  return Object.keys(grouped)
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
    .map((date) => ({
      date,
      tasks: grouped[date],
    }))
}

