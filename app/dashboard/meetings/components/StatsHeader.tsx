"use client"

import { Button } from "@/components/ui/button"
import { StatsGrid } from "@/components/shared/StatsGrid"
import { CalendarCheck2, CalendarRange, CheckCircle2, Clock3 } from "lucide-react"

import type { MeetingStats } from "../types"
import { PlusIcon } from "./Icons"

interface StatsHeaderProps {
  stats: MeetingStats
  canCreate: boolean
  onCreate: () => void
}

export function StatsHeader({ stats, canCreate, onCreate }: StatsHeaderProps) {
  return (
    <div className="flex flex-col gap-5">
      <StatsGrid
        items={[
          {
            key: "total",
            label: "Total Meetings",
            value: stats.total,
            icon: CalendarRange,
            accentClassName: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
          },
          {
            key: "scheduled",
            label: "Scheduled",
            value: stats.scheduled,
            icon: Clock3,
            accentClassName: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
          },
          {
            key: "completed",
            label: "Completed Meetings",
            value: stats.completed,
            icon: CheckCircle2,
            accentClassName: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
          },
          {
            key: "cancelled",
            label: "Cancelled",
            value: stats.cancelled,
            icon: CalendarCheck2,
            accentClassName: "bg-red-500/15 text-red-600 dark:text-red-400",
          },
        ]}
        gridClassName="sm:grid-cols-2 lg:grid-cols-4"
      />
      {canCreate && (
        <div className="flex justify-end">
          <Button onClick={onCreate} className="bg-primary hover:bg-primary/90 whitespace-nowrap">
            <PlusIcon /> Schedule Meeting
          </Button>
        </div>
      )}
    </div>
  )
}

