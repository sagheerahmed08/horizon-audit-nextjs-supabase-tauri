import { useCallback, useEffect, useMemo, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { UserRole } from "@/lib/auth-context"
import { hashPasswordWithPBKDF2 } from "@/lib/password-utils"
import { createTabPermissionMap, type NavItem, type TabPermissionMap } from "@/lib/navigation"

export interface ManagedUser {
  id: number
  username: string
  full_name: string | null
  role: UserRole
  is_active: boolean
  is_logged_in: boolean
  last_seen: string | null
  created_at: string
  updated_at: string
  tabPermissions: TabPermissionMap
}

export interface CreateUserPayload {
  full_name?: string
  username: string
  password: string
  role: Exclude<UserRole, "founder"> | "founder"
  is_active: boolean
}

export interface UpdateUserPayload {
  full_name?: string | null
  password?: string
  role?: UserRole
  is_active?: boolean
}

export function useUsers() {
  const [users, setUsers] = useState<ManagedUser[]>([])
  const [loading, setLoading] = useState(true)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from("users")
      .select("id, username, full_name, role, is_active, is_logged_in, last_seen, created_at, updated_at, user_tab_permissions(tab_key, enabled)")
      .order("created_at", { ascending: false })

    if (!error && data) {
      setUsers(
        data.map((row: any) => ({
          id: row.id,
          username: row.username,
          full_name: row.full_name,
          role: row.role,
          is_active: row.is_active,
          is_logged_in: row.is_logged_in ?? false,
          last_seen: row.last_seen ?? null,
          created_at: row.created_at,
          updated_at: row.updated_at,
          tabPermissions: createTabPermissionMap(row.user_tab_permissions ?? []),
        })),
      )
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  useEffect(() => {
    const channel = supabase
      .channel("users-management")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "users" },
        (payload) => {
          // Optimistically update local state for login status changes
          if (payload.eventType === "UPDATE" && payload.new) {
            setUsers((prev) =>
              prev.map((user) =>
                user.id === (payload.new as any).id
                  ? {
                      ...user,
                      is_logged_in: (payload.new as any).is_logged_in ?? user.is_logged_in,
                      last_seen: (payload.new as any).last_seen ?? user.last_seen,
                    }
                  : user,
              ),
            )
          } else {
            // For other changes, reload full list
            loadUsers()
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_tab_permissions" },
        () => {
          loadUsers()
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [loadUsers])

  const addUser = useCallback(
    async (payload: CreateUserPayload) => {
      const trimmedUsername = payload.username.trim().toLowerCase()
      if (!trimmedUsername) {
        throw new Error("Username is required")
      }
      const { data: existing } = await supabase
        .from("users")
        .select("id")
        .eq("username", trimmedUsername)
        .maybeSingle()

      if (existing) {
        throw new Error("Username already exists")
      }

      const { hash, salt } = await hashPasswordWithPBKDF2(payload.password)
      const password_hash = `${hash}:${salt}`

      const { error } = await supabase.from("users").insert({
        username: trimmedUsername,
        full_name: payload.full_name?.trim() || null,
        role: payload.role,
        is_active: payload.is_active,
        password_hash,
      })

      if (error) {
        throw new Error(error.message)
      }

      await loadUsers()
    },
    [loadUsers],
  )

  const updateUser = useCallback(
    async (id: number, payload: UpdateUserPayload) => {
      const updates: Record<string, any> = {
        full_name: payload.full_name !== undefined ? payload.full_name?.trim() || null : undefined,
        role: payload.role,
        is_active: payload.is_active,
        updated_at: new Date().toISOString(),
      }

      if (payload.password && payload.password.trim()) {
        const { hash, salt } = await hashPasswordWithPBKDF2(payload.password.trim())
        updates.password_hash = `${hash}:${salt}`
      }

      const sanitizedUpdates = Object.fromEntries(
        Object.entries(updates).filter(([, value]) => value !== undefined),
      )

      if (Object.keys(sanitizedUpdates).length === 0) {
        return
      }

      const { error } = await supabase
        .from("users")
        .update(sanitizedUpdates)
        .eq("id", id)

      if (error) {
        throw new Error(error.message)
      }

      await loadUsers()
    },
    [loadUsers],
  )

  const deleteUser = useCallback(
    async (id: number) => {
      const { error } = await supabase.from("users").delete().eq("id", id)
      if (error) {
        throw new Error(error.message)
      }
      await loadUsers()
    },
    [loadUsers],
  )

  const toggleActive = useCallback(
    async (id: number, value: boolean) => {
      const { error } = await supabase
        .from("users")
        .update({ is_active: value, updated_at: new Date().toISOString() })
        .eq("id", id)

      if (error) {
        throw new Error(error.message)
      }

      setUsers((prev) => prev.map((user) => (user.id === id ? { ...user, is_active: value } : user)))
    },
    [],
  )

  const updateTabPermission = useCallback(
    async (userId: number, tab: NavItem, enabled: boolean) => {
      const { error } = await supabase
        .from("user_tab_permissions")
        .upsert({ user_id: userId, tab_key: tab, enabled, updated_at: new Date().toISOString() }, { onConflict: "user_id,tab_key" })

      if (error) {
        throw new Error(error.message)
      }

      setUsers((prev) =>
        prev.map((user) =>
          user.id === userId ? { ...user, tabPermissions: { ...user.tabPermissions, [tab]: enabled } } : user,
        ),
      )
    },
    [],
  )

  const usersById = useMemo(() => {
    return new Map(users.map((user) => [user.id, user]))
  }, [users])

  return {
    users,
    usersById,
    loading,
    loadUsers,
    addUser,
    updateUser,
    deleteUser,
    toggleActive,
    updateTabPermission,
  }
}
