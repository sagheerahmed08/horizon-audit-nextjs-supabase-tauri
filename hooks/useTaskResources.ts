import { useQuery } from "@tanstack/react-query"
import { supabase } from "@/lib/supabase"

interface TaskClient {
  id: number
  name: string
}

interface TaskAssignee {
  id: number
  username: string
  full_name: string | null
}

async function fetchTaskClients(): Promise<TaskClient[]> {
  const { data, error } = await supabase
    .from("clients")
    .select("id, name")
    .eq("status", "active")
    .order("name", { ascending: true })

  if (error) throw error

  return (data ?? []).map((client) => ({
    id: client.id,
    name: client.name,
  }))
}

async function fetchTaskAssignees(): Promise<TaskAssignee[]> {
  const { data, error } = await supabase
    .from("users")
    .select("id, username, full_name")
    .eq("is_active", true)
    .order("full_name", {
      ascending: true,
      nullsFirst: false,
    })

  if (error) throw error

  return (data ?? []).map((user) => ({
    id: user.id,
    username: user.username,
    full_name: user.full_name,
  }))
}

export function useTaskClients() {
  return useQuery({
    queryKey: ["tasks", "clients"],
    queryFn: fetchTaskClients,
  })
}

export function useTaskAssignees() {
  return useQuery({
    queryKey: ["tasks", "assignees"],
    queryFn: fetchTaskAssignees,
  })
}

