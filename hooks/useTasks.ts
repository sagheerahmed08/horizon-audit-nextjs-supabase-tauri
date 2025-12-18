import { useEffect } from "react"
import { QueryClient, useQuery, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/lib/supabase"
import { mapTaskRowToTask } from "@/lib/tasks/utils"
import type { Task, TaskRow } from "@/lib/tasks/types"

const getTasksQueryKey = (assignee?: string | null) => ["tasks", assignee ?? "all"]

async function fetchTasks(assignee?: string | null): Promise<Task[]> {
  let query = supabase
    .from("tasks")
    .select(
      `
        id,
        title,
        description,
        status,
        priority,
        due_date,
        created_at,
        completed_at,
        assignee,
        client_id,
        clients ( id, name )
      `,
    )
    .order("id", { ascending: true })

  if (assignee) {
    query = query.eq("assignee", assignee)
  }

  const { data, error } = await query

  if (error) {
    throw error
  }

  return (data as TaskRow[] | null)?.map(mapTaskRowToTask) ?? []
}

export function useTasks(options?: { assignee?: string | null }) {
  const queryClient = useQueryClient()
  const assigneeFilter = options?.assignee ?? null
  const query = useQuery({
    queryKey: getTasksQueryKey(assigneeFilter),
    queryFn: () => fetchTasks(assigneeFilter),
  })

  useEffect(() => {
    const channel = supabase
      .channel("tasks-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => {
        queryClient.invalidateQueries({ queryKey: ["tasks"] })
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [queryClient])

  return query
}

export function invalidateTasks(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: ["tasks"] })
}

