"use client"

import { useState, useCallback, useMemo, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { useToast } from "@/hooks/use-toast"
import { generateQuotationNumber } from "@/lib/quotations/utils"
import type { QuotationRecord, QuotationItem } from "@/lib/quotations/types"

interface FormData {
  client_id: string
  issueDate: string
  expiryDate: string
  notes: string
}

interface UseQuotationFormOptions {
  quotation?: QuotationRecord | null
  quotations: QuotationRecord[]
  clients: Array<{ id: number; name: string; email: string; address: string; phone: string }>
  user?: { username?: string } | null
  onSave: () => void
  onCancel: () => void
}

export function useQuotationForm({ quotation, quotations, clients, user, onSave, onCancel }: UseQuotationFormOptions) {
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [isSaved, setIsSaved] = useState(false)
  const [clientSearchQuery, setClientSearchQuery] = useState("")

  const draftNumber = useMemo(() => generateQuotationNumber(quotations), [quotations])

  const [formData, setFormData] = useState<FormData>(() => {
    if (quotation) {
      return {
        client_id: quotation.clientId ? String(quotation.clientId) : "none",
        issueDate: quotation.createdDate ? new Date(quotation.createdDate).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
        expiryDate: quotation.expiryDate ? new Date(quotation.expiryDate).toISOString().split("T")[0] : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        notes: quotation.notes || "",
      }
    }
    return {
      client_id: "none",
      issueDate: new Date().toISOString().split("T")[0],
      expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      notes: "",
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

  const [items, setItems] = useState<QuotationItem[]>(() => {
    if (quotation && quotation.items.length > 0) {
      return quotation.items.map((item) => {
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

  const updateItem = useCallback((id: string, field: keyof QuotationItem, value: string | number) => {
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

  const saveQuotation = useCallback(async () => {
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

    // Variables for tracking quotation creation
    let newQuote: any = null
    let finalQuotationNumber = draftNumber

    try {
      if (quotation) {
        // Update existing quotation
        const { error: updateError } = await supabase
          .from("quotations")
          .update({
            client: clientName,
            client_id: Number(formData.client_id),
            amount: total,
            created_date: formData.issueDate,
            expiry_date: formData.expiryDate,
            notes: formData.notes,
            created_by:
              quotation.createdBy && quotation.createdBy !== "unknown"
                ? quotation.createdBy
                : user?.username || "unknown",
          })
          .eq("id", Number(quotation.id))

        if (updateError) throw updateError

        // Delete existing items
        const { error: deleteError } = await supabase.from("quotation_items").delete().eq("quotation_id", Number(quotation.id))
        if (deleteError) throw deleteError

        // Insert new items
        if (items.length > 0) {
          const { error: itemsError } = await supabase.from("quotation_items").insert(
            items.map((item) => ({
              quotation_id: Number(quotation.id),
              description: item.description,
              amount: item.amount,
            })),
          )
          if (itemsError) {
            console.error("Error inserting quotation items:", itemsError)
            throw itemsError
          }
        }
      } else {
        // Create new quotation with retry logic for duplicate numbers
        let insertError: any = null
        let currentNumber = draftNumber
        let retryCount = 0
        const maxRetries = 5

        while (!newQuote && retryCount < maxRetries) {
          const result = await supabase
            .from("quotations")
            .insert({
              number: currentNumber,
              client: clientName,
              client_id: Number(formData.client_id),
              service: "",
              amount: total,
              status: "draft",
              created_date: formData.issueDate,
              expiry_date: formData.expiryDate,
              notes: formData.notes,
              created_by: user?.username || "unknown",
            })
            .select()
            .single()

          if (result.error) {
            // Check if it's a duplicate key error
            if (
              result.error.code === "23505" ||
              result.error.message?.includes("duplicate key") ||
              result.error.message?.includes("quotations_number_key")
            ) {
              retryCount++
              // Generate a new number by incrementing the suffix
              const match = currentNumber.match(/^Q(\d{4})-(\d+)$/)
              if (match) {
                const year = match[1]
                const num = parseInt(match[2], 10)
                currentNumber = `Q${year}-${String(num + retryCount).padStart(3, "0")}`
                console.warn(`Duplicate quotation number detected, retrying with: ${currentNumber}`)
                continue
              } else {
                // Fallback: append retry count
                currentNumber = `${draftNumber}-${retryCount}`
                console.warn(`Duplicate quotation number detected, retrying with: ${currentNumber}`)
                continue
              }
            } else {
              // Not a duplicate error, throw it
              insertError = result.error
              break
            }
          } else {
            newQuote = result.data
            break
          }
        }

        if (insertError || !newQuote) {
          throw insertError || new Error("Failed to create quotation after multiple retries")
        }

        // Update final number if it was changed during retry
        finalQuotationNumber = currentNumber
        if (currentNumber !== draftNumber) {
          console.log(`Quotation number changed from ${draftNumber} to ${currentNumber} due to duplicate`)
        }

        // Insert items
        if (newQuote && items.length > 0) {
          const { error: itemsError } = await supabase.from("quotation_items").insert(
            items.map((item) => ({
              quotation_id: newQuote.id,
              description: item.description,
              amount: item.amount,
            })),
          )
          if (itemsError) {
            console.error("Error inserting quotation items:", itemsError)
            throw itemsError
          }
        }
      }

      const savedNumber = quotation 
        ? quotation.number 
        : (newQuote?.number || finalQuotationNumber || draftNumber)
      
      toast({
        title: quotation ? "Quotation Updated" : "Quotation Created",
        description: `Quotation #${savedNumber} saved successfully.`,
      })

      const currentState = JSON.stringify({ formData, items })
      setSavedStateString(currentState)
      setIsSaved(true)
      onSave()
    } catch (error: any) {
      console.error("Error saving quotation:", error)
      setSaveError(error?.message ?? "Failed to save quotation. Please try again.")
      toast({
        title: "Save Failed",
        description: error?.message ?? "Failed to save quotation. Please try again.",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }, [formData, items, quotation, clients, user, draftNumber, calculateTotal, onSave, toast])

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
    saveQuotation,
    clientSearchQuery,
    setClientSearchQuery,
    filteredClients,
    selectedClient,
    draftNumber,
    quotation,
  }
}

