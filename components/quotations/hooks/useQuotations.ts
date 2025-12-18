"use client"

import { useCallback, useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { QuotationRecord, OrganizationSettings, QuotationItem } from "@/lib/quotations/types"

interface Client {
  id: number
  name: string
  email: string
  address: string
  phone: string
}

interface User {
  id: number
  username: string
  full_name: string | null
}

export function useQuotations() {
  const [quotations, setQuotations] = useState<QuotationRecord[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [orgSettings, setOrgSettings] = useState<OrganizationSettings>({
    orgName: "Kathir Associates",
    address: "",
    email: "Kathirassociates@gmail.com",
    phone: "+91 ",
  })
  const [quotationItemsSuggestions, setQuotationItemsSuggestions] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      // Parallel data fetching
      const [orgRes, clientsRes, usersRes] = await Promise.all([
        supabase.from("settings").select("*").order("updated_at", { ascending: false }).limit(1),
        supabase.from("clients").select("id, name, email, address, phone").eq("status", "active").order("name", { ascending: true }),
        supabase.from("users").select("id, username, full_name").order("username", { ascending: true }),
      ])

      // Check for errors in each response
      if (orgRes.error) {
        console.error("Error loading settings:", orgRes.error)
      }
      if (clientsRes.error) {
        console.error("Error loading clients:", clientsRes.error)
      }
      if (usersRes.error) {
        console.error("Error loading users:", usersRes.error)
      }

      // Try to load quotations - first try with client_id, then without if it fails
      let quotesRes = await supabase
        .from("quotations")
        .select(`
          id,
          number,
          client,
          client_id,
          amount,
          status,
          created_date,
          expiry_date,
          notes,
          created_by,
          quotation_items(id, description, amount)
        `)
        .order("id", { ascending: false })

      // If query fails due to missing client_id column, try without it
      if (quotesRes.error && quotesRes.error.message?.includes("column") && quotesRes.error.message?.includes("client_id")) {
        console.warn("client_id column not found, retrying without it")
        quotesRes = await supabase
          .from("quotations")
          .select(`
            id,
            number,
            client,
            amount,
            status,
            created_date,
            expiry_date,
            notes,
            created_by,
            quotation_items(id, description, amount)
          `)
          .order("id", { ascending: false })
      }

      // Process organization settings
      if (orgRes.data?.length) {
        const settings = orgRes.data[0]
        setOrgSettings({
          orgName: settings.org_name || "Kathir Associates",
          address: settings.address || "",
          email: settings.email || "Kathirassociates@gmail.com",
          phone: settings.phone || "+91 ",
        })

        if (Array.isArray(settings.quotation_items)) {
          setQuotationItemsSuggestions(settings.quotation_items)
        } else {
          setQuotationItemsSuggestions([])
        }
      } else {
        setQuotationItemsSuggestions([])
      }

      // Process clients
      if (clientsRes.data) {
        setClients(
          clientsRes.data.map((c: any) => ({
            id: c.id,
            name: c.name,
            email: c.email,
            address: c.address,
            phone: c.phone || "",
          })),
        )
      }

      // Process users
      if (usersRes.data) {
        setUsers(usersRes.data)
      }

      // Process quotations
      if (quotesRes.error) {
        const errorDetails = {
          message: quotesRes.error.message || "Unknown error",
          details: quotesRes.error.details || null,
          hint: quotesRes.error.hint || null,
          code: quotesRes.error.code || null,
        }
        console.error("Error loading quotations:", errorDetails)
        console.error("Full error object:", JSON.stringify(quotesRes.error, null, 2))
        // Set empty array on error to prevent showing stale data
        setQuotations([])
      } else if (quotesRes.data) {
        console.log("Quotations loaded:", quotesRes.data.length, "records")
        setQuotations(
          quotesRes.data.map((q: any) => ({
            id: String(q.id),
            number: q.number,
            client: q.client,
            clientId: q.client_id || null, // client_id may not exist if migration not run
            amount: Number(q.amount),
            status: q.status,
            createdDate: q.created_date,
            expiryDate: q.expiry_date,
            items: (q.quotation_items || []).map((item: any) => ({
              id: String(item.id),
              description: item.description,
              amount: Number(item.amount),
              period: "", // Period field doesn't exist in DB, set to empty string
            })),
            notes: q.notes || "",
            createdBy: q.created_by && q.created_by.trim() ? q.created_by : "unknown",
          })),
        )
      } else {
        console.log("No quotations data returned")
        setQuotations([])
      }
    } catch (error: any) {
      console.error("Error loading data:", error)
      console.error("Error type:", typeof error)
      console.error("Error stringified:", JSON.stringify(error, Object.getOwnPropertyNames(error)))
      if (error?.message) {
        console.error("Error message:", error.message)
      }
      if (error?.stack) {
        console.error("Error stack:", error.stack)
      }
      setQuotations([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()

    // Set up real-time subscriptions
    const quotationsChannel = supabase
      .channel("quotations-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "quotations" }, () => {
        loadData()
      })
      .subscribe()

    const itemsChannel = supabase
      .channel("quotation-items-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "quotation_items" }, () => {
        loadData()
      })
      .subscribe()

    const settingsChannel = supabase
      .channel("settings-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "settings" }, () => {
        loadData()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(quotationsChannel)
      supabase.removeChannel(itemsChannel)
      supabase.removeChannel(settingsChannel)
    }
  }, [loadData])

  return {
    quotations,
    clients,
    users,
    orgSettings,
    quotationItemsSuggestions,
    loading,
    reloadQuotations: loadData,
  }
}

