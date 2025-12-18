"use client"

import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

export interface StatItem {
  key: string
  label: string
  value: ReactNode
  icon: LucideIcon
  accentClassName?: string
  valueClassName?: string
  asButton?: boolean
  isActive?: boolean
}

interface StatsGridProps {
  items: StatItem[]
  className?: string
  gridClassName?: string
  onItemSelect?: (key: string) => void
}

export function StatsGrid({ items, className, gridClassName, onItemSelect }: StatsGridProps) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4", gridClassName, className)}>
      {items.map(({ key, label, value, icon: Icon, accentClassName, valueClassName, asButton, isActive }) => {
        const commonClasses = cn(
          "relative overflow-hidden rounded-2xl border border-border/80 p-6 transition-shadow",
          accentClassName,
          isActive && "ring-2 ring-primary/50",
        )
        const content = (
          <>
            <div className="relative z-10 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground/80">{label}</p>
              <div className={cn("text-3xl font-semibold text-foreground", valueClassName)}>{value}</div>
            </div>
            <Icon className="pointer-events-none absolute -right-3 -bottom-3 h-20 w-20 opacity-[0.08]" aria-hidden />
          </>
        )

        if (asButton) {
          return (
            <button
              key={key}
              type="button"
              onClick={() => onItemSelect?.(key)}
              className={cn(
                commonClasses,
                "text-left hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
              )}
            >
              {content}
            </button>
          )
        }

        return (
          <Card key={key} className={cn(commonClasses, "hover:shadow-md")}>
            {content}
          </Card>
        )
      })}
    </div>
  )
}

