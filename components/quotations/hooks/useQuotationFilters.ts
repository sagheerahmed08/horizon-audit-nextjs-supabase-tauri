"use client"

import { useMemo, useState } from "react"
import type { QuotationRecord, DatePreset } from "@/lib/quotations/types"
import { QUICK_DATE_RANGES } from "@/lib/quotations/utils"

export function useQuotationFilters(quotations: QuotationRecord[]) {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<QuotationRecord["status"] | "all">("all")
  const [createdByFilter, setCreatedByFilter] = useState<string>("all")
  const [datePreset, setDatePreset] = useState<DatePreset>("all")
  const defaultToday = useMemo(() => new Date().toISOString().split("T")[0], [])
  const [issuedFrom, setIssuedFrom] = useState("")
  const [issuedTo, setIssuedTo] = useState("")

  const applyPreset = (preset: DatePreset) => {
    setDatePreset(preset)
    if (preset === "all") {
      setIssuedFrom("")
      setIssuedTo("")
    } else if (preset === "custom") {
      // Keep current custom dates
    } else {
      const range = QUICK_DATE_RANGES[preset]()
      if (range) {
        setIssuedFrom(range.start.toISOString().split("T")[0])
        setIssuedTo(range.end.toISOString().split("T")[0])
      }
    }
  }

  const filteredQuotations = useMemo(() => {
    return quotations.filter((quote) => {
      const matchesSearch = (() => {
        if (!searchQuery.trim()) return true
        const term = searchQuery.trim().toLowerCase()
        return quote.number.toLowerCase().includes(term) || quote.client.toLowerCase().includes(term)
      })()

      const matchesStatus = statusFilter === "all" ? true : quote.status === statusFilter
      const matchesCreatedBy = createdByFilter === "all" ? true : quote.createdBy === createdByFilter

      const createdDate = quote.createdDate ? new Date(quote.createdDate) : null
      const matchesFrom = issuedFrom ? (createdDate ? createdDate >= new Date(issuedFrom) : false) : true
      const matchesTo = issuedTo ? (createdDate ? createdDate <= new Date(issuedTo) : false) : true

      return matchesSearch && matchesStatus && matchesCreatedBy && matchesFrom && matchesTo
    })
  }, [quotations, searchQuery, statusFilter, createdByFilter, issuedFrom, issuedTo])

  return {
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    createdByFilter,
    setCreatedByFilter,
    datePreset,
    setDatePreset,
    issuedFrom,
    setIssuedFrom,
    issuedTo,
    setIssuedTo,
    applyPreset,
    filteredQuotations,
  }
}

