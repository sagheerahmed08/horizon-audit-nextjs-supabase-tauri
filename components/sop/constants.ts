import { SOP_CATEGORIES, type SopCategory, type SopStatus } from "@/lib/sop/types"

export const statusBadges: Record<SopStatus, string> = {
  active: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  draft: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  achieved: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
}

export const categoryColors: Record<SopCategory, string> = {
  auditing: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  operations: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
  compliance: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
  documentation: "bg-slate-500/10 text-slate-700 dark:text-slate-300",
  training: "bg-purple-500/10 text-purple-700 dark:text-purple-300",
  "quality assurance": "bg-lime-500/10 text-lime-700 dark:text-lime-300",
}

export const ALL_CATEGORIES = ["all", ...SOP_CATEGORIES] as const
export const DROPZONE_ACCEPTED_TYPES = ".pdf,.doc,.docx"
