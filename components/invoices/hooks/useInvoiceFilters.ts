"use client"

import { useMemo, useState } from "react"
import type { InvoiceRecord, DatePreset } from "@/lib/invoices/types"
import { QUICK_DATE_RANGES } from "@/lib/invoices/utils"

export function useInvoiceFilters(invoices: InvoiceRecord[]) {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<InvoiceRecord["status"] | "all">("all")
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

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const matchesSearch = (() => {
        if (!searchQuery.trim()) return true
        const term = searchQuery.trim().toLowerCase()
        return invoice.number.toLowerCase().includes(term) || invoice.client.toLowerCase().includes(term)
      })()

      const matchesStatus = statusFilter === "all" ? true : invoice.status === statusFilter
      const matchesCreatedBy = createdByFilter === "all" ? true : invoice.createdBy === createdByFilter

      const createdDate = invoice.createdDate ? new Date(invoice.createdDate) : null
      const matchesFrom = issuedFrom ? (createdDate ? createdDate >= new Date(issuedFrom) : false) : true
      const matchesTo = issuedTo ? (createdDate ? createdDate <= new Date(issuedTo) : false) : true

      return matchesSearch && matchesStatus && matchesCreatedBy && matchesFrom && matchesTo
    })
  }, [invoices, searchQuery, statusFilter, createdByFilter, issuedFrom, issuedTo])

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
    filteredInvoices,
  }
}

