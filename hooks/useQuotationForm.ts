"use client"

import { useCallback, useMemo, useState } from "react"
import type { QuotationItem, QuotationRecord } from "@/lib/quotations/types"
import { generateQuotationNumber } from "@/lib/quotations/utils"

export interface QuotationFormState {
  clientId: string
  issueDate: string
  expiryDate: string
  notes: string
}

interface UseQuotationFormOptions {
  existingQuotes?: Array<{ number: string }>
  initialQuotation?: QuotationRecord | null
}

const getDefaultDates = () => {
  const today = new Date()
  const issueDate = today.toISOString().split("T")[0]
  const expiry = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
  const expiryDate = expiry.toISOString().split("T")[0]
  return { issueDate, expiryDate }
}

export function useQuotationForm({ existingQuotes = [], initialQuotation = null }: UseQuotationFormOptions = {}) {
  const [items, setItems] = useState<QuotationItem[]>(() => initialQuotation?.items ?? [])
  const { issueDate, expiryDate } = getDefaultDates()

  const [formState, setFormState] = useState<QuotationFormState>(() => {
    if (initialQuotation) {
      return {
        clientId: initialQuotation.clientId ? String(initialQuotation.clientId) : "none",
        issueDate: initialQuotation.createdDate ? new Date(initialQuotation.createdDate).toISOString().split("T")[0] : issueDate,
        expiryDate: initialQuotation.expiryDate ? new Date(initialQuotation.expiryDate).toISOString().split("T")[0] : expiryDate,
        notes: initialQuotation.notes || "",
      }
    }
    return {
      clientId: "none",
      issueDate,
      expiryDate,
      notes: "",
    }
  })

  const draftNumber = useMemo(() => {
    if (initialQuotation) return initialQuotation.number
    return generateQuotationNumber(existingQuotes)
  }, [existingQuotes, initialQuotation])

  const totalAmount = useMemo(() => items.reduce((sum, item) => sum + item.amount, 0), [items])

  const updateField = useCallback(<K extends keyof QuotationFormState>(key: K, value: QuotationFormState[K]) => {
    setFormState((prev) => ({ ...prev, [key]: value }))
  }, [])

  const addItem = useCallback(() => {
    setItems((prev) => [
      ...prev,
      {
        id: `temp-${Date.now()}`,
        description: "",
        quantity: 1,
        unitPrice: 0,
        amount: 0,
      },
    ])
  }, [])

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const updateItem = useCallback((id: string, key: keyof QuotationItem, value: string | number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item
        const next = { ...item, [key]: value }
        if (key === "quantity" || key === "unitPrice") {
          const quantity = key === "quantity" ? Number(value) : Number(item.quantity)
          const unitPrice = key === "unitPrice" ? Number(value) : Number(item.unitPrice)
          next.amount = Number.isFinite(quantity * unitPrice) ? quantity * unitPrice : 0
        }
        return next
      }),
    )
  }, [])

  const reset = useCallback(() => {
    const dates = getDefaultDates()
    setFormState({
      clientId: "none",
      issueDate: dates.issueDate,
      expiryDate: dates.expiryDate,
      notes: "",
    })
    setItems([])
  }, [])

  const loadFromQuotation = useCallback((quote: QuotationRecord) => {
    setItems(quote.items ?? [])
    setFormState({
      clientId: quote.clientId ? String(quote.clientId) : "none",
      issueDate: quote.createdDate ? new Date(quote.createdDate).toISOString().split("T")[0] : getDefaultDates().issueDate,
      expiryDate: quote.expiryDate ? new Date(quote.expiryDate).toISOString().split("T")[0] : getDefaultDates().expiryDate,
      notes: quote.notes || "",
    })
  }, [])

  return {
    items,
    formState,
    draftNumber,
    totalAmount,
    updateField,
    addItem,
    removeItem,
    updateItem,
    reset,
    loadFromQuotation,
    setItems,
    setFormState,
  }
}
