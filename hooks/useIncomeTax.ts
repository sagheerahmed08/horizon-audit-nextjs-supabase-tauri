"use client"

import { useCallback, useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { IncomeTaxClient, IncomeTaxClientYear, IncomeTaxClientWithYear } from "@/lib/income-tax/types"

export function useIncomeTax() {
  const [loading, setLoading] = useState(true)
  const [clients, setClients] = useState<IncomeTaxClientWithYear[]>([])
  const [saving, setSaving] = useState<string | null>(null)

  const getCurrentFinancialYear = (): string => {
    const now = new Date()
    const month = now.getMonth() + 1
    const year = now.getFullYear()
    
    // Financial year: April (month 4) to March (month 3)
    if (month >= 4) {
      // April to December: FY YYYY-YY where YYYY is current year
      const nextYear = (year + 1).toString().slice(-2)
      return `${year}-${nextYear}`
    } else {
      // January to March: FY YYYY-YY where YYYY is previous year
      const prevYear = year - 1
      const currentYear = year.toString().slice(-2)
      return `${prevYear}-${currentYear}`
    }
  }

  const getLatestYear = useCallback(async (): Promise<string> => {
    try {
      const { data, error } = await supabase
        .from("income_tax_client_years")
        .select("year")
        .order("year", { ascending: false })
        .limit(1)

      if (error) throw error
      
      if (data && data.length > 0) {
        return data[0].year
      }
      
      // If no data exists, return current financial year
      return getCurrentFinancialYear()
    } catch (error) {
      console.error("Error getting latest year:", error)
      return getCurrentFinancialYear()
    }
  }, [])

  const loadClients = useCallback(async (year: string) => {
    setLoading(true)
    try {
      // Load all clients with their year data for the specified year
      const { data: clientsData, error: clientsError } = await supabase
        .from("income_tax_clients")
        .select("*")
        .order("file_number", { ascending: true })

      if (clientsError) throw clientsError

      // Load year data for the specified year
      const { data: yearData, error: yearError } = await supabase
        .from("income_tax_client_years")
        .select("*")
        .eq("year", year)

      if (yearError) throw yearError

      // Combine clients with their year data
      const clientsWithYear: IncomeTaxClientWithYear[] = (clientsData || []).map((client) => {
        const yearInfo = (yearData || []).find((y) => y.client_id === client.id)
        return {
          ...client,
          dob: client.dob ? new Date(client.dob).toISOString().split("T")[0] : "",
          yearData: yearInfo
            ? {
                ...yearInfo,
                last_file: yearInfo.last_file ? new Date(yearInfo.last_file).toISOString() : null,
              }
            : undefined,
        }
      })

      setClients(clientsWithYear)
    } catch (error) {
      console.error("Error loading income tax clients:", error)
      setClients([])
    } finally {
      setLoading(false)
    }
  }, [])

  const createClient = useCallback(
    async (clientData: {
      file_number: string
      name: string
      address: string
      pan: string
      father_name: string
      dob: string
      ph_no: string
    }): Promise<IncomeTaxClient | null> => {
      try {
        const { data, error } = await supabase
          .from("income_tax_clients")
          .insert([clientData])
          .select()
          .single()

        if (error) throw error
        return data as IncomeTaxClient
      } catch (error) {
        console.error("Error creating income tax client:", error)
        throw error
      }
    },
    [],
  )

  const updateClient = useCallback(
    async (
      clientId: number,
      updates: Partial<{
        file_number: string
        name: string
        address: string
        pan: string
        father_name: string
        dob: string
        ph_no: string
      }>,
    ): Promise<void> => {
      const saveKey = `client-${clientId}`
      setSaving(saveKey)
      try {
        const { error } = await supabase
          .from("income_tax_clients")
          .update(updates)
          .eq("id", clientId)

        if (error) throw error
      } catch (error) {
        console.error("Error updating income tax client:", error)
        throw error
      } finally {
        setSaving(null)
      }
    },
    [],
  )

  const updateClientYear = useCallback(
    async (
      clientId: number,
      year: string,
      updates: Partial<{
        last_file: string | null
        fees: number | null
        payment_status: "paid" | "not_paid"
      }>,
    ): Promise<void> => {
      const saveKey = `year-${clientId}-${year}`
      setSaving(saveKey)
      try {
        // Check if year data exists
        const { data: existing, error: checkError } = await supabase
          .from("income_tax_client_years")
          .select("id")
          .eq("client_id", clientId)
          .eq("year", year)
          .single()

        if (checkError && checkError.code !== "PGRST116") {
          // PGRST116 is "not found" - that's expected if it doesn't exist
          throw checkError
        }

        const updateData: any = { ...updates }
        // Convert last_file from ISO string to timestamptz if provided
        if (updates.last_file !== undefined) {
          updateData.last_file = updates.last_file ? new Date(updates.last_file).toISOString() : null
        }

        if (existing) {
          // Update existing year data
          const { error } = await supabase
            .from("income_tax_client_years")
            .update(updateData)
            .eq("id", existing.id)

          if (error) throw error
        } else {
          // Insert new year data
          const { error } = await supabase
            .from("income_tax_client_years")
            .insert([
              {
                client_id: clientId,
                year,
                last_file: updateData.last_file ?? null,
                fees: updateData.fees ?? null,
                payment_status: updateData.payment_status ?? "not_paid",
              },
            ])

          if (error) throw error
        }
      } catch (error) {
        console.error("Error updating income tax client year:", error)
        throw error
      } finally {
        setSaving(null)
      }
    },
    [],
  )

  const deleteClient = useCallback(async (clientId: number): Promise<void> => {
    try {
      const { error } = await supabase.from("income_tax_clients").delete().eq("id", clientId)
      if (error) throw error
    } catch (error) {
      console.error("Error deleting income tax client:", error)
      throw error
    }
  }, [])

  // Set up real-time subscriptions
  useEffect(() => {
    const clientsChannel = supabase
      .channel("income_tax_clients_changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "income_tax_clients" }, () => {
        // Reload when clients change - we'll need to reload with current year
        // For now, we'll reload manually in components
      })
      .subscribe()

    const yearsChannel = supabase
      .channel("income_tax_client_years_changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "income_tax_client_years" }, () => {
        // Reload when year data changes
      })
      .subscribe()

    return () => {
      supabase.removeChannel(clientsChannel)
      supabase.removeChannel(yearsChannel)
    }
  }, [])

  return {
    loading,
    clients,
    saving,
    loadClients,
    createClient,
    updateClient,
    updateClientYear,
    deleteClient,
    getLatestYear,
    getCurrentFinancialYear,
  }
}




