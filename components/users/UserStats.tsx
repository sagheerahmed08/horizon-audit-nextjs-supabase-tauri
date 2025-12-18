"use client"

import { memo } from "react"
import { Users, UserCheck, UserX } from "lucide-react"
import { StatsGrid } from "@/components/shared/StatsGrid"

interface UserStatsProps {
  total: number
  active: number
  inactive: number
  onSelect?: (filter: "all" | "active" | "inactive") => void
  activeFilter?: "all" | "active" | "inactive"
}

function UserStatsComponent({ total, active, inactive, onSelect, activeFilter = "all" }: UserStatsProps) {
  return (
    <StatsGrid
      items={[
        {
          key: "total",
          label: "Total Users",
          value: total,
          icon: Users,
          accentClassName: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
          asButton: Boolean(onSelect),
          isActive: activeFilter === "all",
        },
        {
          key: "active",
          label: "Active Users",
          value: active,
          icon: UserCheck,
          accentClassName: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
          asButton: Boolean(onSelect),
          isActive: activeFilter === "active",
        },
        {
          key: "inactive",
          label: "Inactive Users",
          value: inactive,
          icon: UserX,
          accentClassName: "bg-gray-500/15 text-gray-600 dark:text-gray-300",
          asButton: Boolean(onSelect),
          isActive: activeFilter === "inactive",
        },
      ]}
      gridClassName="sm:grid-cols-2 md:grid-cols-3"
      onItemSelect={(key) => {
        if (!onSelect) return
        if (key === "total") {
          onSelect("all")
        } else if (key === "active") {
          onSelect("active")
        } else if (key === "inactive") {
          onSelect("inactive")
        }
      }}
    />
  )
}

export const UserStats = memo(UserStatsComponent)
