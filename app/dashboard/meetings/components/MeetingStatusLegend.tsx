"use client"

import { cn } from "@/lib/utils"

import type { MeetingStatusVisual } from "../hooks/useMeetings"

interface MeetingStatusLegendProps {
  statuses: string[]
  getStatusVisual: (status: string) => MeetingStatusVisual
}

export function MeetingStatusLegend({ statuses, getStatusVisual }: MeetingStatusLegendProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/60 bg-card/70 px-4 py-3 text-xs sm:text-sm text-muted-foreground">
      {statuses.map((status) => {
        const visual = getStatusVisual(status)
        return (
          <div key={status} className="flex items-center gap-2">
            <span
              className={cn("h-2.5 w-2.5 rounded-full border border-white/40", visual.dot)}
              aria-hidden
            />
            <span className="font-medium text-foreground">{visual.label}</span>
          </div>
        )
      })}
    </div>
  )
}





