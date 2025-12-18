"use client"

import { memo } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type FilingType = "all" | "monthly" | "quarterly" | "vat" | "composition"

export interface GSTTaskFiltersProps {
  filingType: FilingType
  setFilingType: (ft: FilingType) => void
  year: number
  setYear: (y: number) => void
  month?: number | null
  setMonth?: (m: number | null) => void
  quarter?: number | null
  setQuarter?: (q: number | null) => void
  isFounder: boolean
  ownerFilter?: string
  setOwnerFilter?: (v: string) => void
  ownerOptions?: Array<{ value: string; label: string }>
}

export const GSTTaskFilters = memo(function GSTTaskFilters({
  filingType,
  setFilingType,
  year,
  setYear,
  month,
  setMonth,
  quarter,
  setQuarter,
  isFounder,
  ownerFilter,
  setOwnerFilter,
  ownerOptions = [],
}: GSTTaskFiltersProps) {
  const years = Array.from({ length: 80 }).map((_, i) => 2020 + i)
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ]

  return (
    <div className="flex items-center gap-2 md:gap-3 overflow-x-auto pb-2 -mx-1 px-1 md:pb-0 md:mx-0 md:px-0">
      <div className="flex gap-2 flex-1 min-w-fit">
        {(["all", "monthly", "quarterly", "vat", "composition"] as FilingType[]).map((ft) => (
          <Button
            key={ft}
            variant={filingType === ft ? "default" : "outline"}
            size="default"
            className={cn(
              "h-10 px-4 md:px-6 flex-1 whitespace-nowrap",
              filingType === ft && "bg-primary text-primary-foreground border-primary"
            )}
            onClick={() => setFilingType(ft)}
          >
            {ft === "all" ? "All" : ft[0].toUpperCase() + ft.slice(1)}
          </Button>
        ))}
      </div>
    </div>
  )
})


