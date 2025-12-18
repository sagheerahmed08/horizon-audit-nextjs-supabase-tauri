"use client"

import { useState, useCallback, useMemo, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { useToast } from "@/hooks/use-toast"
import { generateInvoiceNumber } from "@/lib/invoices/utils"
import type { InvoiceRecord, InvoiceItem } from "@/lib/invoices/types"

interface FormData {
  client_id: string
  issueDate: string
  notes: string
  modeOfPayment: string
}

interface UseInvoiceFormOptions {
  Invoice?: InvoiceRecord | null
  Invoices: InvoiceRecord[]
  clients: Array<{ id: number; name: string; email: string; address: string; phone: string }>
  user?: { username?: string } | null
  onSave: () => void
  onCancel: () => void
}

export function useInvoiceForm({ invoice, invoices, clients, user, onSave, onCancel }: UseInvoiceFormOptions) {
  const Invoice = invoice ?? null
  const Invoices = invoices
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [isSaved, setIsSaved] = useState(false)
  const [clientSearchQuery, setClientSearchQuery] = useState("")

  const draftNumber = useMemo(() => generateInvoiceNumber(Invoices), [Invoices])

  const [formData, setFormData] = useState<FormData>(() => {
    if (Invoice) {
      return {
        client_id: Invoice.clientId ? String(Invoice.clientId) : "none",
        issueDate: Invoice.createdDate ? new Date(Invoice.createdDate).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
        notes: Invoice.notes || "",
        modeOfPayment: Invoice.modeOfPayment || "Cash",
      }
    }
    return {
      client_id: "none",
      issueDate: new Date().toISOString().split("T")[0],
      notes: "",
      modeOfPayment: "Cash",
    }
  })

  // Parse period string to determine format
  const parsePeriodString = (period: string): { format: "month-year" | "fy" | "custom" | null; data: any } => {
    if (!period || period.trim() === "") {
      return { format: null, data: null }
    }

    // Check if it's FY format
    if (period.toUpperCase().includes("FY")) {
      const fyMatches = period.match(/FY\s*(\d{4})-(\d{2})/gi)
      if (fyMatches && fyMatches.length > 0) {
        const years = fyMatches
          .map((m) => {
            const match = m.match(/(\d{4})-\d{2}/i)
            return match ? parseInt(match[1]) : null
          })
          .filter((y) => y !== null) as number[]

        if (years.length > 0) {
          const startYear = Math.min(...years)
          const endYear = Math.max(...years)
          return {
            format: "fy",
            data: { startYear: String(startYear), endYear: String(endYear) },
          }
        }
      }
    }

    // Check if it's month-year format
    const monthYearMatch = period.match(/([A-Za-z]+)\s+(\d{4})\s*-\s*([A-Za-z]+)\s+(\d{4})/i)
    if (monthYearMatch) {
      return {
        format: "month-year",
        data: {
          startMonth: monthYearMatch[1],
        startYear: monthYearMatch[2],
          endMonth: monthYearMatch[3],
          endYear: monthYearMatch[4],
        },
      }
    }

    return { format: "custom", data: { customText: period } }
  }

  const [items, setItems] = useState<InvoiceItem[]>(() => {
    if (Invoice && Invoice.items.length > 0) {
      return Invoice.items.map((item) => {
        if (item.period && item.period.trim() !== "") {
          const parsed = parsePeriodString(item.period)
          return {
            ...item,
            periodEnabled: true,
            periodFormat: parsed.format,
            periodData: parsed.data || undefined,
          }
        }
        return {
          ...item,
          periodEnabled: false,
          periodFormat: null,
          periodData: undefined,
        }
      })
    }
    return []
  })
  const [savedStateString, setSavedStateString] = useState(() => JSON.stringify({ formData, items }))

  useEffect(() => {
    if (!isSaved) return
    const currentState = JSON.stringify({ formData, items })
    if (currentState !== savedStateString) {
      setIsSaved(false)
    }
  }, [formData, items, isSaved, savedStateString])

  // Capitalize first letter (memoized)
  const capitalizeFirst = useCallback((str: string): string => {
    if (!str) return ""
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
  }, [])

  // Convert year to FY range (memoized)
  const yearToFY = useCallback((year: string): string => {
    if (!year) return ""
    const yearNum = parseInt(year)
    if (isNaN(yearNum)) return ""
    const nextYear = String(yearNum + 1).slice(-2)
    return `${year}-${nextYear}`
  }, [])

  // Format period string (memoized)
  const formatPeriodString = useCallback(
    (format: "month-year" | "fy" | "custom" | null, data: any): string => {
      if (!format || !data) return ""

      if (format === "month-year") {
        const { startMonth, startYear, endMonth, endYear } = data
        if (startMonth && startYear && endMonth && endYear) {
          return `${capitalizeFirst(startMonth)} ${startYear} - ${capitalizeFirst(endMonth)} ${endYear}`
        }
      } else if (format === "fy") {
        const { startYear, endYear } = data
        if (startYear && endYear) {
          const fyRanges: string[] = []
          const startYearNum = parseInt(startYear)
          const endYearNum = parseInt(endYear)
          if (!isNaN(startYearNum) && !isNaN(endYearNum)) {
            for (let year = startYearNum; year <= endYearNum; year++) {
              fyRanges.push(yearToFY(String(year)))
            }
            return fyRanges.map((range) => `FY ${range}`).join(", ")
          }
        }
      } else if (format === "custom") {
        const { customText } = data
        return typeof customText === "string" ? customText.slice(0, 30).trim() : ""
      }

      return ""
    },
    [capitalizeFirst, yearToFY],
  )

  const calculateTotal = useCallback(() => {
    return items.reduce((sum, item) => sum + item.amount, 0)
  }, [items])

  const addItem = useCallback(() => {
    setItems([
      ...items,
      {
        id: `temp-${Date.now()}`,
        description: "",
        amount: 0,
        period: "",
        periodEnabled: false,
        periodFormat: "fy",
        periodData: { startYear: "2025", endYear: "2026" },
      },
    ])
  }, [items])

  const removeItem = useCallback((id: string) => {
    setItems(items.filter((item) => item.id !== id))
  }, [items])

  const updateItem = useCallback((id: string, field: keyof InvoiceItem, value: string | number) => {
    setItems(
      items.map((item) => {
        if (item.id === id) {
          return { ...item, [field]: value }
        }
        return item
      }),
    )
  }, [items])

  const updatePeriodFormat = useCallback((itemId: string, format: "month-year" | "fy" | "custom" | null) => {
    const currentYear = new Date().getFullYear()
    setItems(
      items.map((item) => {
        if (item.id === itemId) {
          if (!item.periodEnabled) {
            return item
          }
          return {
            ...item,
            periodFormat: format,
            periodData:
              format === "month-year"
                ? { startMonth: "", startYear: String(currentYear), endMonth: "", endYear: String(currentYear) }
                : format === "fy"
                  ? { startYear: "2025", endYear: "2026" }
                  : format === "custom"
                    ? { customText: "" }
                    : undefined,
            period: "",
          }
        }
        return item
      }),
    )
  }, [items])

  const updatePeriodData = useCallback(
    (itemId: string, field: string, value: string) => {
      setItems(
        items.map((item) => {
          if (item.id === itemId) {
            if (!item.periodEnabled) {
              return item
            }
            const updatedPeriodData = {
              ...(item.periodData || {}),
              [field]: field === "customText" ? value.slice(0, 30) : value,
            }
            const formattedPeriod = formatPeriodString(item.periodFormat || null, updatedPeriodData)
            return {
              ...item,
              periodData: updatedPeriodData,
              period: formattedPeriod,
            }
          }
          return item
        }),
      )
    },
    [items, formatPeriodString],
  )

  const setPeriodEnabled = useCallback(
    (itemId: string, enabled: boolean) => {
      const defaultFY = { startYear: "2025", endYear: "2026" }
      setItems(
        items.map((item) => {
          if (item.id !== itemId) return item
          if (!enabled) {
            return {
              ...item,
              periodEnabled: false,
              periodFormat: null,
              periodData: undefined,
              period: "",
            }
          }
          return {
            ...item,
            periodEnabled: true,
            periodFormat: item.periodFormat || "fy",
            periodData: item.periodData || defaultFY,
          }
        }),
      )
    },
    [items],
  )

  // Generate a unique invoice number from DB (avoids duplicates across sessions)
  const getNextNumberFromDb = useCallback(async (): Promise<string> => {
    const year = new Date().getFullYear()
    const prefix = `INV-${year}-`
    const { data, error } = await supabase
      .from("invoices")
      .select("number")
      .like("number", `${prefix}%`)
      .order("number", { ascending: false })
      .limit(1)
    if (error) {
      console.warn("[invoice:number] fallback to local generator due to fetch error", error?.message)
      return generateInvoiceNumber(Invoices)
    }
    const last = data && data.length > 0 ? data[0].number : null
    if (!last) {
      return `${prefix}${String(1).padStart(3, "0")}`
    }
    const seq = Number.parseInt(last.split("-")[2], 10)
    const next = Number.isFinite(seq) ? seq + 1 : 1
    return `${prefix}${String(next).padStart(3, "0")}`
  }, [Invoices])

  const saveInvoice = useCallback(async () => {
    if (formData.client_id === "none" || items.length === 0) {
      toast({
        title: "Missing Data",
        description: "Please select a client and add at least one item.",
        variant: "destructive",
      })
      return
    }

    const total = calculateTotal()
    const selectedClient = clients.find((c) => String(c.id) === formData.client_id)
    const clientName = selectedClient?.name || ""
    setSaving(true)
    setSaveError(null)

    try {
      const clientIdValue = formData.client_id !== "none" ? Number(formData.client_id) : null

      if (Invoice) {
        // Update existing invoice (schema: invoices)
        const updatePayload = {
            client: clientName,
          client_id: clientIdValue,
            amount: total,
          issue_date: formData.issueDate,
          mode_of_payment: formData.modeOfPayment,
        }
        console.info("[invoice:update] invoices payload", updatePayload, "id", Invoice.id)
        const { error: updateError } = await supabase
          .from("invoices")
          .update(updatePayload)
          .eq("id", Number(Invoice.id))

        if (updateError) throw updateError

        // Replace line items
        console.info("[invoice:update] delete invoice_items for", Invoice.id)
        const { error: deleteError } = await supabase.from("invoice_items").delete().eq("invoice_id", Number(Invoice.id))
        if (deleteError) throw deleteError

        if (items.length > 0) {
          // Try inserting with unit_price/quantity first (for older schemas), then fallback
          const baseItems = items.map((item) => ({
            invoice_id: Number(Invoice.id),
            description: item.description,
            amount: item.amount,
          }))
          const withUnitPrice = items.map((item) => ({
            invoice_id: Number(Invoice.id),
              description: item.description,
              amount: item.amount,
            unit_price: item.amount,
            quantity: 1,
          }))
          console.info("[invoice:update] insert invoice_items (attempt unit_price/quantity)")
          let insertErr = null as any
          let ins = await supabase.from("invoice_items").insert(withUnitPrice)
          if (ins.error) {
            insertErr = ins.error
            // If error mentions unknown column(s), retry without them
            if (insertErr?.code === "PGRST204" || /column .* does not exist/i.test(insertErr?.message || "")) {
              console.info("[invoice:update] retry invoice_items insert without unit_price/quantity")
              ins = await supabase.from("invoice_items").insert(baseItems)
            }
          }
          if (ins.error) throw ins.error
        }
      } else {
        // Create new invoice with retry on unique number collision
        let attempt = 0
        let created = null as any
        let lastError: any = null
        while (attempt < 3 && !created) {
          const numberToUse = attempt === 0 ? draftNumber : await getNextNumberFromDb()
          const insertPayload = {
            number: numberToUse,
            client: clientName,
          client_id: clientIdValue,
            amount: total,
          status: "draft" as const,
          issue_date: formData.issueDate,
          mode_of_payment: formData.modeOfPayment,
          created_by: user?.username || "unknown",
        }
        console.info("[invoice:insert] invoices payload", insertPayload)
          const { data: newInvoice, error: insertError } = await supabase
            .from("invoices")
            .insert(insertPayload)
          .select()
          .single()
          if (insertError) {
            lastError = insertError
            // If duplicate number, retry with a fresh number
            if (insertError?.code === "23505") {
              console.warn("[invoice:insert] duplicate number, retrying with next sequence", numberToUse)
              attempt += 1
              continue
            }
            throw insertError
          }
          created = newInvoice
        }
        if (!created && lastError) throw lastError

        // Insert items
        if (created && items.length > 0) {
          const baseItems = items.map((item) => ({
            invoice_id: created.id,
            description: item.description,
            amount: item.amount,
          }))
          const withUnitPrice = items.map((item) => ({
            invoice_id: created.id,
              description: item.description,
              amount: item.amount,
            unit_price: item.amount,
            quantity: 1,
          }))
          console.info("[invoice:insert] insert invoice_items (attempt unit_price/quantity)")
          let ins = await supabase.from("invoice_items").insert(withUnitPrice)
          if (ins.error) {
            const e = ins.error
            if (e?.code === "PGRST204" || /column .* does not exist/i.test(e?.message || "")) {
              console.info("[invoice:insert] retry invoice_items insert without unit_price/quantity")
              ins = await supabase.from("invoice_items").insert(baseItems)
            }
          }
          if (ins.error) throw ins.error
        }
      }

      toast({
        title: Invoice ? "Invoice Updated" : "Invoice Created",
        description: `Invoice ${Invoice ? `#${Invoice.number}` : `#${draftNumber}`} saved successfully.`,
      })

      const currentState = JSON.stringify({ formData, items })
      setSavedStateString(currentState)
      setIsSaved(true)
      onSave()
    } catch (error: any) {
      // Try to extract Supabase error details safely
      let message = error?.message ?? null
      let details = error?.details ?? null
      let hint = error?.hint ?? null
      let code = error?.code ?? null
      // Some environments hide nested fields; stringify the error as fallback
      try {
        if (!message) {
          const asString = JSON.stringify(error)
          if (asString && asString !== "{}") {
            message = asString
          }
        }
      } catch {}
      const detailed = { message, details, hint, code }
      console.error("Error saving Invoice:", JSON.stringify(detailed))
      setSaveError(message ?? "Failed to save Invoice. Please try again.")
      toast({
        title: "Save Failed",
        description: message ?? "Failed to save Invoice. Please try again.",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }, [formData, items, Invoice, clients, user, draftNumber, calculateTotal, onSave, toast])

  const selectedClient = clients.find((c) => String(c.id) === formData.client_id)
  const filteredClients = clients.filter((client) => client.name.toLowerCase().includes(clientSearchQuery.toLowerCase()))

  return {
    formData,
    setFormData,
    items,
    addItem,
    removeItem,
    updateItem,
    updatePeriodFormat,
    updatePeriodData,
    setPeriodEnabled,
    calculateTotal,
    saving,
    saveError,
    isSaved,
    saveInvoice,
    clientSearchQuery,
    setClientSearchQuery,
    filteredClients,
    selectedClient,
    draftNumber,
    Invoice,
  }
}



