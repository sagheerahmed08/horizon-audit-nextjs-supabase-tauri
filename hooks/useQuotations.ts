"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/lib/supabase"
import type {
  CreatorSummaryEntry,
  DatePreset,
  OrganizationSettings,
  QuotationFilters,
  QuotationRecord,
  QuotationStats,
} from "@/lib/quotations/types"
import {
  QUICK_DATE_RANGES,
  STATUS_LABELS,
  formatDisplayDate,
  getStatusBadgeClasses,
  generateQuotationNumber,
  type QuotationStatus,
} from "@/lib/quotations/utils"

const DEFAULT_FILTERS: QuotationFilters = {
  search: "",
  status: "all",
  createdBy: "all",
  datePreset: "today",
  issuedFrom: "",
  issuedTo: "",
}

const defaultOrgSettings: OrganizationSettings = {
  orgName: "Kathir Associates",
  address: "",
  email: "Kathirassociates@gmail.com",
  phone: "+91 ",
}

export interface UseQuotationsOptions {
  userId?: number
}

export function useQuotations(_: UseQuotationsOptions = {}) {
  const { toast } = useToast()
  const [quotations, setQuotations] = useState<QuotationRecord[]>([])
  const [organization, setOrganization] = useState<OrganizationSettings>(defaultOrgSettings)
  const [clients, setClients] = useState<Array<{ id: number; name: string; email: string | null; address: string | null }>>([])
  const [users, setUsers] = useState<Array<{ id: number; username: string; full_name: string | null }>>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<QuotationFilters>(DEFAULT_FILTERS)
  const [error, setError] = useState<string | null>(null)

  const loadOrganization = useCallback(async () => {
    const { data, error: orgError } = await supabase
      .from("settings")
      .select("org_name, address, email, phone")
      .order("updated_at", { ascending: false })
      .limit(1)

    if (orgError) {
      console.error("Error loading organization settings", orgError)
      return
    }

    if (data && data.length > 0) {
      const record = data[0]
      setOrganization({
        orgName: record.org_name || defaultOrgSettings.orgName,
        address: record.address || defaultOrgSettings.address,
        email: record.email || defaultOrgSettings.email,
        phone: record.phone || defaultOrgSettings.phone,
      })
    }
  }, [])

  const loadClients = useCallback(async () => {
    const { data, error: clientsError } = await supabase
      .from("clients")
      .select("id, name, email, address")
      .eq("status", "active")
      .order("name", { ascending: true })

    if (clientsError) {
      console.error("Error loading clients", clientsError)
      return
    }

    if (data) {
      setClients(data)
    }
  }, [])

  const loadUsers = useCallback(async () => {
    const { data, error: usersError } = await supabase
      .from("users")
      .select("id, username, full_name")
      .order("username", { ascending: true })

    if (usersError) {
      console.error("Error loading users", usersError)
      return
    }

    if (data) {
      setUsers(data)
    }
  }, [])

  const mapQuotationRecord = useCallback((q: any): QuotationRecord => ({
    id: String(q.id),
    number: q.number,
    client: q.client,
    clientId: q.client_id,
    amount: Number(q.amount),
    status: q.status,
    createdDate: q.created_date,
    expiryDate: q.expiry_date,
    items:
      (q.quotation_items || []).map((item: any) => ({
        id: String(item.id),
        description: item.description,
        amount: Number(item.amount),
        period: "", // Period field doesn't exist in DB, set to empty string
      })) ?? [],
    notes: q.notes || "",
    createdBy: q.created_by && q.created_by.trim() ? q.created_by : "unknown",
  }), [])

  const loadQuotations = useCallback(async () => {
    const { data, error: quotationError } = await supabase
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

    if (quotationError) {
      setError("Unable to load quotations.")
      console.error("Error loading quotations", quotationError)
      return false
    }

    if (data) {
      setQuotations(data.map(mapQuotationRecord))
    }

    return true
  }, [mapQuotationRecord])

  useEffect(() => {
    setLoading(true)
    Promise.all([loadOrganization(), loadClients(), loadUsers(), loadQuotations()]).finally(() => setLoading(false))

    const quotationChannel = supabase
      .channel("quotations-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "quotations" }, () => {
        loadQuotations()
      })
      .subscribe()

    const itemChannel = supabase
      .channel("quotation-items-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "quotation_items" }, () => {
        loadQuotations()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(quotationChannel)
      supabase.removeChannel(itemChannel)
    }
  }, [loadOrganization, loadClients, loadUsers, loadQuotations])

  const filteredQuotations = useMemo(() => {
    return quotations.filter((quote) => {
      const term = filters.search.trim().toLowerCase()
      const matchesSearch = term
        ? quote.number.toLowerCase().includes(term) || quote.client.toLowerCase().includes(term)
        : true

      const matchesStatus = filters.status === "all" ? true : quote.status === filters.status
      const matchesCreator = filters.createdBy === "all" ? true : quote.createdBy === filters.createdBy

      const createdDate = quote.createdDate ? new Date(quote.createdDate) : null
      const matchesFrom = filters.issuedFrom ? (createdDate ? createdDate >= new Date(filters.issuedFrom) : false) : true
      const matchesTo = filters.issuedTo ? (createdDate ? createdDate <= new Date(filters.issuedTo) : false) : true

      return matchesSearch && matchesStatus && matchesCreator && matchesFrom && matchesTo
    })
  }, [quotations, filters])

  const stats: QuotationStats = useMemo(
    () => ({
      filteredTotal: filteredQuotations.reduce((sum, q) => sum + q.amount, 0),
      overallTotal: quotations.reduce((sum, q) => sum + q.amount, 0),
      acceptedTotal: filteredQuotations.filter((q) => q.status === "accepted").reduce((sum, q) => sum + q.amount, 0),
      pendingTotal: filteredQuotations.filter((q) => q.status === "sent").reduce((sum, q) => sum + q.amount, 0),
      rejectedTotal: filteredQuotations.filter((q) => q.status === "rejected").reduce((sum, q) => sum + q.amount, 0),
    }),
    [filteredQuotations, quotations],
  )

  const creatorSummary: CreatorSummaryEntry[] = useMemo(() => {
    const summary = new Map<string, { count: number; total: number }>()
    filteredQuotations.forEach((quote) => {
      const key = quote.createdBy || "unknown"
      const current = summary.get(key) || { count: 0, total: 0 }
      summary.set(key, {
        count: current.count + 1,
        total: current.total + quote.amount,
      })
    })

    return Array.from(summary.entries())
      .map(([username, data]) => {
        const match = users.find((user) => user.username === username)
        const display = match?.full_name?.trim() ? match.full_name : match?.username || (username === "unknown" ? "Unknown" : username)
        return { username, display, ...data }
      })
      .sort((a, b) => b.total - a.total)
      .slice(0, 6)
  }, [filteredQuotations, users])

  const setDatePreset = useCallback((preset: DatePreset) => {
    setFilters((prev) => {
      if (preset === "custom") {
        return { ...prev, datePreset: preset, issuedFrom: "", issuedTo: "" }
      }
      if (preset === "all") {
        return { ...prev, datePreset: preset, issuedFrom: "", issuedTo: "" }
      }
      const rangeFactory = QUICK_DATE_RANGES[preset as keyof typeof QUICK_DATE_RANGES]
      if (!rangeFactory) {
        return { ...prev, datePreset: preset }
      }
      const range = rangeFactory()
      return {
        ...prev,
        datePreset: preset,
        issuedFrom: range.start.toISOString().split("T")[0],
        issuedTo: range.end.toISOString().split("T")[0],
      }
    })
  }, [])

  const resetFilters = useCallback(() => setFilters(DEFAULT_FILTERS), [])

  const deleteQuotation = useCallback(
    async (id: string) => {
      const { error: deleteError } = await supabase.from("quotations").delete().eq("id", Number(id))
      if (deleteError) {
        toast({ title: "Deletion failed", description: deleteError.message, variant: "destructive" })
      } else {
        toast({ title: "Quotation removed" })
      }
    },
    [toast],
  )

  const updateStatus = useCallback(
    async (id: string, status: QuotationStatus) => {
      const { error: statusError } = await supabase.from("quotations").update({ status }).eq("id", Number(id))
      if (statusError) {
        toast({ title: "Update failed", description: statusError.message, variant: "destructive" })
      } else {
        toast({ title: "Status updated", description: STATUS_LABELS[status] })
      }
    },
    [toast],
  )

  const addQuotation = useCallback(
    async (payload: {
      draftNumber: string
      client: { id: number; name: string }
      total: number
      issueDate: string
      expiryDate: string
      notes: string
      createdBy: string
      items: Array<{ description: string; amount: number }>
    }) => {
      const { data: newQuote, error: insertError } = await supabase
        .from("quotations")
        .insert({
          number: payload.draftNumber,
          client: payload.client.name,
          client_id: payload.client.id,
          service: "",
          amount: payload.total,
          status: "draft",
          created_date: payload.issueDate,
          expiry_date: payload.expiryDate,
          notes: payload.notes,
          created_by: payload.createdBy,
        })
        .select()
        .single()

      if (insertError) {
        throw insertError
      }

      if (newQuote && payload.items.length > 0) {
        const { error: itemsError } = await supabase.from("quotation_items").insert(
          payload.items.map((item) => ({
            quotation_id: newQuote.id,
            description: item.description,
            amount: item.amount,
          })),
        )

        if (itemsError) {
          throw itemsError
        }
      }
    },
    [],
  )

  const updateQuotation = useCallback(
    async (payload: {
      quotationId: string
      client: { id: number; name: string }
      total: number
      issueDate: string
      expiryDate: string
      notes: string
      createdBy: string
      items: Array<{ description: string; amount: number }>
    }) => {
      const { error: updateError } = await supabase
        .from("quotations")
        .update({
          client: payload.client.name,
          client_id: payload.client.id,
          amount: payload.total,
          created_date: payload.issueDate,
          expiry_date: payload.expiryDate,
          notes: payload.notes,
          created_by: payload.createdBy,
        })
        .eq("id", Number(payload.quotationId))

      if (updateError) {
        throw updateError
      }

      const { error: deleteError } = await supabase.from("quotation_items").delete().eq("quotation_id", Number(payload.quotationId))
      if (deleteError) {
        throw deleteError
      }

      if (payload.items.length > 0) {
        const { error: itemsError } = await supabase.from("quotation_items").insert(
          payload.items.map((item) => ({
            quotation_id: Number(payload.quotationId),
            description: item.description,
            amount: item.amount,
          })),
        )

        if (itemsError) {
          throw itemsError
        }
      }
    },
    [],
  )

  return {
    quotations,
    filteredQuotations,
    stats,
    creatorSummary,
    organization,
    clients,
    users,
    loading,
    error,
    filters,
    setFilters,
    setDatePreset,
    resetFilters,
    deleteQuotation,
    updateStatus,
    addQuotation,
    updateQuotation,
    loadQuotations,
    generateQuotationNumber: () => generateQuotationNumber(quotations),
    utils: {
      formatDisplayDate,
      getStatusBadgeClasses,
    },
  }
}
