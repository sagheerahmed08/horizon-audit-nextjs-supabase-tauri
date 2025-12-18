import { useCallback, useEffect, useMemo, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { ClientRecord } from "@/lib/clients/types"
import { DEFAULT_BUSINESS_TYPES } from "@/lib/clients/constants"
import type { UserRole } from "@/lib/auth-context"

interface UseClientsOptions {
  userId?: number
  username?: string
  role?: UserRole | null
}

interface UseClientsResult {
  clients: ClientRecord[]
  loading: boolean
  refresh: () => Promise<void>
  deleteClient: (id: string) => Promise<void>
  updateClientStatus: (id: string, status: "active" | "inactive") => Promise<void>
}

export function useClients({ userId, username = "", role }: UseClientsOptions): UseClientsResult {
  const [clients, setClients] = useState<ClientRecord[]>([])
  const [loading, setLoading] = useState(true)

  const canViewAll = role === "founder" || role === "cashier"

  const mapRowToClient = useCallback((record: any): ClientRecord => {
    return {
      id: String(record.id),
      name: record.name ?? "",
      email: record.email ?? "",
      phone: record.phone ?? "",
      altPhone: record.alt_phone ?? "",
      address: record.address ?? "",
      gstNumber: record.gst_number ?? "",
      panNumber: record.pan_number ?? "",
      aadharNumber: record.aadhar_number ?? "",
      filingType: record.filing_type ?? "Monthly",
      businessType: record.business_type ?? DEFAULT_BUSINESS_TYPES[0],
      bankName: record.bank_name ?? "",
      mailId: record.mail_id ?? "",
      mailPassword: record.mail_password ?? "",
      userId: record.user_id ?? "",
      userPassword: record.user_password ?? "",
      reportBy: record.managed_by ?? "",
      status: record.status ?? "active",
      joinDate: record.join_date ?? new Date().toISOString().split("T")[0],
    }
  }, [])

  const loadClients = useCallback(async () => {
    if (!userId) {
      setClients([])
      setLoading(false)
      return
    }

    setLoading(true)

    let query = supabase
      .from("clients")
      .select(
        `id, name, email, phone, alt_phone, address, gst_number, pan_number, aadhar_number, filing_type, business_type, bank_name, mail_id, mail_password, user_id, user_password, managed_by, status, join_date`,
      )
      .order("id", { ascending: true })

    if (!canViewAll && username) {
      query = query.eq("managed_by", username)
    }

    const { data, error } = await query

    if (error) {
      console.error("Failed to load clients", error.message)
      setClients([])
      setLoading(false)
      return
    }

    setClients((data ?? []).map(mapRowToClient))
    setLoading(false)
  }, [userId, canViewAll, username, mapRowToClient])

  useEffect(() => {
    loadClients()
  }, [loadClients])

  useEffect(() => {
    const channel = supabase
      .channel("clients-listeners")
      .on("postgres_changes", { event: "*", schema: "public", table: "clients" }, () => loadClients())
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [loadClients])

  const deleteClient = useCallback(async (id: string) => {
    const { error } = await supabase.from("clients").delete().eq("id", Number(id))
    if (error) {
      throw new Error(error.message)
    }
    setClients((prev) => prev.filter((client) => client.id !== id))
  }, [])

  const updateClientStatus = useCallback(async (id: string, status: "active" | "inactive") => {
    const { error } = await supabase.from("clients").update({ status }).eq("id", Number(id))
    if (error) {
      throw new Error(error.message)
    }
    setClients((prev) => prev.map((client) => (client.id === id ? { ...client, status } : client)))
  }, [])

  return {
    clients,
    loading,
    refresh: loadClients,
    deleteClient,
    updateClientStatus,
  }
}

