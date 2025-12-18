"use client"

import { Button } from "@/components/ui/button"
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SortDirection } from "@/hooks/useTableSort"

interface SortableTableHeadProps {
  children: React.ReactNode
  sortDirection: SortDirection
  onSort: () => void
  className?: string
  align?: "left" | "right" | "center"
}

export function SortableTableHead({
  children,
  sortDirection,
  onSort,
  className,
  align = "left",
}: SortableTableHeadProps) {
  const getIcon = () => {
    if (sortDirection === "asc") {
      return <ArrowUp className="h-3.5 w-3.5" />
    }
    if (sortDirection === "desc") {
      return <ArrowDown className="h-3.5 w-3.5" />
    }
    return <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
  }

  const textAlignClass = {
    left: "text-left",
    right: "text-right",
    center: "text-center",
  }[align]

  return (
    <th
      className={cn(
        "px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
        "cursor-pointer select-none hover:bg-muted/60 transition-colors",
        "group",
        textAlignClass,
        className,
      )}
      onClick={onSort}
    >
      <div className="flex items-center gap-2">
        <span className="text-foreground/80 group-hover:text-foreground transition-colors">{children}</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-5 w-5 p-0 hover:bg-transparent opacity-60 group-hover:opacity-100 transition-opacity"
          onClick={(e) => {
            e.stopPropagation()
            onSort()
          }}
          aria-label={`Sort by ${children}`}
        >
          {getIcon()}
        </Button>
      </div>
    </th>
  )
}




