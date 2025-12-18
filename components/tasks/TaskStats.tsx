import { memo } from "react"
import { cn } from "@/lib/utils"
import { GaugeCircle, Clock3, Zap, Trophy, Flame } from "lucide-react"

export interface TaskStatsProps {
  total: number
  pending: number
  inProgress: number
  completed: number
  overdue?: number
  onSelect?: (type: "all" | "pending" | "in-progress" | "completed" | "overdue") => void
  activeType?: "all" | "pending" | "in-progress" | "completed" | "overdue"
}

const stats = [
  {
    key: "total" as const,
    label: "Total Tasks",
    accent: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
    icon: GaugeCircle,
  },
  {
    key: "pending",
    label: "Pending Tasks",
    accent: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    icon: Clock3,
  },
  {
    key: "inProgress",
    label: "In Progress",
    accent: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
    icon: Zap,
  },
  {
    key: "completed",
    label: "Completed Tasks",
    accent: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    icon: Trophy,
  },
] as const

function TaskStatsComponent({ total, pending, inProgress, completed, overdue = 0, onSelect, activeType = "all" }: TaskStatsProps) {
  const values: Record<(typeof stats)[number]["key"], number> = {
    total,
    pending,
    inProgress,
    completed,
  }

  const hasOverdue = overdue > 0

  const mapKeyToType = (key: (typeof stats)[number]["key"]): "all" | "pending" | "in-progress" | "completed" => {
    switch (key) {
      case "total":
        return "all"
      case "inProgress":
        return "in-progress"
      default:
        return key
    }
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 md:gap-4">
      {stats.map(({ key, label, accent, icon: Icon }) => {
        const mapped = mapKeyToType(key)
        return (
          <button
            key={key}
            type="button"
            onClick={() => onSelect?.(mapped)}
            className={cn(
              "relative w-full overflow-hidden rounded-xl md:rounded-2xl border border-border/80 p-4 md:p-5 lg:p-6 text-left transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-0",
              accent,
              activeType === mapped && "ring-2 ring-primary/60",
            )}
          >
            <div className="relative z-10">
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground/80">
                {label}
              </div>
              <div className="mt-2 text-2xl md:text-3xl font-semibold text-foreground">{values[key]}</div>
            </div>
            <span className="pointer-events-none absolute -right-3 -bottom-3 opacity-[0.08]" aria-hidden>
              <Icon className="h-16 w-16 md:h-20 md:w-20" />
            </span>
          </button>
        )
      })}
      {hasOverdue && (
        <button
          type="button"
          onClick={() => onSelect?.("overdue")}
          className={cn(
            "relative w-full overflow-hidden rounded-xl md:rounded-2xl border border-border/80 p-4 md:p-5 lg:p-6 text-left transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-0",
            "bg-red-500/15 text-red-600 dark:text-red-400",
            activeType === "overdue" && "ring-2 ring-red-500/60",
            !onSelect && "cursor-default opacity-60",
          )}
        >
          <div className="relative z-10">
            <div className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground/80">
              Overdue
            </div>
            <div className="mt-2 text-2xl md:text-3xl font-semibold text-foreground">{overdue}</div>
          </div>
          <span className="pointer-events-none absolute -right-3 -bottom-3 opacity-[0.08]" aria-hidden>
            <Flame className="h-16 w-16 md:h-20 md:w-20" />
          </span>
        </button>
      )}
    </div>
  )
}

export const TaskStats = memo(TaskStatsComponent)

