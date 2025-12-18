"use client"

import { useState, useCallback, useMemo } from "react"

export type SortDirection = "asc" | "desc" | null

export interface SortConfig<T> {
  field: keyof T | null
  direction: SortDirection
}

export interface UseTableSortOptions<T> {
  defaultSort?: {
    field: keyof T
    direction: "asc" | "desc"
  }
  customSorters?: Record<string, (a: T, b: T, direction: "asc" | "desc") => number>
}

export function useTableSort<T>(data: T[], options: UseTableSortOptions<T> = {}) {
  const [sortConfig, setSortConfig] = useState<SortConfig<T>>({
    field: options.defaultSort?.field ?? null,
    direction: options.defaultSort?.direction ?? null,
  })

  const handleSort = useCallback((field: keyof T) => {
    setSortConfig((prev) => {
      // If clicking the same field, cycle: asc -> desc -> null
      if (prev.field === field) {
        if (prev.direction === "asc") {
          return { field, direction: "desc" }
        }
        if (prev.direction === "desc") {
          return { field: null, direction: null }
        }
      }
      // New field: start with asc
      return { field, direction: "asc" }
    })
  }, [])

  const sortedData = useMemo(() => {
    if (!sortConfig.field || !sortConfig.direction) {
      return data
    }

    const sorted = [...data].sort((a, b) => {
      // Use custom sorter if available
      const fieldStr = String(sortConfig.field)
      if (options.customSorters && options.customSorters[fieldStr]) {
        return options.customSorters[fieldStr](a, b, sortConfig.direction!)
      }

      // Default sorting logic
      let aValue: any = a[sortConfig.field!]
      let bValue: any = b[sortConfig.field!]

      // Handle null/undefined values
      if (aValue == null && bValue == null) return 0
      if (aValue == null) return 1
      if (bValue == null) return -1

      // Convert to comparable values
      let compareA: string | number | Date = aValue
      let compareB: string | number | Date = bValue

      // Handle dates
      if (aValue instanceof Date || (typeof aValue === "string" && !isNaN(Date.parse(aValue)))) {
        compareA = new Date(aValue).getTime()
        compareB = new Date(bValue).getTime()
      } else if (typeof aValue === "number" || typeof bValue === "number") {
        compareA = Number(aValue) || 0
        compareB = Number(bValue) || 0
      } else {
        compareA = String(aValue).toLowerCase()
        compareB = String(bValue).toLowerCase()
      }

      const result = compareA < compareB ? -1 : compareA > compareB ? 1 : 0
      return sortConfig.direction === "asc" ? result : -result
    })

    return sorted
  }, [data, sortConfig, options.customSorters])

  const getSortIcon = useCallback(
    (field: keyof T) => {
      if (sortConfig.field !== field) {
        return "none"
      }
      return sortConfig.direction || "none"
    },
    [sortConfig],
  )

  const resetSort = useCallback(() => {
    setSortConfig({ field: null, direction: null })
  }, [])

  return {
    sortedData,
    sortConfig,
    handleSort,
    getSortIcon,
    resetSort,
  }
}




