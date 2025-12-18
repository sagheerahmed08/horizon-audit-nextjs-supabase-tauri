"use client"

import { useCallback, useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { InvoiceRecord, OrganizationSettings } from "@/lib/invoices/types"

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

export function useInvoices() {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [orgSettings, setOrgSettings] = useState<OrganizationSettings>({
    orgName: "Kathir Associates",
    address: "",
    email: "Kathirassociates@gmail.com",
    phone: "+91 ",
  })
  const [invoiceItemsSuggestions, setInvoiceItemsSuggestions] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      // Parallel data fetching
      const [orgRes, clientsRes, usersRes, invoicesRes] = await Promise.all([
        supabase.from("settings").select("*").order("updated_at", { ascending: false }).limit(1),
        supabase.from("clients").select("id, name, email, address, phone").eq("status", "active").order("name", { ascending: true }),
        supabase.from("users").select("id, username, full_name").order("username", { ascending: true }),
        supabase
          .from("invoices")
          .select(`
            id,
            number,
            client,
            client_id,
            amount,
            status,
            issue_date,
            mode_of_payment,
            created_by,
            invoice_items(id, description, amount)
          `)
          .order("id", { ascending: false }),
      ])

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
          setInvoiceItemsSuggestions(settings.quotation_items)
        } else {
          setInvoiceItemsSuggestions([])
        }
      } else {
        setInvoiceItemsSuggestions([])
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

      // Process invoices
      if (invoicesRes.data) {
        setInvoices(
          invoicesRes.data.map((inv: any) => ({
            id: String(inv.id),
            number: inv.number,
            client: inv.client,
            clientId: inv.client_id,
            amount: Number(inv.amount),
            status: inv.status,
            createdDate: inv.issue_date,
            modeOfPayment: inv.mode_of_payment || "Cash",
            items: (inv.invoice_items || []).map((item: any) => ({
              id: String(item.id),
              description: item.description,
              amount: Number(item.amount),
            })),
            notes: "",
            createdBy: inv.created_by && inv.created_by.trim() ? inv.created_by : "unknown",
          })),
        )
      }
    } catch (error) {
      console.error("Error loading data:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()

    // Set up real-time subscriptions
    const invoicesChannel = supabase
      .channel("invoices-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "invoices" }, () => {
        loadData()
      })
      .subscribe()

    const itemsChannel = supabase
      .channel("invoice-items-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "invoice_items" }, () => {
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
      supabase.removeChannel(invoicesChannel)
      supabase.removeChannel(itemsChannel)
      supabase.removeChannel(settingsChannel)
    }
  }, [loadData])

  return {
    invoices,
    clients,
    users,
    orgSettings,
    invoiceItemsSuggestions,
    loading,
    reloadInvoices: loadData,
  }
}

